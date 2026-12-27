import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const mats = {};
const mat = color => (mats[color] ??= new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));

// points [x, z] with every corner turned into a curve
function smooth(points, radius) {
  const v = points.map(([x, z]) => new THREE.Vector2(x, z));
  const out = [v[0]];
  for (let i = 1; i < v.length - 1; i++) {
    const cut = next => v[i].clone().lerp(next, Math.min(0.5, radius / v[i].distanceTo(next)));
    const curve = new THREE.QuadraticBezierCurve(cut(v[i - 1]), v[i], cut(v[i + 1]));
    out.push(...curve.getPoints(10));
  }
  out.push(v.at(-1));
  return out.filter((p, i) => !i || p.distanceTo(out[i - 1]) > 0.01);
}

function add(scene, geometry, color) {
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, mat(color));
  mesh.receiveShadow = true;
  scene.add(mesh);
}

export function ribbon(scene, points, width, color, y, caps = true, radius = 7) {
  const line = smooth(points, radius), pos = [], index = [];
  line.forEach((p, i) => {
    const dir = line[Math.min(i + 1, line.length - 1)].clone().sub(line[Math.max(i - 1, 0)]).normalize();
    const nx = -dir.y * width / 2, nz = dir.x * width / 2;
    pos.push(p.x - nx, y, p.y - nz, p.x + nx, y, p.y + nz);
    const a = i * 2;
    if (i) index.push(a - 2, a - 1, a, a - 1, a + 1, a);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  add(scene, g, color);
  if (caps) for (const p of [line[0], line.at(-1)]) // round ends so joins have no gaps
    add(scene, new THREE.CircleGeometry(width / 2, 20).rotateX(-Math.PI / 2).translate(p.x, y, p.y), color);
}

// kerb, asphalt and a dashed centre line
export function road(scene, points) {
  ribbon(scene, points, 5.2, 0xc9c6bd, 0.04);
  ribbon(scene, points, 4.4, 0x4a4d52, 0.07);
  const line = smooth(points, 7);
  let walked = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], len = a.distanceTo(b);
    for (let d = (5 - walked % 5) % 5; d + 2 <= len; d += 5) {
      const from = a.clone().lerp(b, d / len), to = a.clone().lerp(b, (d + 2) / len);
      ribbon(scene, [[from.x, from.y], [to.x, to.y]], 0.18, 0xf2f2f2, 0.09, false);
    }
    walked += len;
  }
}