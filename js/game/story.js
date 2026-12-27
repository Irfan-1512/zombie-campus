import { CONFIG } from '../config.js';
import { state, distance, randomAround } from './state.js';
import { near, checkItems } from './crates.js';

export function mission() {
  if (state.chapter === 1) return `Chapter 1: find batteries 🔋 ${state.batteries}/3`;
  if (state.chapter === 2) return state.kit
    ? 'Chapter 2: take the kit to the safe house 🏠'
    : 'Chapter 2: find the first-aid kit 🩹';
  return `Chapter 3: reach the bus 🚌 ${Math.ceil(state.busTime)}s`;
}

// returns true when the player wins
export function updateStory(dt) {
  checkItems();
  const reached = state.goal && distance(state.goal, state.player) < 15;
  if (state.chapter === 1 && reached) {
    state.batteries++;
    state.goal = near(150);
    if (state.batteries === 3) { state.chapter = 2; state.goal = null; }
  } else if (state.chapter === 2) {
    if (state.kit && distance(CONFIG.home, state.player) < 15) {
      state.chapter = 3;
      state.busTime = CONFIG.busTime;
      state.goal = randomAround(CONFIG.home, 450);
    }
  } else if (state.chapter === 3) {
    state.busTime -= dt;
    if (reached) return true;
    if (state.busTime <= 0) state.dead = true;
  }
  return false;
}