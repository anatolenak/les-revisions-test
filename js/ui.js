// Interface : affichage des écrans et gestion des actions (délégation d'événements via data-action).
import { app, deckQs } from './config.js';
import * as store from './store.js';
import { DB, me, save, today, dayDiff } from './store.js';
import { judge, pick, shuffle, gain } from './engine.js';
import { checkNew, distinct } from './badges.js';
import * as audio from './audio.js';

const $ = id => document.getElementById(id);
const esc = s => { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
const lvl = p => store.level(p, app.cfg.scoring.pointsPerLevel);
let S = null, curLevel = null, selAv = null;

/* ---------- utilitaires d'écran ---------- */
function show(id) {
  document.querySelectorAll('.app>div[id^=v-]').forEach(e => e.classList.add('hidden'));
  $(id).classList.remove('hidden');
  window.scrollTo(0, 0);
}
function toast(msg) { const t = $('toast'); t.textContent = msg; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 2800); }
export { toast };
function updSnd() { document.querySelectorAll('.snd').forEach(b => b.textContent = audio.isOn() ? '🔊' : '🔇'); }

/* ---------- profils ---------- */
function goProfiles() {
  DB.current = null; save();
  $('nbq').textContent = app.questions.length;
  const l = $('plist');
  l.innerHTML = DB.profiles.length ? '' : '<p class="sub">Aucun profil pour l\'instant. Crée le premier !</p>';
  DB.profiles.forEach(p => {
    l.insertAdjacentHTML('beforeend',
      `<button class="prof" data-action="pickProfile" data-id="${esc(p.id)}"><span class="av">${p.avatar}</span><span>${esc(p.name)}<br><small>Niveau ${lvl(p)} · ${p.points} pts</small></span></button>`);
  });
  updSnd(); show('v-profiles');
}
function renderAvs() {
  $('avs').innerHTML = app.cfg.avatars.map(e => `<span class="${e === selAv ? 'sel' : ''}" data-action="pickAvatar" data-arg="${e}">${e}</span>`).join('');
}
function createProfile() {
  const n = $('newName').value.trim();
  if (!n) return toast('Écris un prénom');
  audio.unlock();
  store.newProfile(n, selAv, app.cfg.defaultRewards);
  audio.snd('ok'); goHome();
}

/* ---------- menu principal & niveaux ---------- */
function goHome() {
  const p = me(); if (!p) return goProfiles();
  curLevel = null;
  $('hAv').textContent = p.avatar; $('hName').textContent = p.name; $('hLvl').textContent = 'Niveau ' + lvl(p);
  $('hBar').style.width = (p.points % app.cfg.scoring.pointsPerLevel) + '%';
  $('hPts').textContent = p.points; $('hBal').textContent = p.points - p.spent;
  let st = p.streak; if (p.lastDay && dayDiff(p.lastDay, today()) > 1) st = 0;
  $('hStreak').textContent = st;
  $('hDay').textContent = p.lastDay === today() ? '✅ Tu as déjà joué aujourd\'hui, bravo !' : 'Joue aujourd\'hui pour garder ta série 🔥';
  $('lvlist').innerHTML = app.cfg.levels.map(lv => {
    const ds = app.cfg.decks.filter(d => d.level === lv.id);
    const tot = ds.reduce((a, d) => a + deckQs(d.id).length, 0), dn = ds.reduce((a, d) => a + distinct(p, d.id), 0);
    return `<button class="lvcard${lv.bonus ? ' bonus' : ''}" data-action="showLevel" data-arg="${lv.id}"><span class="ic">${lv.icon}</span><span><b>${esc(lv.name)}${lv.bonus ? '<span class="ribbon">BONUS</span>' : ''}</b><small>${esc(lv.sub)}<br>${dn} / ${tot} questions réussies</small></span></button>`;
  }).join('');
  const h = $('hHist');
  h.innerHTML = p.history.length ? '' : '<p class="sub">Pas encore de partie.</p>';
  p.history.slice(-5).reverse().forEach(x => {
    const dk = app.cfg.decks.find(d => d.id === (x.deck || 'hist'));
    h.insertAdjacentHTML('beforeend', `<div class="rw"><span>${x.date} · ${dk ? dk.icon + ' ' + esc(dk.name) : ''} · ${x.score}/${x.total}</span><b>+${x.pts} pts</b></div>`);
  });
  updSnd(); show('v-home');
}
function showLevel(id) {
  const p = me(); curLevel = id;
  const lv = app.cfg.levels.find(l => l.id === id);
  $('lvTitle').textContent = lv.icon + ' ' + lv.name;
  $('lvSub').textContent = lv.bonus ? 'Niveau bonus : pour le plaisir d\'apprendre !' : 'Choisis une matière puis le nombre de questions.';
  $('deckList').innerHTML = app.cfg.decks.filter(d => d.level === id).map(d => {
    const n = deckQs(d.id).length, dn = distinct(p, d.id);
    const btns = app.cfg.sessions.map(s => `<button class="${s.primary ? 'p' : 's'} full" data-action="startQuiz" data-deck="${d.id}" data-n="${s.n}">${esc(s.label)}</button>`).join('');
    return `<div class="deck"><h2>${d.icon} ${esc(d.name)}</h2><p class="sub flat">${esc(d.desc)}</p><div class="prog"><div style="width:${n ? Math.round(dn / n * 100) : 0}%"></div></div><small class="sub">${dn} / ${n} questions réussies</small>${btns}</div>`;
  }).join('');
  show('v-level');
}
const goLevelBack = () => curLevel ? showLevel(curLevel) : goHome();

