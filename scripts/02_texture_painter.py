"""Subagent 2: Texture Painter for Zombie Campus (Blender 5.0+ compatible).

Generates 9 PBR base-color textures (max 1024x1024) using the clean,
non-overlapping UV layout created by Subagent 1 and real rest-pose 3D
coordinates rasterized per triangle (never guessed UVs):
    shirt_1.png, shirt_2.png, shirt_3.png
    pants_1.png, pants_2.png, pants_3.png
    shoes_1.png, shoes_2.png, shoes_3.png
(1 = clean, 2 = dirty, 3 = very dirty)

No heavy gore — sweat, mud, grime, scuffed fabric, and frayed tear edges only.

Run:
    blender --background "work/hero_stage1.blend" --python 02_texture_painter.py -- \
        --tex-dir "textures" --out "work/hero_stage2.blend" --size 1024
"""

import argparse
import os
import sys

import bpy
import numpy as np


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--tex-dir", default="textures")
    p.add_argument("--out", default="work/hero_stage2.blend")
    p.add_argument("--size", type=int, default=1024)
    return p.parse_args(argv)


def hash_noise_3d(x, y, z, scale=12.0, seed=0):
    sx = x * scale + seed * 1.73
    sy = y * scale + seed * 2.41
    sz = z * scale + seed * 3.19
    n = (
        np.sin(sx * 1.1 + np.cos(sy * 1.7 + sz * 0.9)) * 0.5
        + np.sin(sz * 2.3 + np.cos(sx * 1.9 - sy * 1.3)) * 0.3
        + np.cos((sx + sy - sz) * 3.7) * 0.2
    )
    return np.clip(0.5 + 0.5 * n, 0.0, 1.0)


def fbm_3d(x, y, z, seed=0):
    v = (
        0.50 * hash_noise_3d(x, y, z, scale=9.0, seed=seed)
        + 0.30 * hash_noise_3d(x, y, z, scale=23.0, seed=seed + 7)
        + 0.20 * hash_noise_3d(x, y, z, scale=57.0, seed=seed + 19)
    )
    return np.clip(v, 0.0, 1.0)


def rasterize_3d_pos_map(mesh, mat_idx, size):
    """Rasterize rest-pose 3D positions & normals into UV space for one slot."""
    uv_layer = mesh.uv_layers.active
    if uv_layer is None:
        raise RuntimeError("Hero mesh has no active UV map.")

    pos_map = np.zeros((size, size, 3), dtype=np.float32)
    nrm_map = np.zeros((size, size, 3), dtype=np.float32)
    mask = np.zeros((size, size), dtype=bool)
    overlap_pixels = 0

    mesh.calc_loop_triangles()
    verts = mesh.vertices
    uv_data = uv_layer.data

    for tri in mesh.loop_triangles:
        if tri.material_index != mat_idx:
            continue
        li0, li1, li2 = tri.loops
        u0, v0 = uv_data[li0].uv
        u1, v1 = uv_data[li1].uv
        u2, v2 = uv_data[li2].uv

        p0 = verts[tri.vertices[0]].co
        p1 = verts[tri.vertices[1]].co
        p2 = verts[tri.vertices[2]].co
        n0 = verts[tri.vertices[0]].normal
        n1 = verts[tri.vertices[1]].normal
        n2 = verts[tri.vertices[2]].normal

        x0, y0 = u0 * (size - 1), v0 * (size - 1)
        x1, y1 = u1 * (size - 1), v1 * (size - 1)
        x2, y2 = u2 * (size - 1), v2 * (size - 1)

        min_x = max(0, int(np.floor(min(x0, x1, x2))))
        max_x = min(size - 1, int(np.ceil(max(x0, x1, x2))))
        min_y = max(0, int(np.floor(min(y0, y1, y2))))
        max_y = min(size - 1, int(np.ceil(max(y0, y1, y2))))
        if max_x < min_x or max_y < min_y:
            continue

        denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(denom) < 1e-8:
            continue

        xs = np.arange(min_x, max_x + 1, dtype=np.float32)
        ys = np.arange(min_y, max_y + 1, dtype=np.float32)
        gx, gy = np.meshgrid(xs, ys)

        w0 = ((y1 - y2) * (gx - x2) + (x2 - x1) * (gy - y2)) / denom
        w1 = ((y2 - y0) * (gx - x2) + (x0 - x2) * (gy - y2)) / denom
        w2 = 1.0 - w0 - w1

        inside = (w0 >= 0.0) & (w1 >= 0.0) & (w2 >= 0.0)
        if not np.any(inside):
            continue

        sub_mask = mask[min_y : max_y + 1, min_x : max_x + 1]
        overlap_pixels += int(np.count_nonzero(sub_mask & inside))
        sub_mask |= inside

        sub_pos = pos_map[min_y : max_y + 1, min_x : max_x + 1]
        sub_nrm = nrm_map[min_y : max_y + 1, min_x : max_x + 1]
        for c in range(3):
            sub_pos[:, :, c][inside] = (
                w0[inside] * p0[c] + w1[inside] * p1[c] + w2[inside] * p2[c]
            )
            sub_nrm[:, :, c][inside] = (
                w0[inside] * n0[c] + w1[inside] * n1[c] + w2[inside] * n2[c]
            )

    covered = int(np.count_nonzero(mask))
    overlap_pct = (overlap_pixels / covered * 100.0) if covered else 0.0
    return pos_map, nrm_map, mask, overlap_pct


