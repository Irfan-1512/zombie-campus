"""Optional Face & Skin Tone Adjuster for Zombie Campus (Blender 5.0+).

Adjusts ONLY the 'skin' material slot (head/face region and skin texture) so
you can dial in a fairer complexion and subtly sharper European-style facial
proportions (brow, nose bridge, jaw/chin) without breaking the rig, weights,
hair, outfit UVs, or animations.

Run AFTER 03_anim_and_export.py (or on hero_final.blend), then re-run
04_qa_reviewer.py to inspect the front/side/back renders.

Example:
    blender --background "hero_final.blend" --python 05_face_style.py -- \
        --out "hero_final.blend" --glb-out "hero.glb" \
        --skin-tone "fair" --nose-sharp 0.003 --jaw-taper 0.004
"""

import argparse
import os
import sys

import bmesh
import bpy
import numpy as np


SKIN_TONES = {
    "fair": np.array([1.08, 1.02, 0.99], dtype=np.float32),
    "fair_cool": np.array([1.06, 1.03, 1.05], dtype=np.float32),
    "light_olive": np.array([1.02, 1.00, 0.94], dtype=np.float32),
    "unchanged": np.array([1.00, 1.00, 1.00], dtype=np.float32),
}


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--out", default="hero_final.blend")
    p.add_argument("--glb-out", default="hero.glb")
    p.add_argument("--skin-tone", choices=list(SKIN_TONES.keys()), default="fair")
    p.add_argument("--skin-lift", type=float, default=0.06, help="Additive brightness lift (0.0 to 0.18)")
    p.add_argument("--nose-sharp", type=float, default=0.0025, help="Meters forward on nose bridge")
    p.add_argument("--jaw-taper", type=float, default=0.003, help="Meters inward on lower jaw")
    p.add_argument("--brow-define", type=float, default=0.002, help="Meters forward on brow ridge")
    p.add_argument("--tex-out", default="textures/skin_custom.png")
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


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0))) if edge1 != edge0 else 0.0
    return t * t * (3.0 - 2.0 * t)


def adjust_face_geometry(hero, skin_idx, nose_sharp, jaw_taper, brow_define):
    """Subtle vertex-only edits in the face region of the 'skin' material slot."""
    bm = bmesh.new()
    bm.from_mesh(hero.data)
    bm.verts.ensure_lookup_table()

    skin_verts = {v for f in bm.faces if f.material_index == skin_idx for v in f.verts}
    edited = 0

    for v in skin_verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        # Head/face zone in Blender Z-up (character faces -Y).
        if z < 1.50 or z > 1.78 or y > 0.02:
            continue

        abs_x = abs(x)
        modified = False

        # Slightly higher/narrower nose bridge.
        if 1.60 <= z <= 1.69 and abs_x < 0.026 and y < -0.06:
            w = (1.0 - abs_x / 0.026) * smoothstep(1.60, 1.64, z) * (1.0 - smoothstep(1.66, 1.69, z))
            v.co.y -= nose_sharp * w
            v.co.x *= 1.0 - 0.08 * w
            modified = True

        # Mild brow ridge definition.
        if 1.66 <= z <= 1.71 and abs_x < 0.065 and y < -0.05:
            w = (1.0 - abs_x / 0.065) * (1.0 - abs(z - 1.685) / 0.025)
            w = max(0.0, w)
            v.co.y -= brow_define * w
            modified = True

        # Subtle lower-jaw taper & slight chin forward balance.
        if 1.52 <= z <= 1.60 and y < -0.01:
            t_low = 1.0 - smoothstep(1.52, 1.60, z)
            if abs_x > 0.025:
                sign = 1.0 if x >= 0 else -1.0
                v.co.x -= sign * jaw_taper * t_low * smoothstep(0.025, 0.075, abs_x)
                modified = True
            elif abs_x < 0.025 and y < -0.05:
                v.co.y -= (jaw_taper * 0.4) * t_low * (1.0 - abs_x / 0.025)
                modified = True

        if modified:
            edited += 1

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(hero.data)
    bm.free()
    hero.data.update()
    return edited


def adjust_skin_texture(mat, tone_name, lift, tex_out):
    """Shift existing skin Base Color image cleanly without touching UVs."""
    mat.use_nodes = True
    nt = mat.node_tree
    tex_node = next((n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image is not None), None)
    if tex_node is None:
        return "no_image_node_found"

    src_img = tex_node.image
    w, h = src_img.size[:]
    pixels = np.empty(w * h * 4, dtype=np.float32)
    src_img.pixels.foreach_get(pixels)
    rgba = pixels.reshape((h, w, 4))

    mult = SKIN_TONES[tone_name]
    rgb = rgba[..., :3]
    rgb = np.clip(rgb * mult + lift, 0.0, 1.0)
    rgba[..., :3] = rgb

    os.makedirs(os.path.dirname(os.path.abspath(tex_out)), exist_ok=True)
    new_img = bpy.data.images.new("skin_custom", width=w, height=h, alpha=False)
    new_img.pixels.foreach_set(rgba.ravel())
    new_img.filepath_raw = os.path.abspath(tex_out)
    new_img.file_format = "PNG"
    new_img.save()

    tex_node.image = new_img
    return os.path.abspath(tex_out)


def main():
    args = parse_args()
    hero, rig = find_hero_and_rig()
    skin_idx = get_slot_index(hero, "skin")
    if skin_idx < 0:
        raise RuntimeError("Material slot 'skin' not found.")

    edited_verts = adjust_face_geometry(
        hero, skin_idx, args.nose_sharp, args.jaw_taper, args.brow_define
    )
    tex_result = adjust_skin_texture(
        hero.material_slots[skin_idx].material, args.skin_tone, args.skin_lift, args.tex_out
    )

    bpy.ops.file.pack_all()
    out_blend = os.path.abspath(args.out)
    out_glb = os.path.abspath(args.glb_out)
    bpy.ops.wm.save_as_mainfile(filepath=out_blend)

    bpy.ops.object.select_all(action="DESELECT")
    hero.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(
        filepath=out_glb,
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

    print("=== FACE STYLE SCRIPT REPORT ===")
    print(f"Skin tone preset:   {args.skin_tone} (lift={args.skin_lift})")
    print(f"Face verts edited:  {edited_verts}")
    print(f"Skin texture saved: {tex_result}")
    print(f"Saved blend:        {out_blend}")
    print(f"Exported GLB:       {out_glb}")


if __name__ == "__main__":
    main()
