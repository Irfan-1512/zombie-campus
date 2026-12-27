import { CONFIG } from './config.js';
import { state } from './game/state.js';
import { movePlayer, heal, clamp } from './game/player.js';
import { spawn, moveZombies } from './game/zombies.js';
import { near } from './game/crates.js';
import { mission, updateStory } from './game/story.js';
import { createMap } from './render/map2d.js';
import { updateHud, onStart, onHeal, gameOver, showError } from './ui/hud.js';

if (!window.L) {
  showError('The map failed to load. Check your internet and reload.');
} else {
  let running = false, last = 0;
  const view = createMap(pos => { if (running) state.target = clamp(pos); });

  function loop(now) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
    last = now;
    state.time += dt;
    state.safe -= dt;
    state.frozen -= dt;
    if (state.time > state.wave) { state.wave += CONFIG.waveEvery; spawn(2); }
    movePlayer(dt);
    moveZombies(dt);
    if (state.infected) state.hp -= (100 / CONFIG.infectionTime) * dt;
    const won = updateStory(dt);
    const lost = state.dead || state.hp <= 0;
    view.render(state);
    updateHud(state, mission());
    if (!won && !lost) return requestAnimationFrame(loop);
    running = false;
    gameOver(state, won && !lost);
  }

  onHeal(() => {
    if (running && heal()) state.kitPos = near(150);
  });

  onStart(() => {
    if (running) return;
    Object.assign(state, {
      player: CONFIG.home, target: CONFIG.home, zombies: [],
      time: 0, wave: CONFIG.waveEvery, safe: CONFIG.protectFor, frozen: 0,
      hp: 100, infected: false, dead: false, kit: false,
      chapter: 1, batteries: 0, busTime: 0,
    });
    state.crate = near(90);
    state.kitPos = near(150);
    state.goal = near(150);
    view.reset();
    spawn(5);
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
  });
}