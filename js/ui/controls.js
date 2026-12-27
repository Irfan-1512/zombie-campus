export const input = { x: 0, z: 0, sprint: false, crouch: false, jump: false };
const keys = new Set();
const $ = id => document.getElementById(id);
const stick = $('stick'), knob = $('knob');
let touch = { x: 0, z: 0 };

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
  const axis = (a, b) => (keys.has(b) ? 1 : 0) - (keys.has(a) ? 1 : 0);
  input.x = axis('KeyA', 'KeyD') || touch.x;
  input.z = axis('KeyW', 'KeyS') || touch.z;
  input.sprint = held || keys.has('ShiftLeft') || keys.has('ShiftRight');
  return input;
}