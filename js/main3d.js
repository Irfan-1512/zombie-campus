import { createWorld } from './render/world3d.js';
import { readInput, input, view, top } from './ui/controls.js';
import { createMiniMap } from './ui/minimap.js';
import { spawnZombies, moveZombies } from './game/chase3d.js';

const $ = id => document.getElementById(id);
const p = { x: 0, y: 0, z: 29.5, vy: 0 };
let world, map, zombies = [], stamina = 100, low = false, last = performance.now();

const under = (b, x, z) => Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4;
const blocked = (x, y, z, h) =>
  world.solids.some(b => under(b, x, z) && b.y1 > y + 0.45 && b.y0 < y + h);

function loop(now) {
  const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
  last = now;
  const i = readInput();
  if (top.on) { // pan the camera; the player and zombies stay still
    top.x += i.x * top.height * dt;
    top.z += i.z * top.height * dt;
    input.jump = false;
    world.render(p, low ? 1 : 1.8, zombies, view, top);
    return requestAnimationFrame(loop);
  }
  low = i.crouch || (low && blocked(p.x, p.y, p.z, 1.8));
  const h = low ? 1 : 1.8;

  const len = Math.max(1, Math.hypot(i.x, i.z));
  const sprinting = i.sprint && !low && stamina > 0 && (i.x || i.z);
  stamina = Math.max(0, Math.min(100, stamina + (sprinting ? -25 : 15) * dt));
  const speed = low ? 2.5 : sprinting ? 9 : 5;
  // W walks the way the camera is looking
  const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw);
  const step = speed * dt / len;
  const nx = p.x + (i.x * cos + i.z * sin) * step;
  const nz = p.z + (i.z * cos - i.x * sin) * step;
  if (!blocked(nx, p.y, p.z, h)) p.x = nx;
  if (!blocked(p.x, p.y, nz, h)) p.z = nz;

  let floor = 0;
  for (const b of world.solids)
    if (b.y1 <= p.y + 0.45 && b.y1 > floor && under(b, p.x, p.z)) floor = b.y1;
  if (input.jump && p.y <= floor + 0.01 && !low) p.vy = 6;
  input.jump = false;
  p.vy -= 15 * dt;
  const ny = p.y + p.vy * dt;
  if (ny <= floor) { p.y = floor; p.vy = 0; }
  else if (p.vy > 0 && blocked(p.x, ny, p.z, h)) p.vy = 0;
  else p.y = ny;
  p.air = p.vy > 1 || p.y - floor > 0.5; // small drops on stairs are not jumps

  const room = world.rooms.find(r =>
    Math.abs(p.y - r.y) < 1.6 && Math.abs(p.x - r.x) < r.w / 2 && Math.abs(p.z - r.z) < r.d / 2);
  const name = room ? room.name : 'Campus grounds';
  if ($('place').textContent !== name) $('place').textContent = name;
  $('stamina').value = stamina;
  moveZombies(zombies, p, dt, blocked);
  world.render(p, h, zombies, view);
  map.draw(p);
  requestAnimationFrame(loop);
}

try {
  world = createWorld($('view'));
  map = createMiniMap(world.solids);
  zombies = spawnZombies(p, blocked);
  requestAnimationFrame(loop);
} catch (err) {
  console.error(err);
  $('place').textContent = 'Error: ' + err.message;
}