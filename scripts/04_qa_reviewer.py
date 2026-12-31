"""Subagent 4: QA Reviewer for Zombie Campus (Blender 5.0+ compatible).

Verifies every project requirement against ONLY the 'Hero' mesh inside
hero_final.blend (ignoring and hiding the 'Ground' mesh in renders), checks
hero.glb and all 9 stage textures, prints a PASS/FAIL report with measured
proof and failure routing back to the responsible subagent, and renders front,
side, and back previews for all three dirt stages into qa_renders/.

Run:
    blender --background "hero_final.blend" --python 04_qa_reviewer.py -- \
        --glb "hero.glb" --tex-dir "textures" --render-dir "qa_renders" \
        --orig "hero.blend"
"""

import argparse
import json
import os
import struct
import sys

import bpy
from mathutils import Vector

EXPECTED_SLOTS = ["skin", "hair", "shirt", "pants", "shoes"]
EXPECTED_BONES = [
    "Root", "Hips", "Spine", "Chest", "Neck", "Head",
    "Shoulder.R", "UpperArm.R", "Forearm.R", "Hand.R", "Elbow.R",
    "Shoulder.L", "UpperArm.L", "Forearm.L", "Hand.L", "Elbow.L",
    "Thigh.R", "Shin.R", "Foot.R", "Knee.R",
    "Thigh.L", "Shin.L", "Foot.L", "Knee.L",
]
EXPECTED_ACTIONS = ["idle", "walk", "run", "jump", "crouch"]


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--glb", default="hero.glb")
    p.add_argument("--tex-dir", default="textures")
    p.add_argument("--render-dir", default="qa_renders")
    p.add_argument("--orig", default="hero.blend")
    return p.parse_args(argv)


def inspect_glb(glb_path):
    if not os.path.isfile(glb_path):
        return None
    with open(glb_path, "rb") as f:
        magic, version, length = struct.unpack("<4sII", f.read(12))
        if magic != b"glTF":
            return {"error": f"Invalid GLB magic: {magic}"}
        chunk_len, _ = struct.unpack("<II", f.read(8))
        return json.loads(f.read(chunk_len).decode("utf-8"))


def set_render_engine_safely(scene):
    """Blender 5.0-compatible safe engine fallback (no bl_rna property lookup)."""
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT", "CYCLES"):
        try:
            scene.render.engine = engine
            return engine
        except TypeError:
            continue
    return scene.render.engine


def hide_ground_mesh():
    ground = bpy.data.objects.get("Ground")
    if ground is not None:
        ground.hide_render = True
        ground.hide_viewport = True
        return True
    return False


