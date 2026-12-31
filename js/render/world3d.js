/* ============================================================================
 * src/realism/texturesAndLighting.js
 * Agent 4: Realism, PBR Materials & Atmospheric Lighting Engineer
 * Three.js r128 — Plain global THREE, zero external image files.
 * Global export: window.CAMPUS_REALISM
 * ============================================================================ */
(function (global) {
  'use strict';

  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function toTexture(canvas, aniso, rx, ry, isSRGB) {
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx || 1, ry || 1);
    tex.anisotropy = aniso || 4;
    tex.encoding = isSRGB ? THREE.sRGBEncoding : THREE.LinearEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function addNoise(ctx, w, h, rng, alpha, mono) {
    var img = ctx.getImageData(0, 0, w, h);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      if (mono) {
        var n = (rng() - 0.5) * 255 * alpha;
        d[i] = clamp(d[i] + n, 0, 255);
        d[i + 1] = clamp(d[i + 1] + n, 0, 255);
        d[i + 2] = clamp(d[i + 2] + n, 0, 255);
      } else {
        d[i] = clamp(d[i] + (rng() - 0.5) * 255 * alpha, 0, 255);
        d[i + 1] = clamp(d[i + 1] + (rng() - 0.5) * 255 * alpha, 0, 255);
        d[i + 2] = clamp(d[i + 2] + (rng() - 0.5) * 255 * alpha, 0, 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function genBrick(aniso) {
    var S = 512, rng = makeRng(101);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    var b = makeCanvas(S, S), bctx = b.getContext('2d');
    ctx.fillStyle = '#c8beae'; ctx.fillRect(0, 0, S, S);
    bctx.fillStyle = '#383838'; bctx.fillRect(0, 0, S, S);
    var rows = 16, cols = 8, bw = S / cols, bh = S / rows, mortar = 3.2;
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * (bw * 0.5);
      for (var col = -1; col <= cols; col++) {
        var x = col * bw + off, y = r * bh;
        var h = 9 + (rng() - 0.5) * 14, sat = 52 + rng() * 18, lit = 34 + rng() * 14;
        ctx.fillStyle = 'hsl(' + h.toFixed(1) + ',' + sat.toFixed(1) + '%,' + lit.toFixed(1) + '%)';
        ctx.fillRect(x + mortar * 0.5, y + mortar * 0.5, bw - mortar, bh - mortar);
        var grad = ctx.createLinearGradient(x, y, x, y + bh);
        grad.addColorStop(0, 'rgba(255,220,190,0.08)');
        grad.addColorStop(1, 'rgba(30,12,8,0.16)');
        ctx.fillStyle = grad;
        ctx.fillRect(x + mortar * 0.5, y + mortar * 0.5, bw - mortar, bh - mortar);
        var bv = Math.floor(175 + rng() * 65);
        bctx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
        bctx.fillRect(x + mortar * 0.5, y + mortar * 0.5, bw - mortar, bh - mortar);
      }
    }
    addNoise(ctx, S, S, rng, 0.08, false);
    addNoise(bctx, S, S, rng, 0.06, true);
    return { map: toTexture(c, aniso, 2, 2, true), bumpMap: toTexture(b, aniso, 2, 2, false) };
  }

  function genConcrete(aniso) {
    var S = 512, rng = makeRng(202);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    var b = makeCanvas(S, S), bctx = b.getContext('2d');
    ctx.fillStyle = '#c2bfb8'; ctx.fillRect(0, 0, S, S);
    bctx.fillStyle = '#b0b0b0'; bctx.fillRect(0, 0, S, S);
    var panels = 2, pw = S / panels, ph = S / panels;
    for (var py = 0; py < panels; py++) {
      for (var px = 0; px < panels; px++) {
        var tone = Math.floor(184 + (rng() - 0.5) * 18);
        ctx.fillStyle = 'rgb(' + tone + ',' + (tone - 2) + ',' + (tone - 6) + ')';
        ctx.fillRect(px * pw, py * ph, pw, ph);
        for (var k = 0; k < 10; k++) {
          var sx = px * pw + rng() * pw, sw = 6 + rng() * 24, sh = 40 + rng() * 140;
          var g = ctx.createLinearGradient(sx, py * ph, sx, py * ph + sh);
          g.addColorStop(0, 'rgba(65,62,55,' + (0.04 + rng() * 0.07).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(65,62,55,0)');
          ctx.fillStyle = g;
          ctx.fillRect(sx, py * ph, sw, sh);
        }
      }
    }
    ctx.strokeStyle = 'rgba(70,67,60,0.65)'; ctx.lineWidth = 3;
    bctx.strokeStyle = '#2a2a2a'; bctx.lineWidth = 4;
    for (var j = 0; j <= panels; j++) {
      var pos = j * pw;
      ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(S, pos); ctx.stroke();
      bctx.beginPath(); bctx.moveTo(pos, 0); bctx.lineTo(pos, S); bctx.stroke();
      bctx.beginPath(); bctx.moveTo(0, pos); bctx.lineTo(S, pos); bctx.stroke();
    }
    addNoise(ctx, S, S, rng, 0.06, true);
    return { map: toTexture(c, aniso, 2, 2, true), bumpMap: toTexture(b, aniso, 2, 2, false) };
  }

  function genPlaster(aniso) {
    var S = 256, rng = makeRng(303);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    var b = makeCanvas(S, S), bctx = b.getContext('2d');
    ctx.fillStyle = '#efe5d1'; ctx.fillRect(0, 0, S, S);
    bctx.fillStyle = '#999999'; bctx.fillRect(0, 0, S, S);
    for (var i = 0; i < 60; i++) {
      var x = rng() * S, y = rng() * S, rad = 18 + rng() * 52;
      var gr = ctx.createRadialGradient(x, y, 2, x, y, rad);
      gr.addColorStop(0, rng() > 0.5 ? 'rgba(180,165,140,0.10)' : 'rgba(255,250,240,0.12)');
      gr.addColorStop(1, 'rgba(239,229,209,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    addNoise(ctx, S, S, rng, 0.045, true);
    addNoise(bctx, S, S, rng, 0.11, true);
    return { map: toTexture(c, aniso, 2, 2, true), bumpMap: toTexture(b, aniso, 2, 2, false) };
  }

  function genFacadeWindows(aniso) {
    var S = 512, rng = makeRng(404);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    var e = makeCanvas(S, S), ectx = e.getContext('2d');
    ctx.fillStyle = '#e7dcc8'; ctx.fillRect(0, 0, S, S);
    ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, S, S);
    var floors = 4, bays = 4, fw = S / bays, fh = S / floors;
    for (var row = 0; row < floors; row++) {
      ctx.fillStyle = '#d3c5ad';
      ctx.fillRect(0, row * fh, S, 10);
      for (var col = 0; col < bays; col++) {
        var bx = col * fw + 16, by = row * fh + 22, bw = fw - 32, bh = fh - 36;
        ctx.fillStyle = '#243242'; ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
        var gg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
        gg.addColorStop(0, '#5a7e9e'); gg.addColorStop(0.5, '#2b435a'); gg.addColorStop(1, '#1a2838');
        ctx.fillStyle = gg; ctx.fillRect(bx, by, bw, bh);
        var litRoll = rng();
        if (litRoll > 0.48) {
          ectx.fillStyle = litRoll > 0.78 ? '#ffefc4' : '#f2c177';
          ectx.fillRect(bx, by, bw, bh);
        }
        ctx.fillStyle = '#25313f';
        ectx.fillStyle = '#000000';
        ctx.fillRect(bx + bw * 0.5 - 2, by, 4, bh);
        ectx.fillRect(bx + bw * 0.5 - 2, by, 4, bh);
        ctx.fillRect(bx, by + bh * 0.45 - 1.5, bw, 3);
        ectx.fillRect(bx, by + bh * 0.45 - 1.5, bw, 3);
      }
    }
    return {
      map: toTexture(c, aniso, 1, 1, true),
      emissiveMap: toTexture(e, aniso, 1, 1, true)
    };
  }

  function genAsphalt(aniso) {
    var S = 512, rng = makeRng(505);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    var b = makeCanvas(S, S), bctx = b.getContext('2d');
    ctx.fillStyle = '#2f3338'; ctx.fillRect(0, 0, S, S);
    bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, S, S);
    var lanes = [S * 0.28, S * 0.72];
    for (var i = 0; i < lanes.length; i++) {
      var lg = ctx.createLinearGradient(lanes[i] - 48, 0, lanes[i] + 48, 0);
      lg.addColorStop(0, 'rgba(20,22,25,0)');
      lg.addColorStop(0.5, 'rgba(72,76,82,0.22)');
      lg.addColorStop(1, 'rgba(20,22,25,0)');
      ctx.fillStyle = lg; ctx.fillRect(lanes[i] - 48, 0, 96, S);
    }
    for (var p = 0; p < 5500; p++) {
      var x = rng() * S, y = rng() * S, v = Math.floor(32 + rng() * 56);
      ctx.fillStyle = 'rgb(' + v + ',' + (v + 2) + ',' + (v + 4) + ')';
      ctx.fillRect(x, y, rng() > 0.85 ? 2 : 1, rng() > 0.85 ? 2 : 1);
    }
    addNoise(bctx, S, S, rng, 0.20, true);
    return { map: toTexture(c, aniso, 6, 6, true), bumpMap: toTexture(b, aniso, 6, 6, false) };
  }

  function genSidewalk(aniso) {
    var S = 256, rng = makeRng(606);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    var b = makeCanvas(S, S), bctx = b.getContext('2d');
    ctx.fillStyle = '#8b877f'; ctx.fillRect(0, 0, S, S);
    bctx.fillStyle = '#303030'; bctx.fillRect(0, 0, S, S);
    var rows = 8, cols = 4, pw = S / cols, ph = S / rows, gap = 2.5;
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * (pw * 0.5);
      for (var col = -1; col <= cols; col++) {
        var x = col * pw + off, y = r * ph;
        var base = 186 + (rng() - 0.5) * 20;
        ctx.fillStyle = 'rgb(' + Math.floor(base + 4) + ',' + Math.floor(base - 2) + ',' + Math.floor(base - 8) + ')';
        ctx.fillRect(x + gap * 0.5, y + gap * 0.5, pw - gap, ph - gap);
        var bv = Math.floor(195 + rng() * 45);
        bctx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
        bctx.fillRect(x + gap * 0.5, y + gap * 0.5, pw - gap, ph - gap);
      }
    }
    addNoise(ctx, S, S, rng, 0.04, true);
    return { map: toTexture(c, aniso, 6, 6, true), bumpMap: toTexture(b, aniso, 6, 6, false) };
  }

  function genGrass(aniso, brightTurf) {
    var S = 512, rng = makeRng(brightTurf ? 707 : 708);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = brightTurf ? '#3b8f3c' : '#3d6b34';
    ctx.fillRect(0, 0, S, S);
    var stripes = brightTurf ? 8 : 4, sw = S / stripes;
    for (var i = 0; i < stripes; i++) {
      ctx.fillStyle = (i % 2 === 0)
        ? (brightTurf ? 'rgba(90,185,78,0.18)' : 'rgba(95,140,68,0.13)')
        : (brightTurf ? 'rgba(28,90,34,0.14)' : 'rgba(30,62,28,0.12)');
      ctx.fillRect(i * sw, 0, sw, S);
    }
    for (var g = 0; g < 6000; g++) {
      var gx = rng() * S, gy = rng() * S;
      var rr = brightTurf ? 42 + rng() * 42 : 46 + rng() * 44;
      var gg = brightTurf ? 128 + rng() * 62 : 92 + rng() * 54;
      ctx.strokeStyle = 'rgb(' + Math.floor(rr) + ',' + Math.floor(gg) + ',34)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + (rng() - 0.5) * 2, gy - (2 + rng() * 4)); ctx.stroke();
    }
    var rep = brightTurf ? 4 : 18;
    return { map: toTexture(c, aniso, rep, rep, true) };
  }

  function genTrack(aniso) {
    var S = 256, rng = makeRng(808);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#a84432'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(245,240,232,0.75)';
    for (var i = 0; i < 4; i++) ctx.fillRect(0, i * (S / 4), S, 3);
    addNoise(ctx, S, S, rng, 0.09, false);
    return { map: toTexture(c, aniso, 4, 4, true) };
  }

  function genWood(aniso) {
    var S = 256, rng = makeRng(909);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#8a5d3b'; ctx.fillRect(0, 0, S, S);
    var planks = 6, ph = S / planks;
    for (var p = 0; p < planks; p++) {
      var y = p * ph, lit = 34 + rng() * 14;
      ctx.fillStyle = 'hsl(' + (25 + (rng() - 0.5) * 6).toFixed(1) + ',42%,' + lit.toFixed(1) + '%)';
      ctx.fillRect(0, y, S, ph - 2);
      ctx.fillStyle = '#332012'; ctx.fillRect(0, y + ph - 2, S, 2);
    }
    addNoise(ctx, S, S, rng, 0.05, true);
    return { map: toTexture(c, aniso, 2, 2, true) };
  }

  function genRoofTile(aniso) {
    var S = 256, rng = makeRng(1010);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = '#5c2d24'; ctx.fillRect(0, 0, S, S);
    var rows = 10, cols = 8, tw = S / cols, th = S / rows;
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * (tw * 0.5);
      for (var col = -1; col <= cols; col++) {
        var x = col * tw + off, y = r * th;
        ctx.fillStyle = 'hsl(' + (11 + (rng() - 0.5) * 8).toFixed(1) + ',46%,' + (30 + rng() * 11).toFixed(1) + '%)';
        ctx.fillRect(x + 1, y + 1, tw - 2, th - 2);
        ctx.fillStyle = 'rgba(18,7,5,0.45)'; ctx.fillRect(x, y + th - 3, tw, 3);
      }
    }
    return { map: toTexture(c, aniso, 3, 3, true) };
  }

  function genWater(aniso, isPool) {
    var S = 256, rng = makeRng(isPool ? 1111 : 1112);
    var c = makeCanvas(S, S), ctx = c.getContext('2d');
    ctx.fillStyle = isPool ? '#1f9bc2' : '#1b586e';
    ctx.fillRect(0, 0, S, S);
    for (var i = 0; i < 34; i++) {
      ctx.strokeStyle = isPool ? 'rgba(180,245,255,0.28)' : 'rgba(155,215,230,0.20)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rng() * S, rng() * S, 14 + rng() * 34, 5 + rng() * 12, rng() * Math.PI, 0, Math.PI * 2);
      ctx.stroke();
    }
    return { map: toTexture(c, aniso, isPool ? 3 : 4, isPool ? 3 : 4, true) };
  }

  function createProceduralMaterials(renderer) {
    var aniso = renderer && renderer.capabilities ? Math.min(renderer.capabilities.getMaxAnisotropy(), 8) : 4;
    var tBrick = genBrick(aniso);
    var tConcrete = genConcrete(aniso);
    var tPlaster = genPlaster(aniso);
    var tFacade = genFacadeWindows(aniso);
    var tAsphalt = genAsphalt(aniso);
    var tSidewalk = genSidewalk(aniso);
    var tGrass = genGrass(aniso, false);
    var tTurf = genGrass(aniso, true);
    var tTrack = genTrack(aniso);
    var tWood = genWood(aniso);
    var tRoof = genRoofTile(aniso);
    var tLake = genWater(aniso, false);
    var tPool = genWater(aniso, true);

    var plasterMat = new THREE.MeshStandardMaterial({ map: tPlaster.map, bumpMap: tPlaster.bumpMap, bumpScale: 0.04, roughness: 0.86, metalness: 0.02 });
    var facadeMat = new THREE.MeshStandardMaterial({
      map: tFacade.map,
      emissive: new THREE.Color(0xffd28a),
      emissiveMap: tFacade.emissiveMap,
      emissiveIntensity: 0.0,
      roughness: 0.65,
      metalness: 0.24
    });

    var mats = {
      brick: new THREE.MeshStandardMaterial({ map: tBrick.map, bumpMap: tBrick.bumpMap, bumpScale: 0.08, roughness: 0.88, metalness: 0.02 }),
      concrete: new THREE.MeshStandardMaterial({ map: tConcrete.map, bumpMap: tConcrete.bumpMap, bumpScale: 0.06, roughness: 0.86, metalness: 0.04 }),
      plaster: plasterMat,
      cream: plasterMat.clone(),
      facadeWindows: facadeMat,
      asphalt: new THREE.MeshStandardMaterial({ map: tAsphalt.map, bumpMap: tAsphalt.bumpMap, bumpScale: 0.05, color: 0x626b75, roughness: 0.92, metalness: 0.02 }),
      sidewalk: new THREE.MeshStandardMaterial({ map: tSidewalk.map, bumpMap: tSidewalk.bumpMap, bumpScale: 0.05, roughness: 0.86, metalness: 0.02 }),
      grass: new THREE.MeshStandardMaterial({ map: tGrass.map, roughness: 0.96, metalness: 0.0 }),
      turf: new THREE.MeshStandardMaterial({ map: tTurf.map, roughness: 0.92, metalness: 0.0 }),
      track: new THREE.MeshStandardMaterial({ map: tTrack.map, roughness: 0.84, metalness: 0.02 }),
      wood: new THREE.MeshStandardMaterial({ map: tWood.map, roughness: 0.78, metalness: 0.03 }),
      roofTile: new THREE.MeshStandardMaterial({ map: tRoof.map, roughness: 0.76, metalness: 0.06 }),
      lakeWater: new THREE.MeshStandardMaterial({ map: tLake.map, color: 0x3898c0, emissive: 0x0e4460, emissiveIntensity: 0.32, roughness: 0.18, metalness: 0.08, transparent: true, opacity: 0.90 }),
      poolWater: new THREE.MeshStandardMaterial({ map: tPool.map, color: 0x38bdf8, emissive: 0x0b557a, emissiveIntensity: 0.25, roughness: 0.14, metalness: 0.06, transparent: true, opacity: 0.88 }),
      darkSlate: new THREE.MeshStandardMaterial({ color: 0x333c48, roughness: 0.72, metalness: 0.08 }),
      steel: new THREE.MeshStandardMaterial({ color: 0x9aa4af, roughness: 0.32, metalness: 0.82 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x7cb0d4, roughness: 0.10, metalness: 0.65, transparent: true, opacity: 0.56 }),
      glassNight: new THREE.MeshStandardMaterial({ color: 0xffdf99, emissive: 0xffb84d, emissiveIntensity: 0.12, roughness: 0.18, metalness: 0.35 }),
      gold: new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.28, metalness: 0.86 }),
      navy: new THREE.MeshStandardMaterial({ color: 0x162947, roughness: 0.62, metalness: 0.14 }),
      burgundy: new THREE.MeshStandardMaterial({ color: 0x6b2029, roughness: 0.68, metalness: 0.08 }),
      courtBlue: new THREE.MeshStandardMaterial({ color: 0x295d8c, roughness: 0.78, metalness: 0.04 }),
      courtRed: new THREE.MeshStandardMaterial({ color: 0x9e3e34, roughness: 0.78, metalness: 0.04 }),
      bark: new THREE.MeshStandardMaterial({ color: 0x523c2a, roughness: 0.94, metalness: 0.0 }),
      foliageA: new THREE.MeshStandardMaterial({ color: 0x2f6b2f, roughness: 0.88 }),
      foliageB: new THREE.MeshStandardMaterial({ color: 0x428036, roughness: 0.88 }),
      foliageC: new THREE.MeshStandardMaterial({ color: 0x5f8f3a, roughness: 0.86 }),
      _animatedWater: [tLake.map, tPool.map]
    };
    return mats;
  }

  // ---------- Sky Dome Shader & Dynamic Time-of-Day ----------
  var PRESETS = {
    dawn: { hour: 6.2, zenith: 0x233863, horizon: 0xf4a278, fog: 0xe8b498, fogDensity: 0.00145, sunColor: 0xffc899, sunInt: 1.05, hemiSky: 0x9ab3d8, hemiGround: 0x52453a, hemiInt: 0.55, night: 0.35, starOpacity: 0.22 },
    noon: { hour: 12.5, zenith: 0x2b6cb0, horizon: 0xcfe8ff, fog: 0xc9e2f5, fogDensity: 0.00095, sunColor: 0xfff8e8, sunInt: 1.55, hemiSky: 0xdff0ff, hemiGround: 0x586b48, hemiInt: 0.72, night: 0.0, starOpacity: 0.0 },
    golden: { hour: 17.6, zenith: 0x283e72, horizon: 0xf69a5c, fog: 0xe2a87f, fogDensity: 0.00125, sunColor: 0xffb76b, sunInt: 1.38, hemiSky: 0xffd0a8, hemiGround: 0x4f4438, hemiInt: 0.58, night: 0.2, starOpacity: 0.08 },
    night: { hour: 22.0, zenith: 0x050a18, horizon: 0x162444, fog: 0x0f1930, fogDensity: 0.00155, sunColor: 0x8ea8e6, sunInt: 0.38, hemiSky: 0x1f2f54, hemiGround: 0x111520, hemiInt: 0.34, night: 1.0, starOpacity: 0.95 }
  };

  function createSkyAndLighting(scene, renderer) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    var skyUniforms = {
      topColor: { value: new THREE.Color(PRESETS.noon.zenith) },
      bottomColor: { value: new THREE.Color(PRESETS.noon.horizon) },
      sunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
      sunColor: { value: new THREE.Color(PRESETS.noon.sunColor) },
      starOpacity: { value: 0.0 },
      uTime: { value: 0.0 }
    };

    var skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: [
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldPos = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 topColor;',
        'uniform vec3 bottomColor;',
        'uniform vec3 sunDir;',
        'uniform vec3 sunColor;',
        'uniform float starOpacity;',
        'uniform float uTime;',
        'varying vec3 vWorldPos;',
        'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }',
        'void main() {',
        '  vec3 d = normalize(vWorldPos);',
        '  float h = clamp(d.y, 0.0, 1.0);',
        '  vec3 col = mix(bottomColor, topColor, pow(h, 0.52));',
        '  float sunDot = max(dot(d, normalize(sunDir)), 0.0);',
        '  col += sunColor * pow(sunDot, 220.0) * 1.4;',
        '  col += sunColor * pow(sunDot, 12.0) * 0.22;',
        '  float cloud = sin(d.x * 9.0 + uTime * 0.02) * cos(d.z * 7.0 - uTime * 0.015);',
        '  float cloudMask = smoothstep(0.08, 0.45, h) * smoothstep(0.25, 0.85, cloud);',
        '  col = mix(col, mix(bottomColor, vec3(1.0), 0.45), cloudMask * 0.16 * (1.0 - starOpacity * 0.85));',
        '  if (starOpacity > 0.01 && h > 0.05) {',
        '    vec2 sc = floor(d.xz / max(h, 0.08) * 140.0);',
        '    float st = step(0.9965, hash(sc));',
        '    col += vec3(0.92, 0.96, 1.0) * st * starOpacity * smoothstep(0.05, 0.35, h);',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });

    var skyDome = new THREE.Mesh(new THREE.SphereGeometry(760, 28, 18), skyMat);
    scene.add(skyDome);

    var fog = new THREE.FogExp2(PRESETS.noon.fog, PRESETS.noon.fogDensity);
    scene.fog = fog;

    var hemiLight = new THREE.HemisphereLight(PRESETS.noon.hemiSky, PRESETS.noon.hemiGround, PRESETS.noon.hemiInt);
    scene.add(hemiLight);

    var sunLight = new THREE.DirectionalLight(PRESETS.noon.sunColor, PRESETS.noon.sunInt);
    sunLight.position.set(140, 220, 120);
    sunLight.castShadow = true;
    sunLight.shadow.radius = 3.2;
    sunLight.shadow.bias = -0.0008;
    sunLight.shadow.normalBias = 0.08;
    sunLight.shadow.mapSize.set(1536, 1536);
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 680;
    sunLight.shadow.camera.left = -260;
    sunLight.shadow.camera.right = 260;
    sunLight.shadow.camera.top = 240;
    sunLight.shadow.camera.bottom = -240;
    scene.add(sunLight);

    var fillLight = new THREE.DirectionalLight(0x88aad6, 0.28);
    fillLight.position.set(-160, 90, -140);
    scene.add(fillLight);

    return {
      skyUniforms: skyUniforms,
      fog: fog,
      hemiLight: hemiLight,
      sunLight: sunLight,
      fillLight: fillLight,
      currentPreset: 'noon',
      hour: 12.5,
      nightFactor: 0.0,
      lampHeadMat: null,
      mats: null
    };
  }

  function applyTimeOfDay(target, state) {
    var p = PRESETS[target];
    var hour = typeof target === 'number' ? clamp(target, 0, 24) : (p ? p.hour : 12.5);
    state.hour = hour;
    if (typeof target === 'string' && PRESETS[target]) state.currentPreset = target;

    // Interpolate smoothly from 24h cycle
    var keys = [
      { h: 0, p: PRESETS.night },
      { h: 5.5, p: PRESETS.night },
      { h: 6.5, p: PRESETS.dawn },
      { h: 12.0, p: PRESETS.noon },
      { h: 17.5, p: PRESETS.golden },
      { h: 19.2, p: PRESETS.night },
      { h: 24, p: PRESETS.night }
    ];
    var a = keys[0], b = keys[1];
    for (var i = 0; i < keys.length - 1; i++) {
      if (hour >= keys[i].h && hour <= keys[i + 1].h) { a = keys[i]; b = keys[i + 1]; break; }
    }
    var t = a.h === b.h ? 0 : (hour - a.h) / (b.h - a.h);
    var c1 = new THREE.Color(), c2 = new THREE.Color();

    state.skyUniforms.topColor.value.copy(c1.setHex(a.p.zenith)).lerp(c2.setHex(b.p.zenith), t);
    state.skyUniforms.bottomColor.value.copy(c1.setHex(a.p.horizon)).lerp(c2.setHex(b.p.horizon), t);
    state.fog.color.copy(c1.setHex(a.p.fog)).lerp(c2.setHex(b.p.fog), t);
    state.fog.density = lerp(a.p.fogDensity, b.p.fogDensity, t);
    state.sunLight.color.copy(c1.setHex(a.p.sunColor)).lerp(c2.setHex(b.p.sunColor), t);
    state.sunLight.intensity = lerp(a.p.sunInt, b.p.sunInt, t);
    state.hemiLight.color.copy(c1.setHex(a.p.hemiSky)).lerp(c2.setHex(b.p.hemiSky), t);
    state.hemiLight.groundColor.copy(c1.setHex(a.p.hemiGround)).lerp(c2.setHex(b.p.hemiGround), t);
    state.hemiLight.intensity = lerp(a.p.hemiInt, b.p.hemiInt, t);
    state.nightFactor = lerp(a.p.night, b.p.night, t);
    state.skyUniforms.starOpacity.value = lerp(a.p.starOpacity, b.p.starOpacity, t);

    // Sun arc (east -> south -> west)
    var dayPhase = (hour - 6.0) / 12.0; // 0=sunrise, 0.5=noon, 1=sunset
    var elev = Math.sin(clamp(dayPhase, -0.3, 1.3) * Math.PI);
    var sunX = Math.cos(dayPhase * Math.PI) * 240;
    var sunY = Math.max(25, Math.abs(elev) * 240 + (elev < 0 ? 60 : 20));
    var sunZ = 140 * Math.sin(dayPhase * Math.PI * 0.8 + 0.3);
    state.sunLight.position.set(sunX, sunY, sunZ);
    state.skyUniforms.sunDir.value.copy(state.sunLight.position).normalize();
    state.skyUniforms.sunColor.value.copy(state.sunLight.color);

    // Night emissive toggles
    if (state.mats && state.mats.facadeWindows) {
      state.mats.facadeWindows.emissiveIntensity = state.nightFactor * 0.9;
    }
    if (state.mats && state.mats.glassNight) {
      state.mats.glassNight.emissiveIntensity = 0.08 + state.nightFactor * 0.95;
    }
    if (state.lampHeadMat) {
      state.lampHeadMat.emissiveIntensity = state.nightFactor * 2.2;
    }
    state.fillLight.intensity = 0.18 + (1.0 - state.nightFactor) * 0.16;
  }

  function createAmbientLife(scene) {
    var birds = [];
    var birdMat = new THREE.MeshBasicMaterial({ color: 0x1a1f28, side: THREE.DoubleSide });
    var wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
      0, 0, 0,  -1.1, 0.2, 0.35,  -0.35, 0, -0.4,
      0, 0, 0,   0.35, 0, -0.4,    1.1, 0.2, 0.35
    ]), 3));

    for (var i = 0; i < 16; i++) {
      var mesh = new THREE.Mesh(wingGeo, birdMat);
      var b = {
        mesh: mesh,
        radius: 38 + (i % 5) * 18,
        height: 44 + (i % 4) * 12,
        speed: 0.16 + (i % 3) * 0.05,
        phase: (i / 16) * Math.PI * 2,
        cx: (i % 2 === 0 ? 15 : 140),
        cz: (i % 2 === 0 ? -55 : -90)
      };
      scene.add(mesh);
      birds.push(b);
    }

    // Floating sunlit dust / pollen motes
    var moteCount = 320;
    var motePos = new Float32Array(moteCount * 3);
    var rng = makeRng(4242);
    for (var m = 0; m < moteCount; m++) {
      motePos[m * 3] = (rng() - 0.5) * 380;
      motePos[m * 3 + 1] = 1.5 + rng() * 24;
      motePos[m * 3 + 2] = (rng() - 0.5) * 340;
    }
    var moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    var moteMat = new THREE.PointsMaterial({ color: 0xfff5d6, size: 0.38, transparent: true, opacity: 0.55, depthWrite: false });
    var motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    return { birds: birds, motes: motes };
  }

  function updateAtmosphere(dt, elapsed, state, ambient) {
    if (state && state.skyUniforms) state.skyUniforms.uTime.value = elapsed;
    if (state && state.mats && state.mats._animatedWater) {
      var wList = state.mats._animatedWater;
      for (var w = 0; w < wList.length; w++) {
        wList[w].offset.x = (elapsed * 0.015 * (w % 2 === 0 ? 1 : -0.7)) % 1;
        wList[w].offset.y = (elapsed * 0.011) % 1;
      }
    }
    if (ambient && ambient.birds) {
      for (var i = 0; i < ambient.birds.length; i++) {
        var b = ambient.birds[i];
        var ang = elapsed * b.speed + b.phase;
        b.mesh.position.set(
          b.cx + Math.cos(ang) * b.radius,
          b.height + Math.sin(elapsed * 0.8 + b.phase) * 2.2,
          b.cz + Math.sin(ang) * b.radius
        );
        b.mesh.rotation.y = -ang;
        b.mesh.rotation.z = Math.sin(elapsed * 6.5 + b.phase) * 0.25;
      }
    }
    if (ambient && ambient.motes) {
      ambient.motes.position.y = Math.sin(elapsed * 0.25) * 0.6;
      ambient.motes.rotation.y = elapsed * 0.008;
    }
  }


  function createMountainRange(scene) {
    var g = new THREE.Group();
    g.name = 'BackgroundMountainRange';

    // Deterministic 2D value noise + ridged multifractal fBm for sharp alpine peaks
    function hash2(ix, iz) {
      var n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    }
    function noise2(x, z) {
      var ix = Math.floor(x), iz = Math.floor(z);
      var fx = x - ix, fz = z - iz;
      var ux = fx * fx * (3 - 2 * fx);
      var uz = fz * fz * (3 - 2 * fz);
      var a = hash2(ix, iz), b = hash2(ix + 1, iz);
      var c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
      return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
    }
    function ridgedFbm(x, z, octaves) {
      var sum = 0, amp = 0.55, freq = 1.0, weight = 1.0, norm = 0;
      for (var o = 0; o < octaves; o++) {
        var n = noise2(x * freq, z * freq) * 2.0 - 1.0;
        var ridge = 1.0 - Math.abs(n);
        ridge = ridge * ridge * weight;
        weight = Math.max(0.25, Math.min(1.0, ridge * 1.4));
        sum += ridge * amp;
        norm += amp;
        freq *= 2.08;
        amp *= 0.48;
      }
      return sum / (norm || 1);
    }

    var w = 1220, d = 340, segX = 180, segZ = 48;
    var geo = new THREE.PlaneGeometry(w, d, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var z = pos.getZ(i);

      // Smooth fade at footprint edges so skirt merges seamlessly
      var edgeX = 1.0 - Math.pow(Math.min(1, Math.abs(x) / (w * 0.49)), 3.2);
      var edgeZ = 1.0 - Math.pow(Math.min(1, Math.abs(z) / (d * 0.48)), 2.2);
      var mask = Math.max(0, edgeX * edgeZ);

      // Domain warp so ridges twist organically (zero repetitive hills!)
      var wx = x * 0.0048 + (noise2(x * 0.006, z * 0.006) - 0.5) * 0.65;
      var wz = z * 0.0062 + (noise2(x * 0.006 + 11.3, z * 0.006 + 4.7) - 0.5) * 0.65;

      var ridge = ridgedFbm(wx, wz, 5);
      var crag = ridgedFbm(wx * 2.6 + 3.1, wz * 2.6 - 7.4, 3);

      // Carve dramatic central peaks right behind the Clock Tower silhouette
      var spine = Math.exp(-Math.pow((z + 18) / 96, 2));
      var massif = 0.62 + 0.55 * Math.sin(x * 0.0085 + 0.6) * Math.sin(x * 0.0085 + 0.6);
      var sharpPeak = Math.pow(ridge, 1.55) * 195 * spine * massif;
      var secondaryCrag = Math.pow(crag, 1.35) * 38 * spine;
      var erosion = (noise2(x * 0.045, z * 0.045) - 0.5) * 11;

      var y = Math.max(-1.0, (sharpPeak + secondaryCrag + erosion) * mask);
      pos.setY(i, y);
    }

    // Compute real normals FIRST so we can color steep cliffs vs grassy slopes vs snow caps
    geo.computeVertexNormals();
    var nrm = geo.attributes.normal;
    var colors = new Float32Array(pos.count * 3);

    var cForest = new THREE.Color(0x243824);
    var cMoss = new THREE.Color(0x3a4d32);
    var cCliff = new THREE.Color(0x3c4047);
    var cGranite = new THREE.Color(0x6e6a63);
    var cSnow = new THREE.Color(0xdbe1e6);
    var tmp = new THREE.Color();

    for (var j = 0; j < pos.count; j++) {
      var hy = pos.getY(j);
      var ny = nrm.getY(j); // 1 = flat ground, 0 = vertical cliff
      var steepness = Math.max(0, Math.min(1, (0.86 - ny) / 0.38));

      // Base elevation biome
      if (hy < 26) tmp.copy(cForest).lerp(cMoss, Math.max(0, hy / 26));
      else if (hy < 78) tmp.copy(cMoss).lerp(cGranite, (hy - 26) / 52);
      else tmp.copy(cGranite).lerp(cSnow, Math.min(1, (hy - 88) / 48));

      // Exposed vertical dark slate rock on steep faces (even at low elevation)
      tmp.lerp(cCliff, steepness * 0.88);
      // Slight dust/snow clinging to upper ridges
      if (hy > 105 && steepness < 0.52) {
        tmp.lerp(cSnow, Math.min(0.85, (hy - 105) / 38));
      }

      colors[j * 3] = tmp.r;
      colors[j * 3 + 1] = tmp.g;
      colors[j * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Procedural tiled rock / moss / snow micro-detail albedo + bump map (multiplies with vertexColors!)
    function makeMountainMaps() {
      var S = 512;
      var cAlb = document.createElement('canvas'); cAlb.width = S; cAlb.height = S;
      var aCtx = cAlb.getContext('2d');
      var cBmp = document.createElement('canvas'); cBmp.width = S; cBmp.height = S;
      var bCtx = cBmp.getContext('2d');

      // Base neutral bright stone grain so vertexColors (forest/moss/rock/snow) tint accurately
      aCtx.fillStyle = '#e5e5e3';
      aCtx.fillRect(0, 0, S, S);
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, S, S);

      // Stratified horizontal rock ledges & fracture veins
      var seed = 7731;
      function mrng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

      for (var y = 0; y < S; y += 3) {
        var band = Math.sin(y * 0.09) * 14 + Math.cos(y * 0.27) * 8;
        var v = Math.floor(210 + band + (mrng() - 0.5) * 26);
        aCtx.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 2) + ',0.35)';
        aCtx.fillRect(0, y, S, 3);
        var bv = Math.floor(128 + band * 1.8 + (mrng() - 0.5) * 40);
        bCtx.fillStyle = 'rgba(' + bv + ',' + bv + ',' + bv + ',0.55)';
        bCtx.fillRect(0, y, S, 3);
      }

      // Moss & lichen organic speckles + mineral rock pits
      for (var k = 0; k < 5200; k++) {
        var px = mrng() * S, py = mrng() * S;
        var sz = 1 + mrng() * 3.5;
        var kind = mrng();
        if (kind < 0.38) {
          // Dark rock fracture / pit
          var dv = Math.floor(95 + mrng() * 65);
          aCtx.fillStyle = 'rgba(' + dv + ',' + dv + ',' + (dv + 4) + ',0.36)';
          bCtx.fillStyle = 'rgba(40,40,40,0.48)';
        } else if (kind < 0.68) {
          // Mossy lichen fleck
          aCtx.fillStyle = 'rgba(182,202,168,0.28)';
          bCtx.fillStyle = 'rgba(165,165,165,0.35)';
        } else {
          // Bright quartz / frost sparkle grain
          aCtx.fillStyle = 'rgba(255,255,255,0.34)';
          bCtx.fillStyle = 'rgba(225,225,225,0.42)';
        }
        aCtx.fillRect(px, py, sz, sz * (0.6 + mrng() * 0.8));
        bCtx.fillRect(px, py, sz, sz);
      }

      // Diagonal tectonic crack lines
      for (var c = 0; c < 42; c++) {
        var cx = mrng() * S, cy = mrng() * S;
        aCtx.strokeStyle = 'rgba(62,64,68,0.28)';
        bCtx.strokeStyle = 'rgba(22,22,22,0.55)';
        aCtx.lineWidth = 1 + mrng() * 1.4;
        bCtx.lineWidth = 1.5;
        aCtx.beginPath(); bCtx.beginPath();
        aCtx.moveTo(cx, cy); bCtx.moveTo(cx, cy);
        for (var st = 0; st < 5; st++) {
          cx += (mrng() - 0.35) * 34;
          cy += mrng() * 24;
          aCtx.lineTo(cx, cy); bCtx.lineTo(cx, cy);
        }
        aCtx.stroke(); bCtx.stroke();
      }

      var map = new THREE.CanvasTexture(cAlb);
      var bump = new THREE.CanvasTexture(cBmp);
      [map, bump].forEach(function (t) {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(16, 6);
        t.needsUpdate = true;
      });
      return { map: map, bumpMap: bump };
    }

    var mTex = makeMountainMaps();
    var mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: mTex.map,
      bumpMap: mTex.bumpMap,
      bumpScale: 1.8,
      roughness: 0.94,
      metalness: 0.03,
      flatShading: false
    });

    var mainRange = new THREE.Mesh(geo, mat);
    mainRange.position.set(0, -1.5, -390);
    mainRange.castShadow = true;
    mainRange.receiveShadow = true;
    g.add(mainRange);

    // Distant taller alpine range behind main ridge (self-shadows for gully depth)
    var farRange = mainRange.clone();
    farRange.scale.set(1.25, 1.32, 1.0);
    farRange.position.set(-60, -2.5, -545);
    farRange.rotation.y = -0.07;
    farRange.castShadow = true;
    farRange.receiveShadow = true;
    g.add(farRange);

    scene.add(g);
    return g;
  }

  global.CAMPUS_REALISM = {
    createProceduralMaterials: createProceduralMaterials,
    createSkyAndLighting: createSkyAndLighting,
    applyTimeOfDay: applyTimeOfDay,
    createAmbientLife: createAmbientLife,
    createMountainRange: createMountainRange,
    updateAtmosphere: updateAtmosphere,
    PRESETS: PRESETS
  };
})(window);
