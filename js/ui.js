// Interface : écrans à onglets (Parcours · S'entraîner · Badges · Cadeaux) + profil (via l'avatar) + choix du personnage + leçons + quiz.
// Types de questions : m (choix multiple) · t (saisie) · w (tracé au doigt, auto-évaluation)
// Parcours : chaque catégorie d'un cours = une « unité » ; une unité = [leçon à lire] + quiz + révision + coffre (config.json → path)
// Matières et thèmes : config.json → subjects (ex. « Histoire ») ; chaque thème est un « deck » avec "subject": "<id de la matière>".
// Personnages : js/avatars.js + data/avatars.json (images en grille dans assets/avatars/).
import { app, deckQs, catQs } from './config.js';
import * as store from './store.js';
import { DB, me, save, today, dayDiff } from './store.js';
import { judge, pick, shuffle, gain } from './engine.js';
import { checkNew, distinct } from './badges.js';
import { MASTERY, skillsOf, skillStats, masteryLevel, groupLevels } from './mastery.js';
import * as audio from './audio.js';
import { loadAvatars, avatarList, avatarById, avatarImg, avatarLocked, defaultAvatarId, randomAvatarId, AVATARS_CSS } from './avatars.js';

const $ = id => document.getElementById(id);
const esc = s => { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');   // **gras** et *italique* dans les leçons
const lvl = p => store.level(p, app.cfg.scoring.pointsPerLevel);
const ctx = { deck: null, from: 'path' };
let S = null, LS = null, AE = null, NEWAV = '';

const deckOf = id => app.cfg.decks.find(d => d.id === id);
const levelOf = id => app.cfg.levels.find(l => l.id === id);
const subjectOf = id => (app.cfg.subjects || []).find(s => s.id === id);
const done = (p, qs) => qs.filter(q => ((p.st[q.id] || {}).ok || 0) >= 1).length;
const decksOfLevel = id => app.cfg.decks.filter(d => d.level === id);
const themeName = d => d.subject && d.theme ? d.theme : d.name;      // nom court affiché pour un thème
const progressTxt = (p, qs) => done(p, qs) + ' / ' + qs.length + ' questions réussies';
const noTrace = qs => qs.filter(q => q.t !== 'w');   // le tracé n'est proposé que dans sa catégorie / ses quiz

/* ---------- personnage (images manga) ---------- */
const unlockAll = () => !!(app.cfg.avatarBuilder && app.cfg.avatarBuilder.unlockAll);
const avImg = (id, kind, emoji) => {                 // image du personnage, ou petit emoji tant que les planches ne sont pas en ligne
  const src = id ? avatarImg(id, kind === 'full' ? 'full' : 'head') : '';
  return src ? `<img class="avimg ${kind}" src="${src}" alt="">` : `<span class="avemoji">${esc(emoji || '🙂')}</span>`;
};
function avId(p) { if (!p.avatarId) { const id = defaultAvatarId(p.name); if (id) p.avatarId = id; } return p.avatarId || ''; }
const avHtml = (p, kind) => avImg(avId(p), kind, p.avatar);
function openAvatar(from) {
  const p = me();
  AE = { from, sel: avId(p), level: lvl(p) };
  renderGallery(); show('v-avatar');
}
function renderGallery() {
  const list = avatarList(), cur = avatarById(AE.sel);
  $('avPrev').innerHTML = cur ? `<img class="avimg full" src="${cur.img.full}" alt="">` : '<span class="avemoji">🙂</span>';
  $('avName').textContent = cur ? cur.name : '';
  $('avGrid').innerHTML = list.map(a => {
    const lock = avatarLocked(a, AE.level, unlockAll());
    return `<button class="av-ch${a.id === AE.sel ? ' sel' : ''}${lock ? ' locked' : ''}" data-action="avPick" data-arg="${esc(a.id)}"><span class="th"><img class="avimg" src="${a.img.thumb}" alt=""></span><small>${esc(a.name)}${lock ? '<br>🔒 Niv. ' + (a.lvl || 1) : ''}</small></button>`;
  }).join('');
  $('avInfo').textContent = list.length ? '' : 'Les images des personnages ne sont pas encore en ligne (dossier assets/avatars/).';
}
function avPick(id) {
  const a = avatarById(id); if (!a || !AE) return;
  if (avatarLocked(a, AE.level, unlockAll())) return toast('🔒 Ce personnage se débloque au niveau ' + (a.lvl || 1) + ' !');
  AE.sel = id; renderGallery();
}
function avRandom() { if (!AE) return; const id = randomAvatarId(AE.level, unlockAll()); if (id) { AE.sel = id; renderGallery(); } }
let NEWFLOW = false;
function avDone() {
  const p = me(); if (AE && AE.sel) p.avatarId = AE.sel; save(); AE = null; audio.snd('ok'); toast('Personnage enregistré ✅');
  NEWFLOW ? (NEWFLOW = false, goPath()) : showProfile();
}
function avCancel() { AE = null; NEWFLOW ? (NEWFLOW = false, goPath()) : showProfile(); }
function repaintAvatars() {                          // appelé quand les images sont prêtes (elles chargent un peu après l'affichage)
  const vis = id => !$(id).classList.contains('hidden');
  if (vis('v-profiles')) renderPlist();
  if (vis('v-new')) newRandom();
  if (!me()) return;
  if (TAB_VIEWS.some(vis)) updTopbar();
  if (vis('v-profile')) showProfile();
  if (vis('v-avatar') && AE) { if (!AE.sel) AE.sel = avId(me()); renderGallery(); }
}

/* ---------- réglages du parcours ---------- */
const PC = () => ({ lessonSize: 10, passScore: 0.6, chestBonus: 30, reviewSize: 10, lessonPoints: 10, locked: true, ...(app.cfg.path || {}) });
const curDeckId = () => { const p = me(); return p && p.course && deckOf(p.course) ? p.course : app.cfg.decks[0].id; };
const lessonDoc = (deckId, catId) => ((app.lessons || {})[deckId] || {})[catId] || null;
function pathRec(p, deckId) {
  p.path = p.path || {};
  const r = p.path[deckId] || (p.path[deckId] = {});
  r.l = r.l || {}; r.c = r.c || {}; r.r = r.r || {};   // l : quiz validés { 'cat:i': {stars,best} } · c : coffres ouverts · r : leçons lues
  return r;
}
// Les questions d'une catégorie sont réparties en quiz de taille à peu près égale (ordre des fichiers de données).
function lessonsOf(deckId, catId) {
  const qs = catQs(deckId, catId), n = qs.length; if (!n) return [];
  const L = Math.max(1, Math.round(n / PC().lessonSize)), out = [];
  for (let i = 0; i < L; i++) out.push(qs.slice(Math.floor(i * n / L), Math.floor((i + 1) * n / L)));
  return out;
}
const unitComplete = (p, deckId, catId) => { const r = pathRec(p, deckId); const ls = lessonsOf(deckId, catId); return ls.length > 0 && ls.every((_, i) => ((r.l[catId + ':' + i] || {}).stars || 0) > 0); };
function buildUnits(p, deckId) {
  const d = deckOf(deckId), rec = pathRec(p, deckId), cfg = PC(); let prevDone = true;
  const units = (d.categories || []).map(c => {
    let read = null;
    if (lessonDoc(deckId, c.id)) {                 // la leçon à lire vient avant les quiz de l'unité
      const isDone = !!rec.r[c.id];
      read = { state: isDone ? 'done' : prevDone ? 'cur' : (cfg.locked ? 'lock' : 'open') };
      if (!isDone) prevDone = false;
    }
    const lessons = lessonsOf(deckId, c.id).map((qs, i) => {
      const key = c.id + ':' + i, stars = (rec.l[key] || {}).stars || 0, isDone = stars > 0;
      const state = isDone ? 'done' : prevDone ? 'cur' : (cfg.locked ? 'lock' : 'open');
      if (!isDone) prevDone = false;
      return { key, i, qs, stars, state };
    });
    const complete = lessons.length > 0 && lessons.every(l => l.state === 'done');
    return { cat: c, read, lessons, complete, review: complete ? 'ready' : 'lock', chest: complete ? (rec.c[c.id] ? 'opened' : 'ready') : 'lock' };
  });
  return units.filter(u => u.lessons.length);
}

/* ---------- avatar « professeur » ---------- */
const AVATAR_DEFAULT = {
  enabled: true, sheet: 'assets/prof-sheet.png', cols: 3, rows: 2, zoom: 1.08, height: 104, shiftY: 0,
  states: { think: [0, 0], good: [1, 0], great: [2, 0], bad: [0, 1], sad: [1, 1], wow: [2, 1] }
};
const SAY = {
  think: ['Hmm… réfléchis bien.', 'Voyons voir… 🤨', 'Je te regarde…', 'Attention au piège !'],
  good: ['Bravo !', 'Bien joué !', 'Exact !', 'Parfait !'],
  great: ['Fantastique !', 'Quelle série ! 🔥', 'Tu es en feu !'],
  bad: ['Oups !', 'Pas tout à fait…', 'Aïe ! Lis la correction.'],
  sad: ['Presque…', 'On y retourne !', 'Pas grave, on réessaie.'],
  wow: ['Oh !', 'Incroyable !', 'Un nouveau badge !']
};
let AV = { ok: false, refs: {}, last: {}, cfg: AVATAR_DEFAULT };
function mkAvatarBox(id, parent) {
  if (!parent) return;
  const box = document.createElement('div'); box.id = id; box.className = 'prof-box hidden';
  const img = document.createElement('div'); img.className = 'prof-img';
  const msg = document.createElement('div'); msg.className = 'prof-msg';
  box.appendChild(img); box.appendChild(msg);
  parent.insertBefore(box, parent.firstChild);
  AV.refs[id] = { box, img, msg };
}
function paintAvatar(id) {
  const r = AV.refs[id], l = AV.last[id]; if (!r || !l || !AV.ok) return;
  const a = AV.cfg, [c, row] = a.states[l.state] || a.states.think;
  const cw = AV.nw / a.cols, ch = AV.nh / a.rows, H = a.height, sc = H * a.zoom / ch, W = Math.round(cw * H / ch);
  r.box.classList.remove('hidden');
  Object.assign(r.img.style, {
    width: W + 'px', height: H + 'px', backgroundImage: 'url("' + a.sheet + '")',
    backgroundSize: (AV.nw * sc) + 'px ' + (AV.nh * sc) + 'px',
    backgroundPosition: (W / 2 - (c + .5) * cw * sc) + 'px ' + (H / 2 - (row + .5) * ch * sc + (a.shiftY || 0)) + 'px'
  });
  r.img.classList.remove('pop'); void r.img.offsetWidth; r.img.classList.add('pop');
  r.msg.textContent = l.msg || '';
}
function say(id, state, msg) {
  const pool = SAY[state] || [];
  AV.last[id] = { state, msg: msg != null ? msg : pool[Math.floor(Math.random() * pool.length)] };
  paintAvatar(id);
}
function avatarInit() {
  AV = { ok: false, refs: {}, last: {}, cfg: { ...AVATAR_DEFAULT, ...(app.cfg.avatar || {}) } };
  AV.cfg.states = { ...AVATAR_DEFAULT.states, ...((app.cfg.avatar || {}).states || {}) };
  mkAvatarBox('profQuiz', document.querySelector('#v-quiz .card'));
  mkAvatarBox('profEnd', document.querySelector('#v-end .card'));
  mkAvatarBox('profHome', document.querySelector('#v-path .profslot'));
  mkAvatarBox('profLesson', document.querySelector('#v-lesson .card'));
  if (AV.cfg.enabled === false || typeof Image === 'undefined') return;
  const im = new Image();   // tant que l'image n'est pas chargée (ou absente), l'avatar reste caché
  im.onload = () => { AV.nw = im.naturalWidth; AV.nh = im.naturalHeight; AV.ok = true; Object.keys(AV.refs).forEach(paintAvatar); };
  im.onerror = () => { AV.ok = false; };
  im.src = AV.cfg.sheet;
}
const reactAnswer = (good, combo) => say('profQuiz', good ? (combo >= 3 ? 'great' : 'good') : 'bad');

/* ---------- utilitaires d'écran ---------- */
const TAB_VIEWS = ['v-path', 'v-train', 'v-badges', 'v-rewards', 'v-profile'];   // écrans avec barre du haut et barre d'onglets
function updTopbar() {
  const p = me(); if (!p) return;
  $('tbAv').innerHTML = avHtml(p, 'head'); $('tbPts').textContent = p.points; $('tbLvl').textContent = 'Niveau ' + lvl(p);
  $('tbBar').style.width = (p.points % app.cfg.scoring.pointsPerLevel) + '%';
  let st = p.streak; if (p.lastDay && dayDiff(p.lastDay, today()) > 1) st = 0;
  $('tbStreak').textContent = st;
}
function show(id) {
  document.querySelectorAll('.app>div[id^=v-]').forEach(e => e.classList.add('hidden'));
  $(id).classList.remove('hidden');
  const tab = TAB_VIEWS.includes(id);
  $('topbar').classList.toggle('hidden', !tab); $('tabbar').classList.toggle('hidden', !tab);
  document.body.classList.toggle('with-tabs', tab);
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.arg === id));
  $('tbProf').classList.toggle('on', id === 'v-profile');
  if (tab) {
    updTopbar();
    const h = $('topbar').offsetHeight; if (h) document.documentElement.style.setProperty('--tb', h + 'px');   // la bannière se cale sous la barre fixe
  }
  window.scrollTo(0, 0);
}
function toast(msg) { const t = $('toast'); t.textContent = msg; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 2800); }
export { toast };
function updSnd() { document.querySelectorAll('.snd').forEach(b => b.textContent = audio.isOn() ? '🔊' : '🔇'); }
const card = (action, attrs, icon, title, sub, cls) =>
  `<button class="lvcard${cls ? ' ' + cls : ''}" data-action="${action}" ${attrs}><span class="ic">${icon}</span><span><b>${title}</b><small>${sub}</small></span></button>`;

