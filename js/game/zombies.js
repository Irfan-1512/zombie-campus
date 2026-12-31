/* ============================================================================
 * src/zombie/campusApocalypse.js
 * Agent 1: Zombie Apocalypse Campus Builder
 * Plain global THREE (r128), zero ES imports.
 * Exposes window.ZOMBIE_APOCALYPSE
 * ============================================================================ */
(function (global) {
  'use strict';

  var ZOMBIE_ZONES = [
    { id: 'south_gate_breach', name: 'South Gate Breach', x: 0, y: 0, z: 185, radius: 24, threat: 2, maxActive: 14, desc: 'Breached checkpoint with overturned barriers.' },
    { id: 'quad_horde', name: 'Central Quad Horde', x: 0, y: 0, z: -68, radius: 34, threat: 3, maxActive: 22, desc: 'Open courtyard encircled by academic blocks.' },
    { id: 'cafeteria_nest', name: 'Cafeteria Nest', x: -56, y: 0, z: 48, radius: 22, threat: 3, maxActive: 16, desc: 'Infested food court with narrow exits.' },
    { id: 'hostel_outbreak', name: 'Hostel Outbreak', x: -158, y: 0, z: -86, radius: 30, threat: 4, maxActive: 20, desc: 'Residential epicenter pouring from stairwells.' },
    { id: 'east_evac_lz', name: 'East Evac Helipad LZ', x: 148, y: 0, z: -28, radius: 34, threat: 4, maxActive: 22, isExtractZone: true, desc: 'Dedicated concrete evac helipad & triage camp north of the stadium.' },
    { id: 'lakefront_fog', name: 'Lakefront Fog', x: 153, y: 0, z: -90, radius: 34, threat: 3, maxActive: 15, desc: 'Low-visibility shoreline mist.' },
    { id: 'admin_block_rooftop', name: 'Admin Extract Roof', x: 0, y: 12.8, z: -120, radius: 22, threat: 5, maxActive: 12, isBossZone: true, isExtractZone: true, desc: 'Final rooftop boss & extraction flare zone.' }
  ];

  var LOOT_POINTS = [
    { id: 'loot_south_pistol', type: 'weapon', item: '9mm Tactical Pistol', x: -10, y: 0.7, z: 156, building: 'South Plaza' },
    { id: 'loot_south_med', type: 'medkit', item: 'Field Bandage Kit', x: -20, y: 0.7, z: 140, building: 'Medical Tent' },
    { id: 'loot_cafe_shotgun', type: 'weapon', item: 'Pump Shotgun', x: -54, y: 0.8, z: 48, building: 'Cafeteria' },
    { id: 'loot_cse_hod_key', type: 'keycard', item: 'Admin Master Keycard', x: -75, y: 9.2, z: -108, building: 'CSE HOD Office (F2)' },
    { id: 'loot_ece_ammo', type: 'ammo', item: '5.56mm Rifle Mag', x: 60, y: 4.8, z: -102, building: 'ECE Faculty Room (F1)' },
    { id: 'loot_hostel_smg', type: 'weapon', item: 'Compact SMG', x: -178, y: 0.8, z: -92, building: 'Boys Hostel A' },
    { id: 'loot_evac_rifle', type: 'weapon', item: 'M4 Carbine', x: 128, y: 0.7, z: -36, building: 'Evac Command Tent' },
    { id: 'loot_admin_vault', type: 'keycard', item: 'Roof Flare Override', x: -14, y: 9.2, z: -120, building: 'Admin Exam Vault (F2)' },
    { id: 'loot_admin_roof', type: 'medkit', item: 'Full Combat Medkit', x: 10, y: 13.5, z: -116, building: 'Admin Rooftop' }
  ];

  var APOCALYPSE_PRESETS = {
    overcast: { hour: 15.0, zenith: 0x3b444d, horizon: 0x7b858b, fog: 0x6c757b, fogDensity: 0.0022, sunColor: 0xd4dde3, sunInt: 0.85, hemiSky: 0x89949c, hemiGround: 0x35322e, hemiInt: 0.50, night: 0.45, starOpacity: 0.0 },
    bloodmoon: { hour: 23.0, zenith: 0x160509, horizon: 0x6e1c24, fog: 0x2f1218, fogDensity: 0.0025, sunColor: 0xff4d42, sunInt: 0.92, hemiSky: 0x7a222b, hemiGround: 0x1a1012, hemiInt: 0.36, night: 0.95, starOpacity: 0.55 },
    blackout: { hour: 2.0, zenith: 0x030508, horizon: 0x121922, fog: 0x0b1016, fogDensity: 0.0032, sunColor: 0x6b82a8, sunInt: 0.28, hemiSky: 0x202a38, hemiGround: 0x0a0b0d, hemiInt: 0.22, night: 1.0, starOpacity: 0.95 }
  };

  function makeRng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function applyInst(inst, i, dummy, x, y, z, rx, ry, rz, sx, sy, sz) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx || 0, ry || 0, rz || 0);
    dummy.scale.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }

  function buildApocalypseProps(scene, layout, mats) {
    var rng = makeRng(20261230);
    var group = new THREE.Group();
    group.name = 'ZombieApocalypseProps';
    var dummy = new THREE.Object3D();

    var matConcrete = (mats && mats.concrete) || new THREE.MeshStandardMaterial({ color: 0x7b7e7f, roughness: 0.92 });
    var matStripe = new THREE.MeshStandardMaterial({ color: 0xd98a1a, roughness: 0.65 });
    var matWood = (mats && mats.wood) || new THREE.MeshStandardMaterial({ color: 0x6b4c32, roughness: 0.88 });
    var matSandbag = new THREE.MeshStandardMaterial({ color: 0x9b8c6b, roughness: 0.96 });
    var matTentOlive = new THREE.MeshStandardMaterial({ color: 0x4b5842, roughness: 0.9, side: THREE.DoubleSide });
    var matTentMed = new THREE.MeshStandardMaterial({ color: 0xd8ddd9, roughness: 0.82, side: THREE.DoubleSide });
    var matRedCross = new THREE.MeshBasicMaterial({ color: 0xb82025 });
    var matSteelDark = new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.62, metalness: 0.68 });

    // A. Concrete Jersey Roadblocks
    var barriers = [
      [ -9, 187, 0.14 ], [ -4.5, 188, -0.08 ], [ 5.5, 187, 0.34 ], [ 10, 188, -0.18 ],
      [ -225, 104, 1.6 ], [ -225, 116, 1.45 ], [ 225, -5, 1.5 ], [ 225, 6, 1.62 ],
      [ -16, 158, 0.25 ], [ 16, 158, -0.2 ], [ -8, -104, 0.18 ], [ 8, -104, -0.22 ],
      [ -42, -70, 0.12 ], [ 42, -70, -0.15 ], [ 112, 48, 1.52 ], [ 112, 62, 1.6 ]
    ];
    var jb = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 0.95, 0.72), matConcrete, barriers.length);
    var js = new THREE.InstancedMesh(new THREE.BoxGeometry(0.65, 0.16, 0.76), matStripe, barriers.length);
    jb.castShadow = true; jb.receiveShadow = true;
    barriers.forEach(function (b, i) {
      applyInst(jb, i, dummy, b[0], 0.475, b[1], 0, b[2], 0, 1, 1, 1);
      applyInst(js, i, dummy, b[0], 0.85, b[1], 0, b[2], 0, 1, 1, 1);
    });
    group.add(jb, js);

    // B. Sandbag Bunkers
    var bags = [];
    function addSandbagWall(cx, cz, len, ry, rows) {
      var cnt = Math.max(2, Math.floor(len / 0.75));
      for (var r = 0; r < rows; r++) {
        for (var i = 0; i < cnt; i++) {
          var off = -len / 2 + i * 0.75 + (r % 2) * 0.35;
          bags.push([cx + Math.cos(ry) * off, 0.13 + r * 0.22, cz - Math.sin(ry) * off, ry]);
        }
      }
    }
    addSandbagWall(-16, 134, 8.2, 0.22, 3);
    addSandbagWall(16, 134, 7.6, -0.28, 3);
    addSandbagWall(132, -44, 8.5, 0.45, 3);
    addSandbagWall(132, -12, 8.5, -0.45, 3);
    addSandbagWall(166, -44, 8.0, -0.45, 3);
    addSandbagWall(166, -12, 8.0, 0.45, 3);

    var sbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.24, 0.42), matSandbag, bags.length);
    sbInst.castShadow = true; sbInst.receiveShadow = true;
    bags.forEach(function (b, i) { applyInst(sbInst, i, dummy, b[0], b[1], b[2], 0, b[3], 0, 1, 1, 1); });
    group.add(sbInst);

    // C. Quarantine / Medical Tents (South Plaza & Football Evac Field)
    function makeTent(x, z, ry, isMed, sc) {
      var t = new THREE.Group();
      var w = 6.2 * sc, d = 8.4 * sc, h = 2.6 * sc;
      var mat = isMed ? matTentMed : matTentOlive;
      var body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; t.add(body);
      var roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 1.8 * sc, 4), mat);
      roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, d / w); roof.position.y = h + 0.9 * sc;
      roof.castShadow = true; t.add(roof);
      var door = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.42, h * 0.8), new THREE.MeshBasicMaterial({ color: 0x0c0e10 }));
      door.position.set(0, h * 0.4, d / 2 + 0.04); t.add(door);
      if (isMed) {
        var c1 = new THREE.Mesh(new THREE.BoxGeometry(1.4 * sc, 0.36 * sc, 0.08), matRedCross);
        var c2 = new THREE.Mesh(new THREE.BoxGeometry(0.36 * sc, 1.4 * sc, 0.08), matRedCross);
        c1.position.set(0, h + 1.0 * sc, d * 0.3); c2.position.set(0, h + 1.0 * sc, d * 0.3);
        t.add(c1, c2);
      }
      t.position.set(x, 0, z); t.rotation.y = ry;
      group.add(t);
    }
    makeTent(-20, 140, 0.12, true, 1.0);
    makeTent(20, 144, -0.22, false, 1.05);
    makeTent(128, -36, 1.57, false, 1.15);
    makeTent(128, -20, 1.57, true, 1.2);
    makeTent(170, -34, -1.5, false, 1.1);

    // D. Raised Concrete Rescue Helipad Platform (elevated cleanly above football turf)
    var pad = new THREE.Group();
    pad.position.set(148, 0, -28);
    var pBase = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 12.9, 0.44, 36), matConcrete);
    pBase.position.y = 0.22; pBase.receiveShadow = true; pad.add(pBase);
    var pDeck = new THREE.Mesh(new THREE.CylinderGeometry(11.3, 11.3, 0.08, 36), new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.9 }));
    pDeck.position.y = 0.46; pDeck.receiveShadow = true; pad.add(pDeck);
    var pYellow = new THREE.MeshBasicMaterial({ color: 0xe3b12c });
    var pRing = new THREE.Mesh(new THREE.RingGeometry(8.6, 9.9, 36), pYellow);
    pRing.rotation.x = -Math.PI / 2; pRing.position.y = 0.51; pad.add(pRing);
    var hL = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 8.6), pYellow); hL.rotation.x = -Math.PI / 2; hL.position.set(-2.6, 0.515, 0);
    var hR = hL.clone(); hR.position.x = 2.6;
    var hM = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.4), pYellow); hM.rotation.x = -Math.PI / 2; hM.position.set(0, 0.515, 0);
    pad.add(hL, hR, hM);
    var strobes = [];
    for (var s = 0; s < 8; s++) {
      var a = (s / 8) * Math.PI * 2;
      var sm = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.28, 8), new THREE.MeshBasicMaterial({ color: s % 2 === 0 ? 0xffaa00 : 0xff2222 }));
      sm.position.set(Math.cos(a) * 11.4, 0.58, Math.sin(a) * 11.4);
      pad.add(sm); strobes.push(sm);
    }
    group.add(pad);

    // E. Burning Steel Barrels with Flickering Ember & Rising Spark Particles
    var fireCoords = [
      [-6, 178], [14, 152], [-18, -70], [20, -72], [-34, 48], [131, -28], [-146, -68], [0, -104]
    ];
    var fires = [];
    fireCoords.forEach(function (fc) {
      var fg = new THREE.Group();
      fg.position.set(fc[0], 0, fc[1]);
      var barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.95, 10), matSteelDark);
      barrel.position.y = 0.475; barrel.castShadow = true; fg.add(barrel);
      var emberMat = new THREE.MeshBasicMaterial({ color: 0xff6b1a });
      var ember = new THREE.Mesh(new THREE.CircleGeometry(0.32, 10), emberMat);
      ember.rotation.x = -Math.PI / 2; ember.position.y = 0.96; fg.add(ember);
      var sparkCount = 14, spPos = new Float32Array(sparkCount * 3);
      for (var k = 0; k < sparkCount; k++) { spPos[k * 3] = (rng() - 0.5) * 0.4; spPos[k * 3 + 1] = 1.0 + rng() * 2.2; spPos[k * 3 + 2] = (rng() - 0.5) * 0.4; }
      var spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
      var sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: 0xffa630, size: 0.24, transparent: true, opacity: 0.9 }));
      fg.add(sparks);
      group.add(fg);
      fires.push({ ember: ember, spGeo: spGeo, phase: rng() * 10 });
    });

    // F. Pulsing Loot Beacons (subtle vertical glow beams marking ammo/medkit/keycards)
    var lootBeacons = [];
    var lootColors = { weapon: 0x38bdf8, ammo: 0xfacc15, medkit: 0x22c55e, keycard: 0xf43f5e };
    LOOT_POINTS.forEach(function (lp) {
      var col = lootColors[lp.type] || 0xfbbf24;
      var crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.65), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.5 }));
      crate.position.set(lp.x, lp.y - 0.35, lp.z);
      group.add(crate);
      var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.26, depthWrite: false }));
      beam.position.set(lp.x, lp.y + 1.2, lp.z);
      group.add(beam);
      lootBeacons.push({ data: lp, crate: crate, beam: beam, phase: rng() * 6.28, collected: false });
    });

    scene.add(group);

    return {
      group: group,
      fires: fires,
      lootBeacons: lootBeacons,
      update: function (dt, elapsed) {
        fires.forEach(function (f) {
          f.ember.scale.setScalar(0.88 + Math.sin(elapsed * 14 + f.phase) * 0.14);
          var arr = f.spGeo.attributes.position.array;
          for (var i = 0; i < arr.length; i += 3) {
            arr[i + 1] += dt * (1.2 + (i % 5) * 0.18);
            if (arr[i + 1] > 3.6) arr[i + 1] = 1.0;
          }
          f.spGeo.attributes.position.needsUpdate = true;
        });
        lootBeacons.forEach(function (lb) {
          if (lb.collected) return;
          var pulse = 0.16 + Math.abs(Math.sin(elapsed * 2.2 + lb.phase)) * 0.24;
          lb.beam.material.opacity = pulse;
          lb.crate.rotation.y = elapsed * 0.45 + lb.phase;
        });
        strobes.forEach(function (st, idx) {
          st.visible = Math.floor(elapsed * 2.5 + idx) % 2 === 0;
        });
      }
    };
  }

  global.ZOMBIE_APOCALYPSE = {
    ZOMBIE_ZONES: ZOMBIE_ZONES,
    LOOT_POINTS: LOOT_POINTS,
    APOCALYPSE_PRESETS: APOCALYPSE_PRESETS,
    buildApocalypseProps: buildApocalypseProps
  };
})(window);
