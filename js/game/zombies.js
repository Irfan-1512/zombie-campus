import { CONFIG } from '../config.js';
import { state, step, distance, randomAround } from './state.js';
import { hurt } from './player.js';

export function spawn(count) {
  for (let i = 0; i < count && state.zombies.length < CONFIG.maxZombies; i++)
    state.zombies.push(randomAround(state.player, 150 + Math.random() * 100));
}
export function moveZombies(dt) {
  const { start, max } = CONFIG.zombieSpeed;
  const speed = state.frozen > 0 ? 0 : Math.min(start + state.time / 8, max);
  const protectedSpawn = state.time < CONFIG.protectFor;
  state.zombies = state.zombies.map(z => {
    const next = step(z, state.player, speed * dt);
    const d = distance(CONFIG.home, next);
    if (!protectedSpawn || d >= 40 || d === 0) return next;
    return CONFIG.home.map((h, i) => h + (next[i] - h) * 40 / d); // push out
  });
  if (state.zombies.some(z => distance(z, state.player) < 8)) hurt();
}