/* ---------- profils ---------- */
function renderPlist() {
  $('nbq').textContent = app.questions.length;
  const l = $('plist');
  l.innerHTML = DB.profiles.length ? '' : '<p class="sub">Aucun profil pour l\'instant. Crée le premier !</p>';
  DB.profiles.forEach(p => {
    l.insertAdjacentHTML('beforeend',
      `<button class="prof" data-action="pickProfile" data-id="${esc(p.id)}"><span class="av">${avHtml(p, 'head')}</span><span>${esc(p.name)}<br><small>Niveau ${lvl(p)} · ${p.points} pts</small></span></button>`);
  });
}
function goProfiles() {
  DB.current = null; save();
  renderPlist(); updSnd(); show('v-profiles');
}
function showNew() { $('newName').value = ''; newRandom(); show('v-new'); }
function newRandom() { NEWAV = randomAvatarId(1, false); $('newAv').innerHTML = avImg(NEWAV, 'full', '🙂'); }
function createProfile() {
  const n = $('newName').value.trim();
  if (!n) return toast('Écris un prénom');
  audio.unlock();
  const p = store.newProfile(n, '🙂', app.cfg.defaultRewards);
  p.avatarId = NEWAV || defaultAvatarId(n) || ''; save();
  audio.snd('ok'); NEWFLOW = true; openAvatar('new');
}

