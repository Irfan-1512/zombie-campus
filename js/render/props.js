/* ============================================================================
 * src/details/props.js
 * Agent 3: Environment Props & Micro-Details Artist
 * Three.js r128 — Plain global THREE, instanced meshes for high FPS.
 * Global export: window.CAMPUS_PROPS
 * ============================================================================ */
(function (global) {
  'use strict';

  var _dummy = new THREE.Object3D();

  function composeMatrix(x, y, z, rx, ry, rz, sx, sy, sz) {
    _dummy.position.set(x || 0, y || 0, z || 0);
    _dummy.rotation.set(rx || 0, ry || 0, rz || 0);
    _dummy.scale.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
    _dummy.updateMatrix();
    return _dummy.matrix.clone();
  }

  function seededRandom(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function mergeSimpleGeometries(geometries) {
    var nonIndexed = [], totalVerts = 0;
    for (var i = 0; i < geometries.length; i++) {
      var g = geometries[i];
      var ng = g.index ? g.toNonIndexed() : g.clone();
      if (!ng.attributes.normal) ng.computeVertexNormals();
      nonIndexed.push(ng);
      totalVerts += ng.attributes.position.count;
    }
    var positions = new Float32Array(totalVerts * 3);
    var normals = new Float32Array(totalVerts * 3);
    var offset = 0;
    for (var j = 0; j < nonIndexed.length; j++) {
      var geo = nonIndexed[j];
      positions.set(geo.attributes.position.array, offset * 3);
      normals.set(geo.attributes.normal.array, offset * 3);
      offset += geo.attributes.position.count;
      geo.dispose();
    }
    var merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    return merged;
  }

  function createInstanced(geo, mat, matrices, colors, castShadow, receiveShadow) {
    if (!matrices || !matrices.length) return null;
    var mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (var i = 0; i < matrices.length; i++) {
      mesh.setMatrixAt(i, matrices[i]);
      if (colors && colors[i]) mesh.setColorAt(i, colors[i]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (colors && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = !!castShadow;
    mesh.receiveShadow = !!receiveShadow;
    return mesh;
  }

  function makeBox(w, h, d, mat, x, y, z, cast, recv) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = cast !== undefined ? cast : true;
    m.receiveShadow = recv !== undefined ? recv : true;
    return m;
  }

  // 1. Vegetation (Shade, Ashoka/Cypress, Flowering Gulmohar, Palms, Hedges, Lily Pads)
  function addSolid(x, z, w, d, h) {
    global.CAMPUS_LAYOUT.COLLIDERS.push({ type: 'prop', minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, maxY: h });
  }

  function buildVegetation(placements, mats) {
    var group = new THREE.Group();
    var trunkMat = (mats && mats.bark) || new THREE.MeshStandardMaterial({ color: 0x5c4030, roughness: 0.94 });
    var canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true });
    var flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.80, flatShading: true });

    // Broad canopy shade trees
    if (placements.shadeTrees.length) {
      var trunkG = new THREE.CylinderGeometry(0.28, 0.45, 3.8, 7); trunkG.translate(0, 1.9, 0);
      var b1 = new THREE.IcosahedronGeometry(2.2, 1); b1.scale(1.15, 0.82, 1.15); b1.translate(0, 5.0, 0);
      var b2 = new THREE.IcosahedronGeometry(1.5, 1); b2.translate(1.45, 4.3, 0.7);
      var b3 = new THREE.IcosahedronGeometry(1.45, 1); b3.translate(-1.35, 4.2, -0.6);
      var shadeGeo = mergeSimpleGeometries([b1, b2, b3]);
      b1.dispose(); b2.dispose(); b3.dispose();

      var sM = [], sC = [], sPal = [0x3d7a36, 0x49883b, 0x356c2f, 0x56943f];
      placements.shadeTrees.forEach(function (t, i) {
        sM.push(composeMatrix(t.x, 0, t.z, 0, t.rot, 0, t.scale, t.scale, t.scale));
        sC.push(new THREE.Color(sPal[i % sPal.length]));
      });
      group.add(createInstanced(trunkG, trunkMat, sM, null, true, true));
      group.add(createInstanced(shadeGeo, canopyMat, sM, sC, true, true));
    }

    // Tall cypress / ashoka avenue trees
    if (placements.ashokaTrees.length) {
      var aTrunk = new THREE.CylinderGeometry(0.14, 0.22, 1.8, 6); aTrunk.translate(0, 0.9, 0);
      var c1 = new THREE.ConeGeometry(1.15, 3.0, 7); c1.translate(0, 2.7, 0);
      var c2 = new THREE.ConeGeometry(0.95, 2.8, 7); c2.translate(0, 4.2, 0);
      var c3 = new THREE.ConeGeometry(0.7, 2.5, 7); c3.translate(0, 5.8, 0);
      var ashGeo = mergeSimpleGeometries([c1, c2, c3]);
      c1.dispose(); c2.dispose(); c3.dispose();

      var aM = [], aC = [], aPal = [0x23522b, 0x2c6132, 0x1e4726];
      placements.ashokaTrees.forEach(function (t, i) {
        aM.push(composeMatrix(t.x, 0, t.z, 0, t.rot, 0, t.scale, t.scale, t.scale));
        aC.push(new THREE.Color(aPal[i % aPal.length]));
      });
      group.add(createInstanced(aTrunk, trunkMat, aM, null, true, false));
      group.add(createInstanced(ashGeo, canopyMat, aM, aC, true, true));
    }

    // Flowering ornamental trees
    if (placements.ornamentalTrees.length) {
      var oTrunk = new THREE.CylinderGeometry(0.2, 0.32, 2.9, 6); oTrunk.translate(0, 1.45, 0);
      var o1 = new THREE.IcosahedronGeometry(1.5, 1); o1.scale(1.25, 0.65, 1.25); o1.translate(0, 3.6, 0);
      var o2 = new THREE.IcosahedronGeometry(1.0, 1); o2.translate(1.0, 3.25, 0.45);
      var o3 = new THREE.IcosahedronGeometry(0.95, 1); o3.translate(-0.9, 3.3, -0.5);
      var ornGeo = mergeSimpleGeometries([o1, o2, o3]);
      o1.dispose(); o2.dispose(); o3.dispose();

      var oM = [], oC = [], oPal = [0xf26b3a, 0xf2a9c4, 0xf6c945, 0xe85d75];
      placements.ornamentalTrees.forEach(function (t, i) {
        oM.push(composeMatrix(t.x, 0, t.z, 0, t.rot, 0, t.scale, t.scale, t.scale));
        oC.push(new THREE.Color(oPal[i % oPal.length]));
      });
      group.add(createInstanced(oTrunk, trunkMat, oM, null, true, false));
      group.add(createInstanced(ornGeo, flowerMat, oM, oC, true, true));
    }

    // Lily pads on duck pond
    if (placements.lilyPads.length) {
      var padGeo = new THREE.CircleGeometry(0.65, 10, 0.25, Math.PI * 1.85);
      padGeo.rotateX(-Math.PI / 2);
      var lM = [], lC = [];
      placements.lilyPads.forEach(function (l, i) {
        lM.push(composeMatrix(l.x, 0.04, l.z, 0, l.rot, 0, l.scale, 1, l.scale));
        lC.push(new THREE.Color(i % 2 === 0 ? 0x4b9944 : 0x347838));
      });
      group.add(createInstanced(padGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, side: THREE.DoubleSide }), lM, lC, false, true));
    }
    return group;
  }

  // 2. Street Furniture (Streetlights, Benches, Bins)
  function buildStreetFurniture(placements, mats) {
    var group = new THREE.Group();
    var darkMetalMat = (mats && mats.darkSlate) || new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.45, metalness: 0.72 });
    var woodMat = (mats && mats.wood) || new THREE.MeshStandardMaterial({ color: 0x8a5d3b, roughness: 0.78 });
    var lampHeadMat = new THREE.MeshStandardMaterial({ color: 0xfff5dc, emissive: 0xffc86b, emissiveIntensity: 0.0, roughness: 0.2 });

    // Streetlights
    if (placements.streetlights.length) {
      var pole = new THREE.CylinderGeometry(0.08, 0.14, 5.4, 7); pole.translate(0, 2.7, 0);
      var arm = new THREE.BoxGeometry(1.3, 0.09, 0.09); arm.translate(0.62, 5.38, 0);
      var hood = new THREE.BoxGeometry(0.55, 0.12, 0.34); hood.translate(1.22, 5.34, 0);
      var poleGeo = mergeSimpleGeometries([pole, arm, hood]);
      pole.dispose(); arm.dispose(); hood.dispose();
      var lampGeo = new THREE.BoxGeometry(0.46, 0.09, 0.26); lampGeo.translate(1.22, 5.25, 0);
      var slM = placements.streetlights.map(function (s) { return composeMatrix(s.x, 0, s.z, 0, s.rot || 0, 0, 1, 1, 1); });
      group.add(createInstanced(poleGeo, darkMetalMat, slM, null, true, false));
      group.add(createInstanced(lampGeo, lampHeadMat, slM, null, false, false));
    }

    // Park benches
    if (placements.benches.length) {
      var seat = new THREE.BoxGeometry(2.0, 0.12, 0.55); seat.translate(0, 0.48, 0);
      var back = new THREE.BoxGeometry(2.0, 0.42, 0.09); back.translate(0, 0.82, -0.26);
      var benchWood = mergeSimpleGeometries([seat, back]);
      seat.dispose(); back.dispose();
      var leg1 = new THREE.BoxGeometry(0.1, 0.46, 0.52); leg1.translate(-0.82, 0.23, 0);
      var leg2 = new THREE.BoxGeometry(0.1, 0.46, 0.52); leg2.translate(0.82, 0.23, 0);
      var benchLegs = mergeSimpleGeometries([leg1, leg2]);
      leg1.dispose(); leg2.dispose();
      var bM = placements.benches.map(function (b) { return composeMatrix(b.x, 0, b.z, 0, b.rot || 0, 0, 1, 1, 1); });
      group.add(createInstanced(benchWood, woodMat, bM, null, true, true));
      group.add(createInstanced(benchLegs, darkMetalMat, bM, null, true, true));
    }

    // Trash / recycling bins
    if (placements.bins.length) {
      var binGeo = new THREE.CylinderGeometry(0.26, 0.22, 0.78, 10); binGeo.translate(0, 0.39, 0);
      var biM = [], biC = [];
      placements.bins.forEach(function (b, i) {
        biM.push(composeMatrix(b.x, 0, b.z, 0, 0, 0, 1, 1, 1));
        biC.push(new THREE.Color(i % 2 === 0 ? 0x2e8b57 : 0x2563eb));
      });
      group.add(createInstanced(binGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }), biM, biC, true, true));
    }

    return { group: group, lampHeadMat: lampHeadMat };
  }

  // 3. Vehicles (Sedans + Campus Shuttle Buses)
  function buildVehicles(placements) {
    var group = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0.35 });
    var glassMat = new THREE.MeshStandardMaterial({ color: 0x1d2b3a, roughness: 0.12, metalness: 0.6 });
    var tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.9 });

    if (placements.cars.length) {
      var cBody = new THREE.BoxGeometry(1.85, 0.65, 4.2); cBody.translate(0, 0.66, 0);
      var cCab = new THREE.BoxGeometry(1.6, 0.54, 2.1); cCab.translate(0, 1.22, -0.15);
      var carBodyGeo = mergeSimpleGeometries([cBody, cCab]); cBody.dispose(); cCab.dispose();
      var carGlass = new THREE.BoxGeometry(1.64, 0.36, 1.88); carGlass.translate(0, 1.22, -0.15);
      var wh = [];
      [[-0.88, -1.3], [0.88, -1.3], [-0.88, 1.3], [0.88, 1.3]].forEach(function (w) {
        var t = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10); t.rotateZ(Math.PI / 2); t.translate(w[0], 0.34, w[1]); wh.push(t);
      });
      var carWheelGeo = mergeSimpleGeometries(wh); wh.forEach(function (w) { w.dispose(); });

      var cM = [], cC = [], carPal = [0x1e3a5f, 0x7c2d2d, 0xd4d4d8, 0x2f4f4f, 0xd4a64a, 0x3b3b42];
      placements.cars.forEach(function (c, i) {
        cM.push(composeMatrix(c.x, 0, c.z, 0, c.rot || 0, 0, 1, 1, 1));
        cC.push(new THREE.Color(carPal[i % carPal.length]));
      });
      group.add(createInstanced(carBodyGeo, bodyMat, cM, cC, true, true));
      group.add(createInstanced(carGlass, glassMat, cM, null, false, false));
      group.add(createInstanced(carWheelGeo, tireMat, cM, null, true, false));
    }

    if (placements.buses.length) {
      var busBody = new THREE.BoxGeometry(2.55, 2.55, 8.8); busBody.translate(0, 1.72, 0);
      var busGlass = new THREE.BoxGeometry(2.6, 0.88, 7.8); busGlass.translate(0, 2.15, 0.1);
      var bM = [], bC = [];
      placements.buses.forEach(function (b) {
        bM.push(composeMatrix(b.x, 0, b.z, 0, b.rot || 0, 0, 1, 1, 1));
        bC.push(new THREE.Color(0xd4a64a));
      });
      group.add(createInstanced(busBody, bodyMat, bM, bC, true, true));
      group.add(createInstanced(busGlass, glassMat, bM, null, false, false));
    }
    return group;
  }

  // 4. Sports Details (Football pitch, Track oval, Goalposts, Basketball courts & hoops, Tennis court)
  function buildSportsDetails(sportsAreas, mats) {
    var group = new THREE.Group();
    var lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var steelMat = (mats && mats.steel) || new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.75 });
    var turfMat = (mats && mats.turf) || new THREE.MeshStandardMaterial({ color: 0x3b8f3c, roughness: 0.9 });
    var trackMat = (mats && mats.track) || new THREE.MeshStandardMaterial({ color: 0xa84432, roughness: 0.85 });
    var blueMat = (mats && mats.courtBlue) || new THREE.MeshStandardMaterial({ color: 0x295d8c, roughness: 0.78 });
    var greenMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.8 });

    sportsAreas.forEach(function (sa) {
      if (sa.id === 'football_track_field') {
        // Outer running track border + inner turf pitch
        group.add(makeBox(sa.width, 0.08, sa.depth, trackMat, sa.x, 0.04, sa.z, false, true));
        group.add(makeBox(sa.width - 10, 0.12, sa.depth - 14, turfMat, sa.x, 0.06, sa.z, false, true));
        // Pitch boundary lines
        var pw = sa.width - 14, pd = sa.depth - 20;
        group.add(makeBox(pw, 0.14, 0.25, lineMat, sa.x, 0.08, sa.z, false, false));
        group.add(makeBox(pw, 0.14, 0.25, lineMat, sa.x, 0.08, sa.z - pd / 2, false, false));
        group.add(makeBox(pw, 0.14, 0.25, lineMat, sa.x, 0.08, sa.z + pd / 2, false, false));
        group.add(makeBox(0.25, 0.14, pd, lineMat, sa.x - pw / 2, 0.08, sa.z, false, false));
        group.add(makeBox(0.25, 0.14, pd, lineMat, sa.x + pw / 2, 0.08, sa.z, false, false));
        // Center circle
        var ring = new THREE.Mesh(new THREE.RingGeometry(5.8, 6.1, 32), lineMat);
        ring.rotation.x = -Math.PI / 2; ring.position.set(sa.x, 0.14, sa.z); group.add(ring);
        // Goalposts
        [-pd / 2, pd / 2].forEach(function (gz) {
          group.add(makeBox(0.18, 2.5, 0.18, lineMat, sa.x - 3.6, 1.25, sa.z + gz, true, false));
          group.add(makeBox(0.18, 2.5, 0.18, lineMat, sa.x + 3.6, 1.25, sa.z + gz, true, false));
          group.add(makeBox(7.4, 0.18, 0.18, lineMat, sa.x, 2.5, sa.z + gz, true, false));
        });
      } else if (sa.surface === 'acrylic_blue') {
        group.add(makeBox(sa.width, 0.1, sa.depth, blueMat, sa.x, 0.05, sa.z, false, true));
        group.add(makeBox(sa.width - 1.2, 0.12, 0.18, lineMat, sa.x, 0.07, sa.z, false, false));
        // Basketball hoops
        [-sa.depth / 2 + 1.2, sa.depth / 2 - 1.2].forEach(function (hz) {
          var dir = hz < 0 ? 1 : -1;
          group.add(makeBox(0.2, 3.6, 0.2, steelMat, sa.x, 1.8, sa.z + hz, true, false));
          group.add(makeBox(1.8, 1.05, 0.1, lineMat, sa.x, 3.4, sa.z + hz + dir * 0.4, true, false));
          group.add(makeBox(0.55, 0.08, 0.55, new THREE.MeshStandardMaterial({ color: 0xea580c }), sa.x, 3.05, sa.z + hz + dir * 0.78, false, false));
        });
      } else if (sa.surface === 'clay_green') {
        group.add(makeBox(sa.width, 0.1, sa.depth, greenMat, sa.x, 0.05, sa.z, false, true));
        group.add(makeBox(sa.width - 1.0, 0.95, 0.12, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), sa.x, 0.55, sa.z, false, false));
        group.add(makeBox(0.18, 1.15, 0.18, steelMat, sa.x - sa.width / 2 + 0.4, 0.58, sa.z, true, false));
        group.add(makeBox(0.18, 1.15, 0.18, steelMat, sa.x + sa.width / 2 - 0.4, 0.58, sa.z, true, false));
      }
    });
    return group;
  }

  // 5. Tiered Campus Fountain with Animated Sparkling Droplet Particles
  function buildCampusFountain(x, z, mats) {
    var g = new THREE.Group();
    var stone = (mats && mats.cream) || new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.8 });
    var water = (mats && mats.poolWater) || new THREE.MeshStandardMaterial({ color: 0x4cc7e6, transparent: true, opacity: 0.85, roughness: 0.1 });

    var gold = (mats && mats.gold) || new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.3, metalness: 0.75 });
    var tileDark = new THREE.MeshStandardMaterial({ color: 0x1e5c78, roughness: 0.55 });

    // Stepped circular plaza plinth
    var plinth = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.7, 0.22, 32), (mats && mats.concrete) || stone);
    plinth.position.y = 0.11; plinth.receiveShadow = true; g.add(plinth);

    // True hollow stone basin wall (LatheGeometry profile -> NO solid cap hiding water!)
    var pts = [
      new THREE.Vector2(4.45, 0.20),
      new THREE.Vector2(5.45, 0.20),
      new THREE.Vector2(5.50, 0.88),
      new THREE.Vector2(5.68, 0.96),
      new THREE.Vector2(5.68, 1.08),
      new THREE.Vector2(4.82, 1.08),
      new THREE.Vector2(4.82, 0.96),
      new THREE.Vector2(4.92, 0.86),
      new THREE.Vector2(4.92, 0.22)
    ];
    var rimGeo = new THREE.LatheGeometry(pts, 32);
    var basinRim = new THREE.Mesh(rimGeo, stone);
    basinRim.castShadow = false; basinRim.receiveShadow = true; g.add(basinRim);

    // Recessed tile pool floor & crystal-clear water surface inside the hollow rim
    var poolFloor = new THREE.Mesh(new THREE.CircleGeometry(4.92, 32), tileDark);
    poolFloor.rotation.x = -Math.PI / 2; poolFloor.position.y = 0.23; g.add(poolFloor);
    var basinWater = new THREE.Mesh(new THREE.CircleGeometry(4.90, 32), water);
    basinWater.rotation.x = -Math.PI / 2; basinWater.position.y = 0.78; g.add(basinWater);

    // Central sculpted pedestal, hollow upper bowl & brass finial spire
    var pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.45, 0.55, 20), stone);
    pedBase.position.y = 0.50; g.add(pedBase);
    var pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 1.85, 20), stone);
    pedestal.position.y = 1.65; g.add(pedestal);
    var bowlPts = [
      new THREE.Vector2(0.0, 2.35),
      new THREE.Vector2(1.55, 2.45),
      new THREE.Vector2(2.35, 2.85),
      new THREE.Vector2(2.35, 3.00),
      new THREE.Vector2(2.05, 3.00),
      new THREE.Vector2(1.85, 2.75),
      new THREE.Vector2(0.35, 2.65),
      new THREE.Vector2(0.0, 2.65)
    ];
    var bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 28), stone);
    g.add(bowl);
    var bowlWater = new THREE.Mesh(new THREE.CircleGeometry(2.02, 24), water);
    bowlWater.rotation.x = -Math.PI / 2; bowlWater.position.y = 2.86; g.add(bowlWater);
    var finial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 0.95, 14), gold);
    finial.position.y = 3.12; g.add(finial);
    var jet = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.24, 1.9, 10), water);
    jet.position.y = 4.2; g.add(jet);

    var pCount = 90, pPos = new Float32Array(pCount * 3), pVel = [];
    for (var i = 0; i < pCount; i++) {
      var a = Math.random() * Math.PI * 2, sp = 0.7 + Math.random() * 1.4;
      pPos[i * 3] = 0; pPos[i * 3 + 1] = 2.8 + Math.random() * 2.5; pPos[i * 3 + 2] = 0;
      pVel.push({ vx: Math.cos(a) * sp, vy: 2.2 + Math.random() * 2.4, vz: Math.sin(a) * sp, phase: Math.random() * 2 });
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    var droplets = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xcff4ff, size: 0.24, transparent: true, opacity: 0.85 }));
    g.add(droplets);

    g.position.set(x, 0, z);
    return {
      group: g,
      update: function (dt, elapsed) {
        var arr = pGeo.attributes.position.array;
        for (var i = 0; i < pCount; i++) {
          var t = (elapsed * 0.85 + pVel[i].phase) % 1.3;
          arr[i * 3] = pVel[i].vx * t;
          arr[i * 3 + 1] = 2.9 + pVel[i].vy * t - 3.6 * t * t;
          arr[i * 3 + 2] = pVel[i].vz * t;
          if (arr[i * 3 + 1] < 0.85) arr[i * 3 + 1] = 0.85;
        }
        pGeo.attributes.position.needsUpdate = true;
      }
    };
  }

  // 6. Animated Central Flagpole
  function buildFlagpole(x, z, mats) {
    var g = new THREE.Group();
    var steel = (mats && mats.steel) || new THREE.MeshStandardMaterial({ color: 0xd0d7de, roughness: 0.25, metalness: 0.85 });
    var gold = (mats && mats.gold) || new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.28, metalness: 0.88 });
    g.add(makeBox(2.2, 0.5, 2.2, (mats && mats.concrete) || new THREE.MeshStandardMaterial({ color: 0xbcb8ae }), 0, 0.25, 0, true, true));
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 15.5, 10), steel);
    pole.position.y = 8.0; pole.castShadow = true; g.add(pole);
    var finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), gold);
    finial.position.y = 15.9; g.add(finial);

    var flagGeo = new THREE.PlaneGeometry(4.2, 2.6, 12, 6);
    flagGeo.translate(2.1, 0, 0);
    var flagMat = new THREE.MeshStandardMaterial({ color: 0x162947, roughness: 0.72, side: THREE.DoubleSide });
    var flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(0.08, 14.3, 0);
    g.add(flagMesh);

    g.position.set(x, 0, z);
    var basePos = flagGeo.attributes.position.array.slice();
    return {
      group: g,
      update: function (dt, elapsed) {
        var pos = flagGeo.attributes.position.array;
        for (var i = 0; i < pos.length; i += 3) {
          var fx = basePos[i];
          pos[i + 2] = Math.sin(elapsed * 3.8 + fx * 1.15) * (fx / 4.2) * 0.36;
        }
        flagGeo.attributes.position.needsUpdate = true;
        flagGeo.computeVertexNormals();
      }
    };
  }

  // 7. Perimeter Boundary Walls around Campus
  function buildPerimeterWalls(wb, mats) {
    var g = new THREE.Group();
    var brick = (mats && mats.brick) || new THREE.MeshStandardMaterial({ color: 0x9b4b3c, roughness: 0.9 });
    var cap = (mats && mats.cream) || new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.85 });
    var h = wb.height, t = wb.thickness;

    function addWall(cx, cz, w, d) {
      g.add(makeBox(w, h, d, brick, cx, h / 2, cz, true, true));
      g.add(makeBox(w + 0.18, 0.25, d + 0.18, cap, cx, h + 0.12, cz, false, true));
    }
    addWall(0, wb.minZ, wb.width, t);
    addWall((wb.minX - 8) / 2, wb.maxZ, -8 - wb.minX, t);
    addWall((8 + wb.maxX) / 2, wb.maxZ, wb.maxX - 8, t);
    addWall(wb.maxX, (wb.minZ - 6) / 2, t, -6 - wb.minZ);
    addWall(wb.maxX, (6 + wb.maxZ) / 2, t, wb.maxZ - 6);
    addWall(wb.minX, (wb.minZ + 104) / 2, t, 104 - wb.minZ);
    addWall(wb.minX, (116 + wb.maxZ) / 2, t, wb.maxZ - 116);
    return g;
  }

  // 8. Main orchestrator
  function populateCampusDetails(scene, layout, mats) {
    var rng = seededRandom(2026);
    var animatedProps = [];

    // Perimeter walls
    scene.add(buildPerimeterWalls(layout.CAMPUS_CONFIG.wallBounds, mats));

    // Tree placements along central promenade, quad, lakefront, and perimeter buffer
    var shadeTrees = [], ashokaTrees = [], ornamentalTrees = [], lilyPads = [];
    // Ashoka avenue along Central Promenade
    for (var z = 120; z >= 12; z -= 16) {
      ashokaTrees.push({ x: -7.5, z: z, scale: 1.0 + rng() * 0.25, rot: rng() * 6.28 });
      ashokaTrees.push({ x: 7.5, z: z, scale: 1.0 + rng() * 0.25, rot: rng() * 6.28 });
    }
    // Shade & ornamental trees around quad lawns
    [
      [-28, -68], [28, -68], [-28, -88], [28, -88], [-34, 130], [34, 130], [-65, 132], [65, 132],
      [-76, 152], [76, 152], [-42, 162], [42, 162], [-86, -68], [86, -68], [-153, -68], [-142, -62],
      [-165, -62], [116, -24], [134, -24], [168, -24], [186, -24], [122, -128], [148, -132], [178, -126]
    ].forEach(function (pt, idx) {
      if (idx % 3 === 0) ornamentalTrees.push({ x: pt[0], z: pt[1], scale: 0.95 + rng() * 0.35, rot: rng() * 6.28 });
      else shadeTrees.push({ x: pt[0], z: pt[1], scale: 0.95 + rng() * 0.4, rot: rng() * 6.28 });
    });
    // Outer greenbelt forest frame
    for (var i = 0; i < 65; i++) {
      var side = i % 4, tx, tz;
      if (side === 0) { tx = -248 + rng() * 496; tz = -210 + rng() * 10; }
      else if (side === 1) { tx = -248 + rng() * 496; tz = 202 + rng() * 10; }
      else if (side === 2) { tx = -250 + rng() * 10; tz = -195 + rng() * 390; }
      else { tx = 240 + rng() * 10; tz = -195 + rng() * 390; }
      if (Math.abs(tx) < 12 && tz > 180) continue;
      shadeTrees.push({ x: tx, z: tz, scale: 1.05 + rng() * 0.55, rot: rng() * 6.28 });
    }
    // Lily pads in duck pond
    for (var lp = 0; lp < 22; lp++) {
      lilyPads.push({ x: 132 + rng() * 46, z: -108 + rng() * 32, scale: 0.7 + rng() * 0.8, rot: rng() * 6.28 });
    }
    scene.add(buildVegetation({ shadeTrees: shadeTrees, ashokaTrees: ashokaTrees, ornamentalTrees: ornamentalTrees, lilyPads: lilyPads }, mats));

    // Streetlights, benches, bins
    var streetlights = [], benches = [], bins = [];
    for (var lz = -135; lz <= 165; lz += 30) {
      if (Math.abs(lz) < 8 || Math.abs(lz - 110) < 8) continue;
      streetlights.push({ x: -93, z: lz, rot: 0 });
      streetlights.push({ x: 93, z: lz, rot: Math.PI });
      if (lz >= 12 && lz <= 125) {
        streetlights.push({ x: -4.8, z: lz, rot: 0 });
        streetlights.push({ x: 4.8, z: lz, rot: Math.PI });
      }
    }
    [
      [-12, -70, Math.PI / 2], [12, -70, -Math.PI / 2], [0, -58, 0], [0, -82, Math.PI],
      [-12, 142, Math.PI / 2], [12, 142, -Math.PI / 2], [136, -42, 0], [168, -42, 0], [176, -66, -Math.PI / 2]
    ].forEach(function (b) { benches.push({ x: b[0], z: b[1], rot: b[2] }); });
    [[-10, 130], [10, 130], [-14, -64], [14, -64], [-34, 48], [32, 48], [130, 16]].forEach(function (p) { bins.push({ x: p[0], z: p[1] }); });

    var furn = buildStreetFurniture({ streetlights: streetlights, benches: benches, bins: bins }, mats);
    scene.add(furn.group);

    // Vehicles in visitor parking, student parking, and bus bay
    var cars = [], buses = [];
    for (var vx = 38; vx <= 70; vx += 4.5) {
      if (rng() > 0.25) cars.push({ x: vx, z: 80, rot: 0 });
      if (rng() > 0.30) cars.push({ x: vx, z: 92, rot: Math.PI });
    }
    for (var sx = -142; sx <= -118; sx += 4.5) {
      if (rng() > 0.35) cars.push({ x: sx, z: 86, rot: Math.PI });
    }
    buses.push({ x: -150, z: 164, rot: Math.PI / 2 });
    buses.push({ x: -136, z: 164, rot: Math.PI / 2 });
    buses.push({ x: -122, z: 164, rot: Math.PI / 2 });
    scene.add(buildVehicles({ cars: cars, buses: buses }));

    // solid objects: trunks, benches, vehicles
    shadeTrees.concat(ornamentalTrees).forEach(function (t) { addSolid(t.x, t.z, 0.8, 0.8, 8); });
    benches.forEach(function (b) {
      var turned = Math.abs(Math.sin(b.rot)) > 0.5;
      addSolid(b.x, b.z, turned ? 0.7 : 2, turned ? 2 : 0.7, 0.8);
    });
    cars.forEach(function (c) { addSolid(c.x, c.z, 2, 4.2, 1.4); });
    buses.forEach(function (b) { addSolid(b.x, b.z, 8.8, 2.6, 3); }); // parked sideways

    // Sports areas & details
    scene.add(buildSportsDetails(layout.SPORTS_AREAS, mats));

    // Quad Fountain (0, -70) & Flagpole (0, 142)
    var fountain = buildCampusFountain(0, -70, mats);
    scene.add(fountain.group);
    animatedProps.push(fountain);

    var flagpole = buildFlagpole(0, 142, mats);
    scene.add(flagpole.group);
    animatedProps.push(flagpole);

    // Twin-bin dustbins (blue/green) & lawn fillers (hedges, picnic tables, cover crates)
    scene.add(buildTwinDustbins());
    scene.add(buildLawnFillers(mats));
    scene.add(buildInstancedGrass(layout));
    var sssFlowers = buildSSSFlowers(layout);
    scene.add(sssFlowers.group);
    animatedProps.push(sssFlowers);

    return {
      animatedProps: animatedProps,
      lampHeadMat: furn.lampHeadMat
    };
  }


  // 7. Twin-Bin Campus Dustbin Stations (Blue Recycle + Green Waste on Steel Post)
  function buildTwinDustbins() {
    var g = new THREE.Group();
    g.name = 'CampusTwinDustbins';
    var coords = [
      // Quad Fountain ring
      [9, -70], [-9, -70], [0, -79], [0, -61],
      // South Plaza & Guard House
      [-14, 174], [14, 174], [-22, 146], [22, 146], [-10, 128], [10, 128],
      // Academic blocks entrances
      [-62, -88], [-44, -88], [62, -88], [44, -88],
      [-62, -22], [-44, -22], [0, -106], [18, -106], [-18, -106],
      // Library, Auditorium, Cafeteria patio
      [-12, -16], [12, -16], [34, 48], [34, 62], [-34, 42], [-34, 56], [-56, 33],
      // Hostels & parking lots
      [-160, -98], [-160, -82], [-160, 44], [-160, 60],
      [34, 86], [74, 86], [-114, 86], [-146, 86],
      // Sports complex, East Evac road & Lakefront
      [118, 22], [118, 72], [182, 22], [182, 86],
      [142, 120], [176, 120], [134, -56], [172, -56]
    ];
    var n = coords.length;
    var postMat = new THREE.MeshStandardMaterial({ color: 0x2a313b, roughness: 0.55, metalness: 0.65 });
    var blueMat = new THREE.MeshStandardMaterial({ color: 0x1d68b8, roughness: 0.5 });
    var greenMat = new THREE.MeshStandardMaterial({ color: 0x248248, roughness: 0.5 });
    var lidMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.7 });

    var imPost = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.065, 1.05, 8), postMat, n);
    var imBlue = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.72, 0.42), blueMat, n);
    var imGreen = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.72, 0.42), greenMat, n);
    var imLid = new THREE.InstancedMesh(new THREE.BoxGeometry(1.06, 0.09, 0.46), lidMat, n);
    var d = new THREE.Object3D();
    for (var i = 0; i < n; i++) {
      var x = coords[i][0], z = coords[i][1];
      var ry = (i % 4) * (Math.PI / 2);
      var cx = Math.cos(ry) * 0.28, sz = -Math.sin(ry) * 0.28;
      d.rotation.set(0, ry, 0);
      d.position.set(x, 0.525, z); d.updateMatrix(); imPost.setMatrixAt(i, d.matrix);
      d.position.set(x - cx, 0.48, z - sz); d.updateMatrix(); imBlue.setMatrixAt(i, d.matrix);
      d.position.set(x + cx, 0.48, z + sz); d.updateMatrix(); imGreen.setMatrixAt(i, d.matrix);
      d.position.set(x, 0.88, z); d.updateMatrix(); imLid.setMatrixAt(i, d.matrix);
    }
    g.add(imPost, imBlue, imGreen, imLid);
    return g;
  }

  // 8. Lawn Fillers: Shrub Hedges, Picnic Tables, Cover Crates & Planters (eliminates empty zones)
  function buildLawnFillers(mats) {
    var g = new THREE.Group();
    g.name = 'CampusLawnFillers';
    var woodMat = (mats && mats.wood) || new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.88 });
    var concreteMat = (mats && mats.concrete) || new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.85 });
    var crateMat = new THREE.MeshStandardMaterial({ color: 0x8b6a42, roughness: 0.9 });
    var d = new THREE.Object3D();

    // Paved stone footpaths connecting open lawns, hostels, lakefront, Evac LZ & South Plaza
    var pathMat = (mats && mats.sidewalk) || new THREE.MeshStandardMaterial({ color: 0xb7b1a5, roughness: 0.92 });
    // Exact road-edge-to-road-edge & door-to-bridge snapped footpaths with raised concrete curbs
    var footpaths = [
      // South Plaza <-> West/East Ring Roads (exact edges: -95..-21 and 21..95)
      [-58, 142, 74, 3.6, 0], [58, 142, 74, 3.6, 0],
      // Hostels <-> West Ring Road (exact edges: -164..-105)
      [-134.5, -98, 59, 3.6, 0], [-134.5, 44, 59, 3.6, 0],
      // Cafeteria/Auditorium <-> Ring Roads (-95..-3 and 3..95)
      [-49, 48, 92, 3.6, 0], [49, 48, 92, 3.6, 0],
      // Duck Pond Bridge East-West approaches (connects east_ring 105 <-> bridge 133..171 <-> far_east 201)
      [119, -74, 28, 3.8, 0], [186, -74, 30, 3.8, 0],
      // East Evac Helipad approach paths (exact span: east_ring 105 <-> pad <-> far_east 201)
      [120, -28, 30, 3.8, 0], [181, -28, 40, 3.8, 0],
      // Helipad North-South connector (Duck Pond bank -74 <-> central_ew_road -5)
      [148, -52, 3.8, 22, 0], [148, -10.5, 3.8, 11, 0],
      // Central Quad <-> Ring Roads (-95..-60 and 60..95)
      [-77.5, -70, 35, 3.6, 0], [77.5, -70, 35, 3.6, 0]
    ];
    // Export snapped footpaths for grass/flower exclusion checks
    g.userData.footpaths = footpaths;

    var curbMat = new THREE.MeshStandardMaterial({ color: 0x7c786e, roughness: 0.92 });
    var imPath = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.10, 1), pathMat, footpaths.length);
    var imCurb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.13, 1), curbMat, footpaths.length * 2);
    footpaths.forEach(function (fp, i) {
      var x = fp[0], z = fp[1], w = fp[2], dp = fp[3];
      d.rotation.set(0, 0, 0);
      d.position.set(x, 0.05, z); d.scale.set(w, 1, dp); d.updateMatrix(); imPath.setMatrixAt(i, d.matrix);
      // Raised left/right curb lips along the long axis so every footpath reads sharply
      if (w >= dp) {
        d.position.set(x, 0.065, z - dp / 2 - 0.14); d.scale.set(w, 1, 0.28); d.updateMatrix(); imCurb.setMatrixAt(i * 2, d.matrix);
        d.position.set(x, 0.065, z + dp / 2 + 0.14); d.scale.set(w, 1, 0.28); d.updateMatrix(); imCurb.setMatrixAt(i * 2 + 1, d.matrix);
      } else {
        d.position.set(x - w / 2 - 0.14, 0.065, z); d.scale.set(0.28, 1, dp); d.updateMatrix(); imCurb.setMatrixAt(i * 2, d.matrix);
        d.position.set(x + w / 2 + 0.14, 0.065, z); d.scale.set(0.28, 1, dp); d.updateMatrix(); imCurb.setMatrixAt(i * 2 + 1, d.matrix);
      }
    });
    g.add(imPath, imCurb);

    // Extra dense natural tree groves filling empty green spaces (batched InstancedMesh)
    var trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.94 });
    var leafA = new THREE.MeshStandardMaterial({ color: 0x2d622e, roughness: 0.88 });
    var leafB = new THREE.MeshStandardMaterial({ color: 0x3b7a37, roughness: 0.88 });
    var extraTrees = [];
    var s = 98765;
    function trng() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }

    var groveZones = [
      { cx: -78, cz: 146, rx: 32, rz: 22, count: 16 },
      { cx: 72, cz: 148, rx: 32, rz: 22, count: 16 },
      { cx: -118, cz: 14, rx: 22, rz: 26, count: 12 },
      { cx: -124, cz: -66, rx: 18, rz: 24, count: 11 },
      { cx: -214, cz: -28, rx: 10, rz: 58, count: 14 },
      { cx: -214, cz: 140, rx: 10, rz: 36, count: 10 },
      { cx: 214, cz: -38, rx: 10, rz: 82, count: 16 },
      { cx: 118, cz: -140, rx: 34, rz: 18, count: 14 },
      { cx: -118, cz: -140, rx: 34, rz: 18, count: 14 },
      { cx: 186, cz: -136, rx: 22, rz: 16, count: 10 },
      { cx: 102, cz: -28, rx: 12, rz: 28, count: 9 },
      { cx: 0, cz: -168, rx: 95, rz: 12, count: 22 },
      { cx: 0, cz: 174, rx: 85, rz: 10, count: 14 }
    ];
    groveZones.forEach(function (gz) {
      for (var k = 0; k < gz.count; k++) {
        var tx = gz.cx + (trng() - 0.5) * 2 * gz.rx;
        var tz = gz.cz + (trng() - 0.5) * 2 * gz.rz;
        // Keep central gate approach clear
        if (Math.abs(tx) < 16 && tz > 130) continue;
        // Keep East Evac Helipad pad clear
        if (Math.hypot(tx - 148, tz + 28) < 22) continue;
        extraTrees.push([tx, tz, 0.78 + trng() * 0.58, trng() > 0.5 ? 0 : 1]);
      }
    });
    // Procedural alpha-cutout pine/needle branch card texture (individual needles, zero external PNG!)
    function makeNeedleBranchTexture(baseHex, tipHex) {
      var S = 256;
      var c = document.createElement('canvas'); c.width = S; c.height = S;
      var ctx = c.getContext('2d');
      ctx.clearRect(0, 0, S, S);
      var nrng = (function (sd) {
        return function () { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
      })(baseHex.charCodeAt(1) * 997 + 13);

      // Draw central woody twig + 7 side branchlets bristling with individual needles
      function drawTwig(x0, y0, angle, len, width, depth) {
        var x1 = x0 + Math.cos(angle) * len;
        var y1 = y0 + Math.sin(angle) * len;
        ctx.strokeStyle = '#3f2c1b';
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();

        // Individual needles fanning along both sides of the branchlet
        var steps = Math.max(8, Math.floor(len / 3.4));
        for (var i = 1; i <= steps; i++) {
          var t = i / steps;
          var bx = x0 + (x1 - x0) * t;
          var by = y0 + (y1 - y0) * t;
          var nLen = (depth === 0 ? 18 : 13) * (1.0 - t * 0.35) * (0.8 + nrng() * 0.45);
          [-1, 1].forEach(function (side) {
            var na = angle + side * (0.55 + nrng() * 0.55);
            ctx.strokeStyle = (nrng() > 0.42) ? baseHex : tipHex;
            ctx.lineWidth = 1.8 + nrng() * 1.1;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(na) * nLen, by + Math.sin(na) * nLen);
            ctx.stroke();
          });
        }
        if (depth === 0) {
          for (var b = 0.22; b <= 0.88; b += 0.22) {
            var sx = x0 + (x1 - x0) * b, sy = y0 + (y1 - y0) * b;
            var bl = len * (0.52 - b * 0.28);
            drawTwig(sx, sy, angle - 0.62 - nrng() * 0.2, bl, width * 0.6, 1);
            drawTwig(sx, sy, angle + 0.62 + nrng() * 0.2, bl, width * 0.6, 1);
          }
        }
      }
      drawTwig(S * 0.5, S * 0.94, -Math.PI / 2, S * 0.82, 5.5, 0);
      var tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    var branchMatA = new THREE.MeshStandardMaterial({
      map: makeNeedleBranchTexture('#244f27', '#3f763a'),
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.88
    });
    var branchMatB = new THREE.MeshStandardMaterial({
      map: makeNeedleBranchTexture('#2c5e2c', '#508943'),
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.88
    });

    var shadowDiscMat = new THREE.MeshBasicMaterial({ color: 0x0b160c, transparent: true, opacity: 0.28, depthWrite: false });
    var imTr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.34, 7.6, 7), trunkMat, extraTrees.length);
    var imSh = new THREE.InstancedMesh(new THREE.CircleGeometry(3.2, 12), shadowDiscMat, extraTrees.length);

    // 5 tiered branch whorls x 4 radiating needle cards = 20 crisp alpha-cut branch cards per tree!
    var tiers = [
      { y: 2.3, r: 1.55, w: 3.1, l: 3.4, tilt: 1.18 },
      { y: 3.5, r: 1.32, w: 2.7, l: 3.0, tilt: 1.14 },
      { y: 4.7, r: 1.05, w: 2.25, l: 2.55, tilt: 1.08 },
      { y: 5.8, r: 0.78, w: 1.8, l: 2.1, tilt: 1.00 },
      { y: 6.8, r: 0.48, w: 1.3, l: 1.6, tilt: 0.88 }
    ];
    var cardsPerTree = tiers.length * 4;
    var totalCards = extraTrees.length * cardsPerTree;
    var halfA = Math.ceil(totalCards / 2);
    var halfB = totalCards - halfA;
    var cardGeo = new THREE.PlaneGeometry(1, 1);
    cardGeo.translate(0, 0.5, 0); // pivot at branch stem attached to trunk!
    var imBrA = new THREE.InstancedMesh(cardGeo, branchMatA, halfA);
    var imBrB = new THREE.InstancedMesh(cardGeo, branchMatB, halfB);
    var ba = 0, bb = 0;

    extraTrees.forEach(function (t, i) {
      var sc = t[2], rot = trng() * 6.28;
      // Grounded contact shadow disc
      d.rotation.set(-Math.PI / 2, 0, 0);
      d.position.set(t[0], 0.055, t[1]); d.scale.set(sc, sc, 1); d.updateMatrix(); imSh.setMatrixAt(i, d.matrix);
      // Tapered pine trunk
      d.rotation.set((trng() - 0.5) * 0.04, rot, (trng() - 0.5) * 0.04);
      d.position.set(t[0], 3.7 * sc, t[1]); d.scale.set(sc, sc, sc); d.updateMatrix(); imTr.setMatrixAt(i, d.matrix);
      // Radiating alpha-cut branch needle cards around trunk at each whorl
      for (var ti = 0; ti < tiers.length; ti++) {
        var tr = tiers[ti];
        for (var c = 0; c < 4; c++) {
          var ang = rot + ti * 0.78 + c * (Math.PI / 2) + (trng() - 0.5) * 0.35;
          d.position.set(t[0] + Math.sin(ang) * 0.14 * sc, tr.y * sc, t[1] + Math.cos(ang) * 0.14 * sc);
          d.rotation.order = 'YXZ';
          d.rotation.set(tr.tilt + (trng() - 0.5) * 0.16, ang, (trng() - 0.5) * 0.18);
          d.scale.set(tr.w * sc, tr.l * sc, 1);
          d.updateMatrix();
          if ((i + ti + c) % 2 === 0 && ba < halfA) imBrA.setMatrixAt(ba++, d.matrix);
          else if (bb < halfB) imBrB.setMatrixAt(bb++, d.matrix);
          else imBrA.setMatrixAt(ba++, d.matrix);
        }
      }
    });
    g.add(imSh, imTr, imBrA, imBrB);

    // Subtle zebra crosswalks at major campus intersections
    var stripeMat = new THREE.MeshBasicMaterial({ color: 0xe6e2d6, transparent: true, opacity: 0.78 });
    var cwPos = [
      [0, 122, true], [0, 86, true], [0, 26, true], [0, -18, true],
      [0, -96, true], [-32, 0, false], [32, 0, false], [92, 0, false],
      [-92, 0, false], [0, 174, true]
    ];
    var stripesPerCW = 5;
    var imCW = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 1), stripeMat, cwPos.length * stripesPerCW);
    var cwi = 0;
    cwPos.forEach(function (cw) {
      for (var k = -2; k <= 2; k++) {
        d.rotation.set(0, 0, 0);
        if (cw[2]) {
          d.position.set(cw[0] + k * 1.75, 0.068, cw[1]);
          d.scale.set(0.85, 1, 3.4);
        } else {
          d.position.set(cw[0], 0.068, cw[1] + k * 1.75);
          d.scale.set(3.4, 1, 0.85);
        }
        d.updateMatrix();
        imCW.setMatrixAt(cwi++, d.matrix);
      }
    });
    g.add(imCW);

    // Warm footpath bollard lights guiding players cleanly at dusk/night/blackout
    var bollardCoords = [
      [-10, 152], [10, 152], [-10, 122], [10, 122],
      [-36, 138], [36, 138], [-76, 138], [76, 138],
      [-120, 48], [-120, -36], [118, -28], [134, -28],
      [148, -48], [148, -10], [104, -56], [104, 12],
      [-26, -54], [26, -54], [-26, -86], [26, -86],
      [-48, -148], [0, -148], [48, -148], [96, -148], [-96, -148]
    ];
    var bolBodyMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.5, metalness: 0.7 });
    var bolGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd180 });
    var imBolB = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.92, 8), bolBodyMat, bollardCoords.length);
    var imBolG = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.10, 0.10, 0.18, 8), bolGlowMat, bollardCoords.length);
    bollardCoords.forEach(function (bc, i) {
      d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
      d.position.set(bc[0], 0.46, bc[1]); d.updateMatrix(); imBolB.setMatrixAt(i, d.matrix);
      d.position.set(bc[0], 0.88, bc[1]); d.updateMatrix(); imBolG.setMatrixAt(i, d.matrix);
    });
    g.add(imBolB, imBolG);

    // Painted parking stall lines for Visitor & Student parking lots
    var stallLines = [];
    for (var vx = 34; vx <= 74; vx += 4.5) {
      stallLines.push([vx, 79, 0.18, 5.2]);
      stallLines.push([vx, 93, 0.18, 5.2]);
    }
    for (var sx = -146; sx <= -114; sx += 4.5) {
      stallLines.push([sx, 86, 0.18, 5.6]);
    }
    var imStall = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.04, 1), stripeMat, stallLines.length);
    stallLines.forEach(function (sl, i) {
      d.rotation.set(0, 0, 0);
      d.position.set(sl[0], 0.068, sl[1]);
      d.scale.set(sl[2], 1, sl[3]);
      d.updateMatrix();
      imStall.setMatrixAt(i, d.matrix);
    });
    g.add(imStall);

    // Scattered fallen dry leaves & small litter patches (subtle apocalypse neglect)
    var leafDebrisMat = new THREE.MeshStandardMaterial({ color: 0x7a5c38, roughness: 0.96, side: THREE.DoubleSide });
    var debCount = 160;
    var imDeb = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.55, 0.38), leafDebrisMat, debCount);
    for (var db = 0; db < debCount; db++) {
      d.position.set((trng() - 0.5) * 380, 0.075, (trng() - 0.5) * 320);
      d.rotation.set(-Math.PI / 2, trng() * 6.28, 0);
      var ds = 0.7 + trng() * 1.1;
      d.scale.set(ds, ds, 1);
      d.updateMatrix();
      imDeb.setMatrixAt(db, d.matrix);
    }
    g.add(imDeb);

    // Outdoor student picnic tables on lawns & cafeteria courtyard
    var tables = [
      [-36, -64], [-42, -64], [36, -64], [42, -64],
      [-40, 24], [-48, 24], [-56, 24], [-64, 24],
      [-86, 44], [-86, 52], [-86, 60],
      [-150, -42], [-150, -34], [-150, -26],
      [78, 128], [86, 128], [78, 138], [86, 138],
      [-82, 146], [-72, 146], [56, 142], [66, 142],
      [112, -82], [112, -74], [184, -44], [192, -44]
    ];
    var imTop = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.14, 1.2), woodMat, tables.length);
    var imBench = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.12, 0.36), woodMat, tables.length * 2);
    var imLeg = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, 0.78, 0.14), concreteMat, tables.length);
    tables.forEach(function (t, i) {
      d.rotation.set(0, i % 3 === 0 ? 0.2 : 0, 0);
      d.scale.set(1, 1, 1);
      d.position.set(t[0], 0.80, t[1]); d.updateMatrix(); imTop.setMatrixAt(i, d.matrix);
      d.position.set(t[0], 0.39, t[1]); d.updateMatrix(); imLeg.setMatrixAt(i, d.matrix);
      d.position.set(t[0], 0.48, t[1] - 0.85); d.updateMatrix(); imBench.setMatrixAt(i * 2, d.matrix);
      d.position.set(t[0], 0.48, t[1] + 0.85); d.updateMatrix(); imBench.setMatrixAt(i * 2 + 1, d.matrix);
    });
    g.add(imTop, imBench, imLeg);

    // Tactical wooden supply crates / concrete planters for zombie cover across open lawns
    var crates = [
      [-26, 142], [28, 142], [-96, 124], [96, 118],
      [-92, -26], [-92, -84], [92, -84], [96, -24],
      [-148, -68], [-148, 16], [116, -28], [186, -28],
      [88, 52], [96, 58], [-28, 16], [28, 16],
      [-68, -148], [68, -148], [-148, -138], [188, 12]
    ];
    var imCrate = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 1.15, 1.1), crateMat, crates.length);
    tables.forEach(function (t) { addSolid(t[0], t[1], 2.6, 1.2, 0.87); });
    crates.forEach(function (c, i) {
      addSolid(c[0], c[1], 1.3, 1.3, 1.15);
      d.position.set(c[0], 0.575, c[1]);
      d.rotation.set(0, (i * 0.7) % 3.14, 0);
      d.scale.set(1, 1, 1);
      d.updateMatrix();
      imCrate.setMatrixAt(i, d.matrix);
    });
    g.add(imCrate);

    return g;
  }


  // Shared exact surface exclusion check for grass & flowers (prevents props on roads/footpaths!)
  var SNAPPED_FOOTPATHS = [
    [-58, 142, 74, 3.6], [58, 142, 74, 3.6],
    [-134.5, -98, 59, 3.6], [-134.5, 44, 59, 3.6],
    [-49, 48, 92, 3.6], [49, 48, 92, 3.6],
    [119, -74, 28, 3.8], [186, -74, 30, 3.8],
    [120, -28, 30, 3.8], [181, -28, 40, 3.8],
    [148, -52, 3.8, 22], [148, -10.5, 3.8, 11],
    [-77.5, -70, 35, 3.6], [77.5, -70, 35, 3.6]
  ];
  function isCampusSurfaceBlocked(layout, x, z, pad) {
    pad = pad || 1.0;
    if (Math.hypot(x - 148, z + 28) < 16 + pad) return true; // East Evac Helipad
    if (Math.hypot(x, z + 70) < 8.0 + pad) return true;      // Quad Fountain
    for (var fi = 0; fi < SNAPPED_FOOTPATHS.length; fi++) {
      var fp = SNAPPED_FOOTPATHS[fi];
      if (Math.abs(x - fp[0]) < fp[2] / 2 + pad && Math.abs(z - fp[1]) < fp[3] / 2 + pad) return true;
    }
    if (layout) {
      var blds = layout.BUILDINGS || [];
      for (var i = 0; i < blds.length; i++) {
        var b = blds[i];
        if (Math.abs(x - b.x) < b.width / 2 + pad + 1.0 && Math.abs(z - b.z) < b.depth / 2 + pad + 1.0) return true;
      }
      var rds = layout.ROADS || [];
      for (var j = 0; j < rds.length; j++) {
        var r = rds[j];
        if (Math.abs(x - r.x) < r.width / 2 + pad && Math.abs(z - r.z) < r.depth / 2 + pad) return true;
      }
      var wks = layout.WALKWAYS || [];
      for (var k = 0; k < wks.length; k++) {
        var w = wks[k];
        if (Math.abs(x - w.x) < w.width / 2 + pad && Math.abs(z - w.z) < w.depth / 2 + pad) return true;
      }
      var sps = layout.SPORTS_AREAS || [];
      for (var s = 0; s < sps.length; s++) {
        var sp = sps[s];
        if (Math.abs(x - sp.x) < sp.width / 2 + pad + 0.8 && Math.abs(z - sp.z) < sp.depth / 2 + pad + 0.8) return true;
      }
      if (layout.WATER_BODIES && layout.WATER_BODIES[0]) {
        var segs = layout.WATER_BODIES[0].segments || [];
        for (var m = 0; m < segs.length; m++) {
          var sg = segs[m];
          var dx = (x - sg.x) / (sg.width / 2 + pad + 0.8);
          var dz = (z - sg.z) / (sg.depth / 2 + pad + 0.8);
          if (dx * dx + dz * dz < 1.0) return true;
        }
      }
    }
    return false;
  }

  // 9. Instanced Grass Field: 3,200 crossed alpha-cut tufts in 1 draw call (zero blades on roads/buildings/pool!)
  function buildInstancedGrass(layout) {
    var g = new THREE.Group();
    g.name = 'InstancedGrassField';

    // Procedural alpha-cutout tuft texture (7 tapered grass blades)
    var S = 128;
    var c = document.createElement('canvas'); c.width = S; c.height = S;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, S, S);
    var blades = [
      { x: 18, h: 78, lean: -14, w: 9, col: '#2f6027' },
      { x: 34, h: 102, lean: -9, w: 10, col: '#3c7730' },
      { x: 50, h: 118, lean: -3, w: 11, col: '#4a8a38' },
      { x: 64, h: 122, lean: 2, w: 11, col: '#55963e' },
      { x: 78, h: 108, lean: 8, w: 10, col: '#427f33' },
      { x: 94, h: 92, lean: 14, w: 9, col: '#356a2c' },
      { x: 110, h: 74, lean: 18, w: 8, col: '#2a5824' }
    ];
    blades.forEach(function (b) {
      var grad = ctx.createLinearGradient(0, S, 0, S - b.h);
      grad.addColorStop(0, '#1f3f1a');
      grad.addColorStop(0.55, b.col);
      grad.addColorStop(1, '#79a84f');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(b.x - b.w / 2, S);
      ctx.quadraticCurveTo(b.x + b.lean * 0.4, S - b.h * 0.55, b.x + b.lean, S - b.h);
      ctx.quadraticCurveTo(b.x + b.w / 2 + b.lean * 0.35, S - b.h * 0.5, b.x + b.w / 2, S);
      ctx.closePath();
      ctx.fill();
    });
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;

    // Crossed 2-plane tuft geometry (looks full from every 360° angle with only 4 tris/tuft)
    var p1 = new THREE.PlaneGeometry(0.95, 0.72);
    p1.translate(0, 0.34, 0);
    var p2 = p1.clone();
    p2.rotateY(Math.PI / 2);

    var p1Pos = p1.attributes.position.array, p2Pos = p2.attributes.position.array;
    var p1Uv = p1.attributes.uv.array, p2Uv = p2.attributes.uv.array;
    var p1N = p1.attributes.normal.array, p2N = p2.attributes.normal.array;
    var mergedPos = new Float32Array(p1Pos.length + p2Pos.length);
    mergedPos.set(p1Pos, 0); mergedPos.set(p2Pos, p1Pos.length);
    var mergedUv = new Float32Array(p1Uv.length + p2Uv.length);
    mergedUv.set(p1Uv, 0); mergedUv.set(p2Uv, p1Uv.length);
    var mergedN = new Float32Array(p1N.length + p2N.length);
    mergedN.set(p1N, 0); mergedN.set(p2N, p1N.length);
    var idx1 = p1.index.array, idx2 = p2.index.array;
    var vOff = p1.attributes.position.count;
    var mergedIdx = new Uint16Array(idx1.length + idx2.length);
    mergedIdx.set(idx1, 0);
    for (var ii = 0; ii < idx2.length; ii++) mergedIdx[idx1.length + ii] = idx2[ii] + vOff;

    var tuftGeo = new THREE.BufferGeometry();
    tuftGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    tuftGeo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
    tuftGeo.setAttribute('normal', new THREE.BufferAttribute(mergedN, 3));
    tuftGeo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));

    var tuftMat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.92
    });

    // Exclusion check: skip buildings, roads, walkways, sports fields, pond & East Evac Helipad
    function isBlocked(x, z) {
      if (Math.hypot(x - 148, z + 28) < 16) return true; // Evac Helipad
      if (Math.hypot(x, z + 70) < 9.5) return true;      // Quad Fountain
      if (layout) {
        var blds = layout.BUILDINGS || [];
        for (var i = 0; i < blds.length; i++) {
          var b = blds[i];
          if (Math.abs(x - b.x) < b.width / 2 + 1.5 && Math.abs(z - b.z) < b.depth / 2 + 1.5) return true;
        }
        var rds = layout.ROADS || [];
        for (var j = 0; j < rds.length; j++) {
          var r = rds[j];
          if (Math.abs(x - r.x) < r.width / 2 + 0.6 && Math.abs(z - r.z) < r.depth / 2 + 0.6) return true;
        }
        var wks = layout.WALKWAYS || [];
        for (var k = 0; k < wks.length; k++) {
          var w = wks[k];
          if (Math.abs(x - w.x) < w.width / 2 + 0.5 && Math.abs(z - w.z) < w.depth / 2 + 0.5) return true;
        }
        var sps = layout.SPORTS_AREAS || [];
        for (var s = 0; s < sps.length; s++) {
          var sp = sps[s];
          if (Math.abs(x - sp.x) < sp.width / 2 + 1.2 && Math.abs(z - sp.z) < sp.depth / 2 + 1.2) return true;
        }
        if (layout.WATER_BODIES && layout.WATER_BODIES[0]) {
          var segs = layout.WATER_BODIES[0].segments || [];
          for (var m = 0; m < segs.length; m++) {
            var sg = segs[m];
            var dx = (x - sg.x) / (sg.width / 2 + 1.5);
            var dz = (z - sg.z) / (sg.depth / 2 + 1.5);
            if (dx * dx + dz * dz < 1.0) return true;
          }
        }
      }
      return false;
    }

    var targetCount = 3200;
    var placements = [];
    var gs = 13579;
    function grng() { gs = (gs * 1664525 + 1013904223) >>> 0; return gs / 4294967296; }
    var attempts = 0;
    while (placements.length < targetCount && attempts < targetCount * 6) {
      attempts++;
      var gx = (grng() - 0.5) * 440;
      var gz = (grng() - 0.5) * 370;
      if (isCampusSurfaceBlocked(layout, gx, gz, 0.8)) continue;
      placements.push([gx, gz, 0.72 + grng() * 0.78, grng() * 6.28]);
    }

    var im = new THREE.InstancedMesh(tuftGeo, tuftMat, placements.length);
    var d = new THREE.Object3D();
    var cObj = new THREE.Color();
    for (var i = 0; i < placements.length; i++) {
      var p = placements[i];
      d.position.set(p[0], 0.01, p[1]);
      d.rotation.set(0, p[3], 0);
      d.scale.set(p[2], p[2] * (0.85 + grng() * 0.35), p[2]);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
      // Per-instance natural color variation (fresh green -> dry olive patches)
      cObj.setHSL(0.24 + (grng() - 0.5) * 0.07, 0.45 + grng() * 0.22, 0.76 + (grng() - 0.5) * 0.22);
      if (im.setColorAt) im.setColorAt(i, cObj);
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    g.add(im);
    return g;
  }


  // 10. Subsurface-Scattering (SSS) Wildflowers: backlit translucent petals (1 draw call!)
  function buildSSSFlowers(layout) {
    var g = new THREE.Group();
    g.name = 'SSSFlowers';

    // Procedural alpha-cutout 5-petal blossom + thin stem texture
    var S = 128;
    var c = document.createElement('canvas'); c.width = S; c.height = S;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, S, S);
    // Stem
    ctx.strokeStyle = '#2f5d28';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(S / 2, S); ctx.quadraticCurveTo(S / 2 - 4, S * 0.65, S / 2, S * 0.36); ctx.stroke();
    // 2 small leaves
    ctx.fillStyle = '#3a7230';
    ctx.beginPath(); ctx.ellipse(S / 2 - 14, S * 0.72, 16, 7, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(S / 2 + 14, S * 0.64, 15, 6.5, 0.45, 0, Math.PI * 2); ctx.fill();
    // 5 bright white petals (tinted per-instance via instanceColor!)
    ctx.fillStyle = '#ffffff';
    for (var p = 0; p < 5; p++) {
      var a = (p / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(S / 2 + Math.cos(a) * 18, S * 0.34 + Math.sin(a) * 18, 13, 18, a + Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Warm golden stamen center
    ctx.fillStyle = '#ffbe3d';
    ctx.beginPath(); ctx.arc(S / 2, S * 0.34, 9, 0, Math.PI * 2); ctx.fill();

    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;

    // Crossed 2-plane blossom geometry so flowers read full from 360°
    var p1 = new THREE.PlaneGeometry(0.58, 0.72); p1.translate(0, 0.34, 0);
    var p2 = p1.clone(); p2.rotateY(Math.PI / 2);
    var mPos = new Float32Array(p1.attributes.position.array.length * 2);
    mPos.set(p1.attributes.position.array, 0); mPos.set(p2.attributes.position.array, p1.attributes.position.array.length);
    var mUv = new Float32Array(p1.attributes.uv.array.length * 2);
    mUv.set(p1.attributes.uv.array, 0); mUv.set(p2.attributes.uv.array, p1.attributes.uv.array.length);
    var mN = new Float32Array(p1.attributes.normal.array.length * 2);
    mN.set(p1.attributes.normal.array, 0); mN.set(p2.attributes.normal.array, p1.attributes.normal.array.length);
    var vo = p1.attributes.position.count;
    var mIdx = new Uint16Array(p1.index.array.length * 2);
    mIdx.set(p1.index.array, 0);
    for (var ii = 0; ii < p2.index.array.length; ii++) mIdx[p1.index.array.length + ii] = p2.index.array[ii] + vo;

    var fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    fGeo.setAttribute('uv', new THREE.BufferAttribute(mUv, 2));
    fGeo.setAttribute('normal', new THREE.BufferAttribute(mN, 3));
    fGeo.setIndex(new THREE.BufferAttribute(mIdx, 1));

    var uniforms = {
      uMap: { value: tex },
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.55, -0.7).normalize() },
      uSunColor: { value: new THREE.Color(0xffe0a8) },
      uSssStrength: { value: 1.35 }
    };

    var sssMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      side: THREE.DoubleSide,
      vertexShader: [
        'uniform float uTime;',
        'varying vec2 vUv;',
        'varying vec3 vColor;',
        'varying vec3 vWorldPos;',
        'varying vec3 vWorldN;',
        'void main() {',
        '  vUv = uv;',
        '  #ifdef USE_INSTANCING_COLOR',
        '    vColor = instanceColor;',
        '  #else',
        '    vColor = vec3(1.0);',
        '  #endif',
        '  vec3 p = position;',
        '  vec4 wOrigin = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
        '  float sway = sin(uTime * 1.9 + wOrigin.x * 0.23 + wOrigin.z * 0.19) * 0.06 * uv.y;',
        '  p.x += sway;',
        '  vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);',
        '  vWorldPos = wp.xyz;',
        '  vWorldN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D uMap;',
        'uniform vec3 uSunDir;',
        'uniform vec3 uSunColor;',
        'uniform float uSssStrength;',
        'varying vec2 vUv;',
        'varying vec3 vColor;',
        'varying vec3 vWorldPos;',
        'varying vec3 vWorldN;',
        'void main() {',
        '  vec4 texel = texture2D(uMap, vUv);',
        '  if (texel.a < 0.35) discard;',
        '  vec3 baseCol = texel.rgb * vColor;',
        '  vec3 N = normalize(vWorldN);',
        '  vec3 L = normalize(uSunDir);',
        '  vec3 V = normalize(cameraPosition - vWorldPos);',
        '  // Wrap diffuse + backlit subsurface scattering glow through translucent petals',
        '  float wrapDiff = max(0.0, abs(dot(N, L)) * 0.55 + 0.45);',
        '  float backScatter = pow(clamp(dot(V, -L), 0.0, 1.0), 2.8);',
        '  float petalMask = smoothstep(0.45, 0.72, vUv.y);',
        '  vec3 sss = uSunColor * baseCol * (backScatter * 1.25 + 0.22) * uSssStrength * petalMask;',
        '  vec3 col = baseCol * (0.42 + 0.58 * wrapDiff) + sss;',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });

    // Scatter 900 flowers in natural clusters near fountain, duck pond, footpaths & lawns
    var centers = [
      { x: 0, z: -70, r: 16, n: 90, minR: 7.4 },
      { x: 152, z: -74, r: 34, n: 95, minR: 18 },
      { x: -32, z: -52, r: 18, n: 55, minR: 0 },
      { x: 32, z: -52, r: 18, n: 55, minR: 0 },
      { x: -64, z: 138, r: 28, n: 85, minR: 0 },
      { x: 64, z: 138, r: 28, n: 85, minR: 0 },
      { x: -120, z: 18, r: 22, n: 75, minR: 0 },
      { x: -124, z: -64, r: 20, n: 65, minR: 0 },
      { x: 102, z: -28, r: 16, n: 65, minR: 0 },
      { x: 0, z: -156, r: 58, n: 110, minR: 0 },
      { x: -84, z: 48, r: 18, n: 60, minR: 0 },
      { x: 84, z: 48, r: 18, n: 60, minR: 0 }
    ];
    var palette = [0xffb703, 0xff4d6d, 0xc77dff, 0xfff3d6, 0xfb8500];
    var fs = 44221;
    function frng() { fs = (fs * 1664525 + 1013904223) >>> 0; return fs / 4294967296; }

    var items = [];
    centers.forEach(function (ct) {
      for (var k = 0; k < ct.n; k++) {
        var ang = frng() * Math.PI * 2;
        var rad = ct.minR + Math.sqrt(frng()) * (ct.r - ct.minR);
        var fx = ct.x + Math.cos(ang) * rad;
        var fz = ct.z + Math.sin(ang) * rad;
        if (isCampusSurfaceBlocked(layout, fx, fz, 1.1)) continue; // keep roads, footpaths & buildings 100% clear
        items.push([fx, fz, 0.72 + frng() * 0.62, frng() * 6.28, palette[Math.floor(frng() * palette.length)]]);
      }
    });

    var im = new THREE.InstancedMesh(fGeo, sssMat, items.length);
    var d = new THREE.Object3D();
    var col = new THREE.Color();
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      d.position.set(it[0], 0.02, it[1]);
      d.rotation.set(0, it[3], 0);
      d.scale.set(it[2], it[2], it[2]);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
      col.setHex(it[4]);
      if (im.setColorAt) im.setColorAt(i, col);
    }
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    g.add(im);

    return {
      group: g,
      update: function (dt, elapsed) {
        uniforms.uTime.value = elapsed;
      }
    };
  }

  global.CAMPUS_PROPS = {
    buildVegetation: buildVegetation,
    buildStreetFurniture: buildStreetFurniture,
    buildVehicles: buildVehicles,
    buildSportsDetails: buildSportsDetails,
    buildCampusFountain: buildCampusFountain,
    buildFlagpole: buildFlagpole,
    populateCampusDetails: populateCampusDetails
  };
})(window);
