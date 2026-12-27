import { CONFIG } from '../config.js';
import { state, step, distance } from './state.js';

export const clamp = p =>
  distance(CONFIG.home, p) > CONFIG.areaRadius ? step(CONFIG.home, p, CONFIG.areaRadius) : p;

export function movePlayer(dt) {
  const slow = 0.4 + 0.6 * state.hp / 100; // less health, less speed
  state.player = step(state.player, state.target, CONFIG.playerSpeed * slow * dt);
}
export function hurt() {
  if (state.safe > 0) return;
  if (state.infected) { state.dead = true; return; }
  state.infected = true;
  state.safe = 3; // time to get away
  navigator.vibrate?.(200);
}
export function heal() {
  if (!state.kit || !state.infected) return false;
  state.kit = state.infected = false;
  state.hp = 100;
  return true;
}