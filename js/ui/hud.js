const $ = id => document.getElementById(id);
const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
let best = 0; // fastest win, in seconds
try { best = Number(localStorage.getItem('zc-win')) || 0; } catch {}

export function updateHud(s, mission) {
  set('time', `⏱ ${Math.floor(s.time)}s${s.frozen > 0 ? ' ❄️' : ''}`);
  set('hp', `${s.infected ? '🤢' : '💚'} ${Math.max(0, Math.ceil(s.hp))}%`);
  set('best', best ? `🏆 ${best}s` : '🏆 --');
  set('mission', mission);
  set('heal', !s.kit ? 'Heal (no kit yet)' : s.infected ? 'Heal now 🩹' : 'Heal (you’re not infected)');
  $('heal').disabled = !(s.kit && s.infected);
}
export function onStart(fn) {
  $('start').onclick = () => { $('panel').hidden = true; fn(); };
}
export const onHeal = fn => { $('heal').onclick = fn; };

export function gameOver(s, won) {
  const score = Math.floor(s.time);
  if (won && (!best || score < best)) {
    best = score;
    try { localStorage.setItem('zc-win', score); } catch {}
    set('best', `🏆 ${best}s`);
  }
  $('heal').disabled = true;
  set('msg', won
    ? `You caught the bus in ${score}s!`
    : 'You turned. Your progress and kit are gone. You’ll respawn at the safe house.');
  set('start', won ? 'Play again' : 'Respawn');
  $('panel').hidden = false;
}
export function showError(text) {
  set('msg', text);
  $('start').hidden = true;
}