/* ---------- onglet PARCOURS ---------- */
const XS = [0, 46, 70, 46, 0, -46, -70, -46];     // décalage horizontal des boutons (effet de chemin sinueux)
function nodeHtml(kind, state, k, attrs, icon, label, stars, bubbleTxt) {
  const bubble = state === 'cur' ? `<div class="bubble">${bubbleTxt || 'COMMENCER'}</div>` : '';
  const st = stars != null ? `<div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>` : '';
  return `<div class="node-row${state === 'cur' ? ' curRow' : ''}"><div class="node-wrap" style="transform:translateX(${XS[k % XS.length]}px)">${bubble}` +
    `<button class="node ${kind === 'read' ? 'read ' : ''}${state}" data-action="openNode" data-kind="${kind}" data-state="${state}" ${attrs} aria-label="${esc(label)}">${icon}</button>` +
    `<div class="ncap">${esc(label)}</div>${st}</div></div>`;
}
function renderPath() {
  const p = me(), deckId = curDeckId(), d = deckOf(deckId), units = buildUnits(p, deckId), title = d.subject ? d.name + ' · ' + themeName(d) : d.name;
  let k = 0, html = '';
  units.forEach((u, n) => {
    html += `<div class="unit-sep" data-unit="UNITÉ ${n + 1} · ${esc(title)}" data-name="${esc(u.cat.name)}"><span>${u.cat.icon} ${esc(u.cat.name)}</span></div>`;
    if (u.read) html += nodeHtml('read', u.read.state, k++, `data-cat="${u.cat.id}"`, u.read.state === 'done' ? '✓' : u.read.state === 'lock' ? '🔒' : '📖', 'Leçon', null, 'LEÇON');
    u.lessons.forEach(l => {
      const icon = l.state === 'done' ? '✓' : l.state === 'lock' ? '🔒' : '⭐';
      html += nodeHtml('lesson', l.state, k++, `data-cat="${u.cat.id}" data-i="${l.i}"`, icon, u.lessons.length > 1 ? 'Quiz ' + (l.i + 1) : 'Quiz', l.state === 'done' ? l.stars : null);
    });
    html += nodeHtml('review', u.review, k++, `data-cat="${u.cat.id}"`, u.review === 'lock' ? '🔒' : '🏋️', 'Révision');
    html += nodeHtml('chest', u.chest, k++, `data-cat="${u.cat.id}"`, u.chest === 'lock' ? '🔒' : u.chest === 'opened' ? '✅' : '🎁', 'Coffre');
  });
  $('pathBox').innerHTML = html || '<p class="sub">Pas encore de leçon dans ce cours.</p>';
  const first = units[0];
  $('banUnit').textContent = 'UNITÉ 1 · ' + title; $('banName').textContent = first ? first.cat.name : d.name;
}
function updBanner() {
  const v = $('v-path'); if (!v || v.classList.contains('hidden')) return;
  const seps = Array.from(document.querySelectorAll('.unit-sep')); if (!seps.length) return;
  let a = seps[0];
  seps.forEach(s => { if (s.getBoundingClientRect().top <= window.innerHeight * 0.5) a = s; });
  $('banUnit').textContent = a.dataset.unit; $('banName').textContent = a.dataset.name;
}
function goPath() {
  const p = me(); if (!p) return goProfiles();
  ctx.deck = curDeckId(); ctx.from = 'path';
  renderPath(); show('v-path');
  const fresh = p.totalCorrect === 0 && !Object.keys(p.path || {}).length;
  if (fresh) say('profHome', 'good', 'Bienvenue ! Commence par la première leçon.');
  else if (p.lastDay === today()) say('profHome', 'good', 'Beau travail aujourd\'hui, ' + p.name + ' !');
  else say('profHome', 'think', 'Prêt pour une leçon, ' + p.name + ' ?');
  setTimeout(() => { const cur = document.querySelector('.node.cur'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'center' }); updBanner(); }, 60);
}
function openNode(el) {
  const kind = el.dataset.kind, state = el.dataset.state, cat = el.dataset.cat, deckId = curDeckId();
  if (state === 'lock') return toast(kind === 'read' || kind === 'lesson' ? 'Termine d\'abord l\'étape précédente 🔒' : 'Termine tous les quiz de l\'unité 🔒');
  audio.unlock();
  if (kind === 'read') {
    openLesson(deckId, cat);
  } else if (kind === 'lesson') {
    const i = +el.dataset.i, qs = lessonsOf(deckId, cat)[i]; if (!qs) return;
    startPool(deckId, qs, qs.length, cat, { origin: 'path', lesson: { cat, i } });
  } else if (kind === 'review') {
    startPool(deckId, catQs(deckId, cat), PC().reviewSize, cat, { origin: 'path' });
  } else if (kind === 'chest') {
    if (state === 'opened') return toast('Coffre déjà ouvert ✅');
    const p = me(), rec = pathRec(p, deckId), b = PC().chestBonus;
    rec.c[cat] = 1; p.points += b; save(); audio.snd('badge');
    toast('🎁 Coffre ouvert : +' + b + ' points !'); renderPath(); updTopbar();
  }
}

