// campus bounds in metres: x -200..250, z -210..250 (1 canvas pixel = 1 m)
const PLACES = [['Block A', 0, 0], ['Block B', 115, 0], ['Library', -54, 122], ['Auditorium', 188, 131],
  ['Hostels', 182, 82], ['Workshops', 4, -150], ['Park', 48, 123], ['Gate', 100, 224], ['Buses', -130, 30]];

export function createMiniMap(solids) {
  const button = document.getElementById('map-btn');
  const canvas = document.getElementById('minimap');
  const g = canvas.getContext('2d');
  const floors = {}; // each floor is drawn once, then reused

  function drawFloor(level) {
    const c = document.createElement('canvas');
    c.width = canvas.width; c.height = canvas.height;
    const f = c.getContext('2d');
    f.fillStyle = '#24402a';
    f.fillRect(0, 0, c.width, c.height);
    f.fillStyle = '#e8ddb8';
    for (const b of solids)
      if (b.y1 - b.y0 >= 2.4 && Math.abs(b.y0 - level * 3.2) < 0.3)
        f.fillRect(b.x - b.w / 2 + 200, b.z - b.d / 2 + 210, Math.max(b.w, 1.5), Math.max(b.d, 1.5));
    f.font = 'bold 15px system-ui';
    f.textAlign = 'center';
    f.fillStyle = '#fff';
    for (const [name, x, z] of PLACES) f.fillText(name, x + 200, z + 210);
    return c;
  }

  button.onclick = () => {
    button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') !== 'true');
    button.blur(); // so Space still means jump
  };

  return {
    draw(p) {
      const level = Math.max(0, Math.floor((p.y + 1.6) / 3.2));
      g.drawImage(floors[level] ??= drawFloor(level), 0, 0);
      g.beginPath();
      g.arc(p.x + 200, p.z + 210, 8, 0, Math.PI * 2);
      g.fillStyle = '#ff3b30';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#fff';
      g.stroke();
    },
  };
}