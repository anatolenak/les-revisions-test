// Sons synthétisés (aucun fichier audio). Ajouter un son = ajouter une entrée dans SND.
let AC = null;
let enabled = localStorage.getItem('quizHistoire6eSound') !== 'off';

function ctx() {
  if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(f, t0, d, type, v) {
  const a = ctx(); if (!a || !enabled) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine'; o.frequency.value = f;
  const t = a.currentTime + t0;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v || .18, t + .02);
  g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .05);
}
const SND = {
  ok() { tone(660, 0, .12, 'triangle'); tone(880, .1, .2, 'triangle'); },
  combo() { tone(660, 0, .1, 'triangle'); tone(880, .09, .1, 'triangle'); tone(1175, .18, .25, 'triangle'); },
  ko() { tone(220, 0, .18, 'sawtooth', .12); tone(165, .15, .3, 'sawtooth', .12); },
  warn() { tone(440, 0, .12, 'square', .08); tone(330, .12, .2, 'square', .08); },
  click() { tone(520, 0, .05, 'sine', .08); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .25, 'triangle', .2)); tone(1047, .5, .5, 'sine', .15); },
  badge() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .1, .3, 'sine', .18)); },
  coin() { tone(988, 0, .08, 'square', .08); tone(1319, .08, .25, 'square', .08); }
};
export const unlock = () => ctx();
export const isOn = () => enabled;
export function snd(name) { try { SND[name](); } catch (e) {} }
export function toggle() {
  enabled = !enabled;
  localStorage.setItem('quizHistoire6eSound', enabled ? 'on' : 'off');
  if (enabled) { ctx(); snd('click'); }
  return enabled;
}
