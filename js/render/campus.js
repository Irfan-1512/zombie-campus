// positions in metres from the centre of Block A (taken from the OSM blueprint)
export function buildCampus({ rect, label, rooms, setLevel, UP }) {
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
  const road = points => along(points, 3, (x, z) => area(x - 2, z - 2, x + 2, z + 2, 0x666666, 0, 0.03, false));
  road([[-1, 159], [47, 155], [77, 160], [122, 166], [190, 172]]);
  road([[-1, 159], [-4, 116], [-3, 46], [-8, 32], [12, 22], [22, 44], [42, 44], [63, 44], [78, 24], [97, 26], [105, 47]]);
  road([[-4, 116], [37, 116], [96, 116], [115, 116], [114, 47], [93, 46]]);
  road([[42, 44], [47, -42], [46, -86], [22, -100], [-26, -103]]);

  const gates = [[60, 148], [-36, 37]];
  along([[-34, -165], [-8, -161], [188, 40], [175, 162], [59, 147], [37, 141], [32, 145], [-37, 153], [-34, -165]], 1,
    (x, z) => { if (!gates.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 6)) area(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 0xb9b09a, 0, 2.5); });
  sign('Main Gate', 60, 148); sign('Bus Gate', -36, 37); sign('Bus Parking', -62, 10);
  for (let x = -82; x <= -46; x += 7)
    for (const z of [-25, 0, 25]) area(x, z, x + 3, z + 10, 0xf2c200);
  for (let x = 6; x <= 86; x += 10)
    for (let z = 58; z <= 108; z += 10) {
      area(x, z, x + 0.6, z + 0.6, 0x6b3f1d, 0, 2.5);
      area(x - 1.2, z - 1.2, x + 1.8, z + 1.8, 0x2f7d32, 2.5, 4, false);
    }
  sign('Central Park', 45, 82);
  area(6, 123, 35, 140, 0xc2a36b, 0, 0.03, false); sign('Play Area', 20, 131);
  for (const x of [-109, 209]) area(x - 1, -190, x, 200, 0x555555);
  for (const z of [-189, 200]) area(-110, z - 1, 210, z, 0x555555);
}