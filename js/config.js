// Chargement de la configuration et des données (questions, badges, tableaux de bord, leçons). Aucune logique ici.
export const app = { cfg: null, badges: [], questions: [], dashboards: {}, lessons: {} };

async function getJSON(path) {
  const r = await fetch(path, { cache: 'no-cache' });
  if (!r.ok) throw new Error(path + ' : HTTP ' + r.status);
  return r.json();
}

export async function loadData() {
  app.cfg = await getJSON('data/config.json');
  app.badges = await getJSON('data/badges.json');
  app.questions = []; app.dashboards = {}; app.lessons = {};
  for (const d of app.cfg.decks) {
    const files = d.files || [d.file];
    const lists = await Promise.all(files.map(f => getJSON('data/decks/' + f)));
    lists.flat().forEach(q => app.questions.push({ ...q, deck: d.id }));
    if (d.dashboard) app.dashboards[d.id] = await getJSON('data/dashboards/' + d.dashboard);
    if (d.lessons) {                       // leçons facultatives : si le fichier manque, le parcours fonctionne sans
      try { app.lessons[d.id] = await getJSON('data/lessons/' + d.lessons); } catch (e) { console.warn(e); }
    }
  }
}

export const deckQs = id => app.questions.filter(q => q.deck === id);
export const catQs = (deckId, catId) => app.questions.filter(q => q.deck === deckId && q.cat === catId);
