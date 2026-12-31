/* ============================================================================
 * src/interiors/rooms.js
 * Agent 3: Room Partition & Corridor Architect
 * Subdivides every floor of enterable academic/hostel buildings into corridors
 * and named rooms with open doorways, ajar doors, plaques & barricades.
 * Exposes window.CAMPUS_ROOMS
 * ============================================================================ */
(function (global) {
  'use strict';

  var CORRIDOR_WIDTH = 4.2;
  var WALL_T = 0.22;
  var DOOR_W = 1.65;
  var DOOR_H = 2.35;

  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967295;
  }

  function createPlaqueTexture(label, type) {
    var themes = {
      hod: ['#1e1b4b', '#d4af37', '#fef3c7'],
      faculty: ['#172554', '#60a5fa', '#e0f2fe'],
      lab: ['#064e3b', '#34d399', '#d1fae5'],
      classroom: ['#0f172a', '#94a3b8', '#f1f5f9'],
      storage: ['#3f1d1d', '#f87171', '#fee2e2'],
      restroom: ['#1e293b', '#38bdf8', '#e0f2fe'],
      dorm: ['#27272a', '#a78bfa', '#f4f4f5'],
      corridor: ['#1f2937', '#fbbf24', '#f9fafb']
    };
    var th = themes[type] || themes.classroom;
    var c = document.createElement('canvas'); c.width = 256; c.height = 76;
    var ctx = c.getContext('2d');
    ctx.fillStyle = th[0]; ctx.fillRect(0, 0, 256, 76);
    ctx.strokeStyle = th[1]; ctx.lineWidth = 4; ctx.strokeRect(3, 3, 250, 70);
    ctx.fillStyle = th[1]; ctx.fillRect(3, 3, 12, 70);
    ctx.fillStyle = th[2]; ctx.font = 'bold 24px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(label || 'ROOM').toUpperCase(), 134, 39);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function generateRoomPlan(spec, floorIndex) {
    var f = floorIndex || 0;
    var isHostel = spec.type === 'hostel';
    var innerW = spec.w - 0.6, innerD = spec.d - 0.6;
    var longX = innerW >= innerD;
    var longLen = longX ? innerW : innerD;
    var shortLen = longX ? innerD : innerW;
    var corrW = Math.min(CORRIDOR_WIDTH, shortLen * 0.28);
    var sideDepth = (shortLen - corrW) / 2;
    var dept = spec.dept || 'DEPT';
    var rooms = [];

    var sideA, sideB;
    if (isHostel) {
      var dp = 'D-' + (f + 1);
      sideA = [
        { code: f === 0 ? 'WARDEN' : dp + '01', name: f === 0 ? 'Warden Office' : 'Dorm ' + dp + '01', type: f === 0 ? 'faculty' : 'dorm', plaque: f === 0 ? 'WARDEN OFFICE' : 'ROOM ' + dp + '01' },
        { code: dp + '02', name: 'Dorm ' + dp + '02', type: 'dorm', plaque: 'ROOM ' + dp + '02' },
        { code: dp + '03', name: 'Dorm ' + dp + '03', type: 'dorm', plaque: 'ROOM ' + dp + '03' },
        { code: 'WASH-' + f, name: 'Restrooms', type: 'restroom', plaque: 'RESTROOMS' }
      ];
      sideB = [
        { code: dp + '04', name: 'Dorm ' + dp + '04', type: 'dorm', plaque: 'ROOM ' + dp + '04' },
        { code: dp + '05', name: 'Dorm ' + dp + '05', type: 'dorm', plaque: 'ROOM ' + dp + '05' },
        { code: dp + '06', name: 'Dorm ' + dp + '06', type: 'dorm', plaque: 'ROOM ' + dp + '06' },
        { code: f === 0 ? 'STORE' : 'STUDY', name: f === 0 ? 'Laundry / Store' : 'Study Room', type: f === 0 ? 'storage' : 'classroom', plaque: f === 0 ? 'STORE' : 'STUDY HALL', barricade: f === 0 }
      ];
    } else if (f === 0) {
      sideA = [
        { code: 'C-101', name: 'Classroom C-101', type: 'classroom', plaque: 'CLASS C-101' },
        { code: 'LAB-1', name: 'Computer Lab 1', type: 'lab', plaque: 'COMP LAB-1' },
        { code: 'REST-0', name: 'Restrooms', type: 'restroom', plaque: 'RESTROOMS' }
      ];
      sideB = [
        { code: 'C-102', name: 'Classroom C-102', type: 'classroom', plaque: 'CLASS C-102' },
        { code: 'FOYER', name: 'Entrance Foyer', type: 'corridor', plaque: 'MAIN FOYER' },
        { code: 'STORE-0', name: 'Security / Store', type: 'storage', plaque: 'STORE ROOM', barricade: true }
      ];
    } else if (f === 1) {
      sideA = [
        { code: 'C-201', name: 'Classroom C-201', type: 'classroom', plaque: 'CLASS C-201' },
        { code: 'C-202', name: 'Classroom C-202', type: 'classroom', plaque: 'CLASS C-202' },
        { code: 'FACULTY', name: 'Faculty Staff Room', type: 'faculty', plaque: 'FACULTY ROOM' }
      ];
      sideB = [
        { code: 'C-203', name: 'Classroom C-203', type: 'classroom', plaque: 'CLASS C-203' },
        { code: 'C-204', name: 'Classroom C-204', type: 'classroom', plaque: 'CLASS C-204' },
        { code: 'SEMINAR', name: 'Seminar Room', type: 'classroom', plaque: 'SEMINAR HALL' }
      ];
    } else if (f === 2) {
      sideA = [
        { code: 'HOD', name: 'HOD Office (' + dept + ')', type: 'hod', plaque: 'HOD - ' + dept },
        { code: 'ADV-LAB', name: 'Advanced Lab', type: 'lab', plaque: 'ADVANCED LAB' },
        { code: 'C-301', name: 'Classroom C-301', type: 'classroom', plaque: 'CLASS C-301' }
      ];
      sideB = [
        { code: 'FACULTY-2', name: 'Faculty Room', type: 'faculty', plaque: 'FACULTY ROOM' },
        { code: 'C-302', name: 'Classroom C-302', type: 'classroom', plaque: 'CLASS C-302' },
        { code: 'REST-2', name: 'Restrooms', type: 'restroom', plaque: 'RESTROOMS' }
      ];
    } else {
      sideA = [
        { code: 'C-401', name: 'Final-Year C-401', type: 'classroom', plaque: 'FINAL C-401' },
        { code: 'RES-LAB', name: 'Research Lab', type: 'lab', plaque: 'RESEARCH LAB' },
        { code: 'SERVER', name: 'Server / Archive', type: 'storage', plaque: 'SERVER ROOM', barricade: true }
      ];
      sideB = [
        { code: 'C-402', name: 'Final-Year C-402', type: 'classroom', plaque: 'FINAL C-402' },
        { code: 'C-403', name: 'Final-Year C-403', type: 'classroom', plaque: 'FINAL C-403' },
        { code: 'ROOF-ACC', name: 'Roof Access', type: 'corridor', plaque: 'ROOF ACCESS' }
      ];
    }

    function layoutRow(defs, isSideA) {
      var span = longLen / defs.length;
      defs.forEach(function (def, i) {
        var cAlong = -longLen / 2 + (i + 0.5) * span;
        var rx, rz, rw, rd, doorSide, dx, dz;
        if (longX) {
          rx = cAlong; rw = span; rd = sideDepth;
          rz = isSideA ? -(corrW / 2 + sideDepth / 2) : (corrW / 2 + sideDepth / 2);
          doorSide = isSideA ? 'south' : 'north';
          dx = rx; dz = isSideA ? -corrW / 2 : corrW / 2;
        } else {
          rz = cAlong; rd = span; rw = sideDepth;
          rx = isSideA ? -(corrW / 2 + sideDepth / 2) : (corrW / 2 + sideDepth / 2);
          doorSide = isSideA ? 'east' : 'west';
          dx = isSideA ? -corrW / 2 : corrW / 2; dz = rz;
        }
        var id = spec.id + '-F' + f + '-' + def.code;
        var rnd = hashStr(id);
        rooms.push({
          id: id,
          name: def.name,
          type: def.type,
          plaque: def.plaque,
          x: rx, z: rz, w: rw, d: rd,
          doorSide: doorSide, doorX: dx, doorZ: dz,
          floorIndex: f,
          barricaded: !!def.barricade || (def.type !== 'corridor' && def.type !== 'hod' && rnd > 0.88),
          ajarAngle: 0.35 + rnd * 0.85
        });
      });
    }
    layoutRow(sideA, true);
    layoutRow(sideB, false);
    return rooms;
  }

  function buildRoomPartitions(rooms, floorH, mats, doorCollector, buildingOrigin) {
    var group = new THREE.Group();
    var wallH = Math.max(2.6, floorH - 0.35);
    var mWall = new THREE.MeshStandardMaterial({ color: 0xd6d1c7, roughness: 0.9 });
    var mFrame = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    var mDoor = new THREE.MeshStandardMaterial({ color: 0x4b3526, roughness: 0.72 });
    var mHod = new THREE.MeshStandardMaterial({ color: 0x3b1f16, roughness: 0.45 });
    var mPlank = (mats && mats.wood) || new THREE.MeshStandardMaterial({ color: 0x7c5a38, roughness: 0.92 });
    var plaqueGeo = new THREE.PlaneGeometry(0.75, 0.24);

    function addWall(cx, cy, cz, sx, sy, sz) {
      if (sx < 0.05 || sy < 0.05 || sz < 0.05) return;
      var m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mWall);
      m.position.set(cx, cy, cz); m.castShadow = true; m.receiveShadow = true;
      group.add(m);
    }

    var builtDivs = {};
    rooms.forEach(function (r) {
      var isNS = r.doorSide === 'south' || r.doorSide === 'north';
      var dw = Math.min(DOOR_W, (isNS ? r.w : r.d) - 0.8);
      var lintelH = wallH - DOOR_H;

      if (isNS) {
        var wz = r.doorSide === 'south' ? r.z + r.d / 2 : r.z - r.d / 2;
        var lLen = (r.doorX - dw / 2) - (r.x - r.w / 2);
        var rLen = (r.x + r.w / 2) - (r.doorX + dw / 2);
        if (lLen > 0.05) addWall(r.x - r.w / 2 + lLen / 2, wallH / 2, wz, lLen, wallH, WALL_T);
        if (rLen > 0.05) addWall(r.doorX + dw / 2 + rLen / 2, wallH / 2, wz, rLen, wallH, WALL_T);
        if (lintelH > 0.05) addWall(r.doorX, DOOR_H + lintelH / 2, wz, dw, lintelH, WALL_T);
        [r.x - r.w / 2, r.x + r.w / 2].forEach(function (ex) {
          var k = 'X' + Math.round(ex * 10) + '_' + Math.round(r.z * 10);
          if (!builtDivs[k]) { builtDivs[k] = true; addWall(ex, wallH / 2, r.z, WALL_T, wallH, r.d); }
        });
      } else {
        var wx = r.doorSide === 'east' ? r.x + r.w / 2 : r.x - r.w / 2;
        var tLen = (r.doorZ - dw / 2) - (r.z - r.d / 2);
        var bLen = (r.z + r.d / 2) - (r.doorZ + dw / 2);
        if (tLen > 0.05) addWall(wx, wallH / 2, r.z - r.d / 2 + tLen / 2, WALL_T, wallH, tLen);
        if (bLen > 0.05) addWall(wx, wallH / 2, r.doorZ + dw / 2 + bLen / 2, WALL_T, wallH, bLen);
        if (lintelH > 0.05) addWall(wx, DOOR_H + lintelH / 2, r.doorZ, WALL_T, lintelH, dw);
        [r.z - r.d / 2, r.z + r.d / 2].forEach(function (ez) {
          var k = 'Z' + Math.round(ez * 10) + '_' + Math.round(r.x * 10);
          if (!builtDivs[k]) { builtDivs[k] = true; addWall(r.x, wallH / 2, ez, r.w, wallH, WALL_T); }
        });
      }

      // Doorway frame, ajar door, optional zombie barricade & plaque
      var dwg = new THREE.Group();
      dwg.position.set(r.doorX, 0, r.doorZ);
      if (r.doorSide === 'south') dwg.rotation.y = 0;
      else if (r.doorSide === 'north') dwg.rotation.y = Math.PI;
      else if (r.doorSide === 'east') dwg.rotation.y = Math.PI / 2;
      else if (r.doorSide === 'west') dwg.rotation.y = -Math.PI / 2;

      var jambGeo = new THREE.BoxGeometry(0.09, DOOR_H, WALL_T + 0.06);
      var lj = new THREE.Mesh(jambGeo, mFrame); lj.position.set(-dw / 2 + 0.045, DOOR_H / 2, 0);
      var rj = new THREE.Mesh(jambGeo, mFrame); rj.position.set(dw / 2 - 0.045, DOOR_H / 2, 0);
      var hd = new THREE.Mesh(new THREE.BoxGeometry(dw, 0.09, WALL_T + 0.06), mFrame); hd.position.set(0, DOOR_H - 0.045, 0);
      dwg.add(lj, rj, hd);

      if (r.type !== 'corridor') {
        var hinge = new THREE.Group();
        hinge.position.set(-dw / 2 + 0.09, 0, 0);
        var leaf = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.18, DOOR_H - 0.1, 0.06), r.type === 'hod' ? mHod : mDoor);
        leaf.position.set((dw - 0.18) / 2, (DOOR_H - 0.1) / 2, 0);
        hinge.add(leaf);
        hinge.rotation.y = r.barricaded ? 0.1 : r.ajarAngle;
        dwg.add(hinge);

        var plankList = [];
        if (r.barricaded) {
          for (var p = 0; p < 3; p++) {
            var plank = new THREE.Mesh(new THREE.BoxGeometry(dw + 0.3, 0.16, 0.06), mPlank);
            plank.position.set(0, 0.65 + p * 0.5, 0.15);
            plank.rotation.z = (p - 1) * 0.12;
            dwg.add(plank);
            plankList.push(plank);
          }
        }
        if (doorCollector && buildingOrigin) {
          doorCollector.push({
            id: r.id,
            name: r.name,
            buildingId: buildingOrigin.id || '',
            floorIndex: r.floorIndex,
            worldX: (buildingOrigin.x || 0) + r.doorX,
            worldY: (r.floorIndex || 0) * floorH,
            worldZ: (buildingOrigin.z || 0) + r.doorZ,
            hinge: hinge,
            closedAngle: 0.04,
            openAngle: 1.45,
            targetAngle: r.barricaded ? 0.1 : r.ajarAngle,
            isOpen: !r.barricaded && r.ajarAngle > 0.35,
            barricaded: !!r.barricaded,
            planks: plankList
          });
        }
      }

      var plaque = new THREE.Mesh(plaqueGeo, new THREE.MeshBasicMaterial({ map: createPlaqueTexture(r.plaque, r.type) }));
      plaque.position.set(dw / 2 + 0.48, 1.55, WALL_T / 2 + 0.02);
      dwg.add(plaque);
      group.add(dwg);
    });

    return group;
  }

  global.CAMPUS_ROOMS = {
    generateRoomPlan: generateRoomPlan,
    buildRoomPartitions: buildRoomPartitions
  };
})(window);
