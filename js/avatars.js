// Galerie de personnages manga : les images viennent de planches (grilles de personnages sur fond uni) rangées dans assets/avatars/.
// Au démarrage, ce module détecte tout seul les cases de chaque planche, détoure chaque personnage (fond transparent)
// et fabrique 3 versions : corps entier, miniature et visage (pour la barre du haut). Aucun découpage manuel.
// La liste des personnages (nom, planche, case, niveau de déblocage) est dans data/avatars.json.

export const AV = { list: [], ready: false, cfg: null };
const TH = 60;        // écart de couleur (somme R+V+B) à partir duquel un pixel n'est plus « du fond »
const FLOOD = 48;     // tolérance pour effacer le fond connecté aux bords de la case

const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });

function bgOf(d, W, H) {                                   // couleur du fond = médiane de 4 petits carrés dans les coins
  const ch = [[], [], []];
  [[0, 0], [W - 12, 0], [0, H - 12], [W - 12, H - 12]].forEach(([x0, y0]) => {
    for (let y = y0; y < y0 + 12; y++) for (let x = x0; x < x0 + 12; x++) { const i = (y * W + x) * 4; ch[0].push(d[i]); ch[1].push(d[i + 1]); ch[2].push(d[i + 2]); }
  });
  return ch.map(a => a.sort((p, q) => p - q)[a.length >> 1]);
}
const far = (d, i, bg, t) => Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > t;

function splits(profile, n, len, tol) {                     // n cases → n+1 bornes : on coupe là où il y a le moins de dessin
  const sm = profile.map((_, i) => { let s = 0, c = 0; for (let k = -4; k <= 4; k++) { const j = i + k; if (j >= 0 && j < len) { s += profile[j]; c++; } } return s / c; });
  const out = [0];
  for (let k = 1; k < n; k++) {
    const target = Math.round(k * len / n), lo = Math.round(target - len * 0.15), hi = Math.round(target + len * 0.15);
    let m = Infinity; for (let x = lo; x <= hi; x++) m = Math.min(m, sm[x]);
    let best = target, bd = Infinity;
    for (let x = lo; x <= hi; x++) if (sm[x] <= m + tol && Math.abs(x - target) < bd) { bd = Math.abs(x - target); best = x; }
    out.push(best);
  }
  out.push(len); return out;
}

function cutout(ctx, W, x0, y0, x1, y1, bg) {              // renvoie {canvas, w, h} du personnage détouré, ou null
  const cw = x1 - x0, chh = y1 - y0, img = ctx.getImageData(x0, y0, cw, chh), d = img.data;
  let minX = cw, minY = chh, maxX = -1, maxY = -1;
  for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) if (far(d, (y * cw + x) * 4, bg, TH)) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  if (maxX < 0) return null;
  const pad = 6; minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad); maxX = Math.min(cw - 1, maxX + pad); maxY = Math.min(chh - 1, maxY + pad);
  const w = maxX - minX + 1, h = maxY - minY + 1, out = document.createElement('canvas'); out.width = w; out.height = h;
  const o = out.getContext('2d'), id = o.createImageData(w, h), od = id.data, seen = new Uint8Array(w * h), stack = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((y + minY) * cw + (x + minX)) * 4, t = (y * w + x) * 4; od[t] = d[s]; od[t + 1] = d[s + 1]; od[t + 2] = d[s + 2]; od[t + 3] = 255; }
  const push = (x, y) => { const k = y * w + x; if (!seen[k] && !far(od, k * 4, bg, FLOOD)) { seen[k] = 1; stack.push(k); } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); } for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {                                    // le fond connecté aux bords devient transparent ; le blanc « enfermé » dans le dessin reste
    const k = stack.pop(), x = k % w, y = (k / w) | 0; od[k * 4 + 3] = 0;
    if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1);
  }
  o.putImageData(id, 0, 0); return { canvas: out, w, h };
}
function scaled(src, sx, sy, sw, sh, outW, outH) {
  const c = document.createElement('canvas'); c.width = outW; c.height = outH;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, sx, sy, sw, sh, 0, 0, outW, outH); return c.toDataURL('image/png');
}

