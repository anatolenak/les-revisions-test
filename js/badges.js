// Évaluation des badges à partir de règles déclaratives (data/badges.json).
// Types de règles : stat | distinct | decksPlayed | deckComplete | mastered
import { app, deckQs } from './config.js';
import { masteredCount } from './mastery.js';

export const distinct = (p, deck) =>
  (deck ? deckQs(deck) : app.questions).filter(q => ((p.st[q.id] || {}).ok || 0) >= 1).length;

export function isEarned(p, badge) {
  const r = badge.rule;
  switch (r.type) {
    case 'stat': return (p[r.field] || 0) >= r.gte;
    case 'distinct': return distinct(p, r.deck) >= r.gte;
    case 'decksPlayed': return r.decks.every(d => p.history.some(h => (h.deck || 'hist') === d));
    case 'deckComplete': {
      const ids = r.deck ? [r.deck] : app.cfg.decks.map(d => d.id);
      return ids.some(id => deckQs(id).length > 0 && distinct(p, id) >= deckQs(id).length);
    }
    case 'mastered': return masteredCount(p, r.deck, r.groups) >= r.gte;
    default: return false;
  }
}

export function checkNew(p) {
  const gained = [];
  for (const b of app.badges) {
    if (!p.badges.includes(b.id) && isEarned(p, b)) { p.badges.push(b.id); gained.push(b); }
  }
  return gained;
}
