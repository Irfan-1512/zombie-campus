/* ============================================================================
 * src/interiors/adminBlock.js
 * Agent 5: Hero Administrative Block & Clock Tower Specialist
 * World Pos: (0, -120), 44m x 22m, 3 walkable floors + Roof Extract Zone + Clock Tower
 * Exposes window.ADMIN_BLOCK
 * ============================================================================ */
(function (global) {
  'use strict';

  var FLOOR_H = 4.2, W = 44, D = 22, HW = 22, HD = 11, WALL_T = 0.42;

  var ROOM_DEFS = [
    { id: 'admin_f0_lobby', name: 'Grand Atrium & Lobby', floor: 0, x: 0, z: -120, y: 0.2 },
    { id: 'admin_f0_accounts', name: 'Accounts & Fee Counter', floor: 0, x: -15, z: -120, y: 0.2 },
    { id: 'admin_f0_admission', name: 'Admissions & Records', floor: 0, x: 15, z: -120, y: 0.2 },
    { id: 'admin_f1_principal', name: 'Principal / Director Suite', floor: 1, x: -15, z: -120, y: 4.4 },
    { id: 'admin_f1_boardroom', name: 'Conference Boardroom', floor: 1, x: 0, z: -126, y: 4.4 },
    { id: 'admin_f1_dean', name: 'Academic Dean Office', floor: 1, x: 15, z: -120, y: 4.4 },
    { id: 'admin_f2_exam', name: 'Examination Cell & Vault', floor: 2, x: -14, z: -120, y: 8.6 },
    { id: 'admin_f2_comms', name: 'Emergency Comms / Server', floor: 2, x: 0, z: -120, y: 8.6 },
    { id: 'admin_f2_archive', name: 'Central Records Archive', floor: 2, x: 14, z: -120, y: 8.6 },
    { id: 'admin_roof_extract', name: 'Clock Tower Extract Roof', floor: 3, x: 0, z: -114, y: 12.8 }
  ];

  function texMarbleCheck() {
    var c = document.createElement('canvas'); c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#24302f' : '#ebe4d5';
      ctx.fillRect(x * 64, y * 64, 64, 64);
    }
    var t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 4); return t;
  }

  function texSign(bg, title, sub, borderCol) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 160;
    var ctx = c.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = borderCol; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 500, 148);
    ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
    ctx.font = 'bold 34px Georgia, serif'; ctx.fillText(title, 256, 72);
    ctx.fillStyle = borderCol; ctx.font = 'bold 20px monospace'; ctx.fillText(sub, 256, 118);
    return new THREE.CanvasTexture(c);
  }

  function texClockFace() {
    var c = document.createElement('canvas'); c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fff9e6'; ctx.beginPath(); ctx.arc(128, 128, 122, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = '#1d2d50'; ctx.stroke();
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.lineWidth = i % 3 === 0 ? 7 : 4;
      ctx.beginPath(); ctx.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
      ctx.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110); ctx.stroke();
    }
    ctx.lineCap = 'round'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(84, 92); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(182, 86); ctx.stroke();
    return new THREE.CanvasTexture(c);
  }

  function box(p, w, h, d, x, y, z, mat, cast) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = !!cast; m.receiveShadow = true; p.add(m); return m;
  }

  function buildAdminBlock(mats) {
    var root = new THREE.Group();
    root.name = 'HeroAdminBlock';
    root.position.set(0, 0, -120);

    var mBrick = (mats && mats.brick) || new THREE.MeshStandardMaterial({ color: 0x8f3a2e, roughness: 0.85 });
    var mCream = (mats && mats.cream) || new THREE.MeshStandardMaterial({ color: 0xebe3d3, roughness: 0.82 });
    var mMarble = new THREE.MeshStandardMaterial({ map: texMarbleCheck(), roughness: 0.28 });
    var mMahog = new THREE.MeshStandardMaterial({ color: 0x4b2416, roughness: 0.35 });
    var mWalnut = new THREE.MeshStandardMaterial({ color: 0x563522, roughness: 0.42 });
    var mGold = (mats && mats.gold) || new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.28, metalness: 0.85 });
    var mSlate = (mats && mats.darkSlate) || new THREE.MeshStandardMaterial({ color: 0x2f3c46, roughness: 0.65 });
    var mSteel = new THREE.MeshStandardMaterial({ color: 0x525d68, roughness: 0.42, metalness: 0.72 });
    var mLeather = new THREE.MeshStandardMaterial({ color: 0x3b1f17, roughness: 0.52 });
    var mCarpet = new THREE.MeshStandardMaterial({ color: 0x5c1420, roughness: 0.92 });
    var mGlass = new THREE.MeshStandardMaterial({ color: 0x9bd2ea, transparent: true, opacity: 0.38, roughness: 0.1 });

    var floorGroups = [];
    for (var f = 0; f < 3; f++) {
      var fg = new THREE.Group();
      fg.userData.floorIndex = f;
      fg.position.y = f * FLOOR_H;
      // Floor slab (atrium cutout on Floor 1)
      if (f === 1) {
        box(fg, 13.5, 0.28, D, -HW + 6.75, -0.14, 0, mCream, false);
        box(fg, 13.5, 0.28, D, HW - 6.75, -0.14, 0, mCream, false);
        box(fg, 17.0, 0.28, 9.0, 0, -0.14, -6.5, mCream, false); // Boardroom deck
        box(fg, 17.0, 0.28, 2.8, 0, -0.14, 9.6, mCream, false);  // Balcony overlook
        // Overlook railing
        box(fg, 17.0, 0.1, 0.14, 0, 1.05, 8.3, mGold, false);
      } else {
        box(fg, W, 0.28, D, 0, -0.14, 0, f === 0 ? mMarble : mCream, false);
      }
      // Perimeter brick walls (+Z portico doorway open on Ground)
      box(fg, W, FLOOR_H - 0.28, WALL_T, 0, FLOOR_H / 2, -HD + WALL_T / 2, mBrick, true);
      box(fg, WALL_T, FLOOR_H - 0.28, D, -HW + WALL_T / 2, FLOOR_H / 2, 0, mBrick, true);
      box(fg, WALL_T, FLOOR_H - 0.28, D, HW - WALL_T / 2, FLOOR_H / 2, 0, mBrick, true);
      if (f === 0) {
        box(fg, 17, FLOOR_H - 0.28, WALL_T, -HW + 8.5, FLOOR_H / 2, HD - WALL_T / 2, mBrick, true);
        box(fg, 17, FLOOR_H - 0.28, WALL_T, HW - 8.5, FLOOR_H / 2, HD - WALL_T / 2, mBrick, true);
        box(fg, 10, 0.9, WALL_T, 0, FLOOR_H - 0.45, HD - WALL_T / 2, mCream, true);
        // Grand Portico Columns
        [-4.5, -1.8, 1.8, 4.5].forEach(function (px) {
          var col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, FLOOR_H * 2, 14), mCream);
          col.position.set(px, FLOOR_H, HD + 2.2); col.castShadow = true; fg.add(col);
        });
        box(fg, 14, 1.2, 3.8, 0, FLOOR_H * 2 + 0.4, HD + 1.4, mCream, true);
        var banner = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 1.4), new THREE.MeshBasicMaterial({ map: texSign('#e7dfd0', 'MAIN ADMINISTRATIVE BLOCK', 'EST. 1954 · SURVIVOR EXTRACT', '#8f7240') }));
        banner.position.set(0, FLOOR_H * 2 + 0.4, HD + 3.35); fg.add(banner);
      } else {
        box(fg, W, FLOOR_H - 0.28, WALL_T, 0, FLOOR_H / 2, HD - WALL_T / 2, mBrick, true);
      }
      root.add(fg);
      floorGroups.push(fg);
    }

    // ── FLOOR 0: Grand Lobby, Curved Reception, Twin Staircases, Accounts, Admissions ──
    var f0 = floorGroups[0];
    // the upper flights, so the Exam Vault and roof can be reached
    [floorGroups[1], floorGroups[2]].forEach(function (fg) {
      [-1, 1].forEach(function (side) {
        for (var s = 0; s < 14; s++) {
          box(fg, 2.8, 0.22, 0.72, side * 7.2, (FLOOR_H / 14) * (s + 1) - 0.11, 6.2 - s * 0.68, mCream, false);
        }
      });
    });
    // Twin symmetrical staircases rising left/right up to Floor 1
    [-1, 1].forEach(function (side) {
      for (var s = 0; s < 14; s++) {
        box(f0, 2.8, (FLOOR_H / 14) * (s + 1), 0.72, side * 7.2, (FLOOR_H / 28) * (s + 1), 6.2 - s * 0.68, mCream, true);
      }
    });
    // Reception Desk with brass trim
    var rec = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.15, 16, 1, false, Math.PI * 0.5, Math.PI), mMahog);
    rec.position.set(0, 0.575, 2.0); f0.add(rec);
    var recTrim = new THREE.Mesh(new THREE.CylinderGeometry(3.28, 3.28, 0.14, 16, 1, false, Math.PI * 0.5, Math.PI), mGold);
    recTrim.position.set(0, 1.16, 2.0); f0.add(recTrim);
    // West Wing: Accounts & Fee Counter (3 glass teller windows)
    box(f0, 0.24, 3.8, D - 1, -9.0, 1.9, 0, mCream, true);
    box(f0, 9.5, 1.05, 0.85, -15.2, 0.525, 2.8, mMahog, true);
    box(f0, 9.5, 1.2, 0.12, -15.2, 1.65, 2.8, mGlass, false);
    var feeSign = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 0.9), new THREE.MeshBasicMaterial({ map: texSign('#1e3a5f', 'ACCOUNTS & FEE COUNTER', 'WINDOW 1  |  WINDOW 2  |  WINDOW 3', '#d4a64a') }));
    feeSign.position.set(-15.2, 2.85, 2.95); f0.add(feeSign);
    box(f0, 1.6, 1.8, 1.2, -19.8, 0.9, -7.5, mSteel, true); // Safe
    // East Wing: Admissions & Records
    box(f0, 0.24, 3.8, D - 1, 9.0, 1.9, 0, mCream, true);
    for (var b = 0; b < 3; b++) box(f0, 3.6, 0.52, 0.65, 14.5, 0.26, 2.5 + b * 2.2, mLeather, true);
    for (var a = 0; a < 3; a++) box(f0, 5.2, 2.4, 0.65, 15.0, 1.2, -3.5 - a * 2.4, mSteel, true);

    // ── FLOOR 1: Principal Suite, Dean Office, 10-Seat Conference Boardroom ──
    var f1 = floorGroups[1];
    // Principal Suite (West Wing)
    box(f1, 0.24, 3.8, D - 1, -8.6, 1.9, 0, mCream, true);
    box(f1, 7.6, 0.05, 5.8, -15.2, 0.04, -1.5, mCarpet, false);
    box(f1, 3.2, 0.85, 1.2, -15.2, 0.425, -4.2, mMahog, true);
    box(f1, 0.85, 1.25, 0.75, -15.2, 0.625, -5.5, mLeather, true);
    box(f1, 2.6, 0.75, 0.95, -18.5, 0.375, 3.5, mLeather, true);
    // Grand Conference Boardroom (Center-North)
    box(f1, 7.8, 0.82, 2.8, 0, 0.41, -6.2, mWalnut, true);
    for (var c = -2; c <= 2; c++) {
      box(f1, 0.62, 0.95, 0.62, c * 1.45, 0.48, -4.2, mLeather, false);
      box(f1, 0.62, 0.95, 0.62, c * 1.45, 0.48, -8.2, mLeather, false);
    }
    var obScreen = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.6), new THREE.MeshBasicMaterial({ map: texSign('#0b1420', 'OUTBREAK CONTAINMENT PLAN', 'EVACUATE VIA CLOCK TOWER ROOF', '#ef4444') }));
    obScreen.position.set(0, 2.35, -HD + 0.55); f1.add(obScreen);
    // Academic Dean Office (East Wing)
    box(f1, 0.24, 3.8, D - 1, 8.6, 1.9, 0, mCream, true);
    box(f1, 2.8, 0.82, 1.1, 15.2, 0.41, -3.5, mWalnut, true);
    box(f1, 0.8, 1.15, 0.7, 15.2, 0.58, -4.6, mLeather, true);

    // ── FLOOR 2: Exam Cell & Vault, Emergency Comms/Server, Records Archive ──
    var f2 = floorGroups[2];
    // West: Exam Cell + Vault Safe
    box(f2, 0.24, 3.8, D - 1, -7.0, 1.9, 0, mCream, true);
    box(f2, 2.4, 2.4, 1.8, -18.5, 1.2, -6.5, mSteel, true); // Exam paper vault
    box(f2, 3.0, 0.82, 1.2, -13.5, 0.41, 1.5, mMahog, true);
    // Center: Emergency Comms / Server Room
    var leds = [];
    for (var sr = -2; sr <= 2; sr++) {
      box(f2, 1.0, 2.4, 1.0, sr * 2.1, 1.2, -6.8, mSlate, true);
      var led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: sr % 2 === 0 ? 0x22c55e : 0xef4444 }));
      led.position.set(sr * 2.1, 2.0, -6.28); f2.add(led); leds.push(led);
    }
    var monWall = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 2.2), new THREE.MeshBasicMaterial({ map: texSign('#060c14', 'CCTV & EMERGENCY COMMS', '121.5 MHz · EXTRACT FLARE ARMED', '#22c55e') }));
    monWall.position.set(0, 2.4, -HD + 0.55); f2.add(monWall);
    // East: Central Records Archive
    box(f2, 0.24, 3.8, D - 1, 7.0, 1.9, 0, mCream, true);
    for (var ar = 0; ar < 4; ar++) {
      box(f2, 9.5, 2.8, 0.72, 14.5, 1.4, -7.2 + ar * 3.8, mSteel, true);
    }

    // ── ROOF TERRACE & EXTRACT ZONE ──
    var roofGroup = new THREE.Group();
    roofGroup.userData.floorIndex = 'roof';
    roofGroup.position.y = 12.8;
    box(roofGroup, W + 1.0, 0.32, D + 1.0, 0, -0.16, 0, mSlate, true);
    box(roofGroup, W + 1.0, 1.1, 0.45, 0, 0.55, -HD - 0.2, mCream, true);
    box(roofGroup, W + 1.0, 1.1, 0.45, 0, 0.55, HD + 0.2, mCream, true);
    box(roofGroup, 0.45, 1.1, D + 1.0, -HW - 0.2, 0.55, 0, mCream, true);
    box(roofGroup, 0.45, 1.1, D + 1.0, HW + 0.2, 0.55, 0, mCream, true);
    // Pulsing extraction flare beacon pad
    var exRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.4, 32), new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide }));
    exRing.rotation.x = -Math.PI / 2; exRing.position.set(0, 0.08, 6.4); roofGroup.add(exRing);
    var flareBulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff2b2b }));
    flareBulb.position.set(0, 1.4, 6.4); roofGroup.add(flareBulb);
    var flareBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.55, 22, 12), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.22, depthWrite: false }));
    flareBeam.position.set(0, 11.2, 6.4); roofGroup.add(flareBeam);
    root.add(roofGroup);

    // ── ICONIC CLOCK TOWER (4 lit procedural faces + belfry + dome + gold spire) ──
    var clockTowerGroup = new THREE.Group();
    clockTowerGroup.userData.floorIndex = 'roof';
    clockTowerGroup.position.set(0, 12.8, -1.8);
    box(clockTowerGroup, 7.6, 10.5, 7.6, 0, 5.25, 0, mBrick, true);
    box(clockTowerGroup, 8.6, 0.7, 8.6, 0, 10.7, 0, mCream, true);
    box(clockTowerGroup, 7.2, 6.2, 7.2, 0, 14.1, 0, mCream, true);

    var cfTex = texClockFace();
    var cfMat = new THREE.MeshStandardMaterial({ map: cfTex, emissive: 0xffe6a8, emissiveMap: cfTex, emissiveIntensity: 0.65, roughness: 0.3 });
    var fGeo = new THREE.CircleGeometry(1.95, 24);
    [[0, 3.68, 0], [0, -3.68, Math.PI], [3.68, 0, Math.PI / 2], [-3.68, 0, -Math.PI / 2]].forEach(function (fd) {
      var m = new THREE.Mesh(fGeo, cfMat); m.position.set(fd[0], 14.2, fd[1]); m.rotation.y = fd[2]; clockTowerGroup.add(m);
    });
    var dome = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mSlate);
    dome.position.y = 17.5; clockTowerGroup.add(dome);
    var spire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 5.2, 8), mGold);
    spire.position.y = 22.8; clockTowerGroup.add(spire);
    root.add(clockTowerGroup);

    return {
      id: 'admin_clock_tower',
      name: 'Main Administrative Block',
      root: root,
      floorGroups: floorGroups,
      roofGroup: roofGroup,
      clockTowerGroup: clockTowerGroup,
      rooms: ROOM_DEFS,
      update: function (dt, elapsed) {
        var isGreen = Math.sin(elapsed * 3.0) > 0;
        flareBulb.material.color.setHex(isGreen ? 0x22c55e : 0xff2b2b);
        flareBeam.material.color.setHex(isGreen ? 0x22c55e : 0xff2b2b);
        flareBeam.material.opacity = 0.14 + Math.abs(Math.sin(elapsed * 2.4)) * 0.18;
        leds.forEach(function (l, i) { l.visible = Math.floor(elapsed * 3.5 + i) % 2 === 0; });
      }
    };
  }

  global.ADMIN_BLOCK = {
    ROOM_DEFS: ROOM_DEFS,
    buildAdminBlock: buildAdminBlock
  };
})(window);
