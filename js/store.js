// Stockage local des profils (localStorage) + migrations de schéma + export/import.
// IMPORTANT : ne jamais changer la clé de stockage ni supprimer d'identifiants de questions.
export const SCHEMA = 3;
export const DB = { profiles: [], current: null };
let KEY = 'quizHistoire6e';

// Migrations : une fonction par version de schéma. Ajouter ici toute transformation de structure future.
const MIGRATIONS = {
  // 4: p => { p.nouveauChamp = p.ancienChamp; delete p.ancienChamp; },
};
const DEFAULTS = { points: 0, spent: 0, streak: 0, bestStreak: 0, lastDay: null, sessions: 0, totalCorrect: 0, perfect: 0, bestCombo: 0, marathons: 0 };

export function migrate(p) {
  for (const k in DEFAULTS) if (p[k] == null) p[k] = DEFAULTS[k];
  if (!p.st || typeof p.st !== 'object') p.st = {};
  ['badges', 'history', 'claimed', 'rewards'].forEach(k => { if (!Array.isArray(p[k])) p[k] = []; });
  for (let v = (p.v || 0) + 1; v <= SCHEMA; v++) if (MIGRATIONS[v]) MIGRATIONS[v](p);
  p.v = SCHEMA;
  return p;
}

export function init(storageKey) {
  if (storageKey) KEY = storageKey;
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.profiles)) { DB.profiles = d.profiles; DB.current = d.current || null; }
  } catch (e) { /* données illisibles : on repart de zéro sans écraser tant qu'on ne sauvegarde pas */ }
  DB.profiles.forEach(migrate);
}
export const save = () => localStorage.setItem(KEY, JSON.stringify({ profiles: DB.profiles, current: DB.current }));
export const me = () => DB.profiles.find(p => p.id === DB.current);
export const level = (p, perLevel = 100) => Math.floor(p.points / perLevel) + 1;
export const getKey = () => KEY;

export function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);

export function newProfile(name, avatar, rewards) {
  const p = migrate({
    id: 'p' + Date.now(), name, avatar, badges: [], st: {}, history: [], claimed: [],
    rewards: rewards.map((r, i) => ({ id: 'r' + (i + 1), name: r.name, cost: r.cost }))
  });
  DB.profiles.push(p); DB.current = p.id; save();
  return p;
}
export function resetProfile(p) {
  Object.assign(p, DEFAULTS, { badges: [], st: {}, history: [], claimed: [] });
  save();
}
export function deleteProfile(id) {
  DB.profiles = DB.profiles.filter(p => p.id !== id);
  if (DB.current === id) DB.current = null;
  save();
}

// ---- export / import ----
export const payload = () => JSON.stringify({ app: 'quizHistoire6e', version: SCHEMA, exportedAt: new Date().toISOString(), profiles: DB.profiles }, null, 1);

export function parseImport(text) {
  let d;
  try { d = JSON.parse(text); } catch (e) { return { error: 'Code invalide' }; }
  if (!d || d.app !== 'quizHistoire6e' || !Array.isArray(d.profiles)) return { error: "Ce fichier n'est pas une sauvegarde du quiz" };
  return { profiles: d.profiles };
}
export function mergeProfiles(list) {
  let add = 0, upd = 0;
  list.forEach(ip => {
    migrate(ip);
    const ex = DB.profiles.find(p => p.id === ip.id);
    if (!ex) { DB.profiles.push(ip); add++; }
    else if (ip.points >= ex.points) { Object.assign(ex, ip); upd++; }
  });
  save();
  return { add, upd };
}
