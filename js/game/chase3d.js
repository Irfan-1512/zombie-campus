const TYPES = { walker: { speed: 2, sight: 25 }, runner: { speed: 6, sight: 18 } };

export function spawnZombies(p, blocked, walkers = 6, runners = 2) {
  const list = [];
  for (let tries = 0; list.length < walkers + runners && tries < 500; tries++) {
    const a = Math.random() * Math.PI * 2, r = 15 + Math.random() * 25;
    const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
    if (!blocked(x, 0, z, 1.8))
      list.push({ type: list.length < walkers ? 'walker' : 'runner', x, z });
  }
  return list;
}

// ground floor only for now
export function moveZombies(list, p, dt, blocked) {
  for (const zombie of list) {
    const { speed, sight } = TYPES[zombie.type];
    const dx = p.x - zombie.x, dz = p.z - zombie.z, d = Math.hypot(dx, dz);
    if (p.y > 1.6 || d > sight || d < 0.9) continue;
    const nx = zombie.x + dx / d * speed * dt, nz = zombie.z + dz / d * speed * dt;
    if (!blocked(nx, 0, zombie.z, 1.8)) zombie.x = nx;
    if (!blocked(zombie.x, 0, nz, 1.8)) zombie.z = nz;
  }
}