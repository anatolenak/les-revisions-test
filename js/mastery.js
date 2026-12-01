// Maîtrise par « compétence » (lettre, voyelle, chiffre…). Une question peut porter un champ `skill`
// (texte ou liste). Le tableau de bord agrège les résultats de toutes les questions d'une même compétence.
import { app, deckQs } from './config.js';

export const MASTERY = [
  { k: 0, label: 'À découvrir' },
  { k: 1, label: 'À revoir' },
  { k: 2, label: 'En progrès' },
  { k: 3, label: 'Bien' },
  { k: 4, label: 'Maîtrisé' }
];

export const skillsOf = q => !q.skill ? [] : (Array.isArray(q.skill) ? q.skill : [q.skill]);

export function skillStats(p, deckId) {
  const m = {};
  for (const q of deckQs(deckId)) {
    const s = p.st[q.id]; if (!s) continue;
    for (const k of skillsOf(q)) { const e = m[k] || (m[k] = { ok: 0, ko: 0 }); e.ok += s.ok || 0; e.ko += s.ko || 0; }
  }
  return m;
}

// Règles de maîtrise (à ajuster ici si besoin)
export function masteryLevel(e) {
  if (!e || e.ok + e.ko === 0) return 0;
  const r = e.ok / (e.ok + e.ko);
  if (e.ok >= 3 && r >= .8) return 4;
  if (e.ok >= 2 && r >= .65) return 3;
  if (e.ok >= 1 && r >= .5) return 2;
  return 1;
}

export function groupLevels(p, deckId, group) {
  const st = skillStats(p, deckId);
  return group.items.map(it => ({ ...it, level: masteryLevel(st[it.g]) }));
}

export function masteredCount(p, deckId, groupIds) {
  const dash = app.dashboards[deckId]; if (!dash) return 0;
  let n = 0;
  for (const g of dash.groups) if (!groupIds || groupIds.includes(g.id)) n += groupLevels(p, deckId, g).filter(x => x.level === 4).length;
  return n;
}
