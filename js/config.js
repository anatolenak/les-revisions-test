// Chargement de la configuration et des données (questions, badges). Aucune logique ici.
export const app = { cfg: null, badges: [], questions: [] };

async function getJSON(path) {
  const r = await fetch(path, { cache: 'no-cache' });
  if (!r.ok) throw new Error(path + ' : HTTP ' + r.status);
  return r.json();
}

export async function loadData() {
  app.cfg = await getJSON('data/config.json');
  app.badges = await getJSON('data/badges.json');
  const lists = await Promise.all(app.cfg.decks.map(d => getJSON('data/decks/' + d.file)));
  app.questions = lists.flatMap((qs, i) => qs.map(q => ({ ...q, deck: app.cfg.decks[i].id })));
}

export const deckQs = id => app.questions.filter(q => q.deck === id);
