/* ============================================================================
 * js/game/player.js
 * Tri-mode Game Camera Controller:
 *   - 'fly'  : Free Orbit / Aerial overview
 *   - 'walk' : First-Person (1.8m tall lead, eye height 1.68m above floor)
 *   - '3rd'  : Third-Person over-the-shoulder camera following hero.glb
 * Tracks live animState: 'idle' | 'walk' | 'run' | 'jump' | 'crouch'
 * Global export: window.CAMPUS_CONTROLLER
 * ============================================================================ */
(function (global) {
  'use strict';

  var PLAYER_HEIGHT = 1.8;
  var EYE_HEIGHT = 1.68;

  function createController(camera, domElement, layout) {
    var mode = '3rd'; // Start directly in playable 3rd-Person mode
    var collisionsEnabled = true;
    var keys = {};
    var touchMove = { x: 0, z: 0 };

    // Player physical state (1.8m character, eye height 1.68m)
    var player = {
      x: layout.GAME_SPAWNS.playerStart.x,
      y: EYE_HEIGHT,
      z: layout.GAME_SPAWNS.playerStart.z,
      yaw: 0,
      pitch: -0.18,
      vy: 0,
      floor: 0,          // last height the feet stood on
      grounded: true,
      animState: 'idle'
    };

    // Fly / Orbit state
    var orbit = { targetX: 0, targetY: 2, targetZ: -18, yaw: 0.48, pitch: 0.54, dist: 235 };

    // 3rd-Person chase offset
    var thirdDist = 4.6;
    var isDragging = false, lastX = 0, lastY = 0;

    var GRAVITY = 20, JUMP_SPEED = 6.5; // about a 1 m jump

    function resetBody() { player.vy = 0; player.floor = player.y - EYE_HEIGHT; player.grounded = true; }

    // Highest surface under the feet: floor/stairs, or the top of a solid object.
    function groundAt(feet) {
      var f = global.CAMPUS_FLOORS;
      var g = f ? f.sampleFloorHeight(player.x, player.z, Math.min(feet, player.floor)) : 0;
      layout.COLLIDERS.forEach(function (c) {
        if (c.maxY <= feet + 0.1 && c.maxY > g && player.x + 0.45 > c.minX && player.x - 0.45 < c.maxX &&
            player.z + 0.45 > c.minZ && player.z - 0.45 < c.maxZ) g = c.maxY;
      });
      return g;
    }

    function applyGravity(dt) {
      var feet = player.y - EYE_HEIGHT, ground = groundAt(feet);
      if (player.grounded && ground >= feet - 0.5) {
        feet = ground; // stairs and small steps
      } else {
        player.vy -= GRAVITY * dt;
        feet += player.vy * dt;
        player.grounded = feet <= ground;
        if (player.grounded) feet = ground;
      }
      if (player.grounded) { player.vy = 0; player.floor = feet; }
      player.y = feet + EYE_HEIGHT;
    }

    function applyCamera() {
      if (mode === 'walk') {
        camera.position.set(player.x, player.y, player.z);
        var euler = new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(euler);
      } else if (mode === '3rd') {
        var sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
        var cp = Math.cos(player.pitch), sp = Math.sin(player.pitch);
        var lookY = Math.max(0.8, player.y - 0.18);
        var reach = 0.8;
        while (collisionsEnabled && reach < thirdDist && !layout.isColliding(
          player.x + sin * (reach + 0.3) * cp, player.z + cos * (reach + 0.3) * cp, 0.15, undefined, player.y - EYE_HEIGHT + 1.6)) reach += 0.3;
        reach = Math.min(reach, thirdDist);
        var camX = player.x + sin * reach * cp;
        var camY = Math.max(0.7, lookY + 0.45 - sp * thirdDist * 0.75);
        var camZ = player.z + cos * reach * cp;
        camera.position.set(camX, camY, camZ);
        camera.lookAt(player.x, lookY, player.z);
      } else {
        var cx = orbit.targetX + Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
        var cy = Math.max(orbit.targetY + 4, orbit.targetY + Math.sin(orbit.pitch) * orbit.dist);
        var cz = orbit.targetZ + Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
        camera.position.set(cx, cy, cz);
        camera.lookAt(orbit.targetX, orbit.targetY, orbit.targetZ);
      }
    }

    function teleportTo(x, z, yaw, forceWalk, y, orbitDist) {
      var targetY = typeof y === 'number' ? y : EYE_HEIGHT;
      if (forceWalk) mode = 'walk';
      if (mode === 'walk' || mode === '3rd') {
        player.x = x; player.z = z; player.y = targetY;
        if (yaw !== undefined) player.yaw = yaw;
        resetBody();
        player.pitch = -0.04;
      } else {
        orbit.targetX = x;
        orbit.targetY = Math.max(1.2, targetY - 0.6);
        orbit.targetZ = z;
        orbit.dist = typeof orbitDist === 'number' ? orbitDist : 88;
        orbit.pitch = 0.54;
      }
      applyCamera();
    }

    function setMode(newMode) {
      if (newMode === mode) return;
      var prev = mode;
      mode = newMode;
      if (mode === 'walk' || mode === '3rd') {
        if (prev === 'fly') {
          player.x = Math.max(-225, Math.min(225, orbit.targetX));
          player.z = Math.max(-185, Math.min(185, orbit.targetZ));
          if (collisionsEnabled && layout.isColliding(player.x, player.z, 0.45)) {
            player.x = layout.GAME_SPAWNS.playerStart.x;
            player.z = layout.GAME_SPAWNS.playerStart.z;
          }
          player.y = EYE_HEIGHT;
          resetBody();
        }
        player.pitch = mode === '3rd' ? -0.18 : -0.04;
      } else {
        orbit.targetX = player.x;
        orbit.targetY = Math.max(1.2, player.y - 0.6);
        orbit.targetZ = player.z;
        orbit.dist = 125;
        orbit.pitch = 0.55;
      }
      applyCamera();
    }

function onKeyDown(e) {
  if (e.target && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)) return;

  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) !== -1) {
    e.preventDefault();
  }

  keys[e.code] = true;

  if (e.code === 'Space' && (mode === 'walk' || mode === '3rd') && player.grounded && !e.repeat) {
    player.vy = JUMP_SPEED;
    player.grounded = false;
  }
}

