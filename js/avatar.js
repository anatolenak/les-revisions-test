// Créateur de personnage « chibi manga » en pied : tout est dessiné en SVG par le code (aucune image à envoyer).
// Un avatar = { skin, hair, hairColor, eyes, eyeColor, brows, nose, mouth, blush, acc, costume, outfitColor, bg }, enregistré dans le profil (p.avatarCfg).
// Les options avec « lvl » se débloquent au niveau indiqué. avatarSvg(cfg, 'full') = corps entier ; avatarSvg(cfg, 'head') = visage (petites pastilles).

/* ---------- palettes ---------- */
export const SKINS = ['#ffe3d0', '#fbd3b4', '#f2b98f', '#d99a6c', '#b97a4b', '#8a5a3a', '#5e3b26', '#a8dcff', '#b9e6a4', '#e6c8ff'];
export const HAIRC = ['#2b2b2b', '#5a3825', '#8b5a2b', '#d9a441', '#f5d76e', '#e5484d', '#ff8fb1', '#39c5bb', '#3b82f6', '#8b5cf6', '#e5e7eb', '#16a34a', '#1e3a8a'];
export const EYEC = ['#3b2f2f', '#5b3a1e', '#2f6fdd', '#2e9e5b', '#7c3aed', '#d6336c', '#f59f00', '#0ea5a5', '#64748b'];
export const OUTFITC = ['#e63946', '#f77f00', '#fcbf49', '#2a9d8f', '#3b82f6', '#4f6fa8', '#8b5cf6', '#ec4899', '#374151', '#f1f5f9'];
export const BGC = ['#e9e6f2', '#e8edf3', '#eef0e8', '#f3ebe6', '#d9d4ea', '#cfe3f3', '#d8efe0', '#f9d9e4', '#fde9b8', '#f1f5f9'];

const INK = '#2d2438';          // couleur des contours
const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
export function shade(hex, p) {   // p < 0 : plus sombre, p > 0 : plus clair
  const n = parseInt(hex.slice(1), 16), f = c => clamp(p < 0 ? c * (1 + p) : c + (255 - c) * p);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(x => x.toString(16).padStart(2, '0')).join('');
}

/* =====================  TÊTE (dessinée dans un repère 200×200 puis agrandie ×1,3)  ===================== */
const FRINGE_SPIKY = 'M38 98 C32 44 64 22 100 22 C136 22 168 44 162 98 C158 82 152 72 144 66 L132 78 L118 62 L104 78 L90 62 L76 78 L62 66 C54 72 42 84 38 98 Z';
const FRINGE_STRAIGHT = 'M38 98 C32 44 64 22 100 22 C136 22 168 44 162 98 C156 76 140 66 100 66 C60 66 44 76 38 98 Z';
const lockPair = (y, c) => `<path d="M38 96 C36 120 36 ${y - 8} 40 ${y} L52 ${y} C50 ${y - 24} 50 110 52 92 Z" fill="${c}" stroke="${shade(c, -0.5)}" stroke-width="2.4" stroke-linejoin="round"/><path d="M162 96 C164 120 164 ${y - 8} 160 ${y} L148 ${y} C150 ${y - 24} 150 110 148 92 Z" fill="${c}" stroke="${shade(c, -0.5)}" stroke-width="2.4" stroke-linejoin="round"/>`;
const hp = (d, c) => `<path d="${d}" fill="${c}" stroke="${shade(c, -0.5)}" stroke-width="2.4" stroke-linejoin="round"/>`;
const HAIR = {
  short: { n: 'Court', front: c => hp(FRINGE_SPIKY, c) },
  long: { n: 'Long', back: c => hp('M34 98 C24 150 34 196 58 200 L142 200 C166 196 176 150 166 98 Z', c), front: c => hp(FRINGE_STRAIGHT, c) + lockPair(150, c) },
  bob: { n: 'Carré', back: c => hp('M36 98 C30 140 36 160 50 164 L150 164 C164 160 170 140 164 98 Z', c), front: c => hp(FRINGE_STRAIGHT, c) + lockPair(130, c) },
  twin: { n: 'Couettes', back: c => hp('M44 74 C6 84 -2 150 22 196 C46 172 56 126 56 92 Z', c) + hp('M156 74 C194 84 202 150 178 196 C154 172 144 126 144 92 Z', c),
    front: c => hp(FRINGE_STRAIGHT, c) + lockPair(120, c) + '<circle cx="46" cy="80" r="7" fill="#e5484d" stroke="#8c1d22" stroke-width="2"/><circle cx="154" cy="80" r="7" fill="#e5484d" stroke="#8c1d22" stroke-width="2"/>' },
  ponytail: { n: 'Queue de cheval', back: c => hp('M150 62 C190 56 198 120 170 176 C170 130 158 104 148 96 Z', c), front: c => hp(FRINGE_SPIKY, c) + '<circle cx="150" cy="66" r="6" fill="#e5484d" stroke="#8c1d22" stroke-width="2"/>' },
  bun: { n: 'Chignon', front: c => hp('M100 2 m-19 18 a19 19 0 1 0 38 0 a19 19 0 1 0 -38 0 Z', c) + hp(FRINGE_STRAIGHT, c) + lockPair(124, c) },
  spiky: { n: 'Hérissé', front: c => hp('M38 98 L30 54 L56 62 L60 30 L84 52 L100 14 L116 52 L140 30 L144 62 L170 54 L162 98 C156 80 148 72 140 68 L128 80 L116 66 L104 80 L92 66 L80 80 L68 66 L60 68 C50 74 42 84 38 98 Z', c) },
  afro: { n: 'Frisé', back: c => hp('M100 -2 m-74 74 a74 74 0 1 0 148 0 a74 74 0 1 0 -148 0 Z', c), front: c => hp(FRINGE_SPIKY, c) },
  bald: { n: 'Chauve' }
};
const GLOSS = c => `<path d="M64 54 C84 36 126 32 150 46" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".38"/><path d="M158 40 C172 38 184 42 192 50" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".3"/><path d="M84 52 C78 70 76 88 78 104 M120 40 C116 66 116 86 120 104 M158 40 C156 66 158 86 162 104 M192 52 C198 72 198 88 194 104" stroke="${shade(c, -0.3)}" stroke-width="2" fill="none" opacity=".55" stroke-linecap="round"/>`;
Object.values(HAIR).forEach(h => { if (h.front) { const f = h.front; h.front = c => f(c) + GLOSS(c); } });