function sliceSheet(im, sh, si) {
  const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(im, 0, 0);
  const d = ctx.getImageData(0, 0, W, H).data, bg = bgOf(d, W, H), cols = new Array(W).fill(0), rows = new Array(H).fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (far(d, (y * W + x) * 4, bg, TH)) { cols[x]++; rows[y]++; }
  const xs = splits(cols, sh.cols, W, Math.max(2, H * 0.004)), ys = splits(rows, sh.rows, H, Math.max(2, W * 0.004));
  AV.list.filter(a => a.sheet === si).forEach(a => {
    const [col, row] = a.cell; if (col >= sh.cols || row >= sh.rows) return;
    const r = cutout(ctx, W, xs[col], ys[row], xs[col + 1], ys[row + 1], bg); if (!r) return;
    const s = Math.min(1, 640 / r.h), fw = Math.round(r.w * s), fh = Math.round(r.h * s), ts = 150 / r.h;
    const hs = Math.min(r.w, r.h * 0.5), hx = Math.max(0, (r.w - hs) / 2);      // le visage = le haut du personnage (la tête fait environ la moitié de la hauteur)
    a.img = { full: scaled(r.canvas, 0, 0, r.w, r.h, fw, fh), thumb: scaled(r.canvas, 0, 0, r.w, r.h, Math.round(r.w * ts), 150), head: scaled(r.canvas, hx, 0, hs, hs, 160, 160) };
  });
}

export async function loadAvatars() {
  try { AV.cfg = await (await fetch('data/avatars.json', { cache: 'no-cache' })).json(); } catch (e) { AV.ready = true; return; }
  AV.list = AV.cfg.characters.map(c => ({ ...c }));
  for (let si = 0; si < AV.cfg.sheets.length; si++) {
    const sh = AV.cfg.sheets[si], im = await loadImg(sh.file); if (!im) continue;
    try { sliceSheet(im, sh, si); } catch (e) { /* planche illisible : ses personnages restent absents */ }
  }
  AV.ready = true;
}
export const avatarList = () => AV.list.filter(a => a.img);
export const avatarById = id => AV.list.find(a => a.id === id && a.img) || null;
export const avatarImg = (id, kind = 'full') => { const a = avatarById(id); return a ? a.img[kind] : ''; };
export const avatarLocked = (a, level, unlockAll) => !unlockAll && (a.lvl || 1) > level;
const hashOf = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export function defaultAvatarId(seed) {                       // même prénom → même personnage de départ (parmi ceux du niveau 1)
  const l = avatarList(), base = l.filter(a => (a.lvl || 1) <= 1), pool = base.length ? base : l;
  return pool.length ? pool[hashOf(seed) % pool.length].id : '';
}
export function randomAvatarId(level, unlockAll) {
  const pool = avatarList().filter(a => !avatarLocked(a, level, unlockAll));
  return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : '';
}

export const AVATARS_CSS = '.avimg{display:block;width:100%;height:100%;object-fit:contain}.avimg.head{object-fit:cover}' +
  '.avemoji{display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:26px}' +
  '.tav,.av{background:#e9e6f2;overflow:hidden}.av{width:46px;height:46px;border-radius:50%;flex:none;display:block}' +
  '.big-av,.av-preview{background:#e9e6f2;border:4px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,.18);overflow:hidden;border-radius:22px;margin:4px auto 8px}' +
  '.big-av{width:150px;height:225px}.big-av .avimg{padding:6px;box-sizing:border-box}.av-preview{width:200px;height:300px}.av-preview .avimg{padding:8px;box-sizing:border-box}' +
  '.av-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}' +
  '.av-ch{position:relative;background:#fff;border:2px solid var(--border,#e5e5e5);border-radius:14px;padding:6px 4px;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:none;color:#444}' +
  '.av-ch .th{width:100%;height:120px;background:#e9e6f2;border-radius:10px;overflow:hidden}.av-ch .th .avimg{padding:3px;box-sizing:border-box}.av-ch small{font-size:12px;font-weight:800;text-align:center}' +
  '.av-ch.sel{border-color:#58cc02;box-shadow:0 0 0 3px rgba(88,204,2,.25)}.av-ch.locked .th{filter:grayscale(1) brightness(.7);opacity:.7}' +
  '.av-ch .lk{position:absolute;top:38px;left:0;right:0;text-align:center;font-weight:900;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.6);font-size:13px}';
