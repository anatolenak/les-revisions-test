// Écran de démarrage (comme une appli mobile) : image d'accueil + barre de chargement, puis l'appli s'affiche toute seule.
// Un seul fichier, aucun autre changement de code : il suffit de le charger dans index.html (voir LISEZ-MOI).
(function () {
  if (window.__splash) return; window.__splash = true;
  var IMAGE = 'assets/hero.jpg';   // l'image avec les 4 personnages et « Les révisions d'Anatole »
  var MIN = 2200;                  // durée minimale d'affichage (ms)
  var MAX = 9000;                  // sécurité : on ouvre l'appli au plus tard après ce délai
  var t0 = Date.now();

  var css = '#splash{position:fixed;top:0;right:0;bottom:0;left:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;' +
    'padding:20px;box-sizing:border-box;background:linear-gradient(160deg,#e3f4f8 0%,#f7f9fb 55%,#e3f1f4 100%);transition:opacity .5s ease}' +
    '#splash.out{opacity:0;pointer-events:none}' +
    '#splash img{width:min(90vw,520px);max-height:64vh;object-fit:contain;border-radius:22px;box-shadow:0 10px 30px rgba(31,122,140,.28);animation:sp-pop .7s ease-out both}' +
    '#splash .sp-title{font:800 30px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;color:#1f7a8c;text-align:center;animation:sp-pop .7s ease-out both}' +
    '#splash .sp-bar{width:min(62vw,260px);height:10px;border-radius:99px;background:#d3e4e9;overflow:hidden}' +
    '#splash .sp-bar i{display:block;height:100%;width:40%;border-radius:99px;background:#58cc02;animation:sp-run 1.2s ease-in-out infinite}' +
    '#splash .sp-msg{margin:0;font:700 14px system-ui,-apple-system,Segoe UI,sans-serif;color:#5b7a83}' +
    '@keyframes sp-pop{0%{opacity:0;transform:scale(.88)}100%{opacity:1;transform:scale(1)}}' +
    '@keyframes sp-run{0%{margin-left:-40%}100%{margin-left:100%}}' +
    '@media (prefers-reduced-motion:reduce){#splash img,#splash .sp-title,#splash .sp-bar i{animation:none}}';
  var st = document.createElement('style'); st.textContent = css; document.documentElement.appendChild(st);

  var el = document.createElement('div'); el.id = 'splash'; el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Chargement');
  var img = document.createElement('img'); img.alt = 'Les révisions d\'Anatole'; img.src = IMAGE;
  img.onerror = function () {      // image absente : on affiche le titre à la place
    var h = document.createElement('div'); h.className = 'sp-title'; h.textContent = 'Les révisions d\'Anatole';
    if (img.parentNode) img.parentNode.replaceChild(h, img);
  };
  var bar = document.createElement('div'); bar.className = 'sp-bar'; bar.appendChild(document.createElement('i'));
  var msg = document.createElement('p'); msg.className = 'sp-msg'; msg.textContent = 'Chargement…';
  el.appendChild(img); el.appendChild(bar); el.appendChild(msg);
  document.documentElement.appendChild(el);

  function ready() { var f = document.getElementById('foot'); return !!f && f.textContent.trim().length > 0; }   // l'appli remplit le pied de page quand elle est prête
  function hide() { el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 600); }
  var iv = setInterval(function () {
    var dt = Date.now() - t0;
    if ((ready() && dt >= MIN) || dt >= MAX) { clearInterval(iv); hide(); }
  }, 100);
})();
