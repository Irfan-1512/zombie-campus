/* ============================================================================
 * src/interiors/floors.js
 * Agent 2: Multi-Floor Structural Builder (Walkable Cutaway Shells)
 * Plain global THREE (r128), zero ES imports.
 * Exposes window.CAMPUS_FLOORS
 * ============================================================================ */
(function (global) {
  'use strict';

  var FLOOR_H = 4.2;
  var WALL_T = 0.3;
  var SLAB_T = 0.28;

  var ENTERABLE_SPECS = [
    { id: 'cse_it_block', name: 'CSE / IT Block', dept: 'CSE', x: -62, z: -102, w: 42, d: 24, floors: 4, wallColor: 0xd8d2c5, accentColor: 0x2c4a6e, floorColor: 0xc5c8cc, doorWidth: 4.4 },
    { id: 'ece_mech_block', name: 'ECE / Mech Block', dept: 'ECE', x: 62, z: -102, w: 42, d: 24, floors: 4, wallColor: 0xd4cbc0, accentColor: 0x3b5249, floorColor: 0xc3c6c9, doorWidth: 4.4 },
    { id: 'science_labs_block', name: 'Science & Labs Block', dept: 'SCI', x: -62, z: -36, w: 42, d: 24, floors: 3, wallColor: 0xdbe0e2, accentColor: 0x355c7d, floorColor: 0xcdd4d6, doorWidth: 4.2 },
    { id: 'boys_hostel_a', name: 'Boys Hostel A', type: 'hostel', x: -178, z: -98, w: 28, d: 42, floors: 4, wallColor: 0xcfbca6, accentColor: 0x1d2d50, floorColor: 0xbcb7ae, doorWidth: 3.8 },
    { id: 'girls_hostel_a', name: 'Girls Hostel A', type: 'hostel', x: -178, z: 44, w: 28, d: 42, floors: 4, wallColor: 0xdcc9c4, accentColor: 0x6e1f2d, floorColor: 0xc8c0be, doorWidth: 3.8 },
    { id: 'cafeteria', name: 'Cafeteria & Food Court', dept: 'CAFE', x: -56, z: 48, w: 40, d: 26, floors: 2, wallColor: 0xe2d6c3, accentColor: 0x8f4f28, floorColor: 0xcfc4b2, doorWidth: 5.0 }
  ];

  var _tileTexCache = {};
  function getTileTex(baseHex) {
    var k = String(baseHex);
    if (_tileTexCache[k]) return _tileTexCache[k];
    var c = document.createElement('canvas'); c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    var col = new THREE.Color(baseHex);
    var r = Math.round(col.r * 255), g = Math.round(col.g * 255), b = Math.round(col.b * 255);
    ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')'; ctx.fillRect(0, 0, 256, 256);
    var step = 64;
    for (var ix = 0; ix < 4; ix++) {
      for (var iz = 0; iz < 4; iz++) {
        var d = (ix + iz) % 2 === 0 ? 8 : -7;
        ctx.fillStyle = 'rgb(' + Math.max(0, Math.min(255, r + d)) + ',' + Math.max(0, Math.min(255, g + d)) + ',' + Math.max(0, Math.min(255, b + d)) + ')';
        ctx.fillRect(ix * step + 1, iz * step + 1, step - 2, step - 2);
      }
    }
    ctx.strokeStyle = 'rgba(35,38,44,0.28)'; ctx.lineWidth = 2;
    for (var i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(i * step, 0); ctx.lineTo(i * step, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * step); ctx.lineTo(256, i * step); ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 4);
    _tileTexCache[k] = tex;
    return tex;
  }

  function addBox(parent, w, h, d, x, y, z, mat, cast, recv) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = !!cast;
    m.receiveShadow = recv !== false;
    parent.add(m);
    return m;
  }

  function computeStairwell(spec) {
    var innerW = spec.w - WALL_T * 2, innerD = spec.d - WALL_T * 2;
    if (spec.w >= spec.d) {
      var x1 = spec.w / 2 - WALL_T - 4.0;
      return { axis: 'x', x0: x1 - 8.4, x1: x1, z0: -innerD / 2 + 0.25, z1: -innerD / 2 + 3.45, width: 3.2, run: 8.4 };
    }
    var sx0 = -innerW / 2 + 0.25;
    var sz1 = innerD / 2 - 5.0;
    return { axis: 'z', x0: sx0, x1: sx0 + 3.2, z0: sz1 - 8.4, z1: sz1, width: 3.2, run: 8.4 };
  }

  function buildFloorSlab(parent, spec, mat, cutout, topY) {
    var hw = spec.w / 2, hd = spec.d / 2, cy = topY - SLAB_T / 2;
    if (!cutout) { addBox(parent, spec.w, SLAB_T, spec.d, 0, cy, 0, mat, false, true); return; }
    var x0 = cutout.x0, x1 = cutout.x1, z0 = cutout.z0, z1 = cutout.z1;
    if (x0 + hw > 0.05) addBox(parent, x0 + hw, SLAB_T, spec.d, -hw + (x0 + hw) / 2, cy, 0, mat, false, true);
    if (hw - x1 > 0.05) addBox(parent, hw - x1, SLAB_T, spec.d, x1 + (hw - x1) / 2, cy, 0, mat, false, true);
    var midW = x1 - x0;
    if (midW > 0.05 && z0 + hd > 0.05) addBox(parent, midW, SLAB_T, z0 + hd, x0 + midW / 2, cy, -hd + (z0 + hd) / 2, mat, false, true);
    if (midW > 0.05 && hd - z1 > 0.05) addBox(parent, midW, SLAB_T, hd - z1, x0 + midW / 2, cy, z1 + (hd - z1) / 2, mat, false, true);
  }

  function buildWindowWall(parent, len, wallH, axis, cx, cz, matWall, matGlass, matMullion) {
    if (len <= 0.1) return;
    var isX = axis === 'x', spH = 1.05, winH = 1.9, linH = Math.max(0.25, wallH - spH - winH);
    addBox(parent, isX ? len : WALL_T, spH, isX ? WALL_T : len, cx, spH / 2, cz, matWall, true, true);
    addBox(parent, isX ? len : WALL_T, linH, isX ? WALL_T : len, cx, spH + winH + linH / 2, cz, matWall, true, true);
    addBox(parent, isX ? len : 0.06, winH, isX ? 0.06 : len, cx, spH + winH / 2, cz, matGlass, false, false);
    var bays = Math.max(1, Math.round(len / 3.8));
    for (var i = 0; i <= bays; i++) {
      var off = -len / 2 + (len * i) / bays;
      addBox(parent, isX ? 0.14 : WALL_T + 0.04, winH, isX ? WALL_T + 0.04 : 0.14, isX ? cx + off : cx, spH + winH / 2, isX ? cz : cz + off, matMullion, false, false);
    }
  }

  function buildStaircase(parent, st, matStair, matRail) {
    var steps = 16, rise = FLOOR_H / steps, tread = st.run / steps, isX = st.axis === 'x';
    for (var s = 0; s < steps; s++) {
      var h = rise * (s + 1), rp = tread * (s + 0.5);
      addBox(parent, isX ? tread + 0.02 : st.width, h, isX ? st.width : tread + 0.02,
        isX ? st.x0 + rp : (st.x0 + st.x1) / 2, h / 2, isX ? (st.z0 + st.z1) / 2 : st.z0 + rp, matStair, true, true);
    }
    var slLen = Math.hypot(st.run, FLOOR_H), slAng = Math.atan2(FLOOR_H, st.run);
    [-1, 1].forEach(function (side) {
      var bar = new THREE.Mesh(new THREE.BoxGeometry(isX ? slLen : 0.07, 0.07, isX ? 0.07 : slLen), matRail);
      bar.position.set(isX ? (st.x0 + st.x1) / 2 : (st.x0 + st.x1) / 2 + side * (st.width / 2 - 0.1), FLOOR_H / 2 + 0.95, isX ? (st.z0 + st.z1) / 2 + side * (st.width / 2 - 0.1) : (st.z0 + st.z1) / 2);
      if (isX) bar.rotation.z = slAng; else bar.rotation.x = -slAng;
      parent.add(bar);
    });
  }

  function buildMultiFloorShell(spec, mats) {
    var root = new THREE.Group();
    root.name = 'enterable_' + spec.id;
    root.position.set(spec.x, 0, spec.z);

    var mWall = new THREE.MeshStandardMaterial({ color: spec.wallColor || 0xd6d0c4, roughness: 0.85 });
    var mAccent = new THREE.MeshStandardMaterial({ color: spec.accentColor || 0x2c4a6e, roughness: 0.65 });
    var mFloor = new THREE.MeshStandardMaterial({ map: getTileTex(spec.floorColor || 0xc5c8cc), roughness: 0.8 });
    var mGlass = (mats && mats.glass) || new THREE.MeshStandardMaterial({ color: 0x3b607a, transparent: true, opacity: 0.55, roughness: 0.15 });
    var mMull = new THREE.MeshStandardMaterial({ color: 0x242a32, roughness: 0.5, metalness: 0.5 });
    var mStair = (mats && mats.concrete) || new THREE.MeshStandardMaterial({ color: 0x9b9a94, roughness: 0.9 });
    var mRail = new THREE.MeshStandardMaterial({ color: 0x39414a, roughness: 0.35, metalness: 0.72 });
    var mRoof = (mats && mats.darkSlate) || new THREE.MeshStandardMaterial({ color: 0x3d444e, roughness: 0.88 });

    var wallH = FLOOR_H - SLAB_T, hw = spec.w / 2, hd = spec.d / 2, ht = WALL_T / 2;
    var st = computeStairwell(spec);
    var floorGroups = [];

    for (var f = 0; f < spec.floors; f++) {
      var fg = new THREE.Group();
      fg.name = spec.id + '_floor_' + f;
      fg.userData.floorIndex = f;
      fg.position.y = f * FLOOR_H;

      buildFloorSlab(fg, spec, mFloor, f > 0 ? st : null, f === 0 ? 0.04 : 0.0);
      buildWindowWall(fg, spec.w, wallH, 'x', 0, -hd + ht, mWall, mGlass, mMull);
      buildWindowWall(fg, spec.d - WALL_T * 2, wallH, 'z', -hw + ht, 0, mWall, mGlass, mMull);
      buildWindowWall(fg, spec.d - WALL_T * 2, wallH, 'z', hw - ht, 0, mWall, mGlass, mMull);

      if (f === 0) {
        var dw = spec.doorWidth || 4.2, sideW = (spec.w - dw) / 2;
        buildWindowWall(fg, sideW, wallH, 'x', -hw + sideW / 2, hd - ht, mWall, mGlass, mMull);
        buildWindowWall(fg, sideW, wallH, 'x', hw - sideW / 2, hd - ht, mWall, mGlass, mMull);
        addBox(fg, dw, wallH - 3.0, WALL_T, 0, 3.0 + (wallH - 3.0) / 2, hd - ht, mWall, true, true);
        addBox(fg, dw + 1.8, 0.25, 2.0, 0, 3.2, hd + 0.9, mAccent, true, true);
      } else {
        buildWindowWall(fg, spec.w, wallH, 'x', 0, hd - ht, mWall, mGlass, mMull);
      }

      if (f < spec.floors - 1) buildStaircase(fg, st, mStair, mRail);
      root.add(fg);
      floorGroups.push(fg);
    }

    var roofGroup = new THREE.Group();
    roofGroup.name = spec.id + '_roof';
    roofGroup.userData.floorIndex = 'roof';
    roofGroup.position.y = spec.floors * FLOOR_H;
    addBox(roofGroup, spec.w + 0.9, SLAB_T, spec.d + 0.9, 0, -SLAB_T / 2, 0, mRoof, true, true);
    addBox(roofGroup, spec.w + 0.9, 0.9, 0.35, 0, 0.45, -hd - 0.25, mWall, true, true);
    addBox(roofGroup, spec.w + 0.9, 0.9, 0.35, 0, 0.45, hd + 0.25, mWall, true, true);
    addBox(roofGroup, 0.35, 0.9, spec.d + 0.9, -hw - 0.25, 0.45, 0, mWall, true, true);
    addBox(roofGroup, 0.35, 0.9, spec.d + 0.9, hw + 0.25, 0.45, 0, mWall, true, true);
    addBox(roofGroup, spec.w + 1.0, 0.22, spec.d + 1.0, 0, 0.95, 0, mAccent, false, false);
    root.add(roofGroup);

    return {
      id: spec.id,
      name: spec.name,
      spec: spec,
      root: root,
      floorGroups: floorGroups,
      roofGroup: roofGroup
    };
  }

  function applyFloorCutaway(buildingRegistries, activeFloor) {
    var showAll = activeFloor === 'all' || activeFloor === null || activeFloor === undefined;
    var target = showAll ? Infinity : Number(activeFloor);
    buildingRegistries.forEach(function (reg) {
      if (!reg || !reg.floorGroups) return;
      reg.floorGroups.forEach(function (fg, idx) {
        fg.visible = showAll || idx <= target;
      });
      if (reg.roofGroup) reg.roofGroup.visible = showAll || target >= reg.floorGroups.length;
      if (reg.clockTowerGroup) reg.clockTowerGroup.visible = showAll || target >= reg.floorGroups.length;
    });
  }

  function sampleFloorHeight(x, z, currentFeetY) {
    var feetY = currentFeetY || 0;
    // Check Admin Clock Tower Block twin staircases (world origin 0, -120, W=44, D=22)
    if (Math.abs(x) <= 22.0 && z >= -131.0 && z <= -109.0) {
      var lx = x;
      var lz = z + 120;
      // Twin staircases on F0 -> F1: side = -1 / +1 around x = +-7.2, width = 2.8, z from 6.2 down to -2.64
      if ((Math.abs(lx + 7.2) <= 1.7 || Math.abs(lx - 7.2) <= 1.7) && lz <= 6.8 && lz >= -3.4) {
        var tAdmin = Math.max(0, Math.min(1, (6.2 - lz) / (13 * 0.68)));
        // the same stair well has a flight on every floor: take the one nearest the feet
        var flight = Math.max(0, Math.min(2, Math.round(feetY / FLOOR_H - tAdmin)));
        return (flight + tAdmin) * FLOOR_H;
      }
      var maxAdminY = 12.8;
      if (feetY > 11.2) return maxAdminY;
      return Math.max(0, Math.min(2, Math.round(feetY / FLOOR_H))) * FLOOR_H;
    }
    // Check 6 enterable multi-floor blocks
    for (var i = 0; i < ENTERABLE_SPECS.length; i++) {
      var spec = ENTERABLE_SPECS[i];
      var dx = x - spec.x;
      var dz = z - spec.z;
      if (Math.abs(dx) <= spec.w / 2 && Math.abs(dz) <= spec.d / 2) {
        var st = computeStairwell(spec);
        var inStair = dx >= st.x0 - 0.3 && dx <= st.x1 + 0.3 && dz >= st.z0 - 0.3 && dz <= st.z1 + 0.3;
        var baseFloor = Math.max(0, Math.min(spec.floors - 1, Math.floor((feetY + 0.9) / FLOOR_H)));
        if (inStair) {
          var t = st.axis === 'x'
            ? (dx - st.x0) / st.run
            : (dz - st.z0) / st.run;
          t = Math.max(0, Math.min(1, t));
          var maxRoofY = (spec.floors - 1) * FLOOR_H;
          if (baseFloor >= spec.floors - 1 && t < 0.85 && feetY < maxRoofY - 0.3) {
            return (baseFloor - 1) * FLOOR_H + t * FLOOR_H;
          }
          if (baseFloor < spec.floors - 1) {
            return Math.min(maxRoofY, baseFloor * FLOOR_H + t * FLOOR_H);
          }
          return maxRoofY;
        }
        return Math.max(0, Math.min(spec.floors - 1, Math.round(feetY / FLOOR_H))) * FLOOR_H;
      }
    }
    return 0;
  }

  global.CAMPUS_FLOORS = {
    FLOOR_H: FLOOR_H,
    WALL_T: WALL_T,
    SLAB_T: SLAB_T,
    ENTERABLE_SPECS: ENTERABLE_SPECS,
    computeStairwell: computeStairwell,
    sampleFloorHeight: sampleFloorHeight,
    buildMultiFloorShell: buildMultiFloorShell,
    applyFloorCutaway: applyFloorCutaway
  };
})(window);
