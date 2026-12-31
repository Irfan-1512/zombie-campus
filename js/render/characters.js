/* ============================================================================
 * js/render/characters.js
 * Hero Character Loader & Controller for Zombie Campus
 * - Loads assets/models/hero.glb via THREE.GLTFLoader (1.8m, 24 bones, 5 anims:
 *   idle, walk, run, jump, crouch)
 * - Falls back cleanly to a 1.8m procedural rigged mannequin when GLB cannot
 *   be fetched (e.g. file:// without Live Server or standalone Canvas preview)
 * - Supports progressive dirt stages (shirt/pants/shoes_1..3.png) once baked
 * Global export: window.CAMPUS_CHARACTERS
 * ============================================================================ */
(function (global) {
  'use strict';

  var HERO_MODEL_URL = 'assets/models/hero.glb';
  var TARGET_HEIGHT = 1.8;

  function buildProceduralFallback() {
    var g = new THREE.Group();
    g.name = 'HeroFallback_1_8m';

    var mSkin = new THREE.MeshStandardMaterial({ color: 0xe6c3a5, roughness: 0.7 });
    var mHair = new THREE.MeshStandardMaterial({ color: 0x241c18, roughness: 0.85 });
    var mShirt = new THREE.MeshStandardMaterial({ color: 0xf1f0ec, roughness: 0.78 });
    var mPants = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.82 });
    var mShoe = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.32 });
    var mBelt = new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.35, metalness: 0.65 });

    // Feet at y=0, total height 1.80m
    var torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.56, 0.22), mShirt);
    torso.position.set(0, 1.18, 0);
    torso.castShadow = true;
    g.add(torso);

    var collar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.18), mShirt);
    collar.position.set(0, 1.48, 0);
    g.add(collar);

    var belt = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.05, 0.23), mBelt);
    belt.position.set(0, 0.90, 0);
    g.add(belt);

    var head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.22), mSkin);
    head.position.set(0, 1.66, 0);
    head.castShadow = true;
    g.add(head);

    var hair = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.10, 0.24), mHair);
    hair.position.set(0, 1.75, -0.01);
    g.add(hair);

    // Pivoted limbs for idle/walk/run/crouch animation
    function makeLimb(w, h, d, mat, px, py) {
      var pivot = new THREE.Group();
      pivot.position.set(px, py, 0);
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.y = -h / 2;
      mesh.castShadow = true;
      pivot.add(mesh);
      return pivot;
    }

    var armL = makeLimb(0.11, 0.56, 0.11, mShirt, -0.24, 1.44);
    var armR = makeLimb(0.11, 0.56, 0.11, mShirt, 0.24, 1.44);
    var legL = makeLimb(0.14, 0.78, 0.15, mPants, -0.10, 0.88);
    var legR = makeLimb(0.14, 0.78, 0.15, mPants, 0.10, 0.88);

    var shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.26), mShoe);
    shoeL.position.set(0, -0.83, 0.04);
    legL.add(shoeL);
    var shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.26), mShoe);
    shoeR.position.set(0, -0.83, 0.04);
    legR.add(shoeR);

    g.add(armL, armR, legL, legR);

    return {
      group: g,
      armL: armL, armR: armR,
      legL: legL, legR: legR,
      phase: 0,
      updatePose: function (dt, animState) {
        var speed = animState === 'run' ? 11 : (animState === 'walk' ? 6.5 : 1.5);
        this.phase += dt * speed;
        var amp = animState === 'run' ? 0.75 : (animState === 'walk' ? 0.42 : 0.04);
        var s = Math.sin(this.phase);
        if (animState === 'crouch') {
          this.group.scale.y = 0.72;
          this.legL.rotation.x = -0.35;
          this.legR.rotation.x = -0.35;
          this.armL.rotation.x = 0.25;
          this.armR.rotation.x = 0.25;
        } else if (animState === 'jump') {
          this.group.scale.y = 1.0;
          this.legL.rotation.x = -0.45;
          this.legR.rotation.x = 0.35;
          this.armL.rotation.x = -0.6;
          this.armR.rotation.x = -0.6;
        } else {
          this.group.scale.y = 1.0;
          this.legL.rotation.x = s * amp;
          this.legR.rotation.x = -s * amp;
          this.armL.rotation.x = -s * amp * 0.85;
          this.armR.rotation.x = s * amp * 0.85;
        }
      }
    };
  }

  function createHero(scene, layout, options) {
    options = options || {};
    var root = new THREE.Group();
    root.name = 'ZombieCampusHero';
    var start = (layout && layout.GAME_SPAWNS && layout.GAME_SPAWNS.playerStart) || { x: 0, z: 184 };
    root.position.set(start.x, 0, start.z);
    scene.add(root);

    var fallback = buildProceduralFallback();
    root.add(fallback.group);

    var state = {
      isLoaded: false,
      model: null,
      mixer: null,
      actions: {},
      currentAnim: 'idle',
      materialsByName: {},
      dirtStage: 1
    };

    function playAction(name) {
      if (!state.mixer || !state.actions[name] || state.currentAnim === name) return;
      var prev = state.actions[state.currentAnim];
      var next = state.actions[name];
      if (prev) prev.fadeOut(0.18);
      next.reset().fadeIn(0.18).play();
      state.currentAnim = name;
    }

    function setDirtStage(stage) {
      state.dirtStage = Math.max(1, Math.min(3, stage | 0));
      if (!state.isLoaded) return;
      var texLoader = new THREE.TextureLoader();
      ['shirt', 'pants', 'shoes'].forEach(function (slot) {
        var mat = state.materialsByName[slot];
        if (!mat) return;
        texLoader.load(
          'assets/textures/' + slot + '_' + state.dirtStage + '.png',
          function (tex) {
            tex.flipY = false;
            if (tex.encoding !== undefined && THREE.sRGBEncoding !== undefined) {
              tex.encoding = THREE.sRGBEncoding;
            }
            mat.map = tex;
            mat.needsUpdate = true;
          },
          undefined,
          function () { /* Optional dirt stage textures not yet baked */ }
        );
      });
    }

    // Attempt to load assets/models/hero.glb via THREE.GLTFLoader
    if (typeof THREE.GLTFLoader === 'function') {
      try {
        var loader = new THREE.GLTFLoader();
        loader.load(
          options.url || HERO_MODEL_URL,
          function (gltf) {
            var model = gltf.scene;
            model.traverse(function (node) {
              if (node.isMesh) {
                node.castShadow = true;
                node.receiveShadow = true;
                if (node.material && node.material.name) {
                  state.materialsByName[node.material.name.toLowerCase()] = node.material;
                }
              }
            });

            // Normalize height to 1.8m and keep feet grounded at y=0
            var box = new THREE.Box3().setFromObject(model);
            var h = box.max.y - box.min.y;
            if (h > 0.1 && Math.abs(h - TARGET_HEIGHT) > 0.05) {
              var s = TARGET_HEIGHT / h;
              model.scale.setScalar(s);
              box.setFromObject(model);
            }
            model.position.y -= box.min.y;

            root.remove(fallback.group);
            root.add(model);
            state.model = model;
            state.isLoaded = true;

            if (gltf.animations && gltf.animations.length) {
              state.mixer = new THREE.AnimationMixer(model);
              gltf.animations.forEach(function (clip) {
                var key = clip.name.toLowerCase();
                state.actions[key] = state.mixer.clipAction(clip);
              });
              var initial = state.actions.idle || Object.values(state.actions)[0];
              if (initial) {
                initial.play();
                state.currentAnim = state.actions.idle ? 'idle' : gltf.animations[0].name.toLowerCase();
              }
            }
            if (options.onLoad) options.onLoad(state);
          },
          undefined,
          function () {
            // Keep procedural 1.8m fallback silently when hero.glb isn't reachable (e.g. file://)
          }
        );
      } catch (e) {
        // Fallback already attached
      }
    }

    return {
      root: root,
      isGLBLoaded: function () { return state.isLoaded; },
      getAnimations: function () { return Object.keys(state.actions); },
      setDirtStage: setDirtStage,
      update: function (dt, pos, animState, hideInFirstPerson) {
        if (pos) {
          root.position.set(pos.x, Math.max(0, pos.y - 1.68), pos.z);
          // hero.glb faces +Z; camera yaw 0 looks along -Z, so add PI
          root.rotation.y = (pos.yaw || 0) + Math.PI;
        }
        root.visible = !hideInFirstPerson;
        var targetAnim = animState || 'idle';
        if (state.isLoaded && state.mixer) {
          playAction(targetAnim);
          state.mixer.update(dt);
        } else {
          fallback.updatePose(dt, targetAnim);
        }
      }
    };
  }

  global.CAMPUS_CHARACTERS = { createHero: createHero, HERO_MODEL_URL: HERO_MODEL_URL };
})(window);
