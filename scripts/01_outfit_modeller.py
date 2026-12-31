"""Subagent 1: Outfit Modeller for Zombie Campus (Blender 5.0+ compatible).

Reads hero.blend (never overwrites it) and reshapes existing material-slot
geometry into:
- White full-sleeve button-up shirt with collar (keeps the ~194-face neck ring
  island centred near z=1.47 and shapes it into the collar; removes the ~110-face
  hood, drawstrings, and any front pocket without leaving holes), tucked in.
- Black formal trousers with a waistband/belt profile.
- Black formal dress shoes.

Also generates fresh, non-overlapping UVs per slot for shirt, pants, and shoes
(leaving skin and hair UVs untouched and removing any old unused UV maps),
renames hoodie -> shirt and jeans -> pants, preserves all rig weights, and
stays under 15,000 triangles.

Run:
    blender --background "hero.blend" --python 01_outfit_modeller.py -- \
        --out "work/hero_stage1.blend"
"""

import argparse
import math
import os
import sys
from collections import deque

import bmesh
import bpy
from mathutils import Vector

EXPECTED_BONE_COUNT = 24
MAX_TRIANGLES = 15000


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--out", default="work/hero_stage1.blend")
    return p.parse_args(argv)


def find_hero_and_rig():
    hero = bpy.data.objects.get("Hero")
    if hero is None or hero.type != "MESH":
        raise RuntimeError("Mesh object named 'Hero' not found.")
    rig = next((m.object for m in hero.modifiers if m.type == "ARMATURE" and m.object), None)
    if rig is None:
        rig = next((obj for obj in bpy.data.objects if obj.type == "ARMATURE"), None)
    if rig is None:
        raise RuntimeError("No armature rig found for 'Hero'.")
    return hero, rig


def get_slot_index(obj, name):
    for i, slot in enumerate(obj.material_slots):
        if slot.material and slot.material.name.lower() == name.lower():
            return i
    return -1


def connected_islands(bm, faces):
    """Group a subset of BMFace objects into vertex-connected islands."""
    face_set = set(faces)
    visited = set()
    islands = []
    for f in faces:
        if f in visited:
            continue
        comp = []
        q = deque([f])
        visited.add(f)
        while q:
            cur = q.popleft()
            comp.append(cur)
            for v in cur.verts:
                for nf in v.link_faces:
                    if nf in face_set and nf not in visited:
                        visited.add(nf)
                        q.append(nf)
        islands.append(comp)
    return islands