/* ---------- leçon (lecture) ---------- */
function openLesson(deckId, cat) {
  const doc = lessonDoc(deckId, cat); if (!doc || !doc.slides.length) return;
  LS = { deck: deckId, cat, doc, i: 0 };
  show('v-lesson'); renderSlide();
}
function renderSlide() {
  const { doc, i } = LS, s = doc.slides[i], n = doc.slides.length, last = i === n - 1;
  $('lsFill').style.width = ((i + 1) / n * 100) + '%'; $('lsCount').textContent = (i + 1) + ' / ' + n;
  $('lsIcon').textContent = s.icon || '📖'; $('lsUnit').textContent = 'Leçon · ' + doc.title; $('lsH').textContent = s.h;
  $('lsBody').innerHTML = (s.p || []).map(t => '<li>' + md(t) + '</li>').join('');
  const k = $('lsKey'); if (s.key) { k.innerHTML = '💡 ' + md(s.key); k.classList.remove('hidden'); } else k.classList.add('hidden');
  $('lsPrev').style.visibility = i ? 'visible' : 'hidden';
  $('lsNext').textContent = last ? '✅ J\'ai compris' : 'Suivant ➡';
  say('profLesson', last ? 'good' : 'think', last ? 'Tu as tout lu ! Place au quiz ?' : (i === 0 ? 'Lis bien, un quiz t\'attend ensuite.' : 'Retiens bien ça !'));
  window.scrollTo(0, 0);
}
function lessonNext() {
  if (LS.i < LS.doc.slides.length - 1) { LS.i++; return renderSlide(); }
  const p = me(), rec = pathRec(p, LS.deck), first = !rec.r[LS.cat];
  rec.r[LS.cat] = 1;
  if (first) { const b = PC().lessonPoints; p.points += b; audio.snd('badge'); toast('📖 Leçon terminée : +' + b + ' points !'); } else audio.snd('ok');
  save(); LS = null; goPath();
}
function lessonPrev() { if (LS && LS.i > 0) { LS.i--; renderSlide(); } }
function closeLesson() { LS = null; goPath(); }

/* ---------- choix du cours, des matières et des thèmes ---------- */
function showCourses(from) {
  ctx.from = from || 'path';
  const p = me(), cur = curDeckId();
  $('coTitle').textContent = '📚 Choisis ton cours';
  $('coBack').dataset.action = 'leaveCourses'; delete $('coBack').dataset.arg;
  $('coList').innerHTML = app.cfg.sections.map(s =>
    `<h2 class="mt">${s.icon} ${esc(s.name)}</h2>` + s.levels.map(lid => {
      const lv = levelOf(lid);
      const decks = decksOfLevel(lid).filter(d => !d.subject).map(d => card('pickCourse', `data-arg="${d.id}"`, d.icon, esc(d.name),
        esc(lv.name) + ' · ' + esc(d.desc || '') + '<br>' + progressTxt(p, deckQs(d.id)), d.id === cur ? 'sel' : '')).join('');
      const subs = (app.cfg.subjects || []).filter(sj => sj.level === lid).map(sj => {
        const ds = app.cfg.decks.filter(d => d.subject === sj.id), qs = ds.flatMap(d => deckQs(d.id));
        return card('openSubject', `data-arg="${sj.id}"`, sj.icon, esc(sj.name),
          esc(lv.name) + ' · ' + ds.length + ' thème' + (ds.length > 1 ? 's' : '') + ' au choix<br>' + progressTxt(p, qs), ds.some(d => d.id === cur) ? 'sel' : '');
      }).join('');
      return subs + decks;
    }).join('')).join('');
  show('v-courses');
}
function showThemes(subjectId) {
  const p = me(), sj = subjectOf(subjectId), cur = curDeckId();
  if (!sj) return showCourses(ctx.from);
  $('coTitle').textContent = sj.icon + ' ' + sj.name + ' : choisis un thème';
  $('coBack').dataset.action = 'showCourses'; $('coBack').dataset.arg = ctx.from;
  $('coList').innerHTML = app.cfg.decks.filter(d => d.subject === subjectId).map(d =>
    card('pickCourse', `data-arg="${d.id}"`, d.icon, esc(themeName(d)), esc(d.desc || '') + '<br>' + progressTxt(p, deckQs(d.id)), d.id === cur ? 'sel' : '')).join('')
    || '<p class="sub">Aucun thème pour l\'instant.</p>';
  show('v-courses');
}
function pickCourse(id) { const p = me(); p.course = id; save(); ctx.deck = id; ctx.from === 'train' ? goTrain() : goPath(); }
const leaveCourses = () => ctx.from === 'train' ? goTrain() : goPath();