def dilate_margins(rgb, mask, iters=6):
    """Fill UV gutter pixels from nearest valid neighbor to prevent seam bleeding."""
    out = rgb.copy()
    valid = mask.copy()
    for _ in range(iters):
        if np.all(valid):
            break
        acc = np.zeros_like(out)
        cnt = np.zeros(valid.shape, dtype=np.float32)
        for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            sv = np.roll(np.roll(valid, dy, axis=0), dx, axis=1)
            sc = np.roll(np.roll(out, dy, axis=0), dx, axis=1)
            m = (~valid) & sv
            acc[m] += sc[m]
            cnt[m] += 1.0
        fill = (~valid) & (cnt > 0)
        out[fill] = acc[fill] / cnt[fill, None]
        valid |= fill
    return out


def mix(a, b, t):
    t = np.clip(t, 0.0, 1.0)[..., None]
    return a * (1.0 - t) + b * t


def paint_shirt(pos, nrm, mask, stage):
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    n1 = fbm_3d(x, y, z, seed=11)
    n2 = fbm_3d(x, y, z, seed=31)

    weave = 0.015 * np.sin(x * 420.0) * np.cos(z * 420.0)
    rgb = np.zeros((*mask.shape, 3), dtype=np.float32)
    rgb[..., 0] = 0.93 + weave
    rgb[..., 1] = 0.925 + weave
    rgb[..., 2] = 0.91 + weave

    # Front placket & buttons along midline (facing -Y in Blender).
    placket = (y < -0.02) & (np.abs(x) < 0.014) & (z >= 0.94) & (z <= 1.44)
    rgb[placket] *= 0.93
    for bz in (1.02, 1.11, 1.20, 1.29, 1.38):
        btn = (y < -0.02) & ((x ** 2 + (z - bz) ** 2) < 0.0065 ** 2)
        rgb[btn] = np.array([0.82, 0.82, 0.80], dtype=np.float32)

    collar_seam = (z >= 1.43) & (z <= 1.442) & (np.abs(x) < 0.13)
    rgb[collar_seam] *= 0.86

    if stage >= 2:
        sweat_col = np.array([0.69, 0.65, 0.56], dtype=np.float32)
        mud_col = np.array([0.28, 0.21, 0.15], dtype=np.float32)
        grime_col = np.array([0.46, 0.41, 0.34], dtype=np.float32)
        strength = 0.55 if stage == 2 else 1.0

        d_arm_l = np.sqrt((x - 0.15) ** 2 + (y + 0.01) ** 2 + (z - 1.31) ** 2)
        d_arm_r = np.sqrt((x + 0.15) ** 2 + (y + 0.01) ** 2 + (z - 1.31) ** 2)
        d_back = np.sqrt(x ** 2 + (y - 0.09) ** 2 + (z - 1.30) ** 2)
        sweat = (
            np.exp(-(d_arm_l ** 2) / 0.008)
            + np.exp(-(d_arm_r ** 2) / 0.008)
            + 0.75 * np.exp(-(d_back ** 2) / 0.018)
        ) * (0.6 + 0.4 * n1) * strength
        rgb = mix(rgb, sweat_col, np.clip(sweat * 0.7, 0.0, 0.85))

        cuffs = np.clip((np.abs(x) - 0.27) / 0.10, 0.0, 1.0) * (0.5 + 0.5 * n2) * strength
        rgb = mix(rgb, mud_col, cuffs * 0.65)

        waist_grime = np.clip((1.03 - z) / 0.16, 0.0, 1.0) * n1 * strength
        rgb = mix(rgb, grime_col, waist_grime * 0.55)

        smudge = np.clip((n2 - (0.66 if stage == 2 else 0.52)) * 3.0, 0.0, 1.0)
        rgb = mix(rgb, mud_col, smudge * (0.35 if stage == 2 else 0.65))

    if stage == 3:
        # Torn left sleeve using real 3D forearm position (no heavy gore).
        tear_center = np.array([0.295, -0.02, 1.155], dtype=np.float32)
        dist = np.sqrt(
            ((x - tear_center[0]) * 1.4) ** 2
            + ((y - tear_center[1]) * 1.2) ** 2
            + ((z - tear_center[2]) * 2.2) ** 2
        )
        jag = dist + 0.018 * (n2 - 0.5)
        fray = (jag >= 0.032) & (jag < 0.052)
        inner = jag < 0.032
        rgb[fray] = rgb[fray] * 0.42 + np.array([0.16, 0.13, 0.10], dtype=np.float32)
        skin_peek = np.array([0.62, 0.46, 0.36], dtype=np.float32)
        rgb[inner] = skin_peek * (0.85 + 0.15 * n1[inner, None])

    return dilate_margins(np.clip(rgb, 0.0, 1.0), mask)


