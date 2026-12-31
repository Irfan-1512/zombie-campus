/* ============================================================================
 * src/zombie/cutscenes.js
 * In-Engine Cinematic Cutscene Director for "ZERO BELL"
 * Plain global THREE (r128), zero ES imports.
 * Drives camera position/target keyframes, lighting presets, X-Ray floor
 * cutaways, letterbox bars, act title cards & synchronized subtitles.
 * Exposes window.CAMPUS_CUTSCENES
 * ============================================================================ */
(function (global) {
  'use strict';

  var SCENES = [
    {
      id: 'intro',
      act: 'PROLOGUE',
      title: 'Zero Bell',
      preset: 'overcast',
      floor: 'all',
      duration: 14,
      shots: [
        { t: 0.0, pos: [78, 66, -34], look: [0, 12, -120] },
        { t: 0.36, pos: [-38, 34, -46], look: [0, 6, -108] },
        { t: 0.72, pos: [26, 22, 118], look: [0, 2, 178] },
        { t: 1.0, pos: [0, 5.5, 198], look: [0, 2.5, 152] }
      ],
      lines: [
        { from: 0.0, to: 0.30, speaker: 'CAMPUS PA', text: 'Attention: containment breach reported in the Science & Labs Block. Evacuate immediately.' },
        { from: 0.32, to: 0.66, speaker: 'RADIO · CH. 7', text: 'All ground units pulled out at dusk. Perimeter walls locked. Do not approach the Quad.' },
        { from: 0.68, to: 1.0, speaker: 'SURVIVOR', text: 'I made it past the South Gate breach. Clock Tower roof is the last way out.' }
      ]
    },
    {
      id: 'act1_cafe',
      act: 'ACT I',
      title: 'The Breach & Cafeteria',
      preset: 'overcast',
      floor: 'all',
      duration: 11,
      shots: [
        { t: 0.0, pos: [-16, 4.2, 172], look: [-10, 1.2, 148] },
        { t: 0.45, pos: [-34, 11, 108], look: [-56, 4, 48] },
        { t: 1.0, pos: [-42, 4.5, 70], look: [-56, 2.4, 48] }
      ],
      lines: [
        { from: 0.0, to: 0.38, speaker: 'SURVIVOR', text: 'A 9mm from the guard post, bandages from the triage tent. Not enough for the Quad.' },
        { from: 0.40, to: 0.72, speaker: 'RADIO · CH. 7', text: 'Reminder: override flare lock active on Admin Roof. Keycard required for atrium entry.' },
        { from: 0.74, to: 1.0, speaker: 'SURVIVOR', text: 'Cutting through the Cafeteria nest. Heard there is a shotgun behind the counter.' }
      ]
    },
    {
      id: 'act2_keycard',
      act: 'ACT II',
      title: 'The Keycard Run',
      preset: 'golden',
      floor: 2,
      duration: 12,
      shots: [
        { t: 0.0, pos: [88, 22, -62], look: [62, 7, -102] },
        { t: 0.38, pos: [0, 32, -52], look: [-62, 8, -102] },
        { t: 0.76, pos: [-56, 22, -82], look: [-75, 9.2, -108] },
        { t: 1.0, pos: [-68, 13.5, -96], look: [-76, 9.0, -108] }
      ],
      lines: [
        { from: 0.0, to: 0.36, speaker: 'FACULTY NOTICE', text: 'ECE Floor 1 log: generator fuel down to 18%. Master keys moved to the CSE HOD cabin.' },
        { from: 0.38, to: 0.70, speaker: 'SURVIVOR', text: 'Three academic blocks between me and the keycard. Shadows are getting long.' },
        { from: 0.72, to: 1.0, speaker: 'SURVIVOR', text: 'There it is—CSE HOD Office, Floor 2. That gets me inside the Clock Tower.' }
      ]
    },
    {
      id: 'act3_decoy',
      act: 'ACT III',
      title: 'The Decoy Evac',
      preset: 'bloodmoon',
      floor: 'all',
      duration: 12,
      shots: [
        { t: 0.0, pos: [-140, 28, -56], look: [-178, 8, -98] },
        { t: 0.45, pos: [-18, 40, -14], look: [148, 4, -28] },
        { t: 0.80, pos: [112, 16, 4], look: [148, 2, -28] },
        { t: 1.0, pos: [130, 7, -14], look: [148, 1.5, -28] }
      ],
      lines: [
        { from: 0.0, to: 0.34, speaker: 'SURVIVOR', text: 'Blood moon over the hostels. The dorm corridors are sealed tight with broken desks.' },
        { from: 0.36, to: 0.68, speaker: 'RADIO · CH. 7', text: 'Distress beacon detected at Stadium Evac LZ. Triage tents reporting heavy movement.' },
        { from: 0.70, to: 1.0, speaker: 'SURVIVOR', text: 'Empty helipad... the stadium was overrun hours ago. Only the Admin Roof is left.' }
      ]
    },
    {
      id: 'act4_admin',
      act: 'ACT IV',
      title: 'Inside the Clock Tower',
      preset: 'blackout',
      floor: 0,
      duration: 14,
      shots: [
        { t: 0.0, pos: [0, 16, -86], look: [0, 3, -120], floor: 0 },
        { t: 0.33, pos: [-28, 19, -98], look: [-10, 6, -122], floor: 1 },
        { t: 0.66, pos: [26, 22, -98], look: [-4, 9.5, -120], floor: 2 },
        { t: 1.0, pos: [-18, 16, -104], look: [-14, 9.2, -120], floor: 2 }
      ],
      lines: [
        { from: 0.0, to: 0.31, speaker: 'SURVIVOR', text: 'Master keycard worked. Grand Atrium is dark—emergency lights barely holding.' },
        { from: 0.33, to: 0.64, speaker: 'DIRECTOR LOG', text: 'I locked the flare override inside the Exam Vault. If the infected reach the roof, no one leaves.' },
        { from: 0.66, to: 1.0, speaker: 'SURVIVOR', text: 'Floor 2, Examination Cell & Vault. Grab the override and climb to the spire.' }
      ]
    },
    {
      id: 'act5_extract',
      act: 'ACT V',
      title: 'Final Extract',
      preset: 'bloodmoon',
      floor: 'all',
      duration: 13,
      shots: [
        { t: 0.0, pos: [-26, 22, -96], look: [0, 14, -116] },
        { t: 0.40, pos: [28, 25, -102], look: [0, 16, -120] },
        { t: 0.72, pos: [14, 34, -84], look: [0, 18, -120] },
        { t: 1.0, pos: [0, 56, -42], look: [0, 10, -120] }
      ],
      lines: [
        { from: 0.0, to: 0.33, speaker: 'EXTRACT-1', text: 'Flare visual confirmed on Clock Tower roof! Coming in hot—hold the pad for ninety seconds!' },
        { from: 0.35, to: 0.68, speaker: 'CAMPUS PA', text: 'Final bell sounding. All sectors—breach alert active.' },
        { from: 0.70, to: 1.0, speaker: 'RADIO · STATIC', text: 'Wait... repeat last? Outer Ring Road just went dark. It didn’t stay inside the walls...' }
      ]
    }
  ];

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function lerp3(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }

  function createDirector(camera, hooks) {
    hooks = hooks || {};
    var active = false;
    var paused = false;
    var playQueue = false;
    var sceneIdx = 0;
    var elapsed = 0;
    var lastFloorSet = null;
    var savedState = null;

    var overlay = document.getElementById('cutscene-overlay');
    var elAct = document.getElementById('cs-act');
    var elTitle = document.getElementById('cs-title');
    var elSpeaker = document.getElementById('cs-speaker');
    var elSub = document.getElementById('cs-subtitle');
    var elProg = document.getElementById('cs-progress-fill');
    var btnPause = document.getElementById('cs-btn-pause');

    function setOverlayVisible(on) {
      if (overlay) overlay.classList.toggle('active', on);
      document.body.classList.toggle('in-cutscene', on);
    }

    function applySceneAt(sc, normT) {
      var shots = sc.shots;
      var s0 = shots[0], s1 = shots[shots.length - 1];
      for (var i = 0; i < shots.length - 1; i++) {
        if (normT >= shots[i].t && normT <= shots[i + 1].t) {
          s0 = shots[i];
          s1 = shots[i + 1];
          break;
        }
      }
      var seg = (s1.t - s0.t) || 1;
      var localT = easeInOut(Math.max(0, Math.min(1, (normT - s0.t) / seg)));
      var p = lerp3(s0.pos, s1.pos, localT);
      var l = lerp3(s0.look, s1.look, localT);
      camera.position.set(p[0], p[1], p[2]);
      camera.lookAt(l[0], l[1], l[2]);

      var desiredFloor = s0.floor !== undefined ? s0.floor : sc.floor;
      if (desiredFloor !== lastFloorSet && hooks.setFloorCutaway) {
        lastFloorSet = desiredFloor;
        hooks.setFloorCutaway(desiredFloor);
      }

      if (elProg) elProg.style.width = (normT * 100).toFixed(1) + '%';

      var activeLine = null;
      for (var j = 0; j < sc.lines.length; j++) {
        var ln = sc.lines[j];
        if (normT >= ln.from && normT <= ln.to) { activeLine = ln; break; }
      }
      if (elSpeaker) elSpeaker.textContent = activeLine ? activeLine.speaker : '';
      if (elSub) elSub.textContent = activeLine ? activeLine.text : '';
    }

    function beginScene(idx) {
      if (idx < 0 || idx >= SCENES.length) return stop();
      sceneIdx = idx;
      elapsed = 0;
      lastFloorSet = null;
      var sc = SCENES[sceneIdx];
      if (elAct) elAct.textContent = sc.act + ' · ' + (sceneIdx + 1) + '/' + SCENES.length;
      if (elTitle) elTitle.textContent = sc.title;
      if (hooks.setLightingPreset) hooks.setLightingPreset(sc.preset);
      if (btnPause) btnPause.textContent = 'Pause';
      paused = false;
      applySceneAt(sc, 0);
    }

    function play(idOrIdx, chainAll) {
      if (!active) {
        savedState = {
          preset: hooks.getLightingPreset ? hooks.getLightingPreset() : 'overcast',
          floor: hooks.getFloorCutaway ? hooks.getFloorCutaway() : 'all'
        };
      }
      var idx = 0;
      if (typeof idOrIdx === 'number') idx = idOrIdx;
      else if (typeof idOrIdx === 'string') {
        var found = SCENES.findIndex(function (s) { return s.id === idOrIdx; });
        idx = found >= 0 ? found : 0;
      }
      active = true;
      playQueue = !!chainAll;
      setOverlayVisible(true);
      beginScene(idx);
    }

    function stop() {
      if (!active) return;
      active = false;
      paused = false;
      setOverlayVisible(false);
      if (savedState) {
        if (hooks.setLightingPreset) hooks.setLightingPreset(savedState.preset);
        if (hooks.setFloorCutaway) hooks.setFloorCutaway(savedState.floor);
        savedState = null;
      }
      if (hooks.onStop) hooks.onStop();
    }

    function next() {
      if (!active) return;
      if (sceneIdx + 1 < SCENES.length) beginScene(sceneIdx + 1);
      else stop();
    }

    function prev() {
      if (!active) return;
      if (sceneIdx > 0) beginScene(sceneIdx - 1);
      else beginScene(0);
    }

    function togglePause() {
      if (!active) return;
      paused = !paused;
      if (btnPause) btnPause.textContent = paused ? 'Resume' : 'Pause';
    }

    function bindButton(id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    }
    bindButton('cs-btn-skip', stop);
    bindButton('cs-btn-next', next);
    bindButton('cs-btn-prev', prev);
    bindButton('cs-btn-pause', togglePause);

    window.addEventListener('keydown', function (e) {
      if (!active) return;
      if (e.code === 'Escape') stop();
      else if (e.code === 'Space') { e.preventDefault(); togglePause(); }
      else if (e.code === 'ArrowRight') next();
      else if (e.code === 'ArrowLeft') prev();
    });

    return {
      SCENES: SCENES,
      isActive: function () { return active; },
      play: play,
      playAll: function () { play(0, true); },
      stop: stop,
      next: next,
      prev: prev,
      togglePause: togglePause,
      update: function (dt) {
        if (!active || paused) return false;
        var sc = SCENES[sceneIdx];
        elapsed += dt;
        var normT = Math.min(1, elapsed / sc.duration);
        applySceneAt(sc, normT);
        if (elapsed >= sc.duration) {
          if (playQueue && sceneIdx + 1 < SCENES.length) beginScene(sceneIdx + 1);
          else stop();
        }
        return true;
      }
    };
  }

  global.CAMPUS_CUTSCENES = { SCENES: SCENES, createDirector: createDirector };
})(window);
