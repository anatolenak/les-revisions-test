// Logique pure du quiz (sans DOM) : comparaison des réponses, tirage des questions, points.

export function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Normalisation : insensible à la casse, aux pluriels, aux articles, aux tirets ; SENSIBLE aux accents.
export function norm(s) {
  s = s.toLowerCase().normalize('NFC')
    .replace(/[\u2019'`´]/g, ' ').replace(/[-–—]/g, ' ')
    .replace(/[^a-z0-9àâäçéèêëîïôöùûüœæ\s,./]/g, ' ')
    .replace(/,/g, '.')
    .replace(/(\d)\s+(?=\d)/g, '$1')
    .replace(/[.\s]+$/, '').replace(/\s+/g, ' ').trim();
  s = s.replace(/^((le|la|les|l|un|une|des|du|de|d)\s+)+/, '');
  return s.split(' ').map(w => w.length > 3 ? w.replace(/s$/, '') : w).join(' ');
}
const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');

// Retourne 'ok' | 'accent' (bonne réponse mais accents manquants) | 'ko' | 'empty'
export function judge(value, accepted) {
  const u = norm(value); if (!u) return 'empty';
  const L = accepted.map(norm);
  if (L.includes(u)) return 'ok';
  const us = strip(u);
  return L.some(a => strip(a) === us) ? 'accent' : 'ko';
}

// Tire n questions parmi `questions` en favorisant celles ratées / peu réussies.
export function pick(questions, stats, n) {
  const pool = questions.map(q => {
    const s = stats[q.id] || { ok: 0, ko: 0 };
    return { q, w: Math.max(.3, 1 + 2 * s.ko - .5 * s.ok) + Math.random() * 1.5 };
  });
  pool.sort((a, b) => b.w - a.w);
  return shuffle(pool.slice(0, n).map(x => x.q));
}

// Points gagnés pour une bonne réponse (combo = série en cours, cette réponse incluse).
export function gain(scoring, q, combo) {
  const base = q.t === 't' ? scoring.typed : scoring.mcq;
  const bonus = combo >= scoring.comboFrom ? scoring.comboBonus : 0;
  return { total: base + bonus, bonus: bonus > 0 };
}
