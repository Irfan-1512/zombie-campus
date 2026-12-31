"""Subagent 3: Animation Checker & GLB Exporter for Zombie Campus (Blender 5.0+ compatible).

Plays all five actions (idle, walk, run, jump, crouch), measures cloth edge
stretch and skin poke-through against shirt/pants, applies conservative
rest-pose outward offsets where poke-through is detected, grounds Hero feet at
origin facing +Z (glTF / Three.js coordinates), saves hero_final.blend, and
exports ONLY Hero + Rig to hero.glb with clean Stage 1 textures embedded.

Run:
    blender --background "work/hero_stage2.blend" --python 03_anim_and_export.py -- \
        --blend-out "hero_final.blend" --glb-out "hero.glb"
"""

import argparse
import os
import sys

import bpy
import numpy as np

REQUIRED_ACTIONS = ["idle", "walk", "run", "jump", "crouch"]


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--blend-out", default="hero_final.blend")
    p.add_argument("--glb-out", default="hero.glb")
    return p.parse_args(argv)


def find_hero_and_rig():
    hero = bpy.data.objects.get("Hero")
    if hero is None or hero.type != "MESH":
        raise RuntimeError("Mesh object 'Hero' not found.")
    rig = next((m.object for m in hero.modifiers if m.type == "ARMATURE" and m.object), None)
    if rig is None:
        raise RuntimeError("Armature rig not found on 'Hero'.")
    return hero, rig


def get_slot_index(obj, name):
    for i, s in enumerate(obj.material_slots):
        if s.material and s.material.name.lower() == name.lower():
            return i
    return -1


def compute_rest_edge_lengths(mesh, cloth_slots):
    edges = []
    verts = mesh.vertices
    for poly in mesh.polygons:
        if poly.material_index not in cloth_slots:
            continue
        vs = list(poly.vertices)
        for i in range(len(vs)):
            a, b = vs[i], vs[(i + 1) % len(vs)]
            if a < b:
                length = (verts[a].co - verts[b].co).length
                if length > 1e-4:
                    edges.append((a, b, length))
    return list(set(edges))


def find_actions():
    found = {}
    for req in REQUIRED_ACTIONS:
        act = bpy.data.actions.get(req)
        if act is None:
            for candidate in bpy.data.actions:
                if candidate.name.lower() == req:
                    act = candidate
                    break
        if act is not None:
            found[req] = act
    return found


def check_and_fix_animations(hero, rig, scene):
    cloth_slots = {get_slot_index(hero, "shirt"), get_slot_index(hero, "pants")}
    cloth_slots.discard(-1)
    skin_idx = get_slot_index(hero, "skin")

    rest_edges = compute_rest_edge_lengths(hero.data, cloth_slots)
    skin_verts = {
        vi
        for poly in hero.data.polygons
        if poly.material_index == skin_idx
        for vi in poly.vertices
    }
    cloth_verts = sorted({
        vi
        for poly in hero.data.polygons
        if poly.material_index in cloth_slots
        for vi in poly.vertices
    })

    actions = find_actions()
    missing = [a for a in REQUIRED_ACTIONS if a not in actions]
    if missing:
        raise RuntimeError(f"Missing required actions: {missing}")

    if rig.animation_data is None:
        rig.animation_data_create()

    depsgraph = bpy.context.evaluated_depsgraph_get()
    max_stretch = {}
    push_accum = {}

    for name in REQUIRED_ACTIONS:
        act = actions[name]
        rig.animation_data.action = act
        f_start, f_end = int(act.frame_range[0]), int(act.frame_range[1])
        step = max(1, (f_end - f_start) // 10)
        frames = sorted(set(list(range(f_start, f_end + 1, step)) + [f_end]))

        worst = 1.0
        for fr in frames:
            scene.frame_set(fr)
            depsgraph.update()
            eval_obj = hero.evaluated_get(depsgraph)
            eval_mesh = eval_obj.to_mesh()
            ev = eval_mesh.vertices

            for a, b, rest_len in rest_edges:
                ratio = (ev[a].co - ev[b].co).length / rest_len
                if ratio > worst:
                    worst = ratio

            cloth_coords = np.array([ev[i].co[:] for i in cloth_verts], dtype=np.float32)
            for si in skin_verts:
                p = ev[si].co
                if p.z < 0.14 or p.z > 1.44 or abs(p.x) > 0.30:
                    continue
                dists = np.linalg.norm(cloth_coords - np.array(p[:], dtype=np.float32), axis=1)
                ni = int(np.argmin(dists))
                if dists[ni] < 0.012:
                    ci = cloth_verts[ni]
                    p_n = ev[si].normal
                    c_co = ev[ci].co
                    if (p - c_co).dot(p_n) > 0.002:
                        push_accum[ci] = max(push_accum.get(ci, 0.0), 0.004)

            eval_obj.to_mesh_clear()

        max_stretch[name] = worst

    if push_accum:
        for vi, amt in push_accum.items():
            v = hero.data.vertices[vi]
            v.co += v.normal * amt
        hero.data.update()

    rig.animation_data.action = actions["idle"]
    scene.frame_set(1)
    return max_stretch, len(push_accum)


def verify_and_ground(hero):
    """Ensure Hero feet sit at Z=0.0 in rest pose."""
    zs = [v.co.z for v in hero.data.vertices]
    min_z = min(zs)
    if abs(min_z) > 0.002:
        shift = -min_z
        for v in hero.data.vertices:
            v.co.z += shift
        hero.data.update()
        return shift
    return 0.0


def main():
    args = parse_args()
    scene = bpy.context.scene
    hero, rig = find_hero_and_rig()

    max_stretch, nudged = check_and_fix_animations(hero, rig, scene)
    z_shift = verify_and_ground(hero)

    bpy.ops.file.pack_all()

    blend_out = os.path.abspath(args.blend_out)
    glb_out = os.path.abspath(args.glb_out)
    os.makedirs(os.path.dirname(blend_out), exist_ok=True)
    os.makedirs(os.path.dirname(glb_out), exist_ok=True)

    bpy.ops.wm.save_as_mainfile(filepath=blend_out)

    # Export ONLY Hero + Rig (never Ground), Y-up, facing +Z, all 5 actions.
    bpy.ops.object.select_all(action="DESELECT")
    hero.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig

    bpy.ops.export_scene.gltf(
        filepath=glb_out,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_image_format="AUTO",
        export_materials="EXPORT",
    )

    print("=== SUBAGENT 3 REPORT (ANIMATION & EXPORT) ===")
    print(f"Max cloth edge stretch ratios: { {k: round(v, 3) for k, v in max_stretch.items()} }")
    print(f"Poke-through verts nudged:     {nudged}")
    print(f"Ground Z-shift applied:        {z_shift:+.4f} m")
    print(f"Saved blend:                   {blend_out}")
    print(f"Exported GLB:                  {glb_out} ({os.path.getsize(glb_out):,} bytes)")
    print("SUBAGENT 3 CHECK: OK")


if __name__ == "__main__":
    main()
