// positions in metres from the centre of Block A (taken from the OSM blueprint)
export function buildCampus({ rect, label, rooms, setLevel, UP, road, ribbon }) {
  const px = x => 620 + x * 17.7, pz = z => 477.5 + z * 19.4;
  const area = (x0, z0, x1, z1, color, lo = 0, hi = 3, solid = true) =>
    rect(px(x0), pz(z0), px(x1), pz(z1), color, lo, hi, solid);
  const sign = (text, x, z) => label(text, px(x), pz(z));
  const FIT = { lib: [4, 12, 0.8, 8, 2], desks: [4, 4, 1.8, 0.9, 0.8], seats: [3, 3, 2, 0.8, 0.8], beds: [5, 4, 2, 2.5, 0.6] };

  // face: entrance side. u = along it, v = inward
  function building({ x0, z0, x1, z1, face, slots }) {
    const len = face === 's' ? x1 - x0 : z1 - z0, D = face === 's' ? z1 - z0 : x1 - x0;
    const pt = (u, v) => face === 'e' ? [x1 - v, z0 + u] : face === 'w' ? [x0 + v, z0 + u] : [x0 + u, z1 - v];
    const box = (u0, v0, u1, v1, color = 0xd8c9a3, lo = 0, hi = 3, solid = true) => {
      const [ax, az] = pt(u0, v0), [bx, bz] = pt(u1, v1);
      area(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), color, lo, hi, solid);
    };
    const wallU = (a, b, v) => box(a, v - 0.15, b, v + 0.15);
    const wallV = (u, a, b) => box(u - 0.15, a, u + 0.15, b);
    const doorU = (a, b, v) => { const m = (a + b) / 2; wallU(a, m - 1.2, v); wallU(m + 1.2, b, v); };
    const i0 = slots.findIndex(s => s.type === 'stair');
    const sa = slots.slice(0, i0).reduce((n, s) => n + s.w, 0), sb = sa + slots[i0].w;

    for (let L = 0; L < 3; L++) {
      setLevel(L);
      if (L === 0) box(0, 0, len, D, 0x9aa7b5, 0, 0.02, false);
      else // slab with a hole above the stairs
        for (const [a, b, c, d] of [[0, 0, sa, D], [sb, 0, len, D], [sa, 0, sb, 6], [sa + 3.5, 6, sb, 12.4], [sa, 12.4, sb, D]])
          if (c > a && d > b) box(a, b, c, d, 0x8796a8, -0.2, 0);
      wallU(0, len, D); wallV(0, 0, D); wallV(len, 0, D);
      let a = 0;
      for (const s of slots) {
        const b = a + s.w;
        L === 0 ? doorU(a, b, 0) : wallU(a, b, 0);
        if (a > 0) wallV(a, 6, D);
        if (s.type === 'stair') {
          if (L < 2)
            for (let i = 0; i < 8; i++) {
              const top = 0.4 * (i + 1);
              box(a + 0.15, 6 + 0.8 * i, a + 3.5, 6.8 + 0.8 * i, 0x777777, L ? top - 0.2 : 0, top);
            }
          if (L > 0) box(a + 3.4, 6, a + 3.6, 12.4, 0xbbbbbb, 0, 0.9);
          if (L === 2) box(a, 5.9, a + 3.5, 6.1, 0xbbbbbb, 0, 0.9);
          sign(s.name ?? 'Stairs', ...pt((a + b) / 2, 9));
        } else {
          doorU(a, b, 6);
          const [du, dv, w, d, h] = FIT[s.type];
          for (let u = a + 2; u + w <= b - 1.5; u += du)
            for (let v = 9; v + d <= D - 1.2; v += dv) box(u, v, u + w, v + d, 0x8b5a2b, 0, h);
          const [cx, cz] = pt((a + b) / 2, (6 + D) / 2), along = face === 's';
          rooms.push({ name: s.names[L], x: cx, y: L * UP, z: cz, w: along ? s.w : D - 6, d: along ? D - 6 : s.w });
          sign(s.names[L], cx, cz);
        }
        a = b;
      }
    }
    setLevel(0);
  }

  const stair = (w = 8, name) => ({ type: 'stair', w, name });
  const slot = (type, w, base) => ({ type, w, names: [base, `${base} 1F`, `${base} 2F`] });
  const put = (x0, z0, x1, z1, face, ...slots) => building({ x0, z0, x1, z1, face, slots });

  put(-31, 51, -7, 117, 'e', slot('desks', 23, 'Placement Cell'), stair(14, 'Admin Block'), slot('lib', 29, 'Library & Canteen'));
  put(97, 51, 112, 69, 'w', stair(), slot('beds', 10, 'Hostel 1'));
  put(97, 69, 112, 96, 'w', stair(), slot('seats', 19, 'Auditorium'));
  put(97, 96, 112, 110, 'w', stair(6), slot('beds', 8, 'Hostel 2'));
  put(131, 23, 162, 54, 'w', stair(), slot('beds', 11.5, 'Residence A'), slot('beds', 11.5, 'Residence B'));
  put(-23, -103, 17, -89, 's', stair(), slot('desks', 32, 'Mechanical Lab'));
  put(-10, -119, 16, -105, 's', stair(), slot('desks', 18, 'Workshop'));
  put(-25, -119, -11, -105, 's', stair(6), slot('desks', 8, 'Chemistry Lab'));
  put(-31, -137, 10, -122, 's', stair(), slot('desks', 33, 'Lab Shed 1'));
  put(-31, -153, -17, -138, 's', stair(6), slot('desks', 8, 'Lab Shed 2'));

  // outdoors
  area(-110, -190, 210, 200, 0x3a5f3a, -0.2, 0, false);
  area(-34, 119, -19, 148, 0xa89f91, 0, 4);
  sign('Generator Room', -26, 133);
  const along = (points, step, fn) => points.slice(1).forEach(([x, z], i) => {
    const [ax, az] = points[i], n = Math.ceil(Math.hypot(x - ax, z - az) / step);
    for (let k = 0; k <= n; k++) fn(ax + (x - ax) * k / n, az + (z - az) * k / n);
  });
  // outside road, then in through the Main Gate
  road([[-40, 162], [47, 155], [77, 160], [122, 166], [190, 172]]);
  road([[60, 157], [60, 116]]);
  // loop around the garden: the hostel side building stays outside it
  road([[-4, 116], [-3, 46], [-3, 27], [93, 27], [93, 116], [-4, 116]]);
  // between the blocks to the workshops
  road([[42, 27], [47, -42], [46, -86], [22, -100], [-26, -103]]);
  // Bus Gate to the parking
  road([[-3, 37], [-44, 37]]);
  // drives from each block's main gate
  road([[1.4, 22.6], [1.4, 27]]);
  road([[79.4, 22.6], [79.4, 27]]);

  const gates = [[60, 148], [-36, 37]];
  along([[-34, -165], [-8, -161], [188, 40], [175, 162], [59, 147], [37, 141], [32, 145], [-37, 153], [-34, -165]], 1,
    (x, z) => { if (!gates.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 6)) area(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 0xb9b09a, 0, 2.5); });
  sign('Main Gate', 60, 148); sign('Bus Gate', -36, 37); sign('Bus Parking', -62, 10);
  for (let x = -82; x <= -46; x += 7)
    for (const z of [-25, 0, 25]) area(x, z, x + 3, z + 10, 0xf2c200);
  // college garden (x 8..88, z 52..110)
  const flat = (x0, z0, x1, z1, color, h = 0.02) => area(x0, z0, x1, z1, color, 0, h, false);
  const dot = (x, z, r, color, h) => flat(x - r, z - r, x + r, z + r, color, h);
  const tree = (x, z, s = 1.5) => {
    area(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0x6b3f1d, 0, 2.5);
    area(x - s, z - s, x + s, z + s, s > 1.8 ? 0x1f4d22 : 0x2f7d32, 2.5, 3.2 + s, false);
  };
  const palm = (x, z) => {
    area(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 0x8a6a45, 0, 4);
    area(x - 1.6, z - 0.35, x + 1.6, z + 0.35, 0x4f9a3a, 4, 4.3, false);
    area(x - 0.35, z - 1.6, x + 0.35, z + 1.6, 0x4f9a3a, 4, 4.3, false);
  };
  flat(6, 50, 90, 112, 0x5cb338);
  // curved concrete paths
  const path = (from, to, at) => {
    const points = [];
    for (let t = from; t <= to; t += 2) points.push(at(t));
    ribbon(points, 2.4, 0xc9c9c4, 0.05);
  };
  path(8, 74, x => [x, 64 + 5 * Math.sin((x - 8) / 66 * 2 * Math.PI)]);
  path(52, 110, z => [22 + 7 * Math.sin((z - 52) / 58 * 2 * Math.PI), z]);
  path(52, 110, z => [63 - 6 * Math.sin((z - 52) / 58 * Math.PI), z]);
  // straight red-brown walkway, towards the west road and building
  flat(-1, 96, 74, 102, 0x9c4a36, 0.06);
  // circular ring of bushes with an open patch, gaps north and south
  for (let dz = -6; dz < 6; dz++) {
    const half = Math.sqrt(36 - (dz + 0.5) ** 2);
    flat(43 - half, 80 + dz, 43 + half, 81 + dz, 0x8fcf5a, 0.05);
  }
  for (let k = 0; k < 32; k++) {
    if ([7, 8, 9, 23, 24, 25].includes(k)) continue;
    const a = k / 32 * 2 * Math.PI, x = 43 + 9 * Math.cos(a), z = 80 + 9 * Math.sin(a);
    if (k % 4 === 0) tree(x, z, 1);
    else area(x - 0.8, z - 0.8, x + 0.8, z + 0.8, 0x2e6b2e, 0, 0.9);
  }
  // dense mature trees on the north and east edges
  for (let x = 10; x <= 86; x += 4.5) tree(x, 53, 2.2);
  for (let z = 58; z <= 108; z += 4.5) tree(87, z, 2.2);
  for (let x = 12; x <= 72; x += 12) { palm(x, 94); palm(x, 104); }
  for (const [x, z] of [[12, 76], [33, 70], [52, 72], [69, 80], [34, 90], [53, 91], [13, 88], [70, 58], [40, 108], [72, 108]])
    tree(x, z, 1.3);
  // cricket net strip, open at the south end
  flat(75, 58, 81, 93, 0x9a6b43, 0.07);
  for (const x of [75, 81]) {
    for (let z = 58; z <= 93; z += 5) area(x - 0.1, z - 0.1, x + 0.1, z + 0.1, 0x444444, 0, 2.5);
    area(x - 0.05, 58, x + 0.05, 93, 0x777777, 2.4, 2.5, false);
  }
  sign('College Garden', 43, 80);
  // basketball court to the south
  flat(6, 123, 36, 140, 0xc8713d, 0.03);
  for (const x of [6, 21, 35.7]) flat(x, 123, x + 0.3, 140, 0xffffff, 0.05);
  for (const z of [123, 139.7]) flat(6, z, 36, z + 0.3, 0xffffff, 0.05);
  for (const x of [7, 35]) {
    area(x - 0.2, 131.3, x + 0.2, 131.7, 0x555555, 0, 3.4);
    area(x - 0.15, 130.6, x + 0.15, 132.4, 0xffffff, 2.8, 3.9, false);
  }
  sign('Basketball Court', 21, 131);
  for (const x of [-109, 209]) area(x - 1, -190, x, 200, 0x555555);
  for (const z of [-189, 200]) area(-110, z - 1, 210, z, 0x555555);
}