def classify_and_clean_hoodie(bm, hoodie_idx):
    """Keep main torso + neck-ring collar island; remove hood, drawstrings, pocket.

    Strictly operates on faces assigned to the hoodie material slot.
    Returns (collar_vert_set, report_lines, filled_holes).
    """
    hoodie_faces = [f for f in bm.faces if f.material_index == hoodie_idx]
    if not hoodie_faces:
        raise RuntimeError("No faces found in 'hoodie' material slot.")

    islands = connected_islands(bm, hoodie_faces)
    islands.sort(key=len, reverse=True)
    main_count = len(islands[0])

    collar_verts = set()
    to_delete = []
    report_lines = []

    for idx, comp in enumerate(islands):
        xs = [v.co.x for f in comp for v in f.verts]
        ys = [v.co.y for f in comp for v in f.verts]
        zs = [v.co.z for f in comp for v in f.verts]
        n = len(xs)
        avg_x = sum(xs) / n
        avg_y = sum(ys) / n
        avg_z = sum(zs) / n
        width = max(xs) - min(xs)
        height = max(zs) - min(zs)
        fc = len(comp)

        if idx == 0:
            action = "KEEP_TORSO"
        # Neck ring (~194 faces, centred around x~0, y~0, z~1.47).
        elif 1.41 <= avg_z <= 1.54 and abs(avg_x) < 0.06 and abs(avg_y) < 0.06 and fc >= 140:
            action = "KEEP_COLLAR"
            for f in comp:
                collar_verts.update(f.verts)
        # Hood (~110 faces, sits behind neck on +Y side or upper back).
        elif avg_z >= 1.32 and (avg_y >= 0.02 or (fc < 140 and avg_z > 1.40)):
            action = "DELETE_HOOD"
            to_delete.extend(comp)
        # Drawstrings (narrow vertical front strips on -Y side).
        elif width < 0.09 and height > 0.04 and avg_y < -0.01 and fc < main_count * 0.25:
            action = "DELETE_DRAWSTRING"
            to_delete.extend(comp)
        # Front kangaroo pocket (lower front patch).
        elif 0.88 <= avg_z <= 1.24 and avg_y < -0.04 and fc < main_count * 0.25:
            action = "DELETE_POCKET"
            to_delete.extend(comp)
        # Any other tiny loose accessory fragment.
        elif fc < max(60, int(main_count * 0.06)):
            action = "DELETE_SMALL"
            to_delete.extend(comp)
        else:
            action = "KEEP_OTHER"

        report_lines.append(
            f"  island[{idx}]: faces={fc:4d} center=({avg_x:+.3f},{avg_y:+.3f},{avg_z:+.3f}) "
            f"size=({width:.3f}x{height:.3f}) -> {action}"
        )

    if to_delete:
        bmesh.ops.delete(bm, geom=to_delete, context="FACES")

    # Fill any interior boundary holes left after deleting hood/drawstrings/pocket.
    # Leave intentional open loops (waist hem, wrist cuffs, and collar neck opening).
    remaining = [f for f in bm.faces if f.material_index == hoodie_idx]
    b_edges = list({e for f in remaining for e in f.edges if e.is_boundary})
    filled_holes = 0
    visited_e = set()
    for e in b_edges:
        if e in visited_e:
            continue
        loop = []
        stack = [e]
        visited_e.add(e)
        while stack:
            ce = stack.pop()
            loop.append(ce)
            for v in ce.verts:
                for ne in v.link_edges:
                    if ne.is_boundary and ne not in visited_e:
                        visited_e.add(ne)
                        stack.append(ne)
        pts = [v.co for ed in loop for v in ed.verts]
        xs = [p.x for p in pts]
        zs = [p.z for p in pts]
        span = max(max(xs) - min(xs), max(zs) - min(zs))
        avg_z = sum(zs) / len(zs)
        avg_abs_x = sum(abs(x) for x in xs) / len(xs)
        is_neck = avg_z > 1.43 and avg_abs_x < 0.13
        is_cuff = avg_abs_x > 0.24
        is_waist = avg_z < 0.93
        if not (is_neck or is_cuff or is_waist) and span < 0.26:
            res = bmesh.ops.holes_fill(bm, edges=loop, sides=0)
            for nf in res.get("faces", []):
                nf.material_index = hoodie_idx
                filled_holes += 1

    return collar_verts, report_lines, filled_holes


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0))) if edge1 != edge0 else 0.0
    return t * t * (3.0 - 2.0 * t)


def reshape_shirt_and_collar(bm, hoodie_idx, collar_verts):
    """Tailor hoodie torso/sleeves into tucked shirt and neck ring into collar."""
    shirt_verts = {v for f in bm.faces if f.material_index == hoodie_idx for v in f.verts}
    for v in shirt_verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        abs_x = abs(x)

        if v in collar_verts:
            # Shape the preserved ~194-face neck ring into a crisp folded shirt collar.
            t_up = smoothstep(1.44, 1.515, z)
            radial = Vector((x, y, 0.0))
            if radial.length > 1e-4:
                radial.normalize()
                # Subtle outward flare at the top folded edge, slightly sharper in front (-Y).
                front_boost = 1.0 + 0.35 * smoothstep(0.0, -0.08, y)
                flare = (0.008 + 0.005 * front_boost) * t_up
                v.co.x += radial.x * flare
                v.co.y += radial.y * flare
            v.co.z += 0.010 * t_up
            # Gentle front V-dip for an open button-up top collar feel.
            if y < -0.03 and abs_x < 0.045:
                dip = (1.0 - abs_x / 0.045) * smoothstep(-0.03, -0.08, y)
                v.co.z -= 0.012 * dip
            continue

        # 1) Flatten loose hoodie overhang and tuck bottom hem inside trousers.
        if abs_x < 0.20 and z < 1.03:
            t = 1.0 - smoothstep(0.86, 1.03, z)
            v.co.x *= 1.0 - 0.14 * t
            v.co.y *= 1.0 - 0.18 * t

        # 2) Slim bulky hoodie torso slightly (leave sleeves natural).
        if abs_x < 0.18 and 1.03 <= z <= 1.44:
            v.co.x *= 0.95
            if y > 0.05 and z > 1.25:
                v.co.y -= 0.024 * smoothstep(1.25, 1.48, z) * smoothstep(0.05, 0.16, y)

        # 3) Subtle front placket ridge along midline (no added primitives).
        if y < -0.02 and 0.96 <= z <= 1.45 and abs_x < 0.022:
            ridge = 1.0 - (abs_x / 0.022)
            v.co.y -= 0.0035 * ridge