/* ---------- onglet S'ENTRAÎNER ---------- */
function goTrain() {
  const p = me(), id = curDeckId(), d = deckOf(id); ctx.deck = id; ctx.from = 'train';
  const qs = deckQs(id), dn = done(p, qs);
  $('trCourse').textContent = d.icon + ' ' + themeName(d) + ' ▾';
  $('trBar').style.width = (qs.length ? Math.round(dn / qs.length * 100) : 0) + '%';
  $('trProg').textContent = progressTxt(p, qs);
  $('trDash').innerHTML = d.dashboard ? `<button class="p full" data-action="showDash" data-arg="${d.id}">📊 Tableau de bord</button>` : '';
  $('trSessions').innerHTML = app.cfg.sessions.map(s =>
    `<button class="${s.primary ? 'p' : 's'} full" data-action="startQuiz" data-deck="${d.id}" data-n="${s.n}">${esc(s.label)}</button>`).join('');
  $('trCats').innerHTML = (d.categories || []).map(c => {
    const cq = catQs(id, c.id), cd = done(p, cq);
    return `<div class="catcard"><b>${c.icon} ${esc(c.name)}</b><div class="prog"><div style="width:${cq.length ? Math.round(cd / cq.length * 100) : 0}%"></div></div><small class="sub flat">${cd} / ${cq.length} questions réussies</small>` +
      `<div class="row"><button class="p" data-action="startQuiz" data-deck="${d.id}" data-cat="${c.id}" data-n="${app.cfg.categorySize}">▶ Jouer</button></div></div>`;
  }).join('') || '<p class="sub">Pas de catégories pour ce cours.</p>';
  show('v-train');
}

/* ---------- tableau de bord ---------- */
function showDash(deckId) {
  const p = me(), dash = app.dashboards[deckId]; ctx.deck = deckId;
  $('dTitle').textContent = '📊 ' + (dash.title || 'Tableau de bord');
  const all = dash.groups.flatMap(g => groupLevels(p, deckId, g));
  $('dSub').textContent = all.filter(x => x.level === 4).length + ' / ' + all.length + ' éléments maîtrisés';
  $('dLegend').innerHTML = MASTERY.map(m => `<span><i class="mst${m.k}"></i>${m.label}</span>`).join('');
  $('dGroups').innerHTML = dash.groups.map(g => {
    const items = groupLevels(p, deckId, g);
    return `<div class="dgroup"><h2>${esc(g.title)} <small>${items.filter(x => x.level === 4).length} / ${items.length} maîtrisés</small></h2><div class="cells">` +
      items.map(it => `<button class="cell mst${it.level}" data-action="practiceSkill" data-deck="${deckId}" data-skill="${esc(it.g)}"><span class="g">${esc(it.g)}</span><span class="l">${esc(it.l || '')}</span></button>`).join('') + '</div></div>';
  }).join('');
  show('v-dash');
}

/* ---------- quiz ---------- */
function startPool(deckId, pool, n, cat, meta) {
  meta = meta || {};
  audio.unlock(); audio.snd('click');
  const qs = pick(pool, me().st, n);
  S = { deck: deckId, cat: cat || null, req: n, qs, n: qs.length, pos: 0, score: 0, pts: 0, combo: 0, best: 0, answered: false, origin: meta.origin || 'train', lesson: meta.lesson || null };
  show('v-quiz'); render();
}
function startQuiz(deckId, n, catId) {
  startPool(deckId, catId ? catQs(deckId, catId) : noTrace(deckQs(deckId)), n, catId, { origin: 'train' });
}
function startWeak() {
  const p = me(), deckId = ctx.deck, dash = app.dashboards[deckId];
  const st = skillStats(p, deckId), weak = new Set();
  dash.groups.forEach(g => g.items.forEach(it => { if (masteryLevel(st[it.g]) < 3) weak.add(it.g); }));
  const pool = noTrace(deckQs(deckId)).filter(q => skillsOf(q).some(s => weak.has(s)));
  if (pool.length < 3) return toast('Bravo, tout est déjà bien maîtrisé ! 🎉');
  startPool(deckId, pool, 10, null, { origin: 'dash' });
}
function practiceSkill(deckId, skill) {
  const pool = deckQs(deckId).filter(q => skillsOf(q).includes(skill));
  if (!pool.length) return toast('Pas encore de question sur cet élément');
  startPool(deckId, pool, Math.min(10, pool.length), null, { origin: 'dash' });
}
function leaveQuiz() {
  const o = S ? S.origin : 'train'; S = null;
  if (o === 'path') goPath(); else if (o === 'dash') showDash(ctx.deck); else goTrain();
}
function quitQuiz() { if (confirm('Quitter ? La partie ne sera pas comptée.')) leaveQuiz(); }
const curQ = () => S.qs[S.pos];
const typeLabel = t => t === 'm' ? 'Choix multiple' : t === 'w' ? 'À tracer' : 'À écrire';

