# Zombie Campus

## Project Structure

```text
zombie-campus/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── main.js          # starts the game and runs the loop
│   ├── config.js        # campus location, speeds, lives
│   ├── game/            # rules only, no drawing (shared by 2D and 3D)
│   │   ├── state.js
│   │   ├── player.js
│   │   ├── zombies.js
│   │   └── crates.js
│   ├── render/
│   │   ├── map2d.js     # Leaflet (phase 1)
│   │   └── map3d.js     # phase 2, create it later
│   └── ui/
│       └── hud.js       # timer, lives, start and game-over panel
├── assets/
│   ├── sounds/
│   └── models/          # 3D zombie and survivor (phase 2)
└── README.md
```
