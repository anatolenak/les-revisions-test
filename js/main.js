// Point d'entrée : charge les données, initialise le stockage, démarre l'interface.
import { loadData, app } from './config.js';
import * as store from './store.js';
import * as ui from './ui.js';

async function start() {
  try {
    await loadData();
  } catch (e) {
    document.querySelector('.app').innerHTML = '<div class="card"><h1>Connexion nécessaire</h1><p>Impossible de charger les données. Vérifie la connexion puis recharge la page.</p></div>';
    console.error(e);
    return;
  }
  store.init(app.cfg.storageKey);
  ui.init();

  // Message de nouveautés affiché une seule fois par version
  const verKey = store.getKey() + '.lastVersion';
  const last = localStorage.getItem(verKey);
  if (last && last !== app.cfg.version && app.cfg.news) ui.toast('✨ Nouveautés : ' + app.cfg.news);
  localStorage.setItem(verKey, app.cfg.version);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
start();
