export const input = { x: 0, z: 0, sprint: false, crouch: false, jump: false };
const keys = new Set();
const $ = id => document.getElementById(id);
const stick = $('stick'), knob = $('knob');
let touch = { x: 0, z: 0 };
export const view = { yaw: 0, pitch: 0.3 };

function look(dYaw, dPitch) {
  view.yaw += dYaw;
  view.pitch = Math.max(0, Math.min(1.1, view.pitch + dPitch));
}
// drag the scene with a mouse or finger to look around
const scene = $('view');
let last = null;
scene.onpointerdown = e => { scene.setPointerCapture(e.pointerId); last = e; };
scene.onpointermove = e => {
  if (!last || e.pointerId !== last.pointerId) return;
  look((last.clientX - e.clientX) * 0.006, (e.clientY - last.clientY) * 0.004);
  last = e;
};
scene.onlostpointercapture = () => { last = null; };

function toggleCrouch() {
  input.crouch = !input.crouch;
  $('crouch').setAttribute('aria-pressed', input.crouch);
}
addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); input.jump = true; }
  if (e.code === 'KeyC' && !e.repeat) toggleCrouch();
  keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

function drag(e) {
  const r = stick.getBoundingClientRect();
  let x = (e.clientX - r.left - 60) / 45, z = (e.clientY - r.top - 60) / 45;
  const len = Math.max(1, Math.hypot(x, z));
  touch = { x: x / len, z: z / len };
  knob.style.transform = `translate(${touch.x * 35}px, ${touch.z * 35}px)`;
}
stick.onpointerdown = e => { stick.setPointerCapture(e.pointerId); drag(e); };
stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) drag(e); };
stick.onlostpointercapture = () => { touch = { x: 0, z: 0 }; knob.style.transform = ''; };

$('jump').onclick = () => { input.jump = true; };
$('crouch').onclick = toggleCrouch;
let held = false;
$('sprint').onpointerdown = () => { held = true; };
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { held = false; });

export function readInput() {
  look(((keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyE') ? 1 : 0)) * 0.04, 0);
  const axis = (a, b) => (keys.has(b) ? 1 : 0) - (keys.has(a) ? 1 : 0);
  input.x = axis('KeyA', 'KeyD') || touch.x;
  input.z = axis('KeyW', 'KeyS') || touch.z;
  input.sprint = held || keys.has('ShiftLeft') || keys.has('ShiftRight');
  return input;
}