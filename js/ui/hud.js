/* ============================================================================
 * src/ui/hud.js
 * Interactive Zombie Campus HUD:
 * - X-Ray Floor Cutaway (All, F0, F1, F2, F3)
 * - Apocalypse Lighting Presets (Overcast, Blood Moon, Blackout, Noon, Golden)
 * - Interior Fast-Travel (Admin Block rooms, CSE HOD, Faculty, Evac Helipad)
 * - Minimap with Zombie Zones (red) & Loot Points (amber/green)
 * - Export full Game Map + Interiors + Zombie JSON
 * Global export: window.CAMPUS_HUD
 * ============================================================================ */
(function (global) {
  'use strict';

  function initHUD(layout, controller, lightingState, realism, ctx) {
    ctx = ctx || {};
    var minimap = document.getElementById('minimap-canvas');
    var mctx = minimap ? minimap.getContext('2d') : null;
    var hudCoords = document.getElementById('hud-coords');
    var hudFps = document.getElementById('hud-fps');
    var hudLocation = document.getElementById('hud-location');
    var hudStats = document.getElementById('hud-stats');
    var timeSlider = document.getElementById('time-slider');
    var timeLabel = document.getElementById('time-label');
    var btnWalk = document.getElementById('btn-mode-walk');
    var btn3rd = document.getElementById('btn-mode-3rd');
    var btnFly = document.getElementById('btn-mode-fly');
    var btnCol = document.getElementById('btn-toggle-col');
    var btnExport = document.getElementById('btn-export-json');
    var wpContainer = document.getElementById('waypoint-buttons');
    var toast = document.getElementById('hud-toast');

    if (hudStats && ctx.stats) {
      hudStats.textContent = ctx.stats.buildings + ' Bldgs · ' + ctx.stats.enterable + ' Enterable · ' + ctx.stats.floors + ' Floors · ' + ctx.stats.rooms + ' Rooms';
    }

    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add('visible');
      clearTimeout(toast._t);
      toast._t = setTimeout(function () { toast.classList.remove('visible'); }, 2200);
    }

    function formatHour(h) {
      var hh = Math.floor(h) % 24;
      var mm = Math.floor((h - Math.floor(h)) * 60);
      return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
    }

    // Floor Cutaway helper
    function setFloorCutaway(activeFloor, label) {
      if (ctx.floors && ctx.enterableRegistries) {
        ctx.floors.applyFloorCutaway(ctx.enterableRegistries, activeFloor);
      }
      document.querySelectorAll('[data-floor]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-floor') === String(activeFloor));
      });
      if (label) showToast(label);
    }

    document.querySelectorAll('[data-floor]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-floor');
        var msg = f === 'all' ? 'All Floors & Roofs Visible' : ('X-Ray Cutaway: Showing up to Floor ' + f);
        setFloorCutaway(f, msg);
      });
    });

    // Collision toggle helper
    var colOn = true;
    function setCollisions(val) {
      colOn = !!val;
      controller.setCollisions(colOn);
      if (btnCol) {
        btnCol.classList.toggle('active', colOn);
        btnCol.textContent = colOn ? 'Collisions: ON' : 'Collisions: OFF';
      }
    }

    // Curated Interior & Zombie Fast-Travel Waypoints
    var interiorWaypoints = [
      { name: 'Admin Lobby', x: 0, y: 1.68, z: -115, floor: 0, yaw: 0, dist: 46, interior: true },
      { name: 'Principal F1', x: -15, y: 5.88, z: -120, floor: 1, yaw: 0, dist: 38, interior: true },
      { name: 'Boardroom F1', x: 0, y: 5.88, z: -126, floor: 1, yaw: 0, dist: 38, interior: true },
      { name: 'Exam Cell F2', x: -14, y: 10.08, z: -120, floor: 2, yaw: 0, dist: 38, interior: true },
      { name: 'Roof Extract', x: 0, y: 14.48, z: -114, floor: 'all', yaw: 0, dist: 50, interior: false },
      { name: 'CSE HOD F2', x: -75, y: 10.08, z: -108, floor: 2, yaw: 0, dist: 40, interior: true },
      { name: 'Faculty F1', x: 60, y: 5.88, z: -102, floor: 1, yaw: 0, dist: 42, interior: true },
      { name: 'Evac Helipad', x: 148, y: 1.68, z: -28, floor: 'all', yaw: 0.6, dist: 68, interior: false },
      { name: 'South Breach', x: 0, y: 1.68, z: 184, floor: 'all', yaw: 0, dist: 68, interior: false }
    ];

    if (wpContainer) {
      interiorWaypoints.forEach(function (wp) {
        var b = document.createElement('button');
        b.className = 'wp-btn' + (wp.interior ? ' wp-interior' : '');
        b.textContent = wp.name;
        b.addEventListener('click', function () {
          if (wp.interior && colOn) setCollisions(false);
          setFloorCutaway(wp.floor);
          controller.teleportTo(wp.x, wp.z, wp.yaw, false, wp.y, wp.dist);
          showToast(wp.name + (wp.floor !== 'all' ? ' · Floor ' + wp.floor : ''));
        });
        wpContainer.appendChild(b);
      });
    }

    // Camera mode toggles
    function updateModeButtons() {
      var m = controller.getMode();
      if (btnWalk) btnWalk.classList.toggle('active', m === 'walk');
      if (btn3rd) btn3rd.classList.toggle('active', m === '3rd');
      if (btnFly) btnFly.classList.toggle('active', m === 'fly');
    }
    if (btnWalk) btnWalk.addEventListener('click', function () { controller.setMode('walk'); updateModeButtons(); showToast('Walk Mode: WASD + Q/E Vert + Drag Look'); });
    if (btn3rd) btn3rd.addEventListener('click', function () { controller.setMode('3rd'); updateModeButtons(); showToast('3rd-Person Hero: WASD + Space Jump + C Crouch + Shift Run'); });
    if (btnFly) btnFly.addEventListener('click', function () { controller.setMode('fly'); updateModeButtons(); showToast('Fly/Orbit Mode: Drag + Scroll'); });
    updateModeButtons();

    if (btnCol) {
      btnCol.addEventListener('click', function () {
        setCollisions(!colOn);
        showToast(colOn ? 'Exterior colliders enabled' : 'No-clip walk enabled (enter buildings)');
      });
    }

    // Lighting Presets (Apocalypse + Daylight)
    document.querySelectorAll('[data-tod]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var preset = btn.getAttribute('data-tod');
        if (ctx.applyLightingPreset) ctx.applyLightingPreset(preset);
        else realism.applyTimeOfDay(preset, lightingState);
        document.querySelectorAll('[data-tod]').forEach(function (x) { x.classList.toggle('active', x === btn); });
        if (timeSlider) timeSlider.value = lightingState.hour.toFixed(2);
        if (timeLabel) timeLabel.textContent = formatHour(lightingState.hour);
      });
    });

    if (timeSlider) {
      timeSlider.addEventListener('input', function () {
        var h = parseFloat(timeSlider.value);
        if (ctx.applyLightingPreset) ctx.applyLightingPreset(h);
        else realism.applyTimeOfDay(h, lightingState);
        if (timeLabel) timeLabel.textContent = formatHour(h);
        document.querySelectorAll('[data-tod]').forEach(function (x) { x.classList.remove('active'); });
      });
    }


    // Cutscenes drawer & player
    var btnCs = document.getElementById('btn-play-cutscenes');
    var csDrawer = document.getElementById('cutscene-drawer');
    var csClose = document.getElementById('cs-drawer-close');
    var csPlayAll = document.getElementById('cs-play-all');
    var csList = document.getElementById('cs-scene-list');

    if (btnCs && csDrawer) {
      btnCs.addEventListener('click', function () { csDrawer.classList.toggle('open'); });
    }
    if (csClose && csDrawer) {
      csClose.addEventListener('click', function () { csDrawer.classList.remove('open'); });
    }
    if (csPlayAll && ctx.cutscenes) {
      csPlayAll.addEventListener('click', function () {
        if (csDrawer) csDrawer.classList.remove('open');
        ctx.cutscenes.playAll();
      });
    }
    if (csList && ctx.cutscenes && ctx.cutscenes.SCENES) {
      ctx.cutscenes.SCENES.forEach(function (sc) {
        var b = document.createElement('button');
        b.className = 'wp-btn';
        b.textContent = sc.act + ': ' + sc.title;
        b.addEventListener('click', function () {
          if (csDrawer) csDrawer.classList.remove('open');
          ctx.cutscenes.play(sc.id, false);
        });
        csList.appendChild(b);
      });
    }

    // Export Game Map + Zombie Data JSON
    if (btnExport) {
      btnExport.addEventListener('click', function () {
        var payload = {
          config: layout.CAMPUS_CONFIG,
          stats: ctx.stats || {},
          player: { height: 1.8, eyeHeight: 1.68, colliderRadius: 0.45, walkSpeed: 6.5, sprintSpeed: 12.0 },
          buildings: layout.BUILDINGS,
          enterableBuildings: ctx.floors ? ctx.floors.ENTERABLE_SPECS : [],
          adminRooms: ctx.admin ? ctx.admin.ROOM_DEFS : [],
          zombieZones: ctx.zombie ? ctx.zombie.ZOMBIE_ZONES : [],
          lootPoints: ctx.zombie ? ctx.zombie.LOOT_POINTS : [],
          roads: layout.ROADS,
          walkways: layout.WALKWAYS,
          sportsAreas: layout.SPORTS_AREAS,
          waterBodies: layout.WATER_BODIES,
          spawns: layout.GAME_SPAWNS,
          colliders: layout.COLLIDERS
        };
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'zombie_campus_map_data.json';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Exported zombie_campus_map_data.json');
      });
    }

    // Minimap click-to-teleport
    var wb = layout.CAMPUS_CONFIG.worldBounds;
    function worldToMini(x, z, w, h) {
      return {
        px: ((x - wb.minX) / wb.width) * w,
        py: ((z - wb.minZ) / wb.depth) * h
      };
    }
    if (minimap) {
      minimap.addEventListener('click', function (e) {
        var rect = minimap.getBoundingClientRect();
        var nx = (e.clientX - rect.left) / rect.width;
        var nz = (e.clientY - rect.top) / rect.height;
        var wx = wb.minX + nx * wb.width;
        var wz = wb.minZ + nz * wb.depth;
        controller.teleportTo(wx, wz, undefined, false, 1.68, 85);
        showToast('Jumped to (' + Math.round(wx) + 'm, ' + Math.round(wz) + 'm)');
      });
    }

    // Mobile touch D-pad
    document.querySelectorAll('[data-dir]').forEach(function (btn) {
      var dir = btn.getAttribute('data-dir');
      function setDir(active) {
        var x = 0, z = 0;
        if (active) {
          if (dir === 'n') z = -1;
          if (dir === 's') z = 1;
          if (dir === 'w') x = -1;
          if (dir === 'e') x = 1;
        }
        controller.setTouchMove(x, z);
      }
      btn.addEventListener('pointerdown', function (e) { e.preventDefault(); setDir(true); });
      btn.addEventListener('pointerup', function () { setDir(false); });
      btn.addEventListener('pointerleave', function () { setDir(false); });
      btn.addEventListener('pointercancel', function () { setDir(false); });
    });

    function drawMinimap() {
      if (!mctx) return;
      var w = minimap.width, h = minimap.height;
      mctx.fillStyle = '#151c17';
      mctx.fillRect(0, 0, w, h);

      // Roads
      mctx.fillStyle = '#333b42';
      layout.ROADS.forEach(function (r) {
        var p = worldToMini(r.x - r.width / 2, r.z - r.depth / 2, w, h);
        mctx.fillRect(p.px, p.py, (r.width / wb.width) * w, (r.depth / wb.depth) * h);
      });

      // Duck pond water
      if (layout.WATER_BODIES && layout.WATER_BODIES[0] && layout.WATER_BODIES[0].segments) {
        mctx.fillStyle = '#235e78';
        layout.WATER_BODIES[0].segments.forEach(function (s) {
          var p = worldToMini(s.x, s.z, w, h);
          mctx.beginPath();
          mctx.ellipse(p.px, p.py, (s.width / 2 / wb.width) * w, (s.depth / 2 / wb.depth) * h, 0, 0, Math.PI * 2);
          mctx.fill();
        });
      }

      // Sports areas
      layout.SPORTS_AREAS.forEach(function (sa) {
        var p = worldToMini(sa.x - sa.width / 2, sa.z - sa.depth / 2, w, h);
        mctx.fillStyle = sa.id === 'football_track_field' ? '#26532c' : (sa.surface === 'pool_deck' ? '#2c82ab' : '#244666');
        mctx.fillRect(p.px, p.py, (sa.width / wb.width) * w, (sa.depth / wb.depth) * h);
      });

      // Zombie Spawn Zones (translucent red circles)
      if (ctx.zombie && ctx.zombie.ZOMBIE_ZONES) {
        ctx.zombie.ZOMBIE_ZONES.forEach(function (z) {
          var p = worldToMini(z.x, z.z, w, h);
          var r = Math.max(4, (z.radius / wb.width) * w);
          mctx.fillStyle = z.isExtractZone ? 'rgba(52, 211, 153, 0.25)' : 'rgba(239, 68, 68, 0.26)';
          mctx.strokeStyle = z.isExtractZone ? 'rgba(52, 211, 153, 0.7)' : 'rgba(239, 68, 68, 0.75)';
          mctx.lineWidth = 1;
          mctx.beginPath();
          mctx.arc(p.px, p.py, r, 0, Math.PI * 2);
          mctx.fill();
          mctx.stroke();
        });
      }

      // Buildings
      layout.BUILDINGS.forEach(function (b) {
        var p = worldToMini(b.x - b.width / 2, b.z - b.depth / 2, w, h);
        mctx.fillStyle = b.id === 'admin_clock_tower' ? '#d4a64a' : (b.category === 'hostel' ? '#94a3b8' : '#d8cfc0');
        mctx.fillRect(p.px, p.py, Math.max(2, (b.width / wb.width) * w), Math.max(2, (b.depth / wb.depth) * h));
      });

      // Loot Points (amber / green / cyan dots)
      if (ctx.zombie && ctx.zombie.LOOT_POINTS) {
        ctx.zombie.LOOT_POINTS.forEach(function (lp) {
          if (ctx.interact && ctx.interact.isLootCollected(lp.id)) return;
          var p = worldToMini(lp.x, lp.z, w, h);
          mctx.fillStyle = lp.type === 'medkit' ? '#22c55e' : (lp.type === 'keycard' ? '#38bdf8' : '#f59e0b');
          mctx.beginPath();
          mctx.arc(p.px, p.py, 2.6, 0, Math.PI * 2);
          mctx.fill();
        });
      }

      // Player marker
      var pos = controller.getPosition();
      var pp = worldToMini(pos.x, pos.z, w, h);
      mctx.save();
      mctx.translate(pp.px, pp.py);
      mctx.rotate(-pos.yaw);
      mctx.fillStyle = '#fbbf24';
      mctx.beginPath();
      mctx.moveTo(0, -6);
      mctx.lineTo(4.5, 5);
      mctx.lineTo(-4.5, 5);
      mctx.closePath();
      mctx.fill();
      mctx.restore();

      if (hudCoords) hudCoords.textContent = 'X ' + Math.round(pos.x) + 'm · Z ' + Math.round(pos.z) + 'm';
      if (hudLocation) hudLocation.textContent = getLocationLabel(pos);
    }

    function getLocationLabel(pos) {
      // Check Admin Block rooms first when inside Admin footprint
      if (ctx.admin && ctx.admin.ROOM_DEFS && Math.abs(pos.x) <= 22 && pos.z >= -131 && pos.z <= -109) {
        var f = Math.max(0, Math.min(3, Math.floor((pos.y - 0.1) / 4.2)));
        var best = null, bestD = Infinity;
        for (var a = 0; a < ctx.admin.ROOM_DEFS.length; a++) {
          var rm = ctx.admin.ROOM_DEFS[a];
          if (rm.floor !== f) continue;
          var d = Math.hypot(pos.x - rm.x, pos.z - rm.z);
          if (d < bestD) { bestD = d; best = rm; }
        }
        if (best) return best.name + (f < 3 ? ' (F' + f + ')' : '');
      }
      // Check any building footprint
      if (layout.BUILDINGS) {
        for (var i = 0; i < layout.BUILDINGS.length; i++) {
          var b = layout.BUILDINGS[i];
          if (Math.abs(pos.x - b.x) <= b.width / 2 && Math.abs(pos.z - b.z) <= b.depth / 2) {
            var fl = Math.max(0, Math.floor((pos.y - 0.1) / 4.2));
            return b.name + (b.floors > 1 ? ' (F' + Math.min(fl, b.floors - 1) + ')' : '');
          }
        }
      }
      // Evac Helipad check
      if (Math.hypot(pos.x - 148, pos.z + 28) <= 22) return 'East Evac Helipad LZ';
      // South Main Gate check
      if (Math.abs(pos.x) <= 18 && pos.z >= 176) return 'South Main Gate';
      // Campus Zones
      var zones = layout.CAMPUS_CONFIG && layout.CAMPUS_CONFIG.zones;
      if (zones) {
        var keys = Object.keys(zones);
        for (var k = 0; k < keys.length; k++) {
          var z = zones[keys[k]];
          if (pos.x >= z.minX && pos.x <= z.maxX && pos.z >= z.minZ && pos.z <= z.maxZ) {
            return z.label;
          }
        }
      }
      return 'Campus Grounds';
    }

    // Draw immediately on frame 0 so minimap is never blank
    drawMinimap();
    var lastMiniDraw = performance.now();
    return {
      showToast: showToast,
      drawMinimap: drawMinimap,
      update: function (fps) {
        var now = performance.now();
        if (now - lastMiniDraw >= 100) {
          drawMinimap();
          lastMiniDraw = now;
        }
        if (hudFps && fps) hudFps.textContent = fps + ' FPS';
      }
    };
  }

  global.CAMPUS_HUD = { initHUD: initHUD };
})(window);