function render() {
  S.answered = false;
  const q = curQ(), dk = deckOf(q.deck), cat = (dk.categories || []).find(c => c.id === S.cat);
  $('question').textContent = q.q;
  $('fill').style.width = (S.pos / S.n * 100) + '%';
  $('count').textContent = (S.pos + 1) + ' / ' + S.n;
  $('qPts').textContent = '⭐ ' + S.pts + '  ';
  $('qTag').textContent = dk.icon + ' ' + dk.name + (cat ? ' · ' + cat.name : '') + ' · ' + typeLabel(q.t);
  $('combo').textContent = S.combo >= 2 ? '🔥 Combo x' + S.combo : (q.t === 'm' ? 'Choisis la bonne réponse' : q.t === 'w' ? 'Trace avec ton doigt' : (dk.typedHint || 'Écris ta réponse'));
  say('profQuiz', 'think');
  const g = $('glyph');
  if (q.big && q.t !== 'w') { g.textContent = q.big; g.classList.remove('hidden'); } else g.classList.add('hidden');
  $('fb').style.display = 'none'; $('next').classList.add('hidden');
  const mc = $('mcq'); mc.innerHTML = '';
  if (q.t === 'm') {
    $('txt').classList.add('hidden'); $('check').classList.add('hidden'); $('skip').classList.add('hidden');
    shuffle(q.c.map((c, i) => ({ c, ok: i === 0 }))).forEach(o => {
      const b = document.createElement('button');
      b.className = 'choice' + (q.kh ? ' kh' : ''); b.textContent = o.c;
      b.dataset.ok = o.ok ? '1' : '0'; b.dataset.action = 'choose';
      mc.appendChild(b);
    });
  } else if (q.t === 'w') {
    renderTrace(q);
  } else {
    $('txt').classList.remove('hidden');
    const i = $('answer'); i.value = ''; i.disabled = false; i.className = 'answer';
    $('check').classList.remove('hidden'); $('skip').classList.remove('hidden');
    setTimeout(() => i.focus(), 50);
  }
}
function stat(q, ok) { const s = me().st[q.id] || (me().st[q.id] = { ok: 0, ko: 0 }); ok ? s.ok++ : s.ko++; }
function award(q, good, kind) {
  let msg = '';
  if (good) {
    S.score++; S.combo++; S.best = Math.max(S.best, S.combo);
    const g = gain(app.cfg.scoring, q, S.combo); S.pts += g.total;
    msg = '✅ Bravo ! +' + g.total + ' points' + (g.bonus ? ' (combo 🔥)' : '');
    audio.snd(g.bonus ? 'combo' : 'ok');
  } else { S.combo = 0; audio.snd(kind === 'accent' ? 'warn' : 'ko'); }
  $('qPts').textContent = '⭐ ' + S.pts + '  ';
  return msg;
}
function showFb(cls, html) {
  const f = $('fb'); f.className = 'fb ' + cls; f.style.display = 'block'; f.innerHTML = html;
  $('check').classList.add('hidden'); $('skip').classList.add('hidden'); $('next').classList.remove('hidden'); $('next').focus();
}
function choose(b) {
  if (S.answered) return; S.answered = true;
  const q = curQ(), good = b.dataset.ok === '1';
  document.querySelectorAll('.choice').forEach(x => { x.disabled = true; if (x.dataset.ok === '1') x.classList.add('ok'); });
  if (!good) b.classList.add('ko');
  stat(q, good); const m = award(q, good); reactAnswer(good, S.combo);
  showFb(good ? 'good' : 'bad', (good ? m : '❌ Pas tout à fait. Bonne réponse : <strong class="' + (q.kh ? 'kh' : '') + '">' + esc(q.c[0]) + '</strong>') + '<div class="why">' + esc(q.why) + '</div>');
}
function check() {
  if (S.answered) return;
  const q = curQ(), i = $('answer');
  if (!i.value.trim()) return i.focus();
  const r = judge(i.value, q.a); S.answered = true; i.disabled = true;
  const good = r === 'ok'; i.className = 'answer ' + (good ? 'correct' : 'wrong');
  stat(q, good); const m = award(q, good, r);
  if (r === 'accent') say('profQuiz', 'sad', 'Presque ! Surveille les accents.'); else reactAnswer(good, S.combo);
  const why = '<div class="why">' + esc(q.why) + '</div>';
  if (good) showFb('good', m + why);
  else if (r === 'accent') showFb('warn', '⚠️ Presque ! Attention aux accents : écris <strong>' + esc(q.show) + '</strong>' + why);
  else showFb('bad', '❌ Pas tout à fait. Réponse attendue : <strong>' + esc(q.show) + '</strong>' + why);
}
function skip() {
  if (S.answered) return; S.answered = true;
  const q = curQ(); S.combo = 0; stat(q, false); say('profQuiz', 'sad');
  $('answer').disabled = true; $('answer').className = 'answer wrong'; audio.snd('ko');
  showFb('bad', '⏭️ Question passée. Réponse attendue : <strong>' + esc(q.show || q.c[0]) + '</strong><div class="why">' + esc(q.why) + '</div>');
}
function next() { audio.snd('click'); S.pos++; S.pos >= S.n ? finish() : render(); }

/* ---------- exercice de tracé (type « w ») ---------- */
const KH_FONT = '"Khmer Sangam MN","Noto Sans Khmer","Leelawadee UI","Khmer UI",serif';
let T = null;
function renderTrace(q) {
  $('txt').classList.add('hidden'); $('check').classList.add('hidden'); $('skip').classList.add('hidden');
  const wrap = document.createElement('div'); wrap.className = 'trace';
  wrap.innerHTML = '<canvas id="tc" width="320" height="320"></canvas>' +
    '<div class="row center"><button class="s" data-action="traceClear">🧽 Effacer</button><button class="s" data-action="traceGuide">👁 Modèle</button></div>' +
    '<p class="sub small center">Trace avec ton doigt, puis dis honnêtement si c\'est réussi.</p>' +
    '<div class="row" id="traceBtns"><button class="p grow" data-action="traceOk">✅ Je l\'ai réussi</button><button class="s grow" data-action="traceKo">🔁 À revoir</button></div>';
  $('mcq').appendChild(wrap);
  const cv = $('tc');
  T = { q, guide: true, strokes: [], cur: null, cv, c: cv.getContext('2d') };
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
  cv.addEventListener('pointerdown', e => { if (S.answered) return; e.preventDefault(); if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId); T.cur = [pt(e)]; T.strokes.push(T.cur); paintTrace(); });
  cv.addEventListener('pointermove', e => { if (!T.cur) return; e.preventDefault(); T.cur.push(pt(e)); paintTrace(); });
  const end = () => { T.cur = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  paintTrace();
}
function paintTrace() {
  const { c, q, strokes, guide } = T, W = 320;
  c.clearRect(0, 0, W, W); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, W);
  c.strokeStyle = '#e3eaee'; c.lineWidth = 1; c.beginPath();
  c.moveTo(W / 2, 8); c.lineTo(W / 2, W - 8); c.moveTo(8, W / 2); c.lineTo(W - 8, W / 2); c.stroke();
  if (guide) {
    c.font = (q.big.length > 1 ? 150 : 220) + 'px ' + KH_FONT; c.fillStyle = 'rgba(0,0,0,0.13)';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.big, W / 2, W / 2 + 10);
  }
  c.strokeStyle = '#1f7a8c'; c.fillStyle = '#1f7a8c'; c.lineWidth = 10; c.lineCap = 'round'; c.lineJoin = 'round';
  strokes.forEach(s => {
    if (s.length === 1) { c.beginPath(); c.arc(s[0].x, s[0].y, 5, 0, 7); c.fill(); return; }
    c.beginPath(); s.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke();
  });
}
function traceDone(ok) {
  if (S.answered) return;
  if (ok && !T.strokes.length) return toast('Trace d\'abord le caractère ✍️');
  S.answered = true; const q = curQ();
  stat(q, ok); const m = award(q, ok);
  if (ok) reactAnswer(true, S.combo); else say('profQuiz', 'sad');
  T.guide = true; paintTrace(); $('traceBtns').classList.add('hidden');
  showFb(ok ? 'good' : 'bad', (ok ? m : '🔁 On le refera plus tard. Modèle : <strong class="kh">' + esc(q.big) + '</strong>') + '<div class="why">' + esc(q.why) + '</div>');
}

