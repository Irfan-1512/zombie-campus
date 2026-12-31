ZOMBIE CAMPUS — HERO CHARACTER PACK
===================================
NOTE: Blender is not available in the sandbox environment, so this zip contains
your original character files plus the Blender 5.0 automation scripts ready to
run locally. It does NOT include generated textures, hero_final.blend, or QA renders.

CONTENTS
--------
- hero.blend                 Original uploaded model (keep untouched as backup)
- hero.glb                   Original uploaded glTF 2.0 binary (12,320 tris, 24 bones, 5 anims)
- scripts/01_outfit_modeller.py   Subagent 1: collar-safe outfit reshape + non-overlapping UVs
- scripts/02_texture_painter.py   Subagent 2: 1024px 3D-position-driven stage 1/2/3 textures
- scripts/03_anim_and_export.py   Subagent 3: animation check, poke-through fix, GLB export
- scripts/04_qa_reviewer.py       Subagent 4: Hero-only QA checks (hides Ground) + 9 renders
- scripts/05_face_style.py        Optional: skin tone & subtle facial proportion tweak

RUN ORDER (Blender 5.0)
-----------------------
blender --background "hero.blend" --python scripts/01_outfit_modeller.py -- --out "work/hero_stage1.blend"
blender --background "work/hero_stage1.blend" --python scripts/02_texture_painter.py -- --tex-dir "textures" --out "work/hero_stage2.blend" --size 1024
blender --background "work/hero_stage2.blend" --python scripts/03_anim_and_export.py -- --blend-out "hero_final.blend" --glb-out "hero.glb"
blender --background "hero_final.blend" --python scripts/04_qa_reviewer.py -- --glb "hero.glb" --tex-dir "textures" --render-dir "qa_renders" --orig "hero.blend"

OPTIONAL FACE STYLE TWEAK (after step 3, before re-running step 4)
------------------------------------------------------------------
blender --background "hero_final.blend" --python scripts/05_face_style.py -- --out "hero_final.blend" --glb-out "hero.glb" --skin-tone "fair" --skin-lift 0.06 --nose-sharp 0.0025 --jaw-taper 0.003 --brow-define 0.002