def reshape_pants(bm, jeans_idx):
    """Tailor jeans vertices into black formal trousers with waistband/belt lip."""
    pants_verts = {v for f in bm.faces if f.material_index == jeans_idx for v in f.verts}
    for v in pants_verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        if 0.945 <= z <= 1.01:
            band = max(0.0, 1.0 - abs(z - 0.98) / 0.035)
            radial = Vector((x, y, 0.0))
            if radial.length > 1e-4:
                radial.normalize()
                v.co.x += radial.x * 0.005 * band
                v.co.y += radial.y * 0.005 * band

        if 0.11 <= z <= 0.42:
            t = 1.0 - smoothstep(0.11, 0.42, z)
            leg_center_x = 0.088 if x >= 0 else -0.088
            v.co.x = leg_center_x + (x - leg_center_x) * (1.0 - 0.08 * t)
            v.co.y *= 1.0 - 0.06 * t


def reshape_shoes(bm, shoes_idx):
    """Refine sneakers into sleeker black formal dress shoes, keeping soles at Z=0."""
    shoe_verts = {v for f in bm.faces if f.material_index == shoes_idx for v in f.verts}
    for v in shoe_verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        if z < 0.015:
            continue
        if z > 0.095:
            t = smoothstep(0.095, 0.155, z)
            v.co.z -= 0.018 * t
        if y < -0.06:
            t = smoothstep(-0.06, -0.20, y)
            foot_center_x = 0.09 if x >= 0 else -0.09
            v.co.x = foot_center_x + (x - foot_center_x) * (1.0 - 0.10 * t)
            v.co.y -= 0.012 * t
            v.co.z *= 1.0 - 0.10 * t


def uv_fingerprint(mesh, slot_indices):
    """Exact max/sum checksum of UV coordinates for untouched slots (skin/hair)."""
    uv_data = mesh.uv_layers.active.data
    total_u = 0.0
    total_v = 0.0
    count = 0
    for poly in mesh.polygons:
        if poly.material_index in slot_indices:
            for li in poly.loop_indices:
                u, v = uv_data[li].uv
                total_u += float(u)
                total_v += float(v)
                count += 1
    return (count, round(total_u, 8), round(total_v, 8))


def rebuild_outfit_uvs(hero, target_slot_names=("shirt", "pants", "shoes")):
    """Create non-overlapping per-slot UVs without touching skin/hair UVs.

    Removes any old unused UV maps, leaving exactly one clean active UV map.
    """
    mesh = hero.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")

    # Remove any old/unused UV maps except the active render UV map.
    keep_layer = mesh.uv_layers.active
    for layer in list(mesh.uv_layers):
        if layer != keep_layer:
            mesh.uv_layers.remove(layer)
    keep_layer.active_render = True
    keep_layer.name = "UVMap"

    skin_idx = get_slot_index(hero, "skin")
    hair_idx = get_slot_index(hero, "hair")
    protected = {i for i in (skin_idx, hair_idx) if i >= 0}
    fp_before = uv_fingerprint(mesh, protected)

    # Ensure Hero is the active, selected object in Object mode first.
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    hero.select_set(True)
    bpy.context.view_layer.objects.active = hero

    for slot_name in target_slot_names:
        s_idx = get_slot_index(hero, slot_name)
        if s_idx < 0:
            raise RuntimeError(f"Slot '{slot_name}' missing during UV unwrap.")

        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_mode(type="FACE")
        bpy.ops.mesh.select_all(action="DESELECT")
        bpy.ops.object.mode_set(mode="OBJECT")

        for poly in mesh.polygons:
            poly.select = (poly.material_index == s_idx)

        bpy.ops.object.mode_set(mode="EDIT")
        # Smart UV Project only affects selected faces; skin and hair stay untouched.
        bpy.ops.uv.smart_project(
            angle_limit=math.radians(66.0),
            island_margin=0.015,
            area_weight=0.0,
            correct_aspect=True,
            scale_to_bounds=True,
        )
        # Ensure tight non-overlapping packing inside [0, 1] x [0, 1].
        try:
            bpy.ops.uv.select_all(action="SELECT")
            bpy.ops.uv.pack_islands(margin=0.015, rotate=True)
        except Exception as exc:
            print(f"  [note] pack_islands skipped for {slot_name}: {exc}")
        bpy.ops.object.mode_set(mode="OBJECT")

    fp_after = uv_fingerprint(mesh, protected)
    if fp_before != fp_after:
        raise RuntimeError(f"Protected skin/hair UVs changed! before={fp_before} after={fp_after}")

    return len(mesh.uv_layers), fp_before


