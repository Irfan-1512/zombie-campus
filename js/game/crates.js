import { CONFIG } from '../config.js';
import { state, distance, randomAround } from './state.js';
import { clamp } from './player.js';

export const near = radius => clamp(randomAround(state.player, radius));

export function checkItems() {
  if (distance(state.crate, state.player) < 12) {
    state.frozen = CONFIG.freezeFor;
    state.crate = near(90);
  }
  if (state.kitPos && distance(state.kitPos, state.player) < 12) {
    state.kit = true;
    state.kitPos = null;
  }
}