/* ---------- quiz ---------- */
function startQuiz(deckId, n) {
  audio.unlock(); audio.snd('click');
  const qs = pick(deckQs(deckId), me().st, n);
  S = { deck: deckId, req: n, qs, n: qs.length, pos: 0, score: 0, pts: 0, combo: 0, best: 0, answered: false };
  show('v-quiz'); render();
}
function quitQuiz() { if (confirm('Quitter ? La partie ne sera pas comptée.')) goLevelBack(); }
const curQ = () => S.qs[S.pos];

function render() {
  S.answered = false;
  const q = curQ(), dk = app.cfg.decks.find(d => d.id === q.deck);
  $('question').textContent = q.q;
  $('fill').style.width = (S.pos / S.n * 100) + '%';
  $('count').textContent = (S.pos + 1) + ' / ' + S.n;
  $('qPts').textContent = '⭐ ' + S.pts + '  ';
  $('qTag').textContent = dk.icon + ' ' + dk.name + ' · ' + (q.t === 'm' ? 'Choix multiple' : 'À écrire');
  $('combo').textContent = S.combo >= 2 ? '🔥 Combo x' + S.combo : (q.t === 'm' ? 'Choisis la bonne réponse' : (dk.typedHint || 'Écris ta réponse'));
  const g = $('glyph');
  if (q.big) { g.textContent = q.big; g.classList.remove('hidden'); } else g.classList.add('hidden');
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
  stat(q, good); const m = award(q, good);
  showFb(good ? 'good' : 'bad', (good ? m : '❌ Pas tout à fait. Bonne réponse : <strong class="' + (q.kh ? 'kh' : '') + '">' + esc(q.c[0]) + '</strong>') + '<div class="why">' + esc(q.why) + '</div>');
}
function check() {
  if (S.answered) return;
  const q = curQ(), i = $('answer');
  if (!i.value.trim()) return i.focus();
  const r = judge(i.value, q.a); S.answered = true; i.disabled = true;
  const good = r === 'ok'; i.className = 'answer ' + (good ? 'correct' : 'wrong');
  stat(q, good); const m = award(q, good, r);
  const why = '<div class="why">' + esc(q.why) + '</div>';
  if (good) showFb('good', m + why);
  else if (r === 'accent') showFb('warn', '⚠️ Presque ! Attention aux accents : écris <strong>' + esc(q.show) + '</strong>' + why);
  else showFb('bad', '❌ Pas tout à fait. Réponse attendue : <strong>' + esc(q.show) + '</strong>' + why);
}
function skip() {
  if (S.answered) return; S.answered = true;
  const q = curQ(); S.combo = 0; stat(q, false);
  $('answer').disabled = true; $('answer').className = 'answer wrong'; audio.snd('ko');
  showFb('bad', '⏭️ Question passée. Réponse attendue : <strong>' + esc(q.show || q.c[0]) + '</strong><div class="why">' + esc(q.why) + '</div>');
}
function next() { audio.snd('click'); S.pos++; S.pos >= S.n ? finish() : render(); }

