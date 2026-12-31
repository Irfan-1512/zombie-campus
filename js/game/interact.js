/* ============================================================================
 * js/game/interact.js
 * Proximity Interaction System (Doors, Barricades & Loot Crates)
 * Plain global JS (zero ES imports, zero bundler).
 * Global export: window.CAMPUS_INTERACT
 * ============================================================================ */
(function (global) {
  'use strict';

  function createInteractSystem(opts) {
    opts = opts || {};
    var lootBeacons = opts.lootBeacons || [];
    var doors = opts.doors || [];
    var onToast = opts.onToast || function () {};
    var onInventoryChange = opts.onInventoryChange || function () {};

    var collectedMap = {};
    var inventory = {
      total: lootBeacons.length,
      collected: 0,
      weapons: [],
      medkits: [],
      keycards: [],
      ammo: []
    };

    var activeTarget = null;
    var promptEl = document.getElementById('interact-prompt');
    var promptKeyEl = document.getElementById('interact-key');
    var promptTextEl = document.getElementById('interact-text');

    function setPrompt(target) {
      activeTarget = target;
      if (!promptEl) return;
      if (!target) {
        promptEl.classList.remove('visible');
        return;
      }
      if (promptKeyEl) promptKeyEl.textContent = 'F';
      if (promptTextEl) promptTextEl.textContent = target.label;
      promptEl.classList.add('visible');
    }

    function updateInventoryHUD() {
      onInventoryChange(inventory);
      var el = document.getElementById('hud-inventory');
      if (!el) return;
      el.textContent =
        'Loot ' + inventory.collected + '/' + inventory.total +
        ' · Wpn ' + inventory.weapons.length +
        ' · Med ' + inventory.medkits.length +
        ' · Key ' + inventory.keycards.length +
        ' · Ammo ' + inventory.ammo.length;
    }

    function interact() {
      if (!activeTarget) return false;
      if (activeTarget.kind === 'loot') {
        var lb = activeTarget.ref;
        var data = lb.data;
        if (!data || collectedMap[data.id]) return false;
        collectedMap[data.id] = true;
        lb.collected = true;
        if (lb.crate) lb.crate.visible = false;
        if (lb.beam) lb.beam.visible = false;

        inventory.collected += 1;
        if (data.type === 'weapon') inventory.weapons.push(data.item);
        else if (data.type === 'medkit') inventory.medkits.push(data.item);
        else if (data.type === 'keycard') inventory.keycards.push(data.item);
        else if (data.type === 'ammo') inventory.ammo.push(data.item);

        updateInventoryHUD();
        onToast('Picked up: ' + data.item);
        setPrompt(null);
        return true;
      }

      if (activeTarget.kind === 'door') {
        var d = activeTarget.ref;
        if (d.barricaded) {
          d.barricaded = false;
          if (d.planks && d.planks.length) {
            d.planks.forEach(function (pl) { pl.visible = false; });
          }
          d.isOpen = true;
          d.targetAngle = d.openAngle;
          onToast('Cleared barricade: ' + d.name);
        } else {
          d.isOpen = !d.isOpen;
          d.targetAngle = d.isOpen ? d.openAngle : d.closedAngle;
          onToast((d.isOpen ? 'Opened ' : 'Closed ') + d.name);
        }
        return true;
      }
      return false;
    }

    function onKeyDown(e) {
      if (e.code === 'KeyF' && !e.repeat) {
        interact();
      }
    }
    window.addEventListener('keydown', onKeyDown);

    updateInventoryHUD();

    return {
      update: function (dt, playerPos, disabled) {
        // Smoothly animate swinging doors
        for (var i = 0; i < doors.length; i++) {
          var dr = doors[i];
          if (!dr.hinge) continue;
          var diff = dr.targetAngle - dr.hinge.rotation.y;
          if (Math.abs(diff) > 0.005) {
            dr.hinge.rotation.y += diff * Math.min(1, dt * 8.5);
          }
        }

        if (disabled || !playerPos) {
          setPrompt(null);
          return;
        }

        var feetY = (playerPos.y || 0) - 1.68;
        var best = null;
        var bestDist = Infinity;

        // Check uncollected loot crates first (slightly wider reach)
        for (var l = 0; l < lootBeacons.length; l++) {
          var lb = lootBeacons[l];
          if (!lb.data || lb.collected || collectedMap[lb.data.id]) continue;
          var dyL = Math.abs(feetY - (lb.data.y - 0.7));
          if (dyL > 2.6) continue;
          var distL = Math.hypot(playerPos.x - lb.data.x, playerPos.z - lb.data.z);
          if (distL <= 3.6 && distL < bestDist) {
            bestDist = distL;
            best = { kind: 'loot', ref: lb, label: 'Take ' + lb.data.item };
          }
        }

        // Check room doors
        for (var dIdx = 0; dIdx < doors.length; dIdx++) {
          var dr2 = doors[dIdx];
          var dyD = Math.abs(feetY - dr2.worldY);
          if (dyD > 2.2) continue;
          var distD = Math.hypot(playerPos.x - dr2.worldX, playerPos.z - dr2.worldZ);
          if (distD <= 2.9 && distD < bestDist) {
            bestDist = distD;
            var verb = dr2.barricaded
              ? 'Clear barricade · '
              : (dr2.isOpen ? 'Close ' : 'Open ');
            best = { kind: 'door', ref: dr2, label: verb + dr2.name };
          }
        }

        setPrompt(best);
      },
      interact: interact,
      getInventory: function () { return inventory; },
      isLootCollected: function (id) { return !!collectedMap[id]; },
      hasKeycard: function () { return inventory.keycards.length > 0; }
    };
  }

  global.CAMPUS_INTERACT = { createInteractSystem: createInteractSystem };
})(window);
