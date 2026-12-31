/* ============================================================================
 * src/architecture/buildings3d.js
 * Agent 2: 3D Architecture & Geometry Engineer
 * Three.js r128 — Plain global THREE, NO ES imports, NO addons/.
 * Global export: window.CAMPUS_ARCH
 * ============================================================================ */
(function (global) {
  'use strict';

  var _fallbackCache = {};
  var _unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  var _unitCylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  var _clockTexCache = null;
  var _signTexCache = {};
  var _dummy = new THREE.Object3D();

  var FALLBACK_DEFS = {
    brick: { color: 0x9b4b3c, roughness: 0.88, metalness: 0.04 },
    concrete: { color: 0xb7bcc2, roughness: 0.90, metalness: 0.02 },
    plaster: { color: 0xe8e2d5, roughness: 0.85, metalness: 0.01 },
    cream: { color: 0xf2e9d8, roughness: 0.82, metalness: 0.02 },
    darkSlate: { color: 0x2f3640, roughness: 0.72, metalness: 0.12 },
    roofTile: { color: 0x8f3a2e, roughness: 0.78, metalness: 0.05 },
    glass: { color: 0x7fb5d6, roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.68 },
    glassNight: { color: 0xffe4a1, roughness: 0.25, metalness: 0.20, emissive: 0xffb84d, emissiveIntensity: 0.25 },
    steel: { color: 0x6f7782, roughness: 0.38, metalness: 0.78 },
    wood: { color: 0x7a5230, roughness: 0.80, metalness: 0.05 },
    gold: { color: 0xd4a63a, roughness: 0.28, metalness: 0.88 },
    navy: { color: 0x1d2d50, roughness: 0.72, metalness: 0.08 },
    burgundy: { color: 0x6e1f2d, roughness: 0.75, metalness: 0.06 },
    poolWater: { color: 0x2aa8d8, roughness: 0.10, metalness: 0.25, transparent: true, opacity: 0.82 }
  };

  function getMat(mats, key) {
    if (mats && mats[key]) return mats[key];
    if (_fallbackCache[key]) return _fallbackCache[key];
    var def = FALLBACK_DEFS[key] || { color: 0xcccccc, roughness: 0.85, metalness: 0.05 };
    var mat = new THREE.MeshStandardMaterial(def);
    _fallbackCache[key] = mat;
    return mat;
  }

  function makeBox(w, h, d, mat, x, y, z, cast, recv) {
    var m = new THREE.Mesh(_unitBoxGeo, mat);
    m.scale.set(w, h, d);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = cast !== undefined ? cast : true;
    m.receiveShadow = recv !== undefined ? recv : true;
    return m;
  }

  function makeCyl(rt, rb, h, segs, mat, x, y, z, cast, recv) {
    var geo = (rt === rb && segs === 14) ? _unitCylGeo : new THREE.CylinderGeometry(rt, rb, h, segs);
    var m = new THREE.Mesh(geo, mat);
    if (geo === _unitCylGeo) m.scale.set(rt * 2, h, rt * 2);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = cast !== undefined ? cast : true;
    m.receiveShadow = recv !== undefined ? recv : true;
    return m;
  }

  function makeInstancedBoxes(matrices, mat, cast, recv) {
    if (!matrices.length) return null;
    var im = new THREE.InstancedMesh(_unitBoxGeo, mat, matrices.length);
    for (var i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = !!cast;
    im.receiveShadow = recv !== undefined ? recv : true;
    return im;
  }

  function pushBox(arr, x, y, z, sx, sy, sz, rx, ry, rz) {
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(rx || 0, ry || 0, rz || 0);
    _dummy.scale.set(sx, sy, sz);
    _dummy.updateMatrix();
    arr.push(_dummy.matrix.clone());
  }

  function getClockFaceTexture() {
    if (_clockTexCache) return _clockTexCache;
    var c = document.createElement('canvas'); c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fff9e6'; ctx.beginPath(); ctx.arc(128, 128, 122, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = '#1d2d50'; ctx.stroke();
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      var rIn = i % 3 === 0 ? 86 : 96;
      ctx.lineWidth = i % 3 === 0 ? 7 : 4;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * rIn, 128 + Math.sin(a) * rIn);
      ctx.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
      ctx.stroke();
    }
    ctx.lineCap = 'round'; ctx.strokeStyle = '#1d2d50';
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(84, 92); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(182, 86); ctx.stroke();
    ctx.fillStyle = '#d4a63a'; ctx.beginPath(); ctx.arc(128, 128, 9, 0, Math.PI * 2); ctx.fill();
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    _clockTexCache = tex;
    return tex;
  }

  function makeSignMaterial(text, bg, fg) {
    var key = text + '|' + (bg || '') + '|' + (fg || '');
    if (_signTexCache[key]) return _signTexCache[key];
    var c = document.createElement('canvas'); c.width = 512; c.height = 96;
    var ctx = c.getContext('2d');
    ctx.fillStyle = bg || '#162947'; ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#d4a64a'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = fg || '#f5efe6';
    ctx.font = 'bold 38px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text || 'CAMPUS', 256, 50);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    var mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.22 });
    _signTexCache[key] = mat;
    return mat;
  }

  function addParapet(g, w, d, roofY, mat, h, t) {
    var ph = h || 1.0, pt = t || 0.45;
    g.add(makeBox(w + 0.4, ph, pt, mat, 0, roofY + ph / 2, d / 2, true, true));
    g.add(makeBox(w + 0.4, ph, pt, mat, 0, roofY + ph / 2, -d / 2, true, true));
    g.add(makeBox(pt, ph, d - pt, mat, w / 2, roofY + ph / 2, 0, true, true));
    g.add(makeBox(pt, ph, d - pt, mat, -w / 2, roofY + ph / 2, 0, true, true));
  }

  function addFacadeDetails(g, w, d, baseY, floors, floorH, mats, trimKey) {
    var trimMat = getMat(mats, trimKey || 'cream');
    var winMat = getMat(mats, 'facadeWindows');
    var pilMats = [];
    for (var f = 0; f < floors; f++) {
      var yMid = baseY + f * floorH + floorH * 0.56;
      var winH = floorH * 0.56;
      g.add(makeBox(w - 1.4, winH, 0.24, winMat, 0, yMid, d / 2 + 0.04, false, true));
      g.add(makeBox(w - 1.4, winH, 0.24, winMat, 0, yMid, -d / 2 - 0.04, false, true));
      g.add(makeBox(0.24, winH, d - 1.4, winMat, w / 2 + 0.04, yMid, 0, false, true));
      g.add(makeBox(0.24, winH, d - 1.4, winMat, -w / 2 - 0.04, yMid, 0, false, true));
      g.add(makeBox(w + 0.55, 0.34, d + 0.55, trimMat, 0, baseY + (f + 1) * floorH, 0, false, true));
    }
    var pilH = floors * floorH, pilY = baseY + pilH / 2;
    var xCount = Math.max(2, Math.floor(w / 6.5));
    for (var ix = 0; ix <= xCount; ix++) {
      var px = -w / 2 + (w / xCount) * ix;
      pushBox(pilMats, px, pilY, d / 2 + 0.16, 0.52, pilH, 0.42);
      pushBox(pilMats, px, pilY, -d / 2 - 0.16, 0.52, pilH, 0.42);
    }
    var zCount = Math.max(2, Math.floor(d / 6.5));
    for (var iz = 1; iz < zCount; iz++) {
      var pz = -d / 2 + (d / zCount) * iz;
      pushBox(pilMats, w / 2 + 0.16, pilY, pz, 0.42, pilH, 0.52);
      pushBox(pilMats, -w / 2 - 0.16, pilY, pz, 0.42, pilH, 0.52);
    }
    var pm = makeInstancedBoxes(pilMats, trimMat, true, true);
    if (pm) g.add(pm);
  }

  function buildAcademic(spec, mats, isClocktower) {
    var g = new THREE.Group();
    var w = spec.width || 36, d = spec.depth || 20, floors = spec.floors || 3;
    var floorH = (spec.height - 1.0) / floors;
    var wallH = floors * floorH, plinthH = 1.0;

    var wallMat = getMat(mats, spec.wallMat || 'brick');
    var trimMat = getMat(mats, 'cream');
    var slateMat = getMat(mats, 'darkSlate');
    var tileMat = getMat(mats, 'roofTile');
    var goldMat = getMat(mats, 'gold');
    var concreteMat = getMat(mats, 'concrete');

    g.add(makeBox(w + 1.0, plinthH, d + 1.0, concreteMat, 0, plinthH / 2, 0, true, true));
    g.add(makeBox(w - 0.2, wallH, d - 0.2, wallMat, 0, plinthH + wallH / 2, 0, true, true));
    addFacadeDetails(g, w, d, plinthH, floors, floorH, mats, 'cream');

    var roofY = plinthH + wallH;
    g.add(makeBox(w + 1.2, 0.55, d + 1.2, trimMat, 0, roofY + 0.25, 0, true, true));
    addParapet(g, w + 0.4, d + 0.4, roofY + 0.5, trimMat, 1.0, 0.5);
    g.add(makeBox(w - 0.2, 0.3, d - 0.2, slateMat, 0, roofY + 0.55, 0, false, true));

    if (spec.roofType === 'pitched' || spec.roofType === 'pitched_gable') {
      // Rotate geometry to align edges with X/Z axes BEFORE scaling (prevents diagonal shearing)
      var rg = new THREE.ConeGeometry(Math.SQRT1_2, 4.2, 4);
      rg.rotateY(Math.PI / 4);
      rg.scale(w + 1.2, 1, d + 1.2);
      var pitched = new THREE.Mesh(rg, tileMat);
      pitched.position.set(0, roofY + 2.6, 0);
      pitched.castShadow = true; pitched.receiveShadow = true;
      g.add(pitched);
    }

    // Entrance Portico (facing +Z)
    var portW = Math.min(13, w * 0.42), portD = 3.6, portH = Math.min(wallH, floorH * 2.0);
    var zFront = d / 2 + portD / 2;
    for (var s = 0; s < 3; s++) {
      g.add(makeBox(portW + 1.6 - s * 0.5, plinthH / 3, portD + 1.2 - s * 0.4, concreteMat, 0, (plinthH / 3) * (s + 0.5), zFront + 0.15, false, true));
    }
    g.add(makeBox(3.4, 3.0, 0.4, getMat(mats, 'wood'), 0, plinthH + 1.5, d / 2 + 0.15, false, true));
    for (var c = 0; c < 4; c++) {
      var cx = -portW * 0.4 + (portW * 0.8 / 3) * c;
      g.add(makeCyl(0.32, 0.38, portH - 0.3, 14, trimMat, cx, plinthH + portH / 2, d / 2 + portD - 0.5, true, true));
    }
    g.add(makeBox(portW + 0.8, 0.8, portD + 0.4, trimMat, 0, plinthH + portH + 0.3, zFront, true, true));
    g.add(makeBox(Math.min(10, portW - 1), 1.05, 0.25, makeSignMaterial(spec.label || 'BLOCK', '#162947', '#f5efe6'), 0, plinthH + portH + 1.15, d / 2 + portD + 0.05, false, false));

    if (isClocktower) {
      var tw = 7.2, th1 = 10.5, th2 = 6.2, baseT = roofY + 0.5;
      g.add(makeBox(tw, th1, tw, wallMat, 0, baseT + th1 / 2, 0, true, true));
      g.add(makeBox(tw + 1.0, 0.7, tw + 1.0, trimMat, 0, baseT + th1, 0, true, true));
      var clockY = baseT + th1 + 0.35;
      g.add(makeBox(tw - 0.4, th2, tw - 0.4, trimMat, 0, clockY + th2 / 2, 0, true, true));

      var cfMat = new THREE.MeshStandardMaterial({
        map: getClockFaceTexture(),
        emissive: new THREE.Color(0xffe6a8),
        emissiveMap: getClockFaceTexture(),
        emissiveIntensity: 0.55,
        roughness: 0.35
      });
      var fGeo = new THREE.CircleGeometry(1.9, 24), fOff = (tw - 0.4) / 2 + 0.09;
      [[0, fOff, 0], [0, -fOff, Math.PI], [fOff, 0, Math.PI / 2], [-fOff, 0, -Math.PI / 2]].forEach(function (fd) {
        var cf = new THREE.Mesh(fGeo, cfMat);
        cf.position.set(fd[0], clockY + th2 * 0.52, fd[1]);
        cf.rotation.y = fd[2];
        g.add(cf);
      });

      var topY = clockY + th2;
      g.add(makeBox(tw + 0.9, 0.65, tw + 0.9, slateMat, 0, topY + 0.3, 0, true, true));
      g.add(makeCyl(2.4, 2.7, 2.2, 8, trimMat, 0, topY + 1.7, 0, true, true));
      var dome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), slateMat);
      dome.position.set(0, topY + 2.8, 0); dome.castShadow = true; g.add(dome);
      var spire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 4.6, 8), goldMat);
      spire.position.set(0, topY + 7.1, 0); spire.castShadow = true; g.add(spire);
      var orb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), goldMat);
      orb.position.set(0, topY + 9.4, 0); g.add(orb);
    }
    return g;
  }

  function buildLibrary(spec, mats) {
    var g = new THREE.Group();
    var r = (spec.width || 28) * 0.48, h = spec.height || 11, plinthH = 1.2;
    var creamMat = getMat(mats, 'cream'), glassMat = getMat(mats, 'glassNight');
    var slateMat = getMat(mats, 'darkSlate'), concreteMat = getMat(mats, 'concrete'), goldMat = getMat(mats, 'gold');

    for (var s = 0; s < 3; s++) {
      g.add(makeCyl(r + 2.6 - s * 0.7, r + 2.8 - s * 0.7, plinthH / 3, 32, concreteMat, 0, (plinthH / 3) * (s + 0.5), 0, false, true));
    }
    g.add(makeCyl(r * 0.70, r * 0.70, h, 24, getMat(mats, 'plaster'), 0, plinthH + h / 2, 0, true, true));
    var curtain = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h - 0.5, 32, 1, true), glassMat);
    curtain.position.set(0, plinthH + h / 2, 0); g.add(curtain);

    for (var f = 1; f < 3; f++) {
      g.add(makeCyl(r + 0.25, r + 0.25, 0.45, 32, creamMat, 0, plinthH + f * (h / 3), 0, false, true));
    }
    var finMats = [];
    for (var i = 0; i < 24; i++) {
      var a = (i / 24) * Math.PI * 2;
      pushBox(finMats, Math.cos(a) * (r + 0.25), plinthH + h / 2, Math.sin(a) * (r + 0.25), 0.55, h, 0.28, 0, -a, 0);
    }
    g.add(makeInstancedBoxes(finMats, creamMat, true, true));

    var roofY = plinthH + h;
    g.add(makeCyl(r + 2.8, r + 2.3, 1.0, 32, slateMat, 0, roofY + 0.5, 0, true, true));
    g.add(makeCyl(r + 2.9, r + 2.9, 0.28, 32, goldMat, 0, roofY + 1.05, 0, false, true));
    var dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.62, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), getMat(mats, 'glass'));
    dome.position.set(0, roofY + 1.0, 0); g.add(dome);
    var lantern = makeCyl(r * 0.14, r * 0.16, 1.8, 12, creamMat, 0, roofY + r * 0.62 + 0.9, 0, true, false);
    g.add(lantern);
    var tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.16, 1.5, 12), goldMat);
    tip.position.set(0, roofY + r * 0.62 + 2.55, 0); g.add(tip);

    // Entry canopy facing +Z
    g.add(makeBox(7.2, 0.5, 4.2, slateMat, 0, plinthH + 4.3, r + 1.8, true, true));
    g.add(makeBox(6.8, 0.95, 0.22, makeSignMaterial('LIBRARY', '#162947', '#f5efe6'), 0, plinthH + 4.95, r + 3.8, false, false));
    g.add(makeCyl(0.28, 0.3, 4.3, 10, creamMat, -2.8, plinthH + 2.15, r + 3.2, true, true));
    g.add(makeCyl(0.28, 0.3, 4.3, 10, creamMat, 2.8, plinthH + 2.15, r + 3.2, true, true));
    return g;
  }

  function buildAuditorium(spec, mats) {
    var g = new THREE.Group();
    var w = spec.width || 44, d = spec.depth || 30, h = spec.height || 14;
    var wallMat = getMat(mats, 'plaster'), slateMat = getMat(mats, 'darkSlate');
    var glassMat = getMat(mats, 'glassNight'), trimMat = getMat(mats, 'cream');
    var steelMat = getMat(mats, 'steel'), burgundyMat = getMat(mats, 'burgundy');

    g.add(makeBox(w, h * 0.85, d - 6, wallMat, 0, h * 0.425, -3, true, true));
    var archGeo = new THREE.CylinderGeometry(w * 0.51, w * 0.51, d - 5.2, 24, 1, false, 0, Math.PI);
    archGeo.rotateZ(Math.PI / 2);
    archGeo.rotateY(Math.PI / 2);
    archGeo.scale(1, 0.24, 1);
    var archRoof = new THREE.Mesh(archGeo, slateMat);
    archRoof.position.set(0, h * 0.82, -3);
    archRoof.castShadow = true; archRoof.receiveShadow = true; g.add(archRoof);

    var buttMats = [];
    for (var i = 0; i < 6; i++) {
      var bz = -d / 2 + 2.0 + ((d - 10) / 5) * i;
      pushBox(buttMats, w / 2 + 0.65, h * 0.42, bz, 1.35, h * 0.84, 0.9);
      pushBox(buttMats, -w / 2 - 0.65, h * 0.42, bz, 1.35, h * 0.84, 0.9);
    }
    g.add(makeInstancedBoxes(buttMats, trimMat, true, true));

    var foyerW = w * 0.78, foyerD = 6.5, foyerH = h * 0.58;
    g.add(makeBox(foyerW, foyerH, foyerD, glassMat, 0, foyerH / 2, d / 2 - foyerD / 2, false, true));
    g.add(makeBox(foyerW + 1.6, 0.65, foyerD + 1.0, trimMat, 0, foyerH + 0.3, d / 2 - foyerD / 2 + 0.2, true, true));
    g.add(makeBox(14, 0.65, 3.8, burgundyMat, 0, 4.1, d / 2 + 1.6, true, true));
    g.add(makeBox(13, 1.35, 0.28, makeSignMaterial('AUDITORIUM', '#6e1f2d', '#f5efe6'), 0, 5.0, d / 2 + 3.3, false, false));
    g.add(makeCyl(0.24, 0.24, 4.1, 10, steelMat, -5.8, 2.05, d / 2 + 3.0, true, true));
    g.add(makeCyl(0.24, 0.24, 4.1, 10, steelMat, 5.8, 2.05, d / 2 + 3.0, true, true));
    return g;
  }

  function buildHostel(spec, mats) {
    var g = new THREE.Group();
    var w = spec.width || 28, d = spec.depth || 42, floors = spec.floors || 4;
    var floorH = spec.height / floors, wallH = spec.height;
    var wallMat = getMat(mats, spec.wallMat || 'cream'), concreteMat = getMat(mats, 'concrete');
    var winMat = getMat(mats, 'facadeWindows'), steelMat = getMat(mats, 'steel');
    var accentMat = new THREE.MeshStandardMaterial({ color: spec.accentColor || '#1d2d50', roughness: 0.65 });

    // Main rectangular wing + recessed balcony bands
    g.add(makeBox(w - 0.3, wallH, d - 0.3, wallMat, 0, wallH / 2, 0, true, true));
    var railMats = [];
    for (var f = 0; f < floors; f++) {
      var yMid = f * floorH + floorH * 0.52;
      g.add(makeBox(w - 1.2, floorH * 0.55, 0.24, winMat, 0, yMid, d / 2 + 0.04, false, true));
      g.add(makeBox(w - 1.2, floorH * 0.55, 0.24, winMat, 0, yMid, -d / 2 - 0.04, false, true));
      g.add(makeBox(0.24, floorH * 0.55, d - 1.2, winMat, w / 2 + 0.04, yMid, 0, false, true));
      g.add(makeBox(0.24, floorH * 0.55, d - 1.2, winMat, -w / 2 - 0.04, yMid, 0, false, true));
      if (f > 0) {
        var balY = f * floorH;
        g.add(makeBox(w + 1.1, 0.28, d + 1.1, concreteMat, 0, balY, 0, false, true));
        pushBox(railMats, w / 2 + 0.45, balY + 0.55, 0, 0.08, 0.85, d + 0.8);
        pushBox(railMats, -w / 2 - 0.45, balY + 0.55, 0, 0.08, 0.85, d + 0.8);
      }
    }
    var rm = makeInstancedBoxes(railMats, steelMat, false, false);
    if (rm) g.add(rm);
    addParapet(g, w + 0.4, d + 0.4, wallH, concreteMat, 1.0, 0.45);
    g.add(makeBox(w + 0.6, 0.4, d + 0.6, accentMat, 0, wallH + 1.1, 0, false, false));
    // Rooftop stair bulkhead & water tank
    g.add(makeBox(6, 2.8, 5, wallMat, -w * 0.2, wallH + 1.4, -d * 0.25, true, true));
    g.add(makeCyl(1.1, 1.1, 1.8, 12, getMat(mats, 'navy'), w * 0.22, wallH + 0.9, d * 0.22, true, true));
    return g;
  }

  function buildCafeteria(spec, mats) {
    var g = new THREE.Group();
    var w = spec.width || 40, d = spec.depth || 26, h = spec.height || 8;
    var concreteMat = getMat(mats, 'concrete'), glassMat = getMat(mats, 'glassNight');
    var woodMat = getMat(mats, 'wood'), slateMat = getMat(mats, 'darkSlate');
    var accentMat = new THREE.MeshStandardMaterial({ color: spec.accentColor || '#ea580c', roughness: 0.6 });

    g.add(makeBox(w + 4, 0.5, d + 5, concreteMat, 0, 0.25, 1.0, false, true));
    g.add(makeBox(w - 2, h - 0.5, d - 6, getMat(mats, 'cream'), 0, 0.5 + (h - 0.5) / 2, -2.5, true, true));
    g.add(makeBox(w - 2, h - 1.2, 0.35, glassMat, 0, 0.5 + (h - 1.2) / 2, d / 2 - 5.4, false, true));
    g.add(makeBox(w + 3, 0.65, d + 2, slateMat, 0, h + 0.3, 0.5, true, true));
    g.add(makeBox(w + 3.2, 0.45, 0.5, accentMat, 0, h + 0.8, d / 2 + 1.4, false, false));

    // Pergola beams over terrace
    var beamMats = [];
    for (var i = 0; i < 9; i++) {
      var bx = -w * 0.45 + (w * 0.9 / 8) * i;
      pushBox(beamMats, bx, 3.85, d / 2 + 0.4, 0.25, 0.3, 6.2);
    }
    g.add(makeInstancedBoxes(beamMats, woodMat, true, false));
    g.add(makeBox(Math.min(11, w * 0.35), 1.05, 0.24, makeSignMaterial(spec.label || 'CAFETERIA', '#262c34', '#f5efe6'), 0, h + 1.15, d / 2 + 1.6, false, false));
    return g;
  }

  function buildSportsHall(spec, mats) {
    var g = new THREE.Group();
    var w = spec.width || 28, d = spec.depth || 42, h = spec.height || 11;
    var concreteMat = getMat(mats, 'concrete'), steelMat = getMat(mats, 'steel');
    var glassMat = getMat(mats, 'glass'), accentMat = getMat(mats, 'burgundy');

    g.add(makeBox(w, h * 0.72, d, concreteMat, 0, h * 0.36, 0, true, true));
    var vaultGeo = new THREE.CylinderGeometry(w * 0.51, w * 0.51, d + 0.8, 20, 1, false, 0, Math.PI);
    vaultGeo.rotateZ(Math.PI / 2);
    vaultGeo.rotateY(Math.PI / 2);
    vaultGeo.scale(1, 0.28, 1);
    var vault = new THREE.Mesh(vaultGeo, steelMat);
    vault.position.set(0, h * 0.72, 0);
    vault.castShadow = true; vault.receiveShadow = true; g.add(vault);

    // Clerestory glass band
    g.add(makeBox(w + 0.2, 1.8, d - 2, glassMat, 0, h * 0.62, 0, false, false));
    // Accent stripes
    g.add(makeBox(w + 0.4, 0.6, d + 0.4, accentMat, 0, h * 0.72, 0, false, false));
    // Wide double entrance
    g.add(makeBox(6.2, 3.8, 0.4, getMat(mats, 'navy'), 0, 1.9, d / 2 + 0.1, false, true));
    g.add(makeBox(9.5, 1.1, 0.25, makeSignMaterial('INDOOR ARENA', '#6e1f2d', '#f5efe6'), 0, 5.2, d / 2 + 0.25, false, false));
    return g;
  }

  function buildUtility(spec, mats) {
    var g = new THREE.Group();
    var concreteMat = getMat(mats, 'concrete'), steelMat = getMat(mats, 'steel');
    var navyMat = getMat(mats, 'navy'), slateMat = getMat(mats, 'darkSlate');

    if (spec.roofType === 'elevated_tank') {
      // Overhead concrete water tower on braced legs
      var legH = 16;
      [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]].forEach(function (p) {
        g.add(makeCyl(0.45, 0.55, legH, 10, concreteMat, p[0], legH / 2, p[1], true, true));
      });
      [5, 10, 15].forEach(function (y) {
        g.add(makeBox(7.2, 0.45, 0.45, concreteMat, 0, y, -3.2, false, true));
        g.add(makeBox(7.2, 0.45, 0.45, concreteMat, 0, y, 3.2, false, true));
        g.add(makeBox(0.45, 0.45, 7.2, concreteMat, -3.2, y, 0, false, true));
        g.add(makeBox(0.45, 0.45, 7.2, concreteMat, 3.2, y, 0, false, true));
      });
      g.add(makeCyl(4.6, 4.1, 5.2, 20, getMat(mats, 'cream'), 0, legH + 2.6, 0, true, true));
      var cap = new THREE.Mesh(new THREE.ConeGeometry(4.9, 1.8, 20), getMat(mats, 'navy'));
      cap.position.set(0, legH + 6.1, 0); cap.castShadow = true; g.add(cap);
    } else if (spec.roofType === 'tilted_panels') {
      var pMats = [];
      for (var row = 0; row < 3; row++) {
        for (var col = 0; col < 8; col++) {
          var px = -17.5 + col * 5.0;
          var pz = -5.5 + row * 5.5;
          pushBox(pMats, px, 1.8, pz, 4.2, 0.14, 2.6, 0.45, 0, 0);
        }
      }
      g.add(makeInstancedBoxes(pMats, navyMat, true, true));
      var legMats = [];
      for (var r2 = 0; r2 < 3; r2++) {
        for (var c2 = 0; c2 < 8; c2++) {
          pushBox(legMats, -17.5 + c2 * 5.0, 0.9, -5.5 + r2 * 5.5, 0.25, 1.8, 0.25);
        }
      }
      g.add(makeInstancedBoxes(legMats, steelMat, false, false));
    } else if (spec.roofType === 'cantilever_shelter') {
      g.add(makeBox(spec.width, 0.35, spec.depth, slateMat, 0, 3.8, 0, true, true));
      g.add(makeBox(spec.width, 0.3, 0.3, getMat(mats, 'gold'), 0, 4.1, spec.depth / 2 - 0.2, false, false));
      for (var k = -2; k <= 2; k++) {
        g.add(makeCyl(0.18, 0.18, 3.8, 8, steelMat, k * 7.5, 1.9, -spec.depth * 0.32, true, true));
      }
      g.add(makeBox(10, 1.0, 0.25, makeSignMaterial('BUS BAY', '#162947', '#d4a64a'), 0, 4.6, spec.depth / 2, false, false));
    } else {
      g.add(makeBox(spec.width, spec.height, spec.depth, concreteMat, 0, spec.height / 2, 0, true, true));
      g.add(makeBox(spec.width + 0.8, 0.45, spec.depth + 0.8, slateMat, 0, spec.height + 0.2, 0, true, true));
    }
    return g;
  }

  function buildAmphitheater(spec, mats) {
    var g = new THREE.Group();
    var concreteMat = getMat(mats, 'concrete'), creamMat = getMat(mats, 'cream'), goldMat = getMat(mats, 'gold');
    // Stage circle
    g.add(makeCyl(6.2, 6.5, 0.8, 24, concreteMat, 0, 0.4, 5.0, false, true));
    // Semicircular tiered seating steps
    for (var s = 0; s < 6; s++) {
      var rOuter = 9.0 + s * 2.1;
      var stepGeo = new THREE.CylinderGeometry(rOuter, rOuter, 0.55 + s * 0.52, 24, 1, false, Math.PI * 0.5, Math.PI);
      var step = new THREE.Mesh(stepGeo, s % 2 === 0 ? creamMat : concreteMat);
      step.position.set(0, (0.55 + s * 0.52) / 2, 5.0);
      step.receiveShadow = true; step.castShadow = true;
      g.add(step);
    }
    // Backdrop colonnade pillars
    for (var c = 0; c < 5; c++) {
      var a = (c / 4) * Math.PI * 0.7 - Math.PI * 0.35;
      var px = Math.sin(a) * 6.0, pz = 5.0 + Math.cos(a) * 6.0;
      g.add(makeCyl(0.32, 0.36, 4.4, 10, creamMat, px, 3.0, pz, true, true));
    }
    g.add(makeBox(10.5, 0.45, 1.2, goldMat, 0, 5.2, 10.6, false, false));
    return g;
  }

  function buildBleachers(spec, mats) {
    var g = new THREE.Group();
    var w = 64, d = 14;
    var concreteMat = getMat(mats, 'concrete'), steelMat = getMat(mats, 'steel'), burgundyMat = getMat(mats, 'burgundy');
    for (var s = 0; s < 6; s++) {
      g.add(makeBox(w, 0.8 + s * 0.75, 1.8, concreteMat, 0, (0.8 + s * 0.75) / 2, -d / 2 + 1.5 + s * 1.9, true, true));
    }
    var canopy = makeBox(w + 1, 0.4, d + 2, burgundyMat, 0, 8.2, 0.5, true, true);
    canopy.rotation.x = 0.14; g.add(canopy);
    for (var p = -3; p <= 3; p++) {
      g.add(makeCyl(0.24, 0.24, 8.0, 8, steelMat, p * 9.5, 4.0, d / 2 - 1.5, true, true));
    }
    return g;
  }

  function buildSwimmingPool(spec, mats) {
    var g = new THREE.Group();
    var w = spec.width || 32, d = spec.depth || 14;
    g.add(makeBox(w + 4, 0.3, d + 4, getMat(mats, 'sidewalk'), 0, 0.15, 0, false, true));
    g.add(makeBox(w - 1.2, 0.25, d - 1.2, getMat(mats, 'poolWater'), 0, 0.24, 0, false, true));
    // Coping edges
    g.add(makeBox(w, 0.38, 0.65, getMat(mats, 'cream'), 0, 0.19, d / 2 - 0.32, false, true));
    g.add(makeBox(w, 0.38, 0.65, getMat(mats, 'cream'), 0, 0.19, -d / 2 + 0.32, false, true));
    g.add(makeBox(0.65, 0.38, d, getMat(mats, 'cream'), w / 2 - 0.32, 0.19, 0, false, true));
    g.add(makeBox(0.65, 0.38, d, getMat(mats, 'cream'), -w / 2 + 0.32, 0.19, 0, false, true));
    // Lane ropes & diving blocks
    for (var l = -2; l <= 2; l++) {
      g.add(makeBox(w - 2.0, 0.08, 0.12, getMat(mats, l % 2 === 0 ? 'gold' : 'burgundy'), 0, 0.36, l * 2.0, false, false));
      g.add(makeBox(0.7, 0.65, 0.65, getMat(mats, 'cream'), -w / 2 + 0.3, 0.6, l * 2.0, true, true));
    }
    g.position.set(spec.x, 0, spec.z);
    return g;
  }

  function buildBridge(x, z, width, length, mats) {
    var g = new THREE.Group();
    var woodMat = getMat(mats, 'wood'), darkMat = getMat(mats, 'darkSlate'), stoneMat = getMat(mats, 'concrete');
    var steps = 14;
    var prevY = null, prevZ = null;
    for (var i = 0; i < steps; i++) {
      var t = (i / (steps - 1)) - 0.5;
      var py = Math.cos(t * Math.PI) * 1.35 + 0.18;
      var pz = t * length;
      g.add(makeBox(width, 0.24, length / steps + 0.35, woodMat, 0, py, pz, false, true));
      // Support piers down into lake bed every few planks
      if (i % 3 === 1) {
        g.add(makeBox(0.32, py + 0.5, 0.32, darkMat, -width / 2 + 0.35, (py - 0.3) / 2, pz, false, false));
        g.add(makeBox(0.32, py + 0.5, 0.32, darkMat, width / 2 - 0.35, (py - 0.3) / 2, pz, false, false));
      }
      // Curved handrail posts
      g.add(makeBox(0.14, 1.05, 0.14, darkMat, -width / 2 + 0.14, py + 0.55, pz, false, false));
      g.add(makeBox(0.14, 1.05, 0.14, darkMat, width / 2 - 0.14, py + 0.55, pz, false, false));
      // Curved top handrail segments following the arch
      if (prevY !== null) {
        var dy = py - prevY, dz = pz - prevZ;
        var segLen = Math.hypot(dy, dz) + 0.08;
        var slope = Math.atan2(dy, dz);
        [-width / 2 + 0.14, width / 2 - 0.14].forEach(function (rx) {
          var rail = makeBox(0.12, 0.1, segLen, woodMat, rx, (py + prevY) / 2 + 1.02, (pz + prevZ) / 2, false, false);
          rail.rotation.x = -slope;
          g.add(rail);
        });
      }
      prevY = py; prevZ = pz;
    }
    // Solid stone bank abutments anchoring both ends onto dry grass
    [-length / 2 - 1.2, length / 2 + 1.2].forEach(function (az) {
      g.add(makeBox(width + 1.2, 0.44, 3.2, stoneMat, 0, 0.14, az, false, true));
    });
    g.position.set(x, 0, z);
    return g;
  }

  function buildGazebo(spec, mats) {
    var g = new THREE.Group();
    var r = 4.8, woodMat = getMat(mats, 'wood'), creamMat = getMat(mats, 'cream'), tileMat = getMat(mats, 'roofTile');
    g.add(makeCyl(r, r + 0.3, 0.45, 8, getMat(mats, 'concrete'), 0, 0.225, 0, false, true));
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * Math.PI * 2;
      g.add(makeCyl(0.18, 0.2, 3.6, 8, creamMat, Math.cos(a) * (r - 0.5), 2.1, Math.sin(a) * (r - 0.5), true, true));
    }
    var roof = new THREE.Mesh(new THREE.ConeGeometry(r + 0.9, 2.8, 8), tileMat);
    roof.position.set(0, 5.2, 0); roof.castShadow = true; g.add(roof);
    g.add(makeCyl(1.4, 1.4, 0.5, 8, woodMat, 0, 0.65, 0, false, true));
    return g;
  }

  function buildGatehouseArch(gate, mats) {
    var g = new THREE.Group();
    var brickMat = getMat(mats, 'brick'), creamMat = getMat(mats, 'cream'), goldMat = getMat(mats, 'gold');
    var w = gate.width || 16;
    g.add(makeBox(2.4, 8.2, 2.4, brickMat, -w / 2 - 1.2, 4.1, 0, true, true));
    g.add(makeBox(2.4, 8.2, 2.4, brickMat, w / 2 + 1.2, 4.1, 0, true, true));
    g.add(makeBox(3.0, 0.7, 3.0, creamMat, -w / 2 - 1.2, 8.4, 0, true, true));
    g.add(makeBox(3.0, 0.7, 3.0, creamMat, w / 2 + 1.2, 8.4, 0, true, true));
    g.add(makeBox(w + 5.2, 1.6, 2.0, creamMat, 0, 7.6, 0, true, true));
    g.add(makeBox(w + 5.6, 0.3, 2.3, goldMat, 0, 8.55, 0, false, false));
    g.add(makeBox(12.8, 1.85, 0.3, makeSignMaterial('ACE UNIVERSITY CAMPUS', '#162947', '#d4a64a'), 0, 7.6, 1.1, false, false));
    g.add(makeBox(12.8, 1.85, 0.3, makeSignMaterial('ACE UNIVERSITY CAMPUS', '#162947', '#d4a64a'), 0, 7.6, -1.1, false, false));
    g.position.set(gate.x, 0, gate.z);
    if (gate.facing === 'west' || gate.facing === 'east') g.rotation.y = Math.PI / 2;
    return g;
  }

  function buildCampusBuilding(spec, mats) {
    var g;
    switch (spec.category) {
      case 'clocktower': g = buildAcademic(spec, mats, true); break;
      case 'academic': g = buildAcademic(spec, mats, false); break;
      case 'library': g = buildLibrary(spec, mats); break;
      case 'auditorium': g = buildAuditorium(spec, mats); break;
      case 'hostel': g = buildHostel(spec, mats); break;
      case 'cafeteria': g = buildCafeteria(spec, mats); break;
      case 'sports_hall': g = buildSportsHall(spec, mats); break;
      case 'utility': g = buildUtility(spec, mats); break;
      case 'amphitheater': g = buildAmphitheater(spec, mats); break;
      case 'bleachers': g = buildBleachers(spec, mats); break;
      case 'gazebo': g = buildGazebo(spec, mats); break;
      case 'gatehouse_cabin':
        g = new THREE.Group();
        g.add(makeBox(spec.width, spec.height, spec.depth, getMat(mats, 'cream'), 0, spec.height / 2, 0, true, true));
        g.add(makeBox(spec.width + 0.8, 0.4, spec.depth + 0.8, getMat(mats, 'darkSlate'), 0, spec.height + 0.2, 0, true, true));
        g.add(makeBox(spec.width - 1.2, 1.4, spec.depth + 0.1, getMat(mats, 'glassNight'), 0, 2.2, 0, false, false));
        break;
      default:
        g = buildAcademic(spec, mats, false);
    }
    g.position.set(spec.x, 0, spec.z);
    g.rotation.y = spec.rotation || 0;
    g.userData = { id: spec.id, name: spec.name, category: spec.category };
    return g;
  }

  global.CAMPUS_ARCH = {
    buildCampusBuilding: buildCampusBuilding,
    buildSwimmingPool: buildSwimmingPool,
    buildBridge: buildBridge,
    buildGazebo: buildGazebo,
    buildGatehouseArch: buildGatehouseArch
  };
})(window);