def setup_studio_render(scene):
    chosen_engine = set_render_engine_safely(scene)
    scene.render.resolution_x = 512
    scene.render.resolution_y = 768
    scene.render.image_settings.file_format = "PNG"

    if scene.world is None:
        scene.world = bpy.data.worlds.new("QA_World")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.14, 0.15, 0.17, 1.0)
        bg.inputs["Strength"].default_value = 0.8

    def add_light(name, loc, energy):
        data = bpy.data.lights.new(name, type="AREA")
        data.energy = energy
        data.size = 2.0
        obj = bpy.data.objects.new(name, data)
        obj.location = loc
        direction = Vector((0.0, 0.0, 0.95)) - obj.location
        obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(obj)

    add_light("QA_Key", (2.0, -2.5, 2.4), 120.0)
    add_light("QA_Fill", (-2.2, -1.8, 1.6), 60.0)
    add_light("QA_Rim", (0.0, 2.6, 2.2), 90.0)

    cam_data = bpy.data.cameras.new("QA_Cam")
    cam_data.lens = 50.0
    cam = bpy.data.objects.new("QA_Cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    return cam, chosen_engine


def set_stage_textures(hero, tex_dir, stage):
    for slot_name in ("shirt", "pants", "shoes"):
        slot = next(
            (s for s in hero.material_slots if s.material and s.material.name == slot_name),
            None,
        )
        if slot is None:
            continue
        png_path = os.path.abspath(os.path.join(tex_dir, f"{slot_name}_{stage}.png"))
        if not os.path.isfile(png_path):
            continue
        img = bpy.data.images.load(png_path, check_existing=True)
        nt = slot.material.node_tree
        tex_node = next((n for n in nt.nodes if n.type == "TEX_IMAGE"), None)
        if tex_node:
            tex_node.image = img


def render_qa_views(hero, tex_dir, render_dir):
    os.makedirs(render_dir, exist_ok=True)
    hide_ground_mesh()
    scene = bpy.context.scene
    cam, engine = setup_studio_render(scene)
    target = Vector((0.0, 0.0, 0.90))
    # Character faces -Y in Blender.
    views = {
        "front": Vector((0.0, -3.4, 0.95)),
        "side": Vector((3.4, 0.0, 0.95)),
        "back": Vector((0.0, 3.4, 0.95)),
    }
    rendered = []
    for stage in (1, 2, 3):
        set_stage_textures(hero, tex_dir, stage)
        for view_name, loc in views.items():
            cam.location = loc
            cam.rotation_euler = (target - loc).to_track_quat("-Z", "Y").to_euler()
            out_path = os.path.abspath(os.path.join(render_dir, f"stage{stage}_{view_name}.png"))
            scene.render.filepath = out_path
            bpy.ops.render.render(write_still=True)
            rendered.append(out_path)
    return rendered, engine


def main():
    args = parse_args()
    checks = []

    def record(name, ok, proof, owner):
        checks.append((name, ok, proof, owner))

    # Only check Hero; allow Ground to exist in the .blend and hide it in renders.
    hero = bpy.data.objects.get("Hero")
    ground_present = hide_ground_mesh()
    mesh_objs = [o.name for o in bpy.data.objects if o.type == "MESH"]
    non_ground_meshes = [n for n in mesh_objs if n != "Ground"]
    record(
        "Single character mesh named 'Hero' (Ground ignored & hidden)",
        non_ground_meshes == ["Hero"] and hero is not None and hero.type == "MESH",
        f"all_meshes={mesh_objs}, ground_hidden={ground_present}",
        "Subagent 1",
    )

    rig = next((m.object for m in hero.modifiers if m.type == "ARMATURE" and m.object), None) if hero else None
    slots = [s.material.name if s.material else None for s in hero.material_slots] if hero else []
    record(
        "5 material slots (skin, hair, shirt, pants, shoes)",
        slots == EXPECTED_SLOTS,
        f"slots={slots}",
        "Subagent 1",
    )

    uv_count = len(hero.data.uv_layers) if hero else 0
    record("Single clean active UV map", uv_count == 1, f"uv_maps={uv_count}", "Subagent 1")

    tris = sum(max(0, len(p.vertices) - 2) for p in hero.data.polygons) if hero else -1
    record("Triangles < 15,000", 0 < tris < 15000, f"tris={tris}", "Subagent 1")

    zs = [v.co.z for v in hero.data.vertices] if hero else [0]
    height = max(zs) - min(zs)
    record("Height ~1.80 m", abs(height - 1.80) <= 0.04, f"height={height:.4f} m", "Subagent 1")
    record("Feet at origin (min Z ~0.0)", abs(min(zs)) <= 0.005, f"min_z={min(zs):.4f} m", "Subagent 3")

    bone_names = [b.name for b in rig.data.bones] if rig else []
    record(
        "Exact 24 bone names preserved",
        set(bone_names) == set(EXPECTED_BONES) and len(bone_names) == 24,
        f"count={len(bone_names)}",
        "Subagent 1",
    )

    action_names = [a.name.lower() for a in bpy.data.actions]
    missing_acts = [a for a in EXPECTED_ACTIONS if a not in action_names]
    record("All 5 animations present", not missing_acts, f"actions={sorted(action_names)}", "Subagent 3")

    tex_issues = []
    for sname in ("shirt", "pants", "shoes"):
        dims = set()
        for st in (1, 2, 3):
            p = os.path.join(args.tex_dir, f"{sname}_{st}.png")
            if not os.path.isfile(p):
                tex_issues.append(f"missing {p}")
            else:
                im = bpy.data.images.load(os.path.abspath(p), check_existing=True)
                w, h = im.size[:]
                dims.add((w, h))
                if w > 1024 or h > 1024:
                    tex_issues.append(f"{sname}_{st}.png exceeds 1024px ({w}x{h})")
        if len(dims) > 1:
            tex_issues.append(f"{sname} size mismatch: {dims}")
    record(
        "9 textures exist, <=1024px, matching dims",
        not tex_issues,
        "OK" if not tex_issues else "; ".join(tex_issues),
        "Subagent 2",
    )

    glb_json = inspect_glb(args.glb)
    if glb_json is None or "error" in glb_json:
        record("hero.glb exported & valid", False, f"glb={args.glb}, info={glb_json}", "Subagent 3")
    else:
        g_mats = [m.get("name") for m in glb_json.get("materials", [])]
        g_anims = sorted([a.get("name", "").lower() for a in glb_json.get("animations", [])])
        g_imgs = len(glb_json.get("images", []))
        ok = (
            g_mats == EXPECTED_SLOTS
            and all(a in g_anims for a in EXPECTED_ACTIONS)
            and g_imgs >= 5
        )
        record(
            "hero.glb contents (5 mats, 5 anims, embedded textures)",
            ok,
            f"mats={g_mats}, anims={g_anims}, images={g_imgs}",
            "Subagent 3",
        )

    rendered = []
    engine = "none"
    if hero is not None:
        rendered, engine = render_qa_views(hero, args.tex_dir, os.path.abspath(args.render_dir))

    print("\n=== SUBAGENT 4 REPORT (QA REVIEWER) ===")
    print(f"Render engine used: {engine}")
    failures = []
    for name, ok, proof, owner in checks:
        status = "PASS" if ok else "FAIL"
        print(f"[{status}] {name} | {proof}")
        if not ok:
            failures.append((name, owner, proof))
    print(f"Rendered {len(rendered)} preview PNGs in {os.path.abspath(args.render_dir)}")
    if failures:
        print("\nFAILURES TO ROUTE BACK:")
        for name, owner, proof in failures:
            print(f"  -> Send to {owner}: {name} ({proof})")
        sys.exit(1)
    print("\nALL QA CHECKS PASSED.")


if __name__ == "__main__":
    main()