function finish() {
  const p = me(), t = today(), sc = app.cfg.scoring, lvBefore = lvl(p);
  let bonus = 0;
  if (S.score === S.n) { bonus = sc.perfectPerQuestion * S.n; p.perfect++; }
  const total = S.pts + bonus;
  p.points += total; p.sessions++; p.totalCorrect += S.score; p.bestCombo = Math.max(p.bestCombo, S.best);
  const marathon = app.cfg.sessions.find(s => s.marathon);
  if (marathon && S.req >= marathon.n) p.marathons++;
  if (p.lastDay !== t) { p.streak = (p.lastDay && dayDiff(p.lastDay, t) === 1) ? p.streak + 1 : 1; p.lastDay = t; }
  p.bestStreak = Math.max(p.bestStreak, p.streak);
  p.history.push({ date: t, score: S.score, total: S.n, pts: total, deck: S.deck, cat: S.cat });
  const r = S.score / S.n;
  let lessonMsg = '';
  if (S.lesson) {                                   // validation d'un quiz du parcours
    const cfg = PC(), rec = pathRec(p, S.deck), key = S.lesson.cat + ':' + S.lesson.i;
    const was = unitComplete(p, S.deck, S.lesson.cat);
    const stars = r >= 1 ? 3 : r >= .8 ? 2 : r >= cfg.passScore ? 1 : 0, old = (rec.l[key] || {}).stars || 0;
    rec.l[key] = { stars: Math.max(stars, old), best: Math.max(S.score, (rec.l[key] || {}).best || 0) };
    lessonMsg = stars ? '<p>Quiz validé : ' + '⭐'.repeat(stars) + '</p>' : '<p>Il faut au moins ' + Math.round(cfg.passScore * 100) + ' % pour valider le quiz. Réessaie !</p>';
    if (!was && unitComplete(p, S.deck, S.lesson.cat)) lessonMsg += '<p>🎉 Unité terminée ! Un coffre t\'attend dans le parcours.</p>';
  }
  if (lvl(p) > lvBefore) {
    const nw = avatarList().filter(a => (a.lvl || 1) === lvl(p));
    lessonMsg += '<p>🆙 Niveau ' + lvl(p) + ' !' + (nw.length ? ' Nouveau personnage débloqué : <b>' + nw.map(a => esc(a.name)).join(', ') + '</b> 🎉' : '') + '</p>';
  }
  const gained = checkNew(p); save();
  $('eEmoji').textContent = r === 1 ? '🏆' : r >= .7 ? '👏' : r >= .5 ? '💪' : '📚';
  $('eTitle').textContent = r === 1 ? 'Sans faute !' : r >= .7 ? 'Bien joué !' : r >= .5 ? 'Pas mal !' : 'Continue, tu progresses !';
  $('eScore').textContent = 'Score : ' + S.score + ' / ' + S.n;
  $('ePts').innerHTML = '⭐ +' + total + ' points' + (bonus ? ' (dont +' + bonus + ' bonus sans faute)' : '') + '<br>🔥 Série : ' + p.streak + ' jour' + (p.streak > 1 ? 's' : '');
  $('eNew').innerHTML = lessonMsg + gained.map(b => '<p>🎉 Nouveau badge : <b>' + b.icon + ' ' + esc(b.name) + '</b></p>').join('');
  if (gained.length) say('profEnd', 'wow', 'Un nouveau badge !');
  else say('profEnd', r === 1 ? 'great' : r >= .7 ? 'good' : r >= .5 ? 'wow' : 'sad', r === 1 ? 'Sans faute, bravo !' : r >= .7 ? 'Très bien joué !' : r >= .5 ? 'Pas mal, on continue !' : 'On recommence, tu vas y arriver !');
  show('v-end'); audio.snd('win'); if (gained.length) setTimeout(() => audio.snd('badge'), 900);
}

/* ---------- badges, profil, récompenses ---------- */
function showBadges() {
  const p = me();
  $('bSub').textContent = p.badges.length + ' / ' + app.badges.length + ' débloqués';
  $('bList').innerHTML = app.badges.map(b => `<div class="badge${p.badges.includes(b.id) ? ' on' : ''}"><div class="ic">${b.icon}</div><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div>`).join('');
  show('v-badges');
}
function showProfile() {
  const p = me();
  $('pfAv').innerHTML = avHtml(p, 'full'); $('pfName').textContent = p.name; $('pfLvl').textContent = 'Niveau ' + lvl(p) + ' · ' + p.points + ' points';
  $('pfBar').style.width = (p.points % app.cfg.scoring.pointsPerLevel) + '%';
  const cell = (v, l) => `<div class="stat"><b>${v}</b><small>${l}</small></div>`;
  $('pfStats').innerHTML = cell(p.sessions, 'parties') + cell(p.totalCorrect, 'bonnes réponses') + cell(p.bestCombo, 'meilleur combo') +
    cell(p.bestStreak, 'record de jours') + cell(p.perfect, 'sans faute') + cell(p.badges.length + '/' + app.badges.length, 'badges');
  const h = $('pfHist'); h.innerHTML = p.history.length ? '' : '<p class="sub">Pas encore de partie.</p>';
  p.history.slice(-8).reverse().forEach(x => {
    const dk = deckOf(x.deck || 'hist');
    h.insertAdjacentHTML('beforeend', `<div class="rw"><span>${x.date} · ${dk ? dk.icon + ' ' + esc(dk.name) : ''} · ${x.score}/${x.total}</span><b>+${x.pts} pts</b></div>`);
  });
  show('v-profile');
}
function showRewards() {
  const p = me(), bal = p.points - p.spent;
  $('rBal').textContent = 'Ton solde : ' + bal + ' points (tes points totaux et ton niveau ne baissent pas).';
  p.rewards.sort((a, b) => a.cost - b.cost);
  $('rList').innerHTML = p.rewards.map(r => `<div class="rw"><span>🎁 ${esc(r.name)}<br><small>${r.cost} points</small></span><div class="row"><button class="p" data-action="claim" data-id="${esc(r.id)}" ${bal < r.cost ? 'disabled' : ''}>Échanger</button><button class="s" data-action="delReward" data-id="${esc(r.id)}">🗑</button></div></div>`).join('');
  $('rHist').innerHTML = p.claimed.length ? p.claimed.slice().reverse().map(c => c.date + ' · ' + esc(c.name) + ' (−' + c.cost + ')').join('<br>') : 'Aucun échange pour l\'instant.';
  show('v-rewards');
}
function claim(id) {
  const p = me(), r = p.rewards.find(x => x.id === id);
  if (!r || p.points - p.spent < r.cost) return;
  if (!confirm('Échanger ' + r.cost + ' points contre « ' + r.name + ' » ?')) return;
  p.spent += r.cost; p.claimed.push({ name: r.name, cost: r.cost, date: today() }); save();
  audio.snd('coin'); toast('🎉 Récompense obtenue : ' + r.name); showRewards();
}
function addReward() {
  const p = me(), n = $('rName').value.trim(), c = parseInt($('rCost').value, 10);
  if (!n || !c || c < 10) return toast('Nom et coût (≥ 10) requis');
  p.rewards.push({ id: 'r' + Date.now(), name: n, cost: c });
  $('rName').value = ''; $('rCost').value = ''; save(); showRewards();
}