def count_triangles(bm):
    return sum(max(0, len(f.verts) - 2) for f in bm.faces)


def verify_weights(obj):
    if not obj.vertex_groups:
        raise RuntimeError("Hero has no vertex groups — rig weights missing!")
    return sum(
        1 for v in obj.data.vertices
        if not v.groups or sum(g.weight for g in v.groups) < 1e-4
    )


def main():
    args = parse_args()
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)

    src_path = bpy.data.filepath
    hero, rig = find_hero_and_rig()

    hoodie_idx = get_slot_index(hero, "hoodie")
    jeans_idx = get_slot_index(hero, "jeans")
    shoes_idx = get_slot_index(hero, "shoes")
    if min(hoodie_idx, jeans_idx, shoes_idx) < 0:
        raise RuntimeError(
            f"Expected hoodie/jeans/shoes slots, found: "
            f"{[s.material.name if s.material else None for s in hero.material_slots]}"
        )

    bm = bmesh.new()
    bm.from_mesh(hero.data)
    bm.faces.ensure_lookup_table()
    bm.verts.ensure_lookup_table()

    tri_before = count_triangles(bm)
    collar_verts, island_lines, filled_holes = classify_and_clean_hoodie(bm, hoodie_idx)
    reshape_shirt_and_collar(bm, hoodie_idx, collar_verts)
    reshape_pants(bm, jeans_idx)
    reshape_shoes(bm, shoes_idx)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    tri_after = count_triangles(bm)

    bm.to_mesh(hero.data)
    bm.free()
    hero.data.update()

    # Rename material slots: hoodie -> shirt, jeans -> pants.
    hero.material_slots[hoodie_idx].material.name = "shirt"
    hero.material_slots[jeans_idx].material.name = "pants"

    # Build fresh non-overlapping UVs for shirt, pants, shoes; keep skin/hair untouched.
    uv_count, protected_fp = rebuild_outfit_uvs(hero, ("shirt", "pants", "shoes"))

    zs = [v.co.z for v in hero.data.vertices]
    height = max(zs) - min(zs)
    unweighted = verify_weights(hero)
    bone_count = len(rig.data.bones)
    slot_names = [s.material.name if s.material else None for s in hero.material_slots]

    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.out))

    print("=== SUBAGENT 1 REPORT (OUTFIT MODELLER) ===")
    print(f"Source (untouched):  {src_path}")
    print(f"Saved:               {os.path.abspath(args.out)}")
    print("Hoodie islands:")
    for line in island_lines:
        print(line)
    print(f"Collar verts kept:   {len(collar_verts)}")
    print(f"Interior holes filled: {filled_holes}")
    print(f"Material slots:      {slot_names}")
    print(f"UV maps remaining:   {uv_count} (protected skin/hair UV checksum={protected_fp})")
    print(f"Triangles:           {tri_before} -> {tri_after} (limit: {MAX_TRIANGLES})")
    print(f"Height (Z span):     {height:.4f} m (min_z={min(zs):.4f}, max_z={max(zs):.4f})")
    print(f"Rig bone count:      {bone_count} (expected {EXPECTED_BONE_COUNT})")
    print(f"Unweighted verts:    {unweighted}")
    if tri_after >= MAX_TRIANGLES:
        raise RuntimeError(f"Triangle budget exceeded: {tri_after} >= {MAX_TRIANGLES}")
    if bone_count != EXPECTED_BONE_COUNT:
        raise RuntimeError(f"Bone count changed: {bone_count} != {EXPECTED_BONE_COUNT}")
    print("SUBAGENT 1 CHECK: OK")


if __name__ == "__main__":
    main()
