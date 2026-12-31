# Zombie Campus — 3D Map, Interiors & *Zero Bell* Cutscenes

Restructured to match the exact folder layout of [`Irfan-1512/zombie-campus`](https://github.com/Irfan-1512/zombie-campus) (**no bundler, no `src/`, no `package.json`**).

> Both index.html and game3d.html launch the same 3D campus. This archive does not include a separate 2D Leaflet map. Serve it over HTTP (for example with VS Code Live Server), not by opening the HTML file directly.
## Folder Structure
```text
zombie-campus/
├── README.md
├── game3d.html                    # 3D campus entry point
├── css/
│   └── style3d.css                # HUD, minimap, cutscene letterbox & drawer
└── js/
    ├── config.js                  # 520m × 440m campus layout, buildings, roads, colliders
    ├── main3d.js                  # Bootstraps all 5-agent 3D modules & render loop
    ├── game/
    │   ├── player.js              # Walk/Fly controller calibrated for 1.8m lead (1.68m eye height)
    │   ├── story.js               # 6-scene "Zero Bell" cutscene director
    │   └── zombies.js             # Barricades, triage tents, helipad, 7 horde zones, 9 loot points
    ├── render/
    │   ├── campus.js              # Exterior campus buildings, gate arches, pool, bridge
    │   ├── props.js               # Trees, vehicles, benches, street lamps, sports props
    │   ├── world3d.js             # Procedural PBR textures, sky shader, fog & atmosphere
    │   └── interiors/
    │       ├── floors.js          # 6 multi-floor shells, staircases & X-Ray Floor Cutaway
    │       ├── rooms.js           # Corridors, room partitions, doorways, plaques & barricades
    │       ├── roomFurniture.js   # Batched InstancedMesh furniture (classroom/faculty/HOD/lab/dorm)
    │       └── adminBlock.js      # Hero 3-floor Administrative Block & Clock Tower + Roof Extract
    └── ui/
        └── hud.js                 # Top bar, F0–F3 cutaway, lighting presets, minimap & JSON export
```

## Quick Start (VS Code)
1. Unzip and copy the folders into your `zombie-campus` repo (or open directly in VS Code).
2. Run **Live Server** (or `python -m http.server 8000` in PowerShell).
3. Open `game3d.html`.
4. Uses Three.js `r128` global script inside `game3d.html` (no build step needed).

## Key Specs
- **Scale:** 520 m × 440 m campus, 23 buildings, 7 enterable multi-floor blocks, 24 walkable floors, 152 rooms.
- **Lead Character:** 1.8 m height · 1.68 m eye level · 0.45 m collider radius · 6.5 m/s walk · 12.0 m/s sprint.
- **Cutscenes:** Click **▶ Cutscenes** to play the full 6-scene *Zero Bell* campaign or jump to any act (`Space` pause, `←`/`→` prev/next, `Esc` skip).