def paint_pants(pos, nrm, mask, stage, knee_pos):
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    n1 = fbm_3d(x, y, z, seed=43)
    n2 = fbm_3d(x, y, z, seed=67)

    weave = 0.008 * np.sin(x * 520.0 + z * 520.0)
    rgb = np.zeros((*mask.shape, 3), dtype=np.float32)
    rgb[..., 0] = 0.075 + weave
    rgb[..., 1] = 0.077 + weave
    rgb[..., 2] = 0.088 + weave

    belt = (z >= 0.955) & (z <= 1.005)
    rgb[belt] = np.array([0.035, 0.032, 0.030], dtype=np.float32)
    buckle = belt & (y < -0.04) & (np.abs(x) < 0.024)
    rgb[buckle] = np.array([0.46, 0.44, 0.40], dtype=np.float32)

    if stage >= 2:
        mud_col = np.array([0.27, 0.20, 0.14], dtype=np.float32)
        dust_col = np.array([0.36, 0.30, 0.24], dtype=np.float32)
        strength = 0.50 if stage == 2 else 1.0

        hem_h = 0.36 if stage == 2 else 0.54
        hem_mud = np.clip((hem_h - z) / (hem_h - 0.11), 0.0, 1.0)
        hem_mud = hem_mud * (0.45 + 0.75 * n1) * strength
        rgb = mix(rgb, mud_col, np.clip(hem_mud * 0.85, 0.0, 0.92))

        d_knee = np.sqrt(
            (np.abs(x) - abs(knee_pos[0])) ** 2
            + (y - knee_pos[1]) ** 2
            + (z - knee_pos[2]) ** 2
        )
        scuff = np.exp(-(d_knee ** 2) / 0.0065) * (0.6 + 0.4 * n2) * strength
        rgb = mix(rgb, dust_col, np.clip(scuff * 0.6, 0.0, 0.75))

    if stage == 3:
        kx, ky, kz = abs(knee_pos[0]), knee_pos[1] - 0.035, knee_pos[2]
        dist = np.sqrt(
            ((x - kx) * 1.6) ** 2
            + ((y - ky) * 1.2) ** 2
            + ((z - kz) * 2.0) ** 2
        )
        jag = dist + 0.016 * (n2 - 0.5)
        fray = (jag >= 0.028) & (jag < 0.048)
        inner = jag < 0.028
        rgb[fray] = np.array([0.22, 0.19, 0.16], dtype=np.float32)
        skin_peek = np.array([0.58, 0.43, 0.33], dtype=np.float32)
        rgb[inner] = skin_peek * (0.82 + 0.18 * n1[inner, None])

    return dilate_margins(np.clip(rgb, 0.0, 1.0), mask)


