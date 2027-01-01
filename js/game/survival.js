/* Zero Bell: zombies, infection, combat and story objectives. */
(function (global) {
  'use strict';
  // loot ids come from LOOT_POINTS in zombies.js; act = cutscene to play when the step is done
  var STEPS = [
    { text: 'Take the pistol at the guard post', loot: 'loot_south_pistol', x: -10, y: 0, z: 156 },
    { text: 'Take the bandage kit at the triage tent', loot: 'loot_south_med', x: -20, y: 0, z: 140, act: 1 },
    { text: 'Get the shotgun in the Cafeteria', loot: 'loot_cafe_shotgun', x: -54, y: 0, z: 48, act: 2 },
    { text: 'Find the Master Keycard: CSE HOD Office, Floor 2', loot: 'loot_cse_hod_key', x: -75, y: 8.5, z: -108, act: 3 },
    { text: 'Reach the East Evac Helipad', x: 148, y: 0, z: -28, act: 4 },
    { text: 'Get the Flare Override: Admin Exam Vault, Floor 2', loot: 'loot_admin_vault', x: -14, y: 8.5, z: -120 },
    { text: 'Climb to the Clock Tower roof', x: 0, y: 12.8, z: -120, act: 5 },
    { text: 'Hold the roof until EXTRACT-1 arrives', x: 0, y: 12.8, z: -120, hold: 90 }
  ];

  function el(tag, id, html) {
    var e = document.createElement(tag);
    e.id = id; e.innerHTML = html; document.body.appendChild(e);
    return e;
  }

  function create(o) {
    var scene = o.scene, layout = o.layout, controller = o.controller;
    var health = 100, infected = false, ammo = 0, cooldown = 0, step = 0, hold = 0, over = false, wait = 0, time = 0;
    var zombies = [], counted = {};
    document.body.classList.add('playing');
    var goal = el('div', 'sv-goal', ''); goal.setAttribute('aria-live', 'polite');
    var bar = el('div', 'sv-actions',
      '<button data-a="attack">Attack (J)</button><button data-a="use">Use (F)</button>' +
      '<button data-a="heal">Heal (H)</button><button data-a="dev">Dev tools (T)</button>');
    var end = el('div', 'sv-end', '<h2></h2><div id="sv-score" hidden><label for="sv-name">Your name</label> <input id="sv-name" maxlength="16"> ' +
      '<button id="sv-save">Save score</button></div><p id="sv-board" aria-live="polite"></p><button id="sv-again">Play again</button>');
    end.querySelector('#sv-again').onclick = function () { location.reload(); };

    var board = end.querySelector('#sv-board'), save = end.querySelector('#sv-save');
    function leaderboard(options) {
      board.textContent = 'Loading leaderboard…';
      return fetch('/api/scores', options).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      }).then(function (list) {
        board.style.whiteSpace = 'pre-line';
        board.textContent = list.map(function (s, i) { return (i + 1) + '. ' + s.name + ' — ' + s.time + ' s'; }).join('\n') || 'No scores yet.';
        return true;
      }).catch(function () { board.textContent = 'Leaderboard unavailable. Try again.'; return false; });
    }
    save.onclick = function () {
      var name = end.querySelector('#sv-name').value.trim();
      if (!name) { board.textContent = 'Enter a name first.'; return; }
      save.disabled = true;
      leaderboard({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, time: Math.round(time) }) })
        .then(function (ok) { if (ok) end.querySelector('#sv-score').hidden = true; else save.disabled = false; });
    };

    var geo = new THREE.BoxGeometry(1, 1, 1);
    var skin = new THREE.MeshLambertMaterial({ color: 0x8fae7a });
    var cloth = new THREE.MeshLambertMaterial({ color: 0x5b3a3a });
    var dark = new THREE.MeshLambertMaterial({ color: 0x26262b });
    var eye = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
    function part(g, mat, w, h, d, x, y, z) {
      var m = new THREE.Mesh(geo, mat);
      m.scale.set(w, h, d); m.position.set(x, y, z); g.add(m);
      return m;
    }
    function makeZombie() {
      var g = new THREE.Group(); // faces +z
      var legs = [part(g, dark, 0.2, 0.8, 0.22, -0.13, 0.4, 0), part(g, dark, 0.2, 0.8, 0.22, 0.13, 0.4, 0)];
      part(g, cloth, 0.52, 0.65, 0.3, 0, 1.12, 0);
      part(g, skin, 0.36, 0.36, 0.34, 0, 1.64, 0);
      [-0.34, 0.34].forEach(function (x) { part(g, skin, 0.14, 0.14, 0.65, x, 1.35, 0.3); });
      [-0.08, 0.08].forEach(function (x) { part(g, eye, 0.07, 0.05, 0.02, x, 1.67, 0.18); });
      scene.add(g);
      return { g: g, legs: legs, hp: 3, speed: Math.random() < 0.25 ? 5.2 : 2.4, bite: 0, phase: Math.random() * 6 };
    }
    var marker = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 30, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.35, depthWrite: false }));
    scene.add(marker);

    function pos() {
      var p = controller.getHeroPosition();
      return { x: p.x, y: p.y - controller.EYE_HEIGHT, z: p.z, yaw: p.yaw };
    }
    function blocked(x, z, y) { return layout.isColliding(x, z, 0.4, undefined, y); }
    function spawn(p) {
      var a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 18;
      var x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (Math.abs(x) > 245 || Math.abs(z) > 205 || blocked(x, z, 0)) return;
      var zb = makeZombie(); zb.g.position.set(x, 0, z); zombies.push(zb);
    }
    function finish(title) {
      over = true;
      end.querySelector('h2').textContent = title;
      end.classList.add('show');
      end.querySelector('#sv-score').hidden = health <= 0;
      leaderboard();
    }
    function attack() {
      if (cooldown > 0 || over) return;
      var p = pos(), range = ammo > 0 ? 25 : 2.4, best = null, bd = range;
      var fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
      zombies.forEach(function (zb) {
        var dx = zb.g.position.x - p.x, dz = zb.g.position.z - p.z, d = Math.hypot(dx, dz);
        if (d < bd && Math.abs(zb.g.position.y - p.y) < 2 && (d < 1.5 || (dx * fx + dz * fz) / d > 0.7)) { best = zb; bd = d; }
      });
      cooldown = ammo > 0 ? 0.35 : 0.6;
      if (ammo > 0) ammo--;
      if (!best) return;
      best.hp -= range > 3 ? (bd < 8 ? 3 : 2) : 1;
      if (best.hp <= 0) { scene.remove(best.g); zombies.splice(zombies.indexOf(best), 1); }
      else if (!blocked(best.g.position.x + fx, best.g.position.z + fz, best.g.position.y)) {
        best.g.position.x += fx; best.g.position.z += fz;
      }
    }
    function heal() {
      var kits = o.interact.getInventory().medkits;
      if (over || !kits.length || (health >= 100 && !infected)) return;
      kits.pop(); health = 100; infected = false;
    }
    function act(a) {
      if (a === 'attack') attack();
      else if (a === 'heal') heal();
      else if (a === 'use') o.interact.interact();
      else if (a === 'dev') document.body.classList.toggle('playing');
    }
    bar.onclick = function (e) { if (e.target.dataset.a) { act(e.target.dataset.a); e.target.blur(); } };
    addEventListener('keydown', function (e) {
      if (e.target.tagName === 'INPUT') return;
      var a = { KeyJ: 'attack', KeyH: 'heal', KeyT: 'dev' }[e.code];
      if (a && !e.repeat) act(a);
    });

    function update(dt) {
      var cine = o.director && o.director.isActive();
      goal.style.display = bar.style.display = cine ? 'none' : '';
      if (over || cine) return;
      time += dt;
      var p = pos(), s = STEPS[step];
      cooldown -= dt;

      // guns and ammo refill when first picked up
      ['loot_south_pistol', 'loot_cafe_shotgun', 'loot_ece_ammo', 'loot_hostel_smg', 'loot_evac_rifle'].forEach(function (id) {
        if (!counted[id] && o.interact.isLootCollected(id)) { counted[id] = true; ammo += 30; }
      });

      wait -= dt;
      if (zombies.length < (s.hold ? 16 : step > 0 ? 12 : 4) && wait <= 0) {
        // on the roof the horde climbs out of the stairwells
        if (s.hold) {
          var zb = makeZombie(); zb.g.position.set(Math.random() < 0.5 ? -7 : 7, s.y, -124); zombies.push(zb);
          wait = 3.5;
        } else { spawn(p); wait = 0.4; }
      }

      for (var i = zombies.length - 1; i >= 0; i--) {
        var z = zombies[i], g = z.g, dx = p.x - g.position.x, dz = p.z - g.position.z, d = Math.hypot(dx, dz);
        if (d > 70) { scene.remove(g); zombies.splice(i, 1); continue; }
        z.bite -= dt;
        if (Math.abs(g.position.y - p.y) > 2 || d > 32) continue;
        if (d > 1) {
          var nx = g.position.x + dx / d * z.speed * dt, nz = g.position.z + dz / d * z.speed * dt;
          if (!blocked(nx, g.position.z, g.position.y)) g.position.x = nx;
          if (!blocked(g.position.x, nz, g.position.y)) g.position.z = nz;
          z.phase += dt * z.speed * 3;
          z.legs[0].rotation.x = Math.sin(z.phase) * 0.6; z.legs[1].rotation.x = -z.legs[0].rotation.x;
        } else if (z.bite <= 0) {
          z.bite = 1.2; health -= 12; infected = true;
        }
        g.rotation.y = Math.atan2(dx, dz);
      }
      if (infected) health -= 0.7 * dt;
      if (health <= 0) { health = 0; finish('You turned.'); }

      var dist = Math.hypot(p.x - s.x, p.z - s.z), there = dist < 8 && Math.abs(p.y - s.y) < 2.5;
      if (s.hold && there) hold += dt;
      var done = s.loot ? o.interact.isLootCollected(s.loot) : s.hold ? hold >= s.hold : there;
      if (done) {
        step++;
        if (step >= STEPS.length) finish('EXTRACT-1 has you. You survived.');
        else if (s.act && o.director) o.director.play(s.act);
        s = STEPS[Math.min(step, STEPS.length - 1)];
      }
      marker.position.set(s.x, s.y + 15, s.z);
      marker.visible = dist > 4;
      goal.textContent = s.text + (s.hold ? ' · ' + Math.ceil(s.hold - hold) + ' s' : ' · ' + Math.round(dist) + ' m') +
        ' | Health ' + Math.ceil(health) + (infected ? ' (infected, press H)' : '') + ' | Ammo ' + ammo;
    }
    if (o.director) o.director.play(0);
    return { update: update };
  }
  global.CAMPUS_SURVIVAL = { create: create };
})(window);
