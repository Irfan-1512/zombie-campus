export const state = {};
// positions are [x, z] in metres
export const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function step(a, b, metres) {
  const len = distance(a, b);
  if (len <= metres) return b;
  const k = metres / len;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
export function randomAround(p, radius) {
  const angle = Math.random() * Math.PI * 2;
  return [p[0] + Math.cos(angle) * radius, p[1] + Math.sin(angle) * radius];
}