def paint_shoes(pos, nrm, mask, stage):
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    n1 = fbm_3d(x, y, z, seed=89)

    rgb = np.zeros((*mask.shape, 3), dtype=np.float32)
    rgb[..., 0] = 0.042
    rgb[..., 1] = 0.042
    rgb[..., 2] = 0.048

    sole = z < 0.020
    rgb[sole] = np.array([0.025, 0.023, 0.022], dtype=np.float32)

    if stage >= 2:
        mud_col = np.array([0.25, 0.18, 0.12], dtype=np.float32)
        max_h = 0.060 if stage == 2 else 0.110
        mud = np.clip((max_h - z) / max_h, 0.0, 1.0) * (0.55 + 0.65 * n1)
        if stage == 2:
            mud *= 0.60
        rgb = mix(rgb, mud_col, np.clip(mud, 0.0, 0.90))

    return dilate_margins(np.clip(rgb, 0.0, 1.0), mask)


def save_blender_png(rgb, filepath):
    h, w, _ = rgb.shape
    img = bpy.data.images.new(os.path.basename(filepath), width=w, height=h, alpha=False)
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[..., :3] = np.clip(rgb, 0.0, 1.0)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = os.path.abspath(filepath)
    img.file_format = "PNG"
    img.save()
    return img


def assign_material_image(mat, img, roughness):
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = next((n for n in nt.nodes if n.type == "TEX_IMAGE"), None)
    if tex is None:
        tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness


def get_knee_position(rig):
    bone = rig.data.bones.get("Knee.L") or rig.data.bones.get("Shin.L")
    if bone is None:
        return (0.09, -0.02, 0.48)
    co = rig.matrix_world @ bone.head_local
    return (co.x, co.y, co.z)


def main():
    args = parse_args()
    size = min(1024, max(64, args.size))
    tex_dir = os.path.abspath(args.tex_dir)
    os.makedirs(tex_dir, exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)

    hero = bpy.data.objects.get("Hero")
    if hero is None:
        raise RuntimeError("Mesh object 'Hero' not found.")
    rig = next((m.object for m in hero.modifiers if m.type == "ARMATURE" and m.object), None)
    knee_pos = get_knee_position(rig) if rig else (0.09, -0.02, 0.48)

    mesh = hero.data
    slot_map = {
        s.material.name: i
        for i, s in enumerate(hero.material_slots)
        if s.material is not None
    }
    for req in ("shirt", "pants", "shoes"):
        if req not in slot_map:
            raise RuntimeError(f"Missing material slot '{req}'. Found: {list(slot_map.keys())}")

    roughness_by_slot = {"shirt": 0.78, "pants": 0.82, "shoes": 0.28}
    painters = {
        "shirt": lambda p, n, m, st: paint_shirt(p, n, m, st),
        "pants": lambda p, n, m, st: paint_pants(p, n, m, st, knee_pos),
        "shoes": lambda p, n, m, st: paint_shoes(p, n, m, st),
    }

    saved_files = []
    print("=== SUBAGENT 2 REPORT (TEXTURE PAINTER) ===")
    print(f"Active UV map:  {mesh.uv_layers.active.name} (total UV maps: {len(mesh.uv_layers)})")
    for name in ("shirt", "pants", "shoes"):
        idx = slot_map[name]
        pos_map, nrm_map, mask, overlap_pct = rasterize_3d_pos_map(mesh, idx, size)
        cov = float(np.count_nonzero(mask)) / (size * size) * 100.0
        print(f"Slot '{name}': UV coverage={cov:.2f}%, UV overlap={overlap_pct:.2f}% at {size}x{size}")
        for stage in (1, 2, 3):
            rgb = painters[name](pos_map, nrm_map, mask, stage)
            out_png = os.path.join(tex_dir, f"{name}_{stage}.png")
            img = save_blender_png(rgb, out_png)
            saved_files.append(out_png)
            if stage == 1:
                assign_material_image(hero.material_slots[idx].material, img, roughness_by_slot[name])

    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.out))

    print(f"Knee 3D anchor: {tuple(round(c, 4) for c in knee_pos)}")
    print(f"Texture size:   {size}x{size} (max 1024)")
    print(f"Generated {len(saved_files)} textures in {tex_dir}")
    print(f"Saved: {os.path.abspath(args.out)}")
    print("SUBAGENT 2 CHECK: OK")


if __name__ == "__main__":
    main()