/* ---------- sauvegarde ---------- */
async function exportFile() {
  const txt = store.payload(), name = 'revisions-anatole-profils-' + today() + '.json';
  try {
    const f = new File([txt], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Sauvegarde ' + app.cfg.name }); return toast('Sauvegarde partagée ✅'); }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  toast('Fichier de sauvegarde créé ✅');
}
async function exportCopy() {
  const txt = store.payload();
  try { await navigator.clipboard.writeText(txt); toast('Code copié ✅ (colle-le dans une note)'); }
  catch (e) { $('impBox').classList.remove('hidden'); $('impText').value = txt; toast('Copie manuelle : sélectionne le texte ci-dessous'); }
}
function importText(t) {
  const r = store.parseImport(t);
  if (r.error) return toast(r.error + ' ❌');
  if (!confirm('Importer ' + r.profiles.length + ' profil(s) ?')) return;
  const m = store.mergeProfiles(r.profiles);
  toast('Import terminé : ' + m.add + ' ajouté(s), ' + m.upd + ' mis à jour ✅');
  $('impText').value = ''; $('impBox').classList.add('hidden'); goProfiles();
}

/* ---------- actions (data-action) ---------- */
const TAB_FN = { 'v-path': () => goPath(), 'v-train': () => goTrain(), 'v-badges': () => showBadges(), 'v-rewards': () => showRewards(), 'v-profile': () => showProfile() };
const actions = {
  toggleSound: () => { audio.toggle(); updSnd(); },
  goProfiles, goTrain, goPath, showBadges, showRewards, quitQuiz, leaveQuiz, createProfile, addReward, exportFile, exportCopy, startWeak, leaveCourses, closeLesson, showNew, newRandom, avDone, avCancel, avRandom,
  goTab: el => { audio.snd('click'); TAB_FN[el.dataset.arg](); },
  avEdit: () => { NEWFLOW = false; openAvatar('profile'); },
  avPick: el => { avPick(el.dataset.arg); audio.snd('click'); },
  pickProfile: el => { audio.unlock(); audio.snd('click'); DB.current = el.dataset.id; save(); goPath(); },
  showCourses: el => { audio.snd('click'); showCourses(el.dataset.arg); },
  openSubject: el => { audio.snd('click'); showThemes(el.dataset.arg); },
  pickCourse: el => { audio.snd('click'); pickCourse(el.dataset.arg); },
  openNode: el => openNode(el),
  showDash: el => { audio.snd('click'); showDash(el.dataset.arg); },
  practiceSkill: el => practiceSkill(el.dataset.deck, el.dataset.skill),
  startQuiz: el => startQuiz(el.dataset.deck, +el.dataset.n, el.dataset.cat || null),
  choose: el => choose(el),
  traceClear: () => { if (T && !S.answered) { T.strokes = []; paintTrace(); } },
  traceGuide: () => { if (T && !S.answered) { T.guide = !T.guide; paintTrace(); } },
  traceOk: () => traceDone(true),
  traceKo: () => traceDone(false),
  claim: el => claim(el.dataset.id),
  delReward: el => { const p = me(); p.rewards = p.rewards.filter(z => z.id !== el.dataset.id); save(); showRewards(); },
  pickFile: () => $('impFile').click(),
  toggleImpBox: () => $('impBox').classList.toggle('hidden'),
  importPasted: () => importText($('impText').value),
  resetProfile: () => { if (confirm('Remettre ce profil à zéro (points, badges, historique, parcours) ?')) { const p = me(), av = p.avatarId; store.resetProfile(p); p.path = {}; p.course = null; if (av) p.avatarId = av; save(); goPath(); } },
  deleteProfile: () => { if (confirm('Supprimer définitivement ce profil ?')) { store.deleteProfile(DB.current); goProfiles(); } }
};

export function init() {
  const st = document.createElement('style');   // styles des personnages, du tracé et de l'avatar « professeur »
  st.textContent = AVATARS_CSS + '.trace canvas{display:block;width:100%;max-width:320px;aspect-ratio:1/1;margin:8px auto;border:2px dashed #cfd8dc;border-radius:16px;background:#fff;touch-action:none}.trace .row.center{justify-content:center}.center{text-align:center}' +
    '.prof-box{display:flex;align-items:center;gap:12px;margin-bottom:12px}.prof-box.hidden{display:none}' +
    '.prof-img{flex:none;border-radius:16px;border:2px solid #e5e5e5;background-color:#fff;background-repeat:no-repeat;overflow:hidden}' +
    '.prof-img.pop{animation:profpop .35s ease-out}@keyframes profpop{0%{transform:scale(.85)}60%{transform:scale(1.1)}100%{transform:scale(1)}}' +
    '.prof-msg{position:relative;background:#f3f6f9;border-radius:14px;padding:10px 14px;font-weight:700;font-size:15px;color:#444}' +
    '.prof-msg:empty{display:none}.prof-msg:before{content:"";position:absolute;left:-7px;top:50%;margin-top:-7px;border:7px solid transparent;border-left:0;border-right-color:#f3f6f9}';
  (document.head || document.body).appendChild(st);
  avatarInit();
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (el && actions[el.dataset.action] && !(el.disabled)) actions[el.dataset.action](el);
  });
  window.addEventListener('scroll', updBanner, { passive: true });
  $('check').onclick = check; $('skip').onclick = skip; $('next').onclick = next;
  $('lsNext').onclick = lessonNext; $('lsPrev').onclick = lessonPrev;
  $('answer').addEventListener('keydown', e => { if (e.key === 'Enter') S.answered ? next() : check(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && S && S.answered && !$('v-quiz').classList.contains('hidden') && document.activeElement !== $('answer')) next();
  });
  $('impFile').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => importText(r.result); r.readAsText(f); e.target.value = '';
  });
  $('foot').textContent = app.cfg.name + ' · v' + app.cfg.version;
  updSnd();
  loadAvatars().then(repaintAvatars);          // les images des personnages se préparent en arrière-plan
  if (DB.current && me()) goPath(); else goProfiles();
}