const lash = o => `<path d="M-15 -8 Q0 -23 15 -8" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M${14 * o} -9 L${20 * o} -15" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
const glossyEye = (c, id, o, big) => `<defs><linearGradient id="ig${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c, -0.55)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, 0.4)}"/></linearGradient></defs>` +
  `<ellipse rx="13" ry="17" fill="#fff" stroke="${INK}" stroke-width="1.6"/><ellipse cy="2" rx="${big ? 11 : 9.8}" ry="${big ? 14.5 : 13.4}" fill="url(#ig${id})"/><ellipse cy="3" rx="${big ? 5.4 : 4.8}" ry="${big ? 8.6 : 7.6}" fill="#17121f"/>` +
  `<ellipse cx="-3.6" cy="-4.6" rx="3.8" ry="4.6" fill="#fff"/><circle cx="4" cy="7" r="2" fill="#fff" opacity=".9"/>` + (big ? '<circle cx="5.4" cy="-8" r="1.7" fill="#fff"/><circle cx="-6" cy="8" r="1.3" fill="#fff" opacity=".8"/>' : '') + lash(o);
const EYES = {
  round: { n: 'Grands yeux', f: (c, s, id) => glossyEye(c, id, s === 'L' ? -1 : 1, false) },
  sparkle: { n: 'Brillants', f: (c, s, id) => glossyEye(c, id, s === 'L' ? -1 : 1, true) },
  happy: { n: 'Contents', f: () => `<path d="M-13 6 Q0 -12 13 6" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>` },
  sleepy: { n: 'Endormis', f: () => `<path d="M-13 -1 Q0 10 13 -1" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-13 -1 L-17 -5 M13 -1 L17 -5" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` },
  cool: { n: 'Déterminés', f: (c, s, id) => `<defs><linearGradient id="ig${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c, -0.5)}"/><stop offset="1" stop-color="${shade(c, 0.35)}"/></linearGradient></defs><ellipse rx="13" ry="9.5" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cy="1" r="7" fill="url(#ig${id})"/><circle cy="1" r="3.3" fill="#17121f"/><circle cx="-2" cy="-2" r="2" fill="#fff"/><path d="M-15 -6 L15 -10" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>` },
  dot: { n: 'Petits points', f: () => `<ellipse rx="6.5" ry="9" fill="#222"/><circle cx="-2" cy="-3" r="2.2" fill="#fff"/>` },
  wink: { n: 'Clin d\'œil', f: (c, side, id) => side === 'R' ? `<path d="M-13 6 Q0 -12 13 6" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>` : EYES.round.f(c, side, id) }
};
const BROWS = {
  soft: { n: 'Doux', f: () => `<path d="M-11 -24 Q0 -30 11 -24" stroke="#3a2a22" stroke-width="3.5" fill="none" stroke-linecap="round"/>` },
  angry: { n: 'Sévères', f: s => `<path d="M${-11 * s} -29 L${10 * s} -20" stroke="#3a2a22" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  high: { n: 'Surpris', f: () => `<path d="M-10 -30 Q0 -38 10 -30" stroke="#3a2a22" stroke-width="3.5" fill="none" stroke-linecap="round"/>` },
  none: { n: 'Aucun', f: () => '' }
};
const NOSES = {
  dot: { n: 'Point', f: sk => `<ellipse cx="100" cy="116" rx="2.6" ry="2" fill="${shade(sk, -0.28)}"/>` },
  line: { n: 'Trait', f: sk => `<path d="M98 112 Q100 118 104 116" stroke="${shade(sk, -0.38)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` },
  button: { n: 'Rond', f: sk => `<circle cx="100" cy="116" r="4.5" fill="${shade(sk, -0.1)}" stroke="${shade(sk, -0.3)}" stroke-width="1.6"/>` },
  pointy: { n: 'Pointu', f: sk => `<path d="M100 108 L94 119 L106 119 Z" fill="${shade(sk, -0.12)}" stroke="${shade(sk, -0.32)}" stroke-width="1.4" stroke-linejoin="round"/>` },
  none: { n: 'Aucun', f: () => '' }
};
const RED = '#7a2e2e';
const MOUTHS = {
  smile: { n: 'Sourire', f: () => `<path d="M86 127 Q100 143 114 127" stroke="${RED}" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  open: { n: 'Grand sourire', f: () => `<path d="M84 124 Q100 154 116 124 Z" fill="#8a2b3a" stroke="#5a1a26" stroke-width="2" stroke-linejoin="round"/><path d="M92 139 Q100 132 108 139 Q100 147 92 139Z" fill="#ff8fa3"/>` },
  grin: { n: 'Dents', f: () => `<path d="M82 124 Q100 150 118 124 Z" fill="#fff" stroke="${RED}" stroke-width="3" stroke-linejoin="round"/><path d="M100 127 L100 142" stroke="${RED}" stroke-width="1.6"/>` },
  cat: { n: 'Chat', f: () => `<path d="M86 127 Q93 137 100 128 Q107 137 114 127" stroke="${RED}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` },
  tongue: { n: 'Langue', f: () => `<path d="M86 127 Q100 143 114 127" stroke="${RED}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M95 136 Q100 150 106 136 Z" fill="#ff7f9a" stroke="${RED}" stroke-width="1.6" stroke-linejoin="round"/>` },
  o: { n: 'Surpris', f: () => `<ellipse cx="100" cy="134" rx="6" ry="8" fill="#8a2b3a" stroke="#5a1a26" stroke-width="2"/>` },
  flat: { n: 'Neutre', f: () => `<path d="M90 132 L110 132" stroke="${RED}" stroke-width="4" stroke-linecap="round"/>` }
};
const BLUSH = {
  blush: { n: 'Joues roses', f: () => `<ellipse cx="62" cy="118" rx="11" ry="6.5" fill="#ff7a8a" opacity=".45"/><ellipse cx="138" cy="118" rx="11" ry="6.5" fill="#ff7a8a" opacity=".45"/><path d="M56 115 l-3 6 M62 114 l-3 6 M68 114 l-3 6 M132 114 l-3 6 M138 114 l-3 6 M144 115 l-3 6" stroke="#ff5d73" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>` },
  none: { n: 'Aucune', f: () => '' }
};
const ACC = {
  none: { n: 'Aucun', f: () => '' },
  glasses: { n: 'Lunettes rondes', f: () => `<g fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="4"><circle cx="74" cy="100" r="21"/><circle cx="126" cy="100" r="21"/></g><path d="M95 98 Q100 92 105 98 M53 96 L44 92 M147 96 L156 92" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  square: { n: 'Lunettes carrées', f: () => `<g fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="4"><rect x="52" y="84" width="44" height="32" rx="7"/><rect x="104" y="84" width="44" height="32" rx="7"/></g><path d="M96 98 L104 98 M52 96 L44 92 M148 96 L156 92" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  sun: { n: 'Lunettes de soleil', f: () => `<g fill="#1f2937" stroke="${INK}" stroke-width="4"><rect x="50" y="84" width="48" height="30" rx="12"/><rect x="102" y="84" width="48" height="30" rx="12"/></g><path d="M98 96 L102 96" stroke="${INK}" stroke-width="4"/><path d="M58 92 L68 92 M110 92 L120 92" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/>` },
  headphones: { n: 'Casque audio', f: () => `<path d="M42 100 C36 28 164 28 158 100" stroke="#444" stroke-width="8" fill="none" stroke-linecap="round"/><rect x="32" y="88" width="16" height="36" rx="8" fill="#e5484d" stroke="${INK}" stroke-width="2"/><rect x="152" y="88" width="16" height="36" rx="8" fill="#e5484d" stroke="${INK}" stroke-width="2"/>` },
  catears: { n: 'Oreilles de chat', f: (c, hc) => `<path d="M48 64 L44 12 L86 40 Z" fill="${hc}" stroke="${shade(hc, -0.5)}" stroke-width="3" stroke-linejoin="round"/><path d="M152 64 L156 12 L114 40 Z" fill="${hc}" stroke="${shade(hc, -0.5)}" stroke-width="3" stroke-linejoin="round"/><path d="M55 50 L53 26 L72 40 Z M145 50 L147 26 L128 40 Z" fill="#ffb3c1"/>` },
  bunny: { n: 'Oreilles de lapin', f: (c, hc) => `<g stroke="${shade(hc, -0.5)}" stroke-width="3"><ellipse cx="72" cy="12" rx="12" ry="34" transform="rotate(-12 72 12)" fill="${hc}"/><ellipse cx="128" cy="12" rx="12" ry="34" transform="rotate(12 128 12)" fill="${hc}"/></g><ellipse cx="72" cy="14" rx="5.5" ry="24" transform="rotate(-12 72 14)" fill="#ffb3c1"/><ellipse cx="128" cy="14" rx="5.5" ry="24" transform="rotate(12 128 14)" fill="#ffb3c1"/>` },
  star: { n: 'Barrette étoile', f: () => `<g transform="translate(142 44) rotate(15)"><path d="M0 -14 L4 -4 L15 -4 L6 3 L9 14 L0 7 L-9 14 L-6 3 L-15 -4 L-4 -4 Z" fill="#ffd23f" stroke="#c9961a" stroke-width="2.2" stroke-linejoin="round"/></g>` },
  flower: { n: 'Fleur', f: () => `<g transform="translate(146 48)"><g fill="#ff8fb1" stroke="#e0527f" stroke-width="1.6"><circle cx="0" cy="-10" r="8"/><circle cx="10" cy="-3" r="8"/><circle cx="6" cy="9" r="8"/><circle cx="-6" cy="9" r="8"/><circle cx="-10" cy="-3" r="8"/></g><circle r="6" fill="#ffd23f" stroke="#c9961a" stroke-width="1.6"/></g>` },
  eyepatch: { n: 'Cache-œil', lvl: 3, f: () => `<path d="M40 84 L160 72" stroke="#222" stroke-width="4"/><ellipse cx="74" cy="100" rx="18" ry="21" fill="#222" stroke="#000" stroke-width="2"/>` },
  halo: { n: 'Auréole', lvl: 3, f: () => `<ellipse cx="100" cy="14" rx="36" ry="9" fill="none" stroke="#ffd23f" stroke-width="7"/>` },
  crown: { n: 'Couronne', lvl: 4, f: () => `<path d="M62 44 L70 14 L86 32 L100 8 L114 32 L130 14 L138 44 Z" fill="#ffd23f" stroke="#c9961a" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="28" r="5" fill="#e5484d"/><circle cx="76" cy="34" r="3.5" fill="#3b82f6"/><circle cx="124" cy="34" r="3.5" fill="#3b82f6"/>` }
};

/* =====================  CORPS ET COSTUMES (repère 300×450, corps entier)  ===================== */
const ol = (d, f, w = 3) => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const mir = d => { let i = 0; return d.replace(/([MLCQZ])|(-?\d+\.?\d*)/g, (m, cmd) => { if (cmd) { i = 0; return cmd; } return (i++ % 2 === 0) ? String(+(300 - parseFloat(m)).toFixed(1)) : m; }); };
const both = (d, f, w) => ol(d, f, w) + ol(mir(d), f, w);       // dessine un côté et son symétrique
const LEG = 'M123 322 L148 322 L147 412 L125 412 Z';
const ARM = 'M122 248 C106 258 100 290 100 322 C100 332 116 332 116 322 C116 300 122 280 130 264 Z';
const TORSO = 'M120 246 C126 236 174 236 180 246 L186 326 L114 326 Z';
const TORSO_BAGGY = 'M114 244 C124 232 176 232 186 244 L198 332 L102 332 Z';
const SL_LONG = 'M122 248 C104 254 92 284 92 322 L112 324 C114 298 122 278 132 266 Z';
const SL_SHORT = 'M122 248 C108 252 98 266 98 284 L118 290 C120 276 126 266 132 260 Z';
const SHOE = 'M110 412 C110 402 146 402 146 412 L149 432 C149 441 105 441 105 430 Z';
const shoes = (c, sole = '#fff') => both(SHOE, c) + `<path d="M107 431 L148 431 M193 431 L152 431" stroke="${sole}" stroke-width="4" stroke-linecap="round"/>`;
const pants = c => both(LEG, c);
const shorts = c => ol('M121 316 L179 316 L183 354 L154 354 L150 340 L146 354 L117 354 Z', c);
const skirt = (c, w = 0) => ol(`M117 316 L183 316 L${197 + w} 366 L${103 - w} 366 Z`, c);
const star = (cx, cy, r, fill) => { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push((cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1)); } return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`; };
const skinBody = sk => { const l = shade(sk, -0.5), f = (d) => `<path d="${d}" fill="${sk}" stroke="${l}" stroke-width="3" stroke-linejoin="round"/>`;
  return f('M124 238 L176 238 L176 328 L124 328 Z') + f(ARM) + f(mir(ARM)) + `<circle cx="108" cy="326" r="10" fill="${sk}" stroke="${l}" stroke-width="3"/><circle cx="192" cy="326" r="10" fill="${sk}" stroke="${l}" stroke-width="3"/>` + f(LEG) + f(mir(LEG)); };
const COSTUMES = {
  tshirt: { n: 'T-shirt', lvl: 1, fit: o => shoes('#fff') + shorts('#4b5563') + ol(TORSO, o) + both(SL_SHORT, o), collar: o => `<path d="M134 242 Q150 260 166 242" stroke="${shade(o, -0.35)}" stroke-width="3" fill="none" stroke-linecap="round"/>` },
  hoodie: { n: 'Sweat à capuche', lvl: 1, fit: o => shoes('#fff') + pants('#2b2b3a') + shorts('#2b2b3a') + ol(TORSO_BAGGY, o) + both(SL_LONG, o) + `<path d="M126 300 Q150 314 174 300" stroke="${shade(o, -0.3)}" stroke-width="2.6" fill="none"/>`,
    collar: o => ol('M112 244 C122 224 178 224 188 244 C178 258 122 258 112 244 Z', shade(o, -0.12)) + `<path d="M143 252 L141 288 M157 252 L159 288" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },
  sailor: { n: 'Uniforme marin', lvl: 1, fit: () => shoes('#6b4226', '#3a2410') + both('M124 376 L148 376 L147 412 L125 412 Z', '#fff') + skirt('#2b3a67') + ol(TORSO, '#2b3a67') + both(SL_SHORT, '#2b3a67') + `<path d="M130 330 L124 366 M150 330 L150 366 M170 330 L176 366" stroke="#1e2a4f" stroke-width="2"/>`,
    collar: () => ol('M126 240 L150 276 L174 240 L186 252 L150 292 L114 252 Z', '#fff') + `<path d="M140 274 L150 266 L160 274 L168 290 L150 282 L132 290 Z" fill="#e5484d" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` },
  pirate: { n: 'Pirate au chapeau de paille', lvl: 2, fit: () => shoes('#a8743a', '#6b4a22') + ol('M118 322 L182 322 L186 364 L154 364 L150 350 L146 364 L114 364 Z', '#2f5fc4') + ol('M120 246 C126 238 138 238 144 242 L142 322 L114 322 Z', '#e63946') + ol('M180 246 C174 238 162 238 156 242 L158 322 L186 322 Z', '#e63946') + ol('M112 314 L188 314 L188 328 L112 328 Z', '#ffd23f'),
    collar: () => '', head: () => `<ellipse cx="100" cy="58" rx="86" ry="18" fill="#e9c46a" stroke="#8a5f12" stroke-width="3"/><path d="M56 56 C56 12 144 12 144 56 Z" fill="#f2d06b" stroke="#8a5f12" stroke-width="3"/><path d="M57 50 C80 60 120 60 143 50 L144 40 C120 50 80 50 56 40 Z" fill="#d62828" stroke="#8c1d22" stroke-width="1.6"/><path d="M70 30 L74 54 M86 24 L88 56 M104 22 L104 56 M120 24 L118 56 M134 30 L130 54" stroke="#c9a24a" stroke-width="1.6" opacity=".7"/>` },
  idol: { n: 'Idole du futur', lvl: 2, fit: () => shoes('#4b5563', '#39c5bb') + pants('#1f2937') + skirt('#374151') + `<path d="M103 366 L197 366" stroke="#39c5bb" stroke-width="5"/>` + ol('M124 246 C130 238 170 238 176 246 L180 326 L120 326 Z', '#4b5563') + both('M122 262 C106 268 98 290 98 318 L118 320 C120 300 126 284 132 274 Z', '#b8c0cc'),
    collar: () => ol('M144 244 L156 244 L160 292 L150 302 L140 292 Z', '#39c5bb') + `<path d="M134 242 Q150 258 166 242" stroke="#e5e7eb" stroke-width="4" fill="none"/>`,
    head: () => `<path d="M46 100 C40 34 160 34 154 100" stroke="#4a4a4a" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="36" y="90" width="15" height="30" rx="7" fill="#39c5bb" stroke="${INK}" stroke-width="2"/><rect x="149" y="90" width="15" height="30" rx="7" fill="#39c5bb" stroke="${INK}" stroke-width="2"/><path d="M44 118 Q50 142 78 138" stroke="#4a4a4a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="80" cy="138" r="4.5" fill="#4a4a4a"/>` },
  ninja: { n: 'Ninja', lvl: 2, fit: () => shoes('#1f2937', '#111') + pants('#243b6b') + ol(TORSO, '#243b6b') + both(SL_LONG, '#243b6b') + ol('M114 312 L186 312 L186 326 L114 326 Z', '#e5484d'),
    collar: () => `<path d="M134 242 Q150 262 166 242" stroke="#16264a" stroke-width="5" fill="none"/>`,
    mask: () => `<path d="M46 112 Q100 102 154 112 L152 136 C140 154 60 154 48 136 Z" fill="#243b6b" stroke="${INK}" stroke-width="2"/>`,
    head: () => `<path d="M42 72 L158 72" stroke="#243b6b" stroke-width="12"/><rect x="76" y="58" width="48" height="28" rx="5" fill="#aeb8c4" stroke="${INK}" stroke-width="2.5"/><path d="M92 72 L108 72 M100 64 L100 80" stroke="#6b7684" stroke-width="3" stroke-linecap="round"/>` },
  mecha: { n: 'Pilote de robot', lvl: 3, fit: () => shoes('#2f5fc4', '#d83a34') + pants('#f4f6fa') + ol(TORSO, '#f4f6fa') + both(SL_LONG, '#f4f6fa') + ol('M134 256 L166 256 L162 298 L138 298 Z', '#d83a34') + `<rect x="145" y="270" width="10" height="6" rx="1.5" fill="#ffd23f"/>` + both('M114 242 L134 238 L134 266 L108 268 Z', '#2f5fc4') + ol('M114 312 L186 312 L186 326 L114 326 Z', '#6b7684'),
    collar: () => `<path d="M134 242 Q150 260 166 242" stroke="#2f5fc4" stroke-width="6" fill="none"/>`,
    head: () => `<path d="M42 76 C62 58 138 58 158 76" stroke="#2f5fc4" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M100 64 L80 20 L92 18 L100 42 L108 18 L120 20 Z" fill="#ffd23f" stroke="#7a5a00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="68" r="5.5" fill="#38c172" stroke="#1f7a45" stroke-width="2"/>` },
  samourai: { n: 'Samouraï', lvl: 3, fit: () => shoes('#8b5a2b', '#5a3a1a') + ol('M118 316 L182 316 L198 410 L102 410 Z', '#3b3b4f') + `<path d="M134 330 L128 408 M150 330 L150 408 M166 330 L172 408" stroke="#2a2a3a" stroke-width="2"/>` + ol(TORSO, '#8b1e2d') + both(SL_LONG, '#8b1e2d') + ol('M114 312 L186 312 L186 330 L114 330 Z', '#1f1f1f'),
    collar: () => `<path d="M132 242 L150 280 L168 242" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>`,
    head: (sk, hc) => `<ellipse cx="100" cy="16" rx="13" ry="11" fill="${hc}" stroke="${shade(hc, -0.5)}" stroke-width="2.4"/><rect x="93" y="22" width="14" height="9" rx="2" fill="#e5484d" stroke="#8c1d22" stroke-width="1.6"/>` },
  hero: { n: 'Super-héros', lvl: 4, back: () => ol('M104 244 C62 280 56 380 70 424 L230 424 C244 380 238 280 196 244 Z', '#d62828'), fit: () => shoes('#d62828', '#fff') + pants('#2563eb') + ol(TORSO, '#2563eb') + both(SL_LONG, '#2563eb') + ol('M114 312 L186 312 L186 326 L114 326 Z', '#ffd23f') + star(150, 280, 14, '#ffd23f'),
    collar: () => `<path d="M134 242 Q150 258 166 242" stroke="#1e40af" stroke-width="4" fill="none"/>`,
    under: () => `<path d="M48 92 Q100 74 152 92 L150 114 Q100 100 50 114 Z" fill="#d62828" stroke="#8c1d22" stroke-width="2"/>` },
  wizard: { n: 'Magicien', lvl: 4, fit: () => shoes('#5a3a1a', '#3a2410') + ol('M116 246 C126 236 174 236 184 246 L214 408 L86 408 Z', '#6d3fb5') + both('M122 250 C98 258 84 292 84 330 L116 334 C116 306 124 284 134 268 Z', '#6d3fb5') + star(130, 330, 7, '#ffd23f') + star(176, 366, 7, '#ffd23f') + star(112, 380, 5, '#ffd23f') + `<path d="M116 300 L184 300" stroke="#ffd23f" stroke-width="5"/>`,
    collar: () => `<path d="M134 242 Q150 260 166 242" stroke="#ffd23f" stroke-width="4" fill="none"/>`,
    head: () => `<path d="M40 68 Q100 52 160 68 L112 8 Q100 -6 88 8 Z" fill="#6d3fb5" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M50 64 Q100 52 150 64" stroke="#ffd23f" stroke-width="7" fill="none"/><polygon points="100 24 104 32 113 33 106 39 108 48 100 43 92 48 94 39 87 33 96 32" fill="#ffd23f"/>` },
  astro: { n: 'Astronaute', lvl: 5, fit: () => shoes('#9aa5b1', '#6b7684') + pants('#f1f5f9') + ol(TORSO, '#f1f5f9') + both(SL_LONG, '#f1f5f9') + ol('M114 300 L186 300 L186 312 L114 312 Z', '#f97316') + `<circle cx="136" cy="270" r="4" fill="#ef4444"/><circle cx="150" cy="270" r="4" fill="#22c55e"/><circle cx="164" cy="270" r="4" fill="#3b82f6"/>`,
    collar: () => ol('M126 238 Q150 262 174 238 L170 252 Q150 270 130 252 Z', '#cbd5e1'),
    head: () => `<ellipse cx="100" cy="94" rx="70" ry="66" fill="rgba(186,230,253,.2)" stroke="#cbd5e1" stroke-width="6"/><path d="M52 64 Q64 44 86 36" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>` },
  chef: { n: 'Cuisinier', lvl: 5, fit: () => shoes('#1f2937', '#111') + pants('#475569') + ol(TORSO, '#fff') + both(SL_LONG, '#fff') + `<path d="M150 250 L150 326" stroke="#cbd5e1" stroke-width="2"/>`,
    collar: () => ol('M134 242 L150 256 L166 242 L162 256 L150 266 L138 256 Z', '#e5484d') + '<circle cx="140" cy="286" r="3.4" fill="#9aa5b1"/><circle cx="160" cy="286" r="3.4" fill="#9aa5b1"/><circle cx="140" cy="306" r="3.4" fill="#9aa5b1"/><circle cx="160" cy="306" r="3.4" fill="#9aa5b1"/>',
    head: () => `<path d="M62 54 L66 30 C44 30 42 0 68 4 C76 -4 92 -4 100 4 C108 -4 124 -4 132 4 C158 0 156 30 134 30 L138 54 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` }
};

/* ---------- dessin ---------- */
export const DEFAULT_AVATAR = { skin: SKINS[0], hair: 'long', hairColor: HAIRC[12], eyes: 'round', eyeColor: EYEC[8], brows: 'soft', nose: 'dot', mouth: 'smile', blush: 'blush', acc: 'star', costume: 'hoodie', outfitColor: OUTFITC[5], bg: BGC[0] };
const pickOf = (map, k, dflt) => map[k] || map[dflt];
let UID = 0;
const HEAD_T = 'translate(150 150) scale(1.3) translate(-100 -94)';   // le dessin de la tête (200×200) est agrandi et posé sur un corps de 2 têtes
export function avatarSvg(cfg, mode = 'full') {
  const a = { ...DEFAULT_AVATAR, ...(cfg || {}) }, u = 'a' + (++UID);
  const hair = pickOf(HAIR, a.hair, 'short'), eyes = pickOf(EYES, a.eyes, 'round'), brows = pickOf(BROWS, a.brows, 'soft');
  const nose = pickOf(NOSES, a.nose, 'dot'), mouth = pickOf(MOUTHS, a.mouth, 'smile'), blush = pickOf(BLUSH, a.blush, 'none');
  const acc = pickOf(ACC, a.acc, 'none'), cos = pickOf(COSTUMES, a.costume, 'tshirt');
  const sk = a.skin, o = a.outfitColor, hc = a.hairColor, ec = a.eyeColor, line = shade(sk, -0.5);
  const eye = (x, side) => `<g transform="translate(${x} 100)">${eyes.f(ec, side, u + side)}</g>`;
  const brow = (x, s) => `<g transform="translate(${x} 100)">${brows.f(s)}</g>`;
  const head =
    `<ellipse cx="43" cy="100" rx="8" ry="11" fill="${sk}" stroke="${line}" stroke-width="2"/><ellipse cx="157" cy="100" rx="8" ry="11" fill="${sk}" stroke="${line}" stroke-width="2"/>` +
    `<path d="M42 92 C42 52 68 38 100 38 C132 38 158 52 158 92 C158 126 134 148 100 148 C66 148 42 126 42 92 Z" fill="${sk}" stroke="${line}" stroke-width="2.2"/>` +
    `<path d="M44 82 Q100 56 156 82 L156 96 Q100 74 44 96 Z" fill="${shade(sk, -0.25)}" opacity=".3"/>` +
    (cos.under ? cos.under() : '') + blush.f() + eye(74, 'L') + eye(126, 'R') + nose.f(sk) + mouth.f() +
    (cos.mask ? cos.mask() : '') + (hair.front ? hair.front(hc) : '') +
    brow(74, 1) + brow(126, -1) + (cos.head ? cos.head(sk, hc) : '') + acc.f(o, hc);
  const view = mode === 'head' ? '40 18 220 220' : '0 0 300 450';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Avatar">` +
    `<rect width="300" height="450" fill="${a.bg}"/>` +
    (mode === 'head' ? '' : '<ellipse cx="150" cy="441" rx="66" ry="8" fill="#000" opacity=".12"/>') +
    (cos.back ? cos.back() : '') +
    (hair.back ? `<g transform="${HEAD_T}">${hair.back(hc)}</g>` : '') +
    skinBody(sk) + cos.fit(o, sk) +
    `<rect x="134" y="204" width="32" height="44" rx="8" fill="${shade(sk, -0.08)}" stroke="${line}" stroke-width="3"/>` +
    `<ellipse cx="150" cy="226" rx="30" ry="11" fill="${shade(sk, -0.3)}" opacity=".45"/>` +
    (cos.collar ? cos.collar(o, sk) : '') +
    `<g transform="${HEAD_T}">${head}</g></svg>`;
}

/* ---------- options affichées dans l'éditeur ---------- */
const styleList = map => Object.keys(map).map(v => ({ v, n: map[v].n, lvl: map[v].lvl || 1 }));
const colorList = arr => arr.map(v => ({ v }));
export const PARTS = [
  { k: 'skin', label: 'Peau', icon: '🎨', type: 'color', values: colorList(SKINS) },
  { k: 'hair', label: 'Cheveux', icon: '💇', type: 'style', values: styleList(HAIR) },
  { k: 'hairColor', label: 'Couleur', icon: '🌈', type: 'color', values: colorList(HAIRC) },
  { k: 'eyes', label: 'Yeux', icon: '👀', type: 'style', values: styleList(EYES) },
  { k: 'eyeColor', label: 'Iris', icon: '🔵', type: 'color', values: colorList(EYEC) },
  { k: 'brows', label: 'Sourcils', icon: '🤨', type: 'style', values: styleList(BROWS) },
  { k: 'nose', label: 'Nez', icon: '👃', type: 'style', values: styleList(NOSES) },
  { k: 'mouth', label: 'Bouche', icon: '👄', type: 'style', values: styleList(MOUTHS) },
  { k: 'blush', label: 'Joues', icon: '😊', type: 'style', values: styleList(BLUSH) },
  { k: 'acc', label: 'Accessoire', icon: '🕶️', type: 'style', values: styleList(ACC) },
  { k: 'costume', label: 'Costume', icon: '👕', type: 'style', values: styleList(COSTUMES) },
  { k: 'outfitColor', label: 'Tenue', icon: '🧵', type: 'color', values: colorList(OUTFITC) },
  { k: 'bg', label: 'Fond', icon: '🖼️', type: 'color', values: colorList(BGC) }
];
const FULL_THUMB = ['costume'];   // les autres options s'affichent en gros plan du visage
export const PRESETS = [
  { name: 'Pilote de robot', icon: '🤖', set: { costume: 'mecha', hair: 'spiky', hairColor: '#2b2b2b', eyes: 'cool', brows: 'angry', mouth: 'flat', blush: 'none', acc: 'none', bg: '#d9d4ea' } },
  { name: 'Pirate', icon: '🏴‍☠️', set: { costume: 'pirate', hair: 'short', hairColor: '#2b2b2b', eyes: 'round', brows: 'soft', mouth: 'open', blush: 'none', acc: 'none', skin: '#d99a6c', bg: '#cfe3f3' } },
  { name: 'Idole turquoise', icon: '🎤', set: { costume: 'idol', hair: 'twin', hairColor: '#39c5bb', eyes: 'sparkle', brows: 'soft', mouth: 'smile', blush: 'blush', acc: 'none', eyeColor: '#0ea5a5', bg: '#d8efe0' } },
  { name: 'Ninja', icon: '🥷', set: { costume: 'ninja', hair: 'spiky', hairColor: '#2b2b2b', eyes: 'cool', brows: 'angry', mouth: 'flat', blush: 'none', acc: 'none', bg: '#e9e6f2' } },
  { name: 'Samouraï', icon: '⚔️', set: { costume: 'samourai', hair: 'bald', hairColor: '#2b2b2b', eyes: 'cool', brows: 'angry', mouth: 'flat', blush: 'none', acc: 'none', bg: '#f9d9e4' } },
  { name: 'Super-héros', icon: '🦸', set: { costume: 'hero', hair: 'short', hairColor: '#5a3825', eyes: 'round', brows: 'high', mouth: 'grin', blush: 'none', acc: 'none', bg: '#fde9b8' } },
  { name: 'Magicien', icon: '🧙', set: { costume: 'wizard', hair: 'long', hairColor: '#e5e7eb', eyes: 'sleepy', brows: 'soft', mouth: 'smile', blush: 'none', acc: 'glasses', bg: '#d9d4ea' } }
];

/* ---------- aléatoire / par défaut ---------- */
const rnd = arr => arr[Math.floor(Math.random() * arr.length)];
export function randomAvatar(level = 99) {
  const ok = map => Object.keys(map).filter(k => (map[k].lvl || 1) <= level);
  return { skin: rnd(SKINS.slice(0, 7)), hair: rnd(ok(HAIR)), hairColor: rnd(HAIRC), eyes: rnd(ok(EYES)), eyeColor: rnd(EYEC), brows: rnd(ok(BROWS)), nose: rnd(ok(NOSES)), mouth: rnd(ok(MOUTHS)),
    blush: rnd(ok(BLUSH)), acc: Math.random() < 0.6 ? 'none' : rnd(ok(ACC)), costume: rnd(ok(COSTUMES)), outfitColor: rnd(OUTFITC), bg: rnd(BGC) };
}
export function defaultAvatar(seed = '') {   // même prénom → même personnage de départ
  let h = 7; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pick = (arr, k) => arr[(h >> k) % arr.length];
  return { ...DEFAULT_AVATAR, skin: pick(SKINS.slice(0, 7), 1), hair: pick(['short', 'long', 'bob', 'twin', 'spiky', 'bun', 'ponytail'], 3), hairColor: pick(HAIRC, 5), eyes: pick(['round', 'sparkle', 'cool', 'dot'], 7),
    eyeColor: pick(EYEC, 9), outfitColor: pick(OUTFITC, 11), costume: pick(['tshirt', 'hoodie', 'sailor'], 2), acc: 'none', bg: pick(BGC, 13) };
}

/* ---------- éditeur ---------- */
export class Editor {
  constructor({ cfg, level, unlockAll, els, toast }) {
    this.cfg = { ...DEFAULT_AVATAR, ...(cfg || {}) }; this.level = level; this.unlockAll = !!unlockAll; this.els = els; this.toast = toast; this.tab = 'costume';
    this.render();
  }
  locked(item) { return !this.unlockAll && (item.lvl || 1) > this.level; }
  setTab(k) { this.tab = k; this.render(); }
  pick(v) {
    const part = PARTS.find(p => p.k === this.tab), item = part.values.find(x => x.v === v); if (!item) return;
    if (this.locked(item)) return this.toast('🔒 Débloqué au niveau ' + item.lvl + ' !');
    this.cfg[part.k] = v; this.render();
  }
  preset(i) {
    const p = PRESETS[i], cs = COSTUMES[p.set.costume];
    if (this.locked(cs)) return this.toast('🔒 Ce costume se débloque au niveau ' + cs.lvl + ' !');
    this.cfg = { ...this.cfg, ...p.set }; this.render();
  }
  randomize() { this.cfg = randomAvatar(this.unlockAll ? 99 : this.level); this.render(); }
  render() {
    const { prev, tabs, grid, presets } = this.els, c = this.cfg;
    prev.innerHTML = avatarSvg(c, 'full');
    presets.innerHTML = PRESETS.map((p, i) => `<button class="av-preset${this.locked(COSTUMES[p.set.costume]) ? ' locked' : ''}" data-action="avPreset" data-arg="${i}"><span>${p.icon}</span><small>${p.name}</small></button>`).join('');
    tabs.innerHTML = PARTS.map(p => `<button class="av-tab${p.k === this.tab ? ' on' : ''}" data-action="avTab" data-arg="${p.k}"><span>${p.icon}</span><small>${p.label}</small></button>`).join('');
    const part = PARTS.find(p => p.k === this.tab), full = FULL_THUMB.includes(part.k);
    grid.innerHTML = part.values.map(it => {
      const sel = c[part.k] === it.v ? ' sel' : '';
      if (part.type === 'color') return `<button class="av-sw${sel}" data-action="avPick" data-arg="${it.v}" style="background:${it.v}" aria-label="${it.v}"></button>`;
      const lock = this.locked(it);
      return `<button class="av-opt${sel}${lock ? ' locked' : ''}" data-action="avPick" data-arg="${it.v}"><span class="av-th${full ? ' tall' : ''}">${avatarSvg({ ...c, [part.k]: it.v }, full ? 'full' : 'head')}</span><small>${it.n}${lock ? '<br>🔒 Niv. ' + it.lvl : ''}</small></button>`;
    }).join('');
  }
}

export const AVATAR_CSS = '.av-preview{width:200px;height:300px;margin:0 auto 10px;border-radius:22px;overflow:hidden;border:4px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,.18)}' +
  '.av-presets{display:flex;gap:8px;overflow-x:auto;padding:8px 2px;margin-top:6px}' +
  '.av-preset,.av-tab{flex:none;background:#f3f6f9;border:2px solid transparent;border-radius:14px;padding:6px 10px;display:flex;flex-direction:column;align-items:center;gap:2px;color:#555;box-shadow:none}' +
  '.av-preset span,.av-tab span{font-size:24px;line-height:1.1}.av-preset small,.av-tab small{font-size:11px;font-weight:800}' +
  '.av-preset.locked{opacity:.5}.av-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 10px}.av-tab.on{border-color:#84d8ff;background:#ddf4ff;color:#1899d6}' +
  '.av-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:10px}' +
  '.av-opt{background:#fff;border:2px solid var(--border,#e5e5e5);border-radius:14px;padding:6px;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:none;color:#444}' +
  '.av-opt.sel,.av-sw.sel{border-color:#58cc02;box-shadow:0 0 0 3px rgba(88,204,2,.25)}.av-opt.locked{opacity:.55}' +
  '.av-th{display:block;width:70px;height:70px;border-radius:12px;overflow:hidden}.av-th.tall{height:105px}.av-opt small{font-size:11px;font-weight:700;text-align:center}' +
  '.av-sw{width:100%;aspect-ratio:1/1;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #cbd5e1;padding:0}' +
  '.tav svg,.av svg,.big-av svg{display:block;width:100%;height:100%}.tav{overflow:hidden}' +
  '.av{width:46px;height:46px;border-radius:50%;overflow:hidden;flex:none;display:block}' +
  '.big-av{width:140px;height:210px;margin:4px auto 8px;border-radius:20px;overflow:hidden;border:4px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,.18)}';
