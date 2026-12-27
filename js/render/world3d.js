import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { buildCampus } from './campus.js';
import { makePerson } from './characters.js';

// top-view image pixels -> metres
const X = px => (px - 620) / 17.7;
const Z = py => (py - 477.5) / 19.4;
const UP = 3.2;  // floor-to-floor height
const ROOF = 4;  // 0 = ground, 1-3 = upper floors, 4 = rooftop

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b2233);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x556644, 2.2));
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
  const solids = [], rooms = [], groups = [], labels = [];
  const cube = new THREE.BoxGeometry(1, 1, 1), mats = {};
  let level = 0, base = 0, ox = 0, tag = '';

  const buckets = {};

  function rect(x0, y0, x1, y1, color, lo = 0, hi = 3, solid = true) {
    const b = {
      x: X((x0 + x1) / 2) + ox,
      z: Z((y0 + y1) / 2),
      w: (x1 - x0) / 17.7,
      d: (y1 - y0) / 19.4,
      y0: base + lo,
      y1: base + hi
    };

    (buckets[`${level}|${color}`] ??= []).push(b);
    if (solid) solids.push(b);
  }

  const wall = (x0, y0, x1, y1) =>
    rect(x0 - 2, y0 - 2, x1 + 2, y1 + 2, 0xd8c9a3);

  const rail = (x0, y0, x1, y1) =>
    rect(x0, y0, x1, y1, 0xbbbbbb, 0, 0.9);

  function doorWall(x0, y0, x1, y1, at, half = 12) {
    if (y0 === y1) {
      wall(x0, y0, at - half, y0);
      wall(at + half, y0, x1, y0);
    } else {
      wall(x0, y0, x0, at - half);
      wall(x0, at + half, x0, y1);
    }
  }

  const desk = (cx, cy, w = 17) =>
    rect(cx - w / 2, cy - 4, cx + w / 2, cy + 4, 0x8b5a2b, 0, 0.8);

  function label(text, px, py) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 48;

    const g = c.getContext('2d');
    g.font = 'bold 26px system-ui';
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.strokeStyle = '#000';
    g.lineWidth = 5;
    g.strokeText(text, 128, 33);
    g.fillText(text, 128, 33);

    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(c),
        depthTest: false
      })
    );

    s.position.set(X(px) + ox, base + 3.5, Z(py));
    s.scale.set(7, 1.3, 1);
    labels[level].add(s);
  }

  function room(name, type, x0, y0, x1, y1, side) {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;

    const sides = {
      n: [x0, y0, x1, y0],
      s: [x0, y1, x1, y1],
      w: [x0, y0, x0, y1],
      e: [x1, y0, x1, y1]
    };

    for (const [key, line] of Object.entries(sides))
      key === side
        ? doorWall(...line, key === 'n' || key === 's' ? cx : cy)
        : wall(...line);

    rooms.push({
      name: tag + name,
      x: X(cx) + ox,
      y: base,
      z: Z(cy),
      w: (x1 - x0) / 17.7,
      d: (y1 - y0) / 19.4
    });

    label(tag + name, cx, cy);

    if (type === 'class' || type === 'lab')
      for (const y of [y0 + 35, y0 + 65, y1 - 65, y1 - 35])
        for (const dx of [-37, 0, 37]) {
          desk(cx + dx, y);

          if (type === 'lab')
            rect(
              cx + dx - 4, y - 1,
              cx + dx + 4, y + 1,
              0x111111, 0.8, 1.3, false
            );
        }

    if (type === 'library')
      for (const dx of [-35, 0, 35])
        rect(
          cx + dx - 4, y0 + 40,
          cx + dx + 4, y1 - 30,
          0x6b3f1d, 0, 2
        );

    if (type === 'medium')
      for (let x = x0 + 35; x < x1 - 30; x += 40)
        desk(x, cy);

    if (type === 'hod')
      desk(x0 + 35, cy, 24);

    if (type === 'faculty') {
      desk(x1 - 70, cy, 24);
      desk(x1 - 35, cy, 24);
    }

    if (type === 'washroom') {
      rect(cx - 1, y0, cx + 1, y0 + 45, 0x9ecbd6, 0, 2.2);
      rect(x0, y0 + 45, x0 + 15, y0 + 48, 0x9ecbd6, 0, 2.2);
    }
  }

  // One floor; south = null means open terrace
  function floor(north, south) {
    room('Washroom', 'washroom', 35, 90, 115, 290, 's');

    north.forEach((n, i) =>
      room(
        n,
        n.includes('Lab') ? 'lab' : 'class',
        115 + i * 144.3, 90,
        115 + (i + 1) * 144.3, 290,
        's'
      )
    );

    room('Washroom', 'washroom', 1125, 90, 1205, 290, 's');
    room('Medium Classroom L', 'medium', 232, 345, 437, 445, 'e');
    room('HOD Office', 'hod', 232, 445, 437, 535, 'e');
    room('Medium Classroom R', 'medium', 803, 345, 1010, 445, 'w');
    room('Faculty Room', 'faculty', 803, 445, 1010, 535, 'w');

    south && [
      [35, 174], [174, 312], [312, 451], [451, 590],
      [700, 826], [826, 952], [952, 1078], [1078, 1205]
    ].forEach(([a, b], i) =>
      room(
        south[i],
        south[i] === 'Library' ? 'library' : 'class',
        a, 690, b, 865, 'n'
      )
    );

    for (const x of [35, 1205])
      wall(x, 290, x, 345);

    for (const y of [345, 625]) {
      wall(35, y, 232, y);
      wall(1010, y, 1205, y);
    }

    wall(232, 535, 232, 625);
    wall(1010, 535, 1010, 625);
    wall(232, 625, 437, 625);
    wall(803, 625, 1010, 625);

    label('Stairs', 310, 600);
    label('Stairs', 930, 600);

    rect(260, 290, 270, 345, 0xaa7733, 0, 0.9);
    rect(980, 290, 985, 345, 0xdd3333, 1.2, 1.6);
  }

  for ([ox, tag] of [[0, ''], [78, 'B: ']]) {
    for (level = 0; level <= ROOF; level++) {
      base = level * UP;

      if (!groups[level]) {
        groups[level] = new THREE.Group();
        labels[level] = new THREE.Group();
        scene.add(groups[level], labels[level]);
      }

      if (level === 0) {
        for (const [a, b, c, d] of [
          [35, 90, 1205, 345],
          [232, 345, 485, 625],
          [755, 345, 1010, 625],
          [35, 625, 1205, 865]
        ])
          rect(a, b, c, d, 0x9aa7b5, 0, 0.02, false);

        floor(
          [
            'Computer Lab', 'Classroom 2', 'Classroom 3',
            'Classroom 1', 'Classroom 4', 'Classroom 5',
            'Physics Lab'
          ],
          [
            'Classroom 15', 'Classroom 7', 'Classroom 8',
            'Classroom 9', 'Classroom 10', 'Classroom 11',
            'Classroom 12', 'Library'
          ]
        );

        for (const x of [35, 1205])
          doorWall(x, 625, x, 690, 657, 18);

        doorWall(590, 865, 700, 865, 645, 22);

        for (const x of [590, 690])
          rect(x, 892, x + 10, 902, 0x888888);

        label('Main Entrance', 645, 780);

        rect(1060, 545, 1200, 605, 0xb9b09a);
        rect(485, 345, 755, 625, 0x4c8c3f, 0, 0.03, false);
        rect(610, 500, 620, 510, 0x6b3f1d, 0, 2.5);
        rect(590, 480, 640, 530, 0x2f7d32, 2.5, 4, false);

      } else {
        // Slabs, with holes above the stairs
        for (const [a, b, c, d] of [
          [35, 90, 1205, 345],
          [35, 625, 1205, 865],
          [232, 345, 437, 535],
          [803, 345, 1010, 535],
          [437, 345, 485, 625],
          [755, 345, 803, 625],
          [261, 535, 437, 578],
          [803, 535, 981, 578],
          [232, 535, 261, 625],
          [981, 535, 1010, 625]
        ])
          rect(a, b, c, d, 0x8796a8, -0.2, 0);

        const n = level;

        floor(
          [
            `Lab ${n}01`,
            ...[1, 2, 3, 4, 5].map(i => `Classroom ${n}0${i + 1}`),
            `Lab ${n}07`
          ],
          level === ROOF
            ? null
            : [8, 9, 10, 11, 12, 13, 14]
                .map(i => `Classroom ${n}${String(i).padStart(2, '0')}`)
                .concat('Library')
        );

        if (level === ROOF) {
          for (const x of [35, 1201])
            rail(x, 625, x + 4, 865);

          rail(35, 861, 1205, 865);
          rail(437, 578, 440, 625);
          rail(800, 578, 803, 625);

          label('Open Terrace', 620, 760);

        } else {
          for (const x of [35, 1205])
            wall(x, 625, x, 690);

          wall(590, 865, 700, 865);
        }

        for (const y of [345, 621])
          rail(485, y, 755, y + 4);

        for (const x of [485, 751])
          rail(x, 345, x + 4, 625);

        rail(261, 576, 437, 579);
        rail(803, 576, 981, 579);
      }

      // Stairs going up to the next floor
      if (level < ROOF)
        for (let i = 0; i < 8; i++) {
          const top = 0.4 * (i + 1);
          const low = level ? top - 0.2 : 0;

          rect(
            437 - 22 * (i + 1), 580,
            437 - 22 * i, 623,
            0x777777, low, top
          );

          rect(
            803 + 22 * i, 580,
            803 + 22 * (i + 1), 623,
            0x777777, low, top
          );
        }
    }
  }

  level = 0;
  base = 0;
  ox = 0;

  rect(1205, 625, 1427, 690, 0x8a8a8a, 0, 0.03, false); // path to Block B

  buildCampus({
    rect,
    label,
    rooms,
    UP,
    setLevel: l => {
      level = l;
      base = l * UP;
    }
  });

  const m = new THREE.Matrix4();

  for (const [key, list] of Object.entries(buckets)) {
    const [lv, color] = key.split('|');

    mats[color] ??= new THREE.MeshLambertMaterial({
      color: Number(color)
    });

    const mesh = new THREE.InstancedMesh(
      cube,
      mats[color],
      list.length
    );

    list.forEach((b, i) =>
      mesh.setMatrixAt(
        i,
        m.makeScale(b.w, b.y1 - b.y0, b.d)
          .setPosition(b.x, (b.y0 + b.y1) / 2, b.z)
      )
    );

    groups[lv].add(mesh);
  }

  const hero = makePerson('hero');
  scene.add(hero);
  const bodies = new Map(); // zombie -> its model
  let lastTime = performance.now();

  // moves a model, turns it the way it is going and swings its limbs
  function place(model, x, y, z, dt) {
    const dx = x - model.position.x, dz = z - model.position.z;
    const moved = Math.hypot(dx, dz) > 0.005;
    if (moved) model.rotation.y = Math.atan2(dx, dz);
    model.position.set(x, y, z);
    model.userData.animate(moved, dt);
  }

  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }

  addEventListener('resize', resize);
  resize();

  return {
    solids,
    rooms,

    render(p, height, zombies = []) {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const here = Math.min(
        ROOF,
        Math.floor((p.y + 1.6) / UP)
      );

      groups.forEach((g, i) => {
        g.visible = i <= here;
        labels[i].visible = i === here;
      });

      hero.scale.y = height / 1.8;
      place(hero, p.x, p.y, p.z, dt);
      for (const zombie of zombies) {
        if (!bodies.has(zombie)) {
          bodies.set(zombie, makePerson(zombie.type));
          scene.add(bodies.get(zombie));
        }
        place(bodies.get(zombie), zombie.x, 0, zombie.z, dt);
      }
      camera.position.set(p.x, p.y + 10, p.z + 7);
      camera.lookAt(p.x, p.y, p.z);

      renderer.render(scene, camera);
    }
  };
}