function finish() {
  const p = me(), t = today(), sc = app.cfg.scoring;
  let bonus = 0;
  if (S.score === S.n) { bonus = sc.perfectPerQuestion * S.n; p.perfect++; }
  const total = S.pts + bonus;
  p.points += total; p.sessions++; p.totalCorrect += S.score; p.bestCombo = Math.max(p.bestCombo, S.best);
  const marathon = app.cfg.sessions.find(s => s.marathon);
  if (marathon && S.req >= marathon.n) p.marathons++;
  if (p.lastDay !== t) { p.streak = (p.lastDay && dayDiff(p.lastDay, t) === 1) ? p.streak + 1 : 1; p.lastDay = t; }
  p.bestStreak = Math.max(p.bestStreak, p.streak);
  p.history.push({ date: t, score: S.score, total: S.n, pts: total, deck: S.deck });
  const gained = checkNew(p); save();
  const r = S.score / S.n;
  $('eEmoji').textContent = r === 1 ? '🏆' : r >= .7 ? '👏' : r >= .5 ? '💪' : '📚';
  $('eTitle').textContent = r === 1 ? 'Sans faute !' : r >= .7 ? 'Bien joué !' : r >= .5 ? 'Pas mal !' : 'Continue, tu progresses !';
  $('eScore').textContent = 'Score : ' + S.score + ' / ' + S.n;
  $('ePts').innerHTML = '⭐ +' + total + ' points' + (bonus ? ' (dont +' + bonus + ' bonus sans faute)' : '') + '<br>🔥 Série : ' + p.streak + ' jour' + (p.streak > 1 ? 's' : '');
  $('eNew').innerHTML = gained.map(b => '<p>🎉 Nouveau badge : <b>' + b.icon + ' ' + esc(b.name) + '</b></p>').join('');
  show('v-end'); audio.snd('win'); if (gained.length) setTimeout(() => audio.snd('badge'), 900);
}

/* ---------- badges ---------- */
function showBadges() {
  const p = me();
  $('bSub').textContent = p.badges.length + ' / ' + app.badges.length + ' débloqués';
  $('bList').innerHTML = app.badges.map(b => `<div class="badge${p.badges.includes(b.id) ? ' on' : ''}"><div class="ic">${b.icon}</div><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div>`).join('');
  show('v-badges');
}

/* ---------- récompenses ---------- */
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
const actions = {
  toggleSound: () => { audio.toggle(); updSnd(); },
  goProfiles, goHome, goLevelBack, showBadges, showRewards, quitQuiz, createProfile, addReward, exportFile, exportCopy,
  showNew: () => { $('newName').value = ''; selAv = app.cfg.avatars[0]; renderAvs(); show('v-new'); },
  pickAvatar: el => { selAv = el.dataset.arg; renderAvs(); },
  pickProfile: el => { audio.unlock(); audio.snd('click'); DB.current = el.dataset.id; save(); goHome(); },
  showLevel: el => { audio.unlock(); audio.snd('click'); showLevel(el.dataset.arg); },
  startQuiz: el => startQuiz(el.dataset.deck, +el.dataset.n),
  choose: el => choose(el),
  claim: el => claim(el.dataset.id),
  delReward: el => { const p = me(); p.rewards = p.rewards.filter(z => z.id !== el.dataset.id); save(); showRewards(); },
  pickFile: () => $('impFile').click(),
  toggleImpBox: () => $('impBox').classList.toggle('hidden'),
  importPasted: () => importText($('impText').value),
  resetProfile: () => { if (confirm('Remettre ce profil à zéro (points, badges, historique) ?')) { store.resetProfile(me()); goHome(); } },
  deleteProfile: () => { if (confirm('Supprimer définitivement ce profil ?')) { store.deleteProfile(DB.current); goProfiles(); } }
};

export function init() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (el && actions[el.dataset.action] && !el.disabled) actions[el.dataset.action](el);
  });
  $('check').onclick = check; $('skip').onclick = skip; $('next').onclick = next;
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
  if (DB.current && me()) goHome(); else goProfiles();
}
