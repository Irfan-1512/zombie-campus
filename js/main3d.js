/* ============================================================================
 * src/main.js
 * Bootstraps the 5-Agent Zombie Survival 3D College Campus Game Map:
 * - Multi-floor enterable buildings (6) + Hero Admin Block & Clock Tower
 * - Room partitions, corridors, plaques, barricades & interior furniture
 * - Zombie apocalypse exterior props, triage tents, helipad, loot & zones
 * - X-Ray Floor Cutaway & Apocalypse lighting presets
 * ============================================================================ */
(function () {
  'use strict';

  function applyDirectPreset(p, state, name) {
    state.hour = p.hour;
    state.currentPreset = name;
    state.skyUniforms.topColor.value.setHex(p.zenith);
    state.skyUniforms.bottomColor.value.setHex(p.horizon);
    state.fog.color.setHex(p.fog);
    state.fog.density = p.fogDensity;
    state.sunLight.color.setHex(p.sunColor);
    state.sunLight.intensity = p.sunInt;
    state.hemiLight.color.setHex(p.hemiSky);
    state.hemiLight.groundColor.setHex(p.hemiGround);
    state.hemiLight.intensity = p.hemiInt;
    state.nightFactor = p.night;
    state.skyUniforms.starOpacity.value = p.starOpacity;

    var dayPhase = (p.hour - 6.0) / 12.0;
    var elev = Math.sin(Math.max(-0.3, Math.min(1.3, dayPhase)) * Math.PI);
    state.sunLight.position.set(
      Math.cos(dayPhase * Math.PI) * 240,
      Math.max(40, Math.abs(elev) * 220 + 40),
      130 * Math.sin(dayPhase * Math.PI * 0.8 + 0.3)
    );
    state.skyUniforms.sunDir.value.copy(state.sunLight.position).normalize();
    state.skyUniforms.sunColor.value.copy(state.sunLight.color);

    if (state.mats && state.mats.facadeWindows) {
      state.mats.facadeWindows.emissiveIntensity = state.nightFactor * 0.9;
    }
    if (state.mats && state.mats.glassNight) {
      state.mats.glassNight.emissiveIntensity = 0.08 + state.nightFactor * 0.95;
    }
    if (state.lampHeadMat) {
      state.lampHeadMat.emissiveIntensity = state.nightFactor * 2.2;
    }
    state.fillLight.intensity = 0.22 + (1.0 - state.nightFactor) * 0.16;
  }

  function startCampusApp() {
    var container = document.getElementById('canvas-container');
    var layout = window.CAMPUS_LAYOUT;
    var arch = window.CAMPUS_ARCH;
    var props = window.CAMPUS_PROPS;
    var realism = window.CAMPUS_REALISM;
    var zombieMod = window.ZOMBIE_APOCALYPSE;
    var csMod = window.CAMPUS_CUTSCENES;
    var charsMod = window.CAMPUS_CHARACTERS;
    var floorsMod = window.CAMPUS_FLOORS;
    var roomsMod = window.CAMPUS_ROOMS;
    var furnMod = window.CAMPUS_FURNITURE;
    var adminMod = window.ADMIN_BLOCK;
    var ctrlMod = window.CAMPUS_CONTROLLER;
    var hudMod = window.CAMPUS_HUD;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.4, 1100);
    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1);
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    // Procedural PBR Materials & Sky/Lighting
    var mats = realism.createProceduralMaterials(renderer);
    var lightingState = realism.createSkyAndLighting(scene, renderer);
    lightingState.mats = mats;

    // Ground Base (520m x 440m)
    var groundGeo = new THREE.PlaneGeometry(520, 440);
    groundGeo.rotateX(-Math.PI / 2);
    var ground = new THREE.Mesh(groundGeo, mats.grass);
    ground.receiveShadow = true;
    scene.add(ground);

    // Outer distant terrain skirt
    var skirtGeo = new THREE.PlaneGeometry(1400, 1400);
    skirtGeo.rotateX(-Math.PI / 2);
    var skirt = new THREE.Mesh(skirtGeo, new THREE.MeshStandardMaterial({ color: 0x33402f, roughness: 1.0 }));
    skirt.position.y = -0.15;
    skirt.receiveShadow = true;
    scene.add(skirt);
    if (realism.createMountainRange) realism.createMountainRange(scene);

    // Roads & Parking Lots
    layout.ROADS.forEach(function (r) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(r.width, 0.08, r.depth), mats.asphalt);
      m.position.set(r.x, 0.02, r.z);
      m.receiveShadow = true;
      scene.add(m);
      if (r.type === 'main_road') {
        var isH = r.width > r.depth;
        var len = isH ? r.width : r.depth;
        var dashMat = new THREE.MeshBasicMaterial({ color: 0xf5e6c4 });
        var count = Math.floor(len / 14);
        var dGeo = new THREE.BoxGeometry(isH ? 5.5 : 0.28, 0.09, isH ? 0.28 : 5.5);
        var im = new THREE.InstancedMesh(dGeo, dashMat, count);
        var dObj = new THREE.Object3D();
        for (var i = 0; i < count; i++) {
          var off = -len / 2 + 7 + i * 14;
          dObj.position.set(isH ? r.x + off : r.x, 0.03, isH ? r.z : r.z + off);
          dObj.updateMatrix();
          im.setMatrixAt(i, dObj.matrix);
        }
        scene.add(im);
      }
    });

    // Walkways & Plazas
    layout.WALKWAYS.forEach(function (w) {
      if (w.type === 'wooden_bridge') return;
      var m = new THREE.Mesh(new THREE.BoxGeometry(w.width, 0.1, w.depth), mats.sidewalk);
      m.position.set(w.x, 0.03, w.z);
      m.receiveShadow = true;
      scene.add(m);
    });

    // Duck Pond Water Lobes
    layout.WATER_BODIES[0].segments.forEach(function (seg) {
      var wg = new THREE.CylinderGeometry(1, 1, 0.22, 28);
      var wm = new THREE.Mesh(wg, mats.lakeWater);
      wm.scale.set(seg.width / 2, 1, seg.depth / 2);
      wm.position.set(seg.x, -0.04, seg.z);
      wm.receiveShadow = true;
      scene.add(wm);
      var bank = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.06, 0.16, 28), mats.concrete);
      bank.scale.set(seg.width / 2, 1, seg.depth / 2);
      bank.position.set(seg.x, -0.09, seg.z);
      scene.add(bank);
    });

    // Track enterable multi-floor buildings so we replace their solid shells
    var enterableRegistries = [];
    var interactiveDoors = [];
    var totalRooms = 0;
    var totalFloors = 0;
    var skipIds = { admin_clock_tower: true };

    if (floorsMod && floorsMod.ENTERABLE_SPECS) {
      floorsMod.ENTERABLE_SPECS.forEach(function (spec) {
        skipIds[spec.id] = true;
        var reg = floorsMod.buildMultiFloorShell(spec, mats);
        for (var f = 0; f < spec.floors; f++) {
          var rooms = roomsMod ? roomsMod.generateRoomPlan(spec, f) : [];
          totalRooms += rooms.length;
          if (roomsMod && rooms.length) {
            reg.floorGroups[f].add(roomsMod.buildRoomPartitions(rooms, floorsMod.FLOOR_H, mats, interactiveDoors, { id: spec.id, x: spec.x, z: spec.z }));
          }
          if (furnMod && rooms.length) {
            furnMod.populateFloorFurniture(rooms, f * floorsMod.FLOOR_H, reg.floorGroups[f]);
          }
        }
        totalFloors += spec.floors;
        scene.add(reg.root);
        enterableRegistries.push(reg);
      });
    }

    // Build Hero Administrative Block & Clock Tower (Agent 5)
    var adminReg = null;
    if (adminMod) {
      adminReg = adminMod.buildAdminBlock(mats);
      scene.add(adminReg.root);
      enterableRegistries.push(adminReg);
      totalFloors += adminReg.floorGroups.length;
      totalRooms += (adminMod.ROOM_DEFS ? adminMod.ROOM_DEFS.length : 10);
    }

    // Build remaining exterior campus buildings (Library, Auditorium, Sports Hall, etc.)
    layout.BUILDINGS.forEach(function (spec) {
      if (skipIds[spec.id]) return;
      scene.add(arch.buildCampusBuilding(spec, mats));
    });
    scene.add(arch.buildGatehouseArch(layout.CAMPUS_CONFIG.gates.southMain, mats));
    scene.add(arch.buildGatehouseArch(layout.CAMPUS_CONFIG.gates.eastService, mats));
    scene.add(arch.buildGatehouseArch(layout.CAMPUS_CONFIG.gates.westHostel, mats));
    var poolSpec = layout.SPORTS_AREAS.find(function (s) { return s.id === 'swimming_pool'; });
    if (poolSpec) scene.add(arch.buildSwimmingPool(poolSpec, mats));
    var lakeBridge = arch.buildBridge(152, -74, 4.2, 38, mats);
    lakeBridge.rotation.y = Math.PI / 2;
    scene.add(lakeBridge);

    // Populate campus props, vegetation, vehicles, sports details, fountain, flagpole
    var detailHandles = props.populateCampusDetails(scene, layout, mats);
    lightingState.lampHeadMat = detailHandles.lampHeadMat;

    // Agent 1: Zombie Apocalypse props (barricades, quarantine tents, rubble, fire barrels, helipad, loot)
    var apoc = null;
    if (zombieMod) {
      apoc = zombieMod.buildApocalypseProps(scene, layout, mats);
    }

    // Ambient life + default moody Overcast lighting preset (high legibility for interiors!)
    var ambient = realism.createAmbientLife(scene);
    function applyLightingPreset(presetOrHour) {
      if (typeof presetOrHour === 'string' && zombieMod && zombieMod.APOCALYPSE_PRESETS && zombieMod.APOCALYPSE_PRESETS[presetOrHour]) {
        applyDirectPreset(zombieMod.APOCALYPSE_PRESETS[presetOrHour], lightingState, presetOrHour);
      } else {
        realism.applyTimeOfDay(presetOrHour, lightingState);
      }
    }
    applyLightingPreset('overcast');
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    // Controller & HUD
    var controller = ctrlMod.createController(camera, renderer.domElement, layout);
    var hero = charsMod ? charsMod.createHero(scene, layout) : null;
    var currentCutaway = 'all';
    function setFloorCutawayGlobal(f) {
      currentCutaway = String(f);
      if (floorsMod) floorsMod.applyFloorCutaway(enterableRegistries, f);
      renderer.shadowMap.needsUpdate = true;
    }

    var director = csMod ? csMod.createDirector(camera, {
      setLightingPreset: function (p) { applyLightingPreset(p); },
      getLightingPreset: function () { return lightingState.currentPreset || 'overcast'; },
      setFloorCutaway: setFloorCutawayGlobal,
      getFloorCutaway: function () { return currentCutaway; },
      onStop: function () { controller.setMode(controller.getMode()); }
    }) : null;

    var context = {
      zombie: zombieMod,
      floors: floorsMod,
      admin: adminMod,
      enterableRegistries: enterableRegistries,
      applyLightingPreset: applyLightingPreset,
      cutscenes: director,
      hero: hero,
      setFloorCutawayGlobal: setFloorCutawayGlobal,
      stats: {
        buildings: layout.BUILDINGS.length,
        enterable: enterableRegistries.length,
        floors: totalFloors,
        rooms: totalRooms
      }
    };
    var hud = hudMod.initHUD(layout, controller, lightingState, realism, context);
    var interactMod = window.CAMPUS_INTERACT;
    var interact = interactMod ? interactMod.createInteractSystem({
      lootBeacons: apoc && apoc.lootBeacons ? apoc.lootBeacons : [],
      doors: interactiveDoors,
      onToast: function (msg) { if (hud && hud.showToast) hud.showToast(msg); }
    }) : null;
    context.interact = interact;
    var survival = window.CAMPUS_SURVIVAL.create({
      scene: scene, layout: layout, controller: controller, interact: interact, director: director
    });

    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    var clock = new THREE.Clock();
    var elapsed = 0, frames = 0, fpsTimer = 0, lastFps = 60;

    function animate() {
      requestAnimationFrame(animate);
      var dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;
      frames++;
      fpsTimer += dt;
      if (fpsTimer >= 0.5) {
        lastFps = Math.round(frames / fpsTimer);
        frames = 0; fpsTimer = 0;
      }

      if (director && director.isActive()) { director.update(dt); } else { controller.update(dt); }
      if (hero) {
        var hideHero = !(director && director.isActive()) && controller.getMode() === 'walk';
        hero.update(dt, controller.getHeroPosition(), controller.getAnimState(), hideHero);
      }
      realism.updateAtmosphere(dt, elapsed, lightingState, ambient);
      for (var i = 0; i < detailHandles.animatedProps.length; i++) {
        detailHandles.animatedProps[i].update(dt, elapsed);
      }
      if (apoc && apoc.update) apoc.update(dt, elapsed);
      if (adminReg && adminReg.update) adminReg.update(dt, elapsed);

      if (interact) {
        interact.update(dt, controller.getHeroPosition(), (director && director.isActive()) || controller.getMode() === 'fly');
      }
      survival.update(dt);
      hud.update(lastFps);
      renderer.render(scene, camera);
    }

    animate();
  }

  window.addEventListener('load', startCampusApp);
})();
