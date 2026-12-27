import { CONFIG } from '../config.js';

const [LAT, LNG] = CONFIG.origin;
const toLL = ([x, z]) => [LAT - z / 111320, LNG + x / 106200];
const fromLL = ({ lat, lng }) => [(lng - LNG) * 106200, (LAT - lat) * 111320];

export function createMap(onTap) {
  const map = L.map('map', { zoomControl: false, doubleClickZoom: false }).setView(CONFIG.origin, 17);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(map);
  L.circle(toLL(CONFIG.home), { radius: CONFIG.areaRadius, color: 'red', fill: false, interactive: false }).addTo(map);
  map.on('click', e => onTap(fromLL(e.latlng)));

  const markers = {};
  function draw(id, pos, emoji) {
    if (!pos) { markers[id]?.remove(); delete markers[id]; return; }
    markers[id] ??= L.marker(toLL(pos), {
      interactive: false,
      icon: L.divIcon({ html: emoji, className: 'emoji', iconSize: [30, 30] }),
    }).addTo(map);
    markers[id].setLatLng(toLL(pos));
  }

  return {
    reset() { Object.keys(markers).forEach(id => draw(id, null)); },
    render(s) {
      draw('house', CONFIG.home, '🏠');
      draw('flag', s.target, '📍');
      draw('crate', s.crate, '📦');
      draw('kit', s.kitPos, '🩹');
      draw(`goal${s.chapter}`, s.goal, s.chapter === 1 ? '🔋' : '🚌');
      if (s.chapter > 1) draw('goal1', null);
      s.zombies.forEach((z, i) => draw(`z${i}`, z, '🧟'));
      draw('player', s.player, '🧍');
      map.panTo(toLL(s.player), { animate: false });
    },
  };
}