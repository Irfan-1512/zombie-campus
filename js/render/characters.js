import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';

// change the lead's clothes here, e.g. { hoodie: '#ff3030', jeans: '#202020' }
const OUTFIT = {};

// swaps the blocky hero for the 3D model once it has loaded
function loadHero(person) {
  new GLTFLoader().load('assets/models/hero.glb', gltf => {
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.frustumCulled = false; // animated limbs can leave the resting bounds
      if (OUTFIT[o.material.name]) o.material.color.set(OUTFIT[o.material.name]);
    });
    person.clear();
    person.add(gltf.scene);
    person.rotation.z = 0;

    const mixer = new THREE.AnimationMixer(gltf.scene);
    const actions = Object.fromEntries(gltf.animations.map(a => [a.name, mixer.clipAction(a)]));
    actions.jump.setLoop(THREE.LoopOnce);
    actions.jump.clampWhenFinished = true;
    let current = actions.idle.play();

    person.userData.loaded = true;
    person.userData.animate = (moved, dt, { speed = 0, air, crouch } = {}) => {
      const name = air ? 'jump' : crouch ? 'crouch' : !moved ? 'idle' : speed > 3.5 ? 'run' : 'walk';
      const next = actions[name];
      if (next !== current) {
        next.reset().play();
        current.crossFadeTo(next, 0.15);
        current = next;
      }
      // jump lasts as long as the time in the air; sprinting runs faster
      next.timeScale = name === 'jump' ? 1.5 : name === 'run' && speed > 7 ? 1.25 : 1;
      mixer.update(dt);
    };
  }, undefined, err => console.error('hero.glb did not load, keeping the blocky hero', err));
}

const cube = new THREE.BoxGeometry(1, 1, 1);
const mats = {};
const mat = color => (mats[color] ??= new THREE.MeshLambertMaterial({ color }));

function box(parent, w, h, d, color, x, y, z, material = mat(color)) {
  const m = new THREE.Mesh(cube, material);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  parent.add(m);
}
function limb(parent, x, y) {
  const g = new THREE.Group(); // swings from the hip or shoulder
  g.position.set(x, y, 0);
  parent.add(g);
  return g;
}

const LOOKS = {
  hero:   { skin: 0xc68a5e, hair: 0x1b1210, shirt: 0x2563eb, pants: 0x2b3a55, shoes: 0xffffff },
  walker: { skin: 0x8fae7a, hair: 0x2a2a22, shirt: 0xb8b5a6, pants: 0x3a3a3a, shoes: 0x222222 },
  runner: { skin: 0x9bb58a, hair: 0x111111, shirt: 0xb3261e, pants: 0x1f1f1f, shoes: 0x555555 },
};

// about 1.8 m tall, facing +z
export function makePerson(kind) {
  const c = LOOKS[kind], zombie = kind !== 'hero';
  const person = new THREE.Group();

  const legs = [-0.13, 0.13].map(x => {
    const leg = limb(person, x, 0.8);
    box(leg, 0.2, 0.7, 0.22, c.pants, 0, -0.35, 0);
    box(leg, 0.22, 0.12, 0.32, c.shoes, 0, -0.74, 0.04);
    return leg;
  });
  box(person, 0.52, 0.62, 0.3, c.shirt, 0, 1.11, 0);
  const arms = [-0.34, 0.34].map(x => {
    const arm = limb(person, x, 1.37);
    box(arm, 0.15, 0.35, 0.18, c.shirt, 0, -0.14, 0);
    box(arm, 0.13, 0.33, 0.15, c.skin, 0, -0.47, 0);
    return arm;
  });
  box(person, 0.36, 0.36, 0.34, c.skin, 0, 1.62, 0);
  box(person, 0.4, 0.1, 0.38, c.hair, 0, 1.83, 0);
  box(person, 0.4, 0.26, 0.08, c.hair, 0, 1.68, -0.18);

  const eye = zombie ? new THREE.MeshBasicMaterial({ color: 0xff3b30 }) : mat(0x111111);
  for (const x of [-0.08, 0.08]) box(person, 0.07, 0.05, 0.02, 0, x, 1.64, 0.175, eye);

  if (zombie) {
    box(person, 0.18, 0.05, 0.02, 0x3a0d0d, 0, 1.52, 0.175); // mouth
    box(person, 0.16, 0.2, 0.02, 0x6e1414, 0.1, 1.05, 0.155); // stain
  } else {
    box(person, 0.42, 0.48, 0.2, 0xf97316, 0, 1.15, -0.26); // backpack
    box(person, 0.04, 0.3, 0.02, 0xfacc15, 0, 1.27, 0.16);  // lanyard
    box(person, 0.12, 0.15, 0.02, 0xffffff, 0, 1.05, 0.165); // ID card
  }

  let phase = Math.random() * 6;
  person.userData.animate = (moved, dt) => {
    if (moved) phase += dt * (kind === 'walker' ? 5 : 11);
    const swing = moved ? Math.sin(phase) * (kind === 'walker' ? 0.35 : 0.7) : 0;
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    arms.forEach((arm, i) => {
      arm.rotation.x = zombie ? -1.45 + swing * 0.2 : (i ? swing : -swing);
    });
    person.rotation.z = kind === 'walker' && moved ? Math.sin(phase) * 0.06 : 0;
  };
  person.userData.animate(false, 0);
  if (kind === 'hero') loadHero(person);
  return person;
}