function onKeyUp(e) {
  keys[e.code] = false;
}

    function onPointerDown(e) {
      if (e.target !== domElement) return;
      isDragging = true; lastX = e.clientX; lastY = e.clientY;
    }
    function onPointerMove(e) {
      if (!isDragging) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      if (mode === 'walk' || mode === '3rd') {
        player.yaw -= dx * 0.0045;
        player.pitch = Math.max(-1.05, Math.min(0.85, player.pitch - dy * 0.004));
      } else {
        orbit.yaw -= dx * 0.0055;
        orbit.pitch = Math.max(0.14, Math.min(1.42, orbit.pitch + dy * 0.0045));
      }
    }
    function onPointerUp() { isDragging = false; }

    function onWheel(e) {
      if (e.target !== domElement) return;
      if (mode === 'fly') {
        orbit.dist = Math.max(18, Math.min(460, orbit.dist + e.deltaY * 0.22));
      } else if (mode === '3rd') {
        thirdDist = Math.max(2.4, Math.min(12, thirdDist + e.deltaY * 0.008));
      }
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', function () { keys = {}; isDragging = false; touchMove.x = touchMove.z = 0; });
    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domElement.addEventListener('wheel', function (e) { e.preventDefault(); onWheel(e); }, { passive: false });

    applyCamera();

    return {
      PLAYER_HEIGHT: PLAYER_HEIGHT,
      EYE_HEIGHT: EYE_HEIGHT,
      update: function (dt) {
        var isSprint = !!(keys.ShiftLeft || keys.ShiftRight);
        var isCrouch = !!(keys.KeyC || keys.ControlLeft);
        var sprint = isSprint && !isCrouch ? 1.85 : (isCrouch ? 0.55 : 1.0);
        var fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - touchMove.z;
        var right = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touchMove.x;
        var vert = mode === 'fly' ? (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0) : 0;

        var moving = fwd !== 0 || right !== 0;
        if (moving || vert !== 0) {
          var len = Math.hypot(fwd, right) || 1;
          fwd /= len; right /= len;
          if (mode === 'walk' || mode === '3rd') {
            var speed = 6.5 * sprint * dt;
            var sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
            var dx = (-sin * fwd + cos * right) * speed;
            var dz = (-cos * fwd - sin * right) * speed;
            var nx = Math.max(-248, Math.min(248, player.x + dx));
            var nz = Math.max(-210, Math.min(210, player.z + dz));
            var curFeetY = player.y - EYE_HEIGHT;
            if (!collisionsEnabled || !layout.isColliding(nx, player.z, 0.45, undefined, curFeetY)) player.x = nx;
            if (!collisionsEnabled || !layout.isColliding(player.x, nz, 0.45, undefined, curFeetY)) player.z = nz;
          } else {
            var fSpeed = (55 + orbit.dist * 0.35) * sprint * dt;
            var fSin = Math.sin(orbit.yaw), fCos = Math.cos(orbit.yaw);
            orbit.targetX = Math.max(-245, Math.min(245, orbit.targetX + (-fSin * fwd + fCos * right) * fSpeed));
            orbit.targetZ = Math.max(-205, Math.min(205, orbit.targetZ + (-fCos * fwd - fSin * right) * fSpeed));
            if (vert !== 0) orbit.targetY = Math.max(1.0, Math.min(35, orbit.targetY + vert * 18.0 * dt));
          }
        }

        if (mode !== 'fly') applyGravity(dt);

        if (!player.grounded) player.animState = 'jump';
        else if (isCrouch) player.animState = 'crouch';
        else if (moving && isSprint) player.animState = 'run';
        else if (moving) player.animState = 'walk';
        else player.animState = 'idle';

        applyCamera();
      },
      getPosition: function () {
        return (mode === 'walk' || mode === '3rd')
          ? { x: player.x, y: player.y, z: player.z, yaw: player.yaw }
          : { x: orbit.targetX, y: orbit.targetY, z: orbit.targetZ, yaw: orbit.yaw };
      },
      getHeroPosition: function () {
        return { x: player.x, y: player.y, z: player.z, yaw: player.yaw };
      },
      getAnimState: function () { return player.animState; },
      getMode: function () { return mode; },
      setMode: setMode,
      teleportTo: teleportTo,
      setCollisions: function (v) { collisionsEnabled = !!v; },
      getCollisions: function () { return collisionsEnabled; },
      setTouchMove: function (x, z) { touchMove.x = x; touchMove.z = z; }
    };
  }

  global.CAMPUS_CONTROLLER = { createController: createController, PLAYER_HEIGHT: PLAYER_HEIGHT, EYE_HEIGHT: EYE_HEIGHT };
})(window);
