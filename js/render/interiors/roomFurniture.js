/* ============================================================================
 * src/interiors/roomFurniture.js
 * Agent 4: Room Interior Furniture & Props Artist
 * Batched InstancedMesh furnishings for classrooms, faculty rooms, HOD offices,
 * computer labs, hostel dorms, storage rooms, and restrooms!
 * Exposes window.CAMPUS_FURNITURE
 * ============================================================================ */
(function (global) {
  'use strict';

  var _tmpPos = new THREE.Vector3(), _tmpScale = new THREE.Vector3();
  var _tmpEuler = new THREE.Euler(), _tmpQuat = new THREE.Quaternion();
  var _tmpMat = new THREE.Matrix4();

  function makeBoardTex(bg, title, lines, accent) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = accent; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 504, 248);
    ctx.fillStyle = accent; ctx.font = 'bold 34px monospace'; ctx.fillText(title, 28, 56);
    ctx.fillStyle = '#e5ece8'; ctx.font = '22px monospace';
    lines.forEach(function (ln, i) { ctx.fillText(ln, 28, 108 + i * 38); });
    var tex = new THREE.CanvasTexture(c); tex.needsUpdate = true; return tex;
  }

  function compose(x, y, z, sx, sy, sz, rx, ry, rz) {
    _tmpPos.set(x, y, z); _tmpScale.set(sx, sy, sz);
    _tmpEuler.set(rx || 0, ry || 0, rz || 0, 'YXZ');
    _tmpQuat.setFromEuler(_tmpEuler);
    return new THREE.Matrix4().compose(_tmpPos, _tmpQuat, _tmpScale);
  }

  function populateFloorFurniture(rooms, floorY, floorGroup) {
    var boxGeo = new THREE.BoxGeometry(1, 1, 1);
    var buckets = {};
    var boards = new THREE.Group();
    var animated = [];

    function push(matKey, x, y, z, sx, sy, sz, rx, ry, rz) {
      if (!buckets[matKey]) buckets[matKey] = [];
      buckets[matKey].push(compose(x, y, z, sx, sy, sz, rx, ry, rz));
    }

    var matDefs = {
      wood: 0x8b623b, mahogany: 0x4b1f18, metalDark: 0x2a3038, metalGrey: 0x6c747e,
      leather: 0x2b1b17, fabricBlue: 0x2e4a66, mattress: 0xd8d2c7, pillow: 0xf1f5f9,
      cardboard: 0xa47d53, ceramic: 0xe7eaec, gold: 0xd4a64a, navy: 0x162947,
      burgundy: 0x6b2029, screenGlow: 0x38bdf8, lootAmber: 0xf59e0b, tube: 0xf0f9ff
    };

    var chalkMat = new THREE.MeshBasicMaterial({ map: makeBoardTex('#1d3a2e', 'EVACUATE -> ROOF', ['All classes suspended', 'Barricade stairwell doors', 'Radio ch. 7 active'], '#facc15') });
    var whiteMat = new THREE.MeshBasicMaterial({ map: makeBoardTex('#eef2f6', 'FACULTY NOTICE', ['Dept meeting cancelled', 'Keys in HOD Office', 'Generator: 18% fuel'], '#b91c1c') });
    var hodMat = new THREE.MeshBasicMaterial({ map: makeBoardTex('#381d14', 'HOD CABIN', ['HEAD OF DEPARTMENT', 'RESTRICTED ACCESS'], '#d4a64a') });

    rooms.forEach(function (r, idx) {
      var hw = r.w / 2, hd = r.d / 2;
      var local = new THREE.Group();
      local.position.set(r.x, 0, r.z);
      if (r.doorSide === 'south') local.rotation.y = 0;
      else if (r.doorSide === 'north') local.rotation.y = Math.PI;
      else if (r.doorSide === 'east') local.rotation.y = Math.PI / 2;
      else if (r.doorSide === 'west') local.rotation.y = -Math.PI / 2;
      local.updateMatrix();
      var M = local.matrix;

      function p(matKey, x, y, z, sx, sy, sz, rx, ry, rz) {
        var lm = compose(x, y, z, sx, sy, sz, rx, ry, rz);
        var wm = new THREE.Matrix4().multiplyMatrices(M, lm);
        if (!buckets[matKey]) buckets[matKey] = [];
        buckets[matKey].push(wm);
      }

      // Ceiling fluorescent light bar in every room
      p('tube', 0, 3.65, 0, Math.min(2.4, r.w * 0.45), 0.08, 0.22);

      if (r.type === 'classroom') {
        // Green chalkboard on far wall (-Z)
        var cb = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(4.2, r.w * 0.65), 1.5), chalkMat);
        cb.position.set(0, 1.8, -hd + 0.16); local.add(cb); boards.add(local);
        // Teacher podium
        p('mahogany', -hw * 0.45, 0.55, -hd + 1.2, 1.1, 1.1, 0.65);
        // Student desk & chair rows (1-2 knocked askew for zombie atmosphere)
        for (var row = 0; row < 2; row++) {
          for (var col = -1; col <= 1; col++) {
            var dx = col * Math.min(2.1, r.w * 0.24), dz = -hd + 2.8 + row * 1.9;
            var skew = (row === 1 && col === 0 && idx % 2 === 0) ? 0.35 : 0;
            p('wood', dx, 0.72, dz, 1.25, 0.08, 0.55, 0, skew, 0);
            p('metalDark', dx - 0.5, 0.36, dz, 0.07, 0.72, 0.42, 0, skew, 0);
            p('metalDark', dx + 0.5, 0.36, dz, 0.07, 0.72, 0.42, 0, skew, 0);
            p('fabricBlue', dx, 0.45, dz + 0.48, 0.48, 0.08, 0.44, skew * 0.8, skew, 0);
          }
        }
      } else if (r.type === 'faculty') {
        // Clustered office desks + partitions + filing cabinets + whiteboard
        var wb = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.3), whiteMat);
        wb.position.set(0, 1.8, -hd + 0.16); local.add(wb); boards.add(local);
        [[-hw * 0.42, -0.4], [hw * 0.42, -0.4], [-hw * 0.42, 1.4], [hw * 0.42, 1.4]].forEach(function (d) {
          p('wood', d[0], 0.75, d[1], 1.5, 0.08, 0.75);
          p('metalGrey', d[0], 1.08, d[1] - 0.35, 1.5, 0.55, 0.06);
          p('metalDark', d[0], 0.98, d[1] - 0.15, 0.52, 0.36, 0.06); // monitor
          p('leather', d[0], 0.46, d[1] + 0.52, 0.5, 0.48, 0.5);
        });
        p('metalGrey', -hw + 0.45, 0.95, -hd + 0.55, 0.7, 1.9, 0.55); // filing cabinet
        p('ceramic', hw - 0.45, 0.55, -hd + 0.55, 0.42, 1.1, 0.42); // water dispenser
      } else if (r.type === 'hod') {
        // Framed HOD nameplate + navy-gold rug + mahogany executive desk + leather chair + guest chairs + sofa + AC
        var np = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.68), hodMat);
        np.position.set(0, 2.25, -hd + 0.16); local.add(np); boards.add(local);
        p('burgundy', 0, 0.06, -0.2, Math.min(4.8, r.w * 0.65), 0.04, Math.min(3.4, r.d * 0.55));
        p('gold', 0, 0.065, -0.2, Math.min(4.95, r.w * 0.67), 0.02, Math.min(3.55, r.d * 0.57));
        // Executive desk + leather boss chair + 2 guest chairs
        p('mahogany', 0, 0.78, -hd + 1.85, 2.3, 0.12, 0.95);
        p('mahogany', -0.95, 0.39, -hd + 1.85, 0.35, 0.78, 0.85);
        p('mahogany', 0.95, 0.39, -hd + 1.85, 0.35, 0.78, 0.85);
        p('leather', 0, 0.56, -hd + 1.0, 0.68, 1.08, 0.62);
        p('leather', -0.68, 0.46, -hd + 2.75, 0.52, 0.48, 0.5);
        p('leather', 0.68, 0.46, -hd + 2.75, 0.52, 0.48, 0.5);
        // Glass trophy/book cabinet & side leather sofa + AC unit
        p('mahogany', -hw + 0.45, 1.05, 0.4, 0.6, 2.1, 2.2);
        p('gold', -hw + 0.46, 1.35, 0.4, 0.25, 0.35, 0.25); // trophy
        p('leather', hw - 0.65, 0.44, 0.6, 0.8, 0.68, 1.9); // sofa
        p('ceramic', 0, 2.85, -hd + 0.25, 1.25, 0.32, 0.28); // AC unit
      } else if (r.type === 'lab') {
        // Workbench rows with glowing monitors + tall server rack
        for (var lr = 0; lr < 2; lr++) {
          var lz = -hd + 1.8 + lr * 2.2;
          p('wood', 0, 0.76, lz, Math.min(r.w * 0.75, 6.2), 0.08, 0.78);
          for (var mc = -2; mc <= 2; mc++) {
            p(mc % 2 === 0 ? 'screenGlow' : 'metalDark', mc * 1.1, 1.06, lz - 0.14, 0.56, 0.38, 0.06);
          }
        }
        p('metalDark', -hw + 0.55, 1.05, -hd + 0.55, 0.75, 2.1, 0.75); // server rack
      } else if (r.type === 'dorm') {
        // Twin bunk beds + study table + steel almirah
        p('metalDark', -hw + 0.75, 0.9, -hd + 1.2, 0.95, 1.8, 1.95);
        p('mattress', -hw + 0.75, 0.45, -hd + 1.2, 0.88, 0.18, 1.85);
        p('mattress', -hw + 0.75, 1.38, -hd + 1.2, 0.88, 0.18, 1.85);
        p('pillow', -hw + 0.75, 1.52, -hd + 0.52, 0.65, 0.12, 0.34);
        p('wood', hw - 0.9, 0.74, -hd + 0.9, 1.15, 0.08, 0.65);
        p('metalGrey', hw - 0.5, 0.98, 0.6, 0.65, 1.96, 1.05); // wardrobe almirah
      } else if (r.type === 'storage') {
        p('metalGrey', -hw + 0.55, 1.0, -hd + 1.2, 0.6, 2.0, 2.2);
        p('cardboard', -hw + 0.55, 0.8, -hd + 0.8, 0.5, 0.42, 0.55);
        p('cardboard', -hw + 0.55, 1.4, -hd + 1.4, 0.5, 0.45, 0.55);
        p('lootAmber', 0.4, 0.32, 0, 0.85, 0.55, 0.65); // glowing loot crate
      } else if (r.type === 'restroom') {
        p('ceramic', 0, 0.85, -hd + 0.48, Math.min(r.w * 0.6, 3.2), 0.18, 0.6);
        p('metalGrey', -hw * 0.3, 0.95, 0.6, 0.08, 1.9, 1.4);
        p('metalGrey', hw * 0.3, 0.95, 0.6, 0.08, 1.9, 1.4);
      }
    });

    Object.keys(buckets).forEach(function (k) {
      var list = buckets[k];
      if (!list.length) return;
      var mat = k === 'lootAmber'
        ? new THREE.MeshStandardMaterial({ color: matDefs[k], emissive: 0xff9f1a, emissiveIntensity: 0.48, roughness: 0.45 })
        : (k === 'screenGlow' || k === 'tube'
          ? new THREE.MeshBasicMaterial({ color: matDefs[k] })
          : new THREE.MeshStandardMaterial({ color: matDefs[k] || 0x888888, roughness: 0.72, metalness: k.indexOf('metal') === 0 || k === 'gold' ? 0.55 : 0.08 }));
      var im = new THREE.InstancedMesh(boxGeo, mat, list.length);
      for (var i = 0; i < list.length; i++) im.setMatrixAt(i, list[i]);
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = false;
      im.receiveShadow = true;
      floorGroup.add(im);
    });
    floorGroup.add(boards);
    return { animated: animated };
  }

  global.CAMPUS_FURNITURE = {
    populateFloorFurniture: populateFloorFurniture
  };
})(window);
