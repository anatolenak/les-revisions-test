// Créateur de personnage « chibi » : dessin en SVG généré par le code (aucune image à envoyer).
// Un avatar = un petit objet { skin, hair, hairColor, eyes, eyeColor, brows, nose, mouth, blush, acc, costume, outfitColor, bg }
// enregistré dans le profil (p.avatarCfg). Les options marquées « lvl » se débloquent au niveau indiqué.

/* ---------- palettes ---------- */
export const SKINS = ['#ffe3d0', '#fbd3b4', '#f2b98f', '#d99a6c', '#b97a4b', '#8a5a3a', '#5e3b26', '#a8dcff', '#b9e6a4', '#e6c8ff'];
export const HAIRC = ['#2b2b2b', '#5a3825', '#8b5a2b', '#d9a441', '#f5d76e', '#e5484d', '#ff8fb1', '#39c5bb', '#3b82f6', '#8b5cf6', '#e5e7eb', '#16a34a'];
export const EYEC = ['#3b2f2f', '#5b3a1e', '#2f6fdd', '#2e9e5b', '#7c3aed', '#d6336c', '#f59f00', '#0ea5a5'];
export const OUTFITC = ['#e63946', '#f77f00', '#fcbf49', '#2a9d8f', '#3b82f6', '#8b5cf6', '#ec4899', '#374151', '#f1f5f9'];
export const BGC = ['#fde68a', '#bfdbfe', '#bbf7d0', '#fbcfe8', '#ddd6fe', '#fed7aa', '#99f6e4', '#e2e8f0', '#fca5a5', '#c7d2fe'];

const INK = '#2b2b2b';
const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
export function shade(hex, p) {          // p < 0 : plus sombre, p > 0 : plus clair
  const n = parseInt(hex.slice(1), 16), f = c => clamp(p < 0 ? c * (1 + p) : c + (255 - c) * p);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(x => x.toString(16).padStart(2, '0')).join('');
}

/* ---------- cheveux ---------- */
const FRINGE_SPIKY = 'M38 98 C32 44 64 22 100 22 C136 22 168 44 162 98 C158 82 152 72 144 66 L132 78 L118 62 L104 78 L90 62 L76 78 L62 66 C54 72 42 84 38 98 Z';
const FRINGE_STRAIGHT = 'M38 98 C32 44 64 22 100 22 C136 22 168 44 162 98 C156 76 140 66 100 66 C60 66 44 76 38 98 Z';
const HAIR = {
  short: { n: 'Court', front: c => `<path d="${FRINGE_SPIKY}" fill="${c}"/>` },
  long: { n: 'Long', back: c => `<path d="M34 98 C24 150 34 196 58 200 L142 200 C166 196 176 150 166 98 Z" fill="${c}"/>`, front: c => `<path d="${FRINGE_STRAIGHT}" fill="${c}"/>` },
  bob: { n: 'Carré', back: c => `<path d="M36 98 C30 140 36 160 50 164 L150 164 C164 160 170 140 164 98 Z" fill="${c}"/>`, front: c => `<path d="${FRINGE_STRAIGHT}" fill="${c}"/>` },
  twin: { n: 'Couettes', back: c => `<path d="M44 74 C6 84 -2 150 22 196 C46 172 56 126 56 92 Z" fill="${c}"/><path d="M156 74 C194 84 202 150 178 196 C154 172 144 126 144 92 Z" fill="${c}"/>`,
    front: c => `<path d="${FRINGE_STRAIGHT}" fill="${c}"/><circle cx="46" cy="80" r="7" fill="#e5484d"/><circle cx="154" cy="80" r="7" fill="#e5484d"/>` },
  ponytail: { n: 'Queue de cheval', back: c => `<path d="M150 62 C190 56 198 120 170 176 C170 130 158 104 148 96 Z" fill="${c}"/>`, front: c => `<path d="${FRINGE_SPIKY}" fill="${c}"/><circle cx="150" cy="66" r="6" fill="#e5484d"/>` },
  bun: { n: 'Chignon', front: c => `<circle cx="100" cy="20" r="19" fill="${c}"/><path d="${FRINGE_STRAIGHT}" fill="${c}"/>` },
  spiky: { n: 'Hérissé', front: c => `<path d="M38 98 L30 54 L56 62 L60 30 L84 52 L100 14 L116 52 L140 30 L144 62 L170 54 L162 98 C156 80 148 72 140 68 L128 80 L116 66 L104 80 L92 66 L80 80 L68 66 L60 68 C50 74 42 84 38 98 Z" fill="${c}"/>` },
  afro: { n: 'Frisé', back: c => `<circle cx="100" cy="72" r="74" fill="${c}"/>`, front: c => `<path d="${FRINGE_SPIKY}" fill="${c}"/>` },
  bald: { n: 'Chauve' }
};

/* ---------- yeux, sourcils, nez, bouche ---------- */
const eyeBase = (c, rx, ry, ir, iry) => `<ellipse rx="${rx}" ry="${ry}" fill="#fff" stroke="${INK}" stroke-width="2"/><ellipse cy="2" rx="${ir}" ry="${iry}" fill="${c}"/><ellipse cy="3" rx="${ir / 2}" ry="${iry * 0.62}" fill="#1b1b1b"/>`;
const EYES = {
  round: { n: 'Grands yeux', f: c => eyeBase(c, 13, 17, 9.5, 13) + `<circle cx="-3.5" cy="-4" r="3.6" fill="#fff"/><circle cx="3.5" cy="6" r="1.8" fill="#fff"/><path d="M-14 -8 Q0 -22 14 -8" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` },
  sparkle: { n: 'Brillants', f: c => eyeBase(c, 13, 17, 11, 14) + `<circle cx="-4" cy="-5" r="4.6" fill="#fff"/><circle cx="4" cy="6" r="2.4" fill="#fff"/><circle cx="5" cy="-8" r="1.6" fill="#fff"/><path d="M-14 -8 Q0 -22 14 -8" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` },
  happy: { n: 'Contents', f: () => `<path d="M-13 6 Q0 -12 13 6" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>` },
  sleepy: { n: 'Endormis', f: () => `<path d="M-13 -1 Q0 10 13 -1" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-13 -1 L-17 -5 M13 -1 L17 -5" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` },
  cool: { n: 'Déterminés', f: c => `<ellipse rx="13" ry="9" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cy="1" r="6.5" fill="${c}"/><circle cy="1" r="3" fill="#1b1b1b"/><circle cx="-2" cy="-2" r="1.8" fill="#fff"/><path d="M-15 -6 L15 -10" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` },
  dot: { n: 'Petits points', f: () => `<ellipse rx="6" ry="8" fill="#222"/><circle cx="-2" cy="-3" r="2" fill="#fff"/>` },
  wink: { n: 'Clin d\'œil', f: (c, side) => side === 'R' ? `<path d="M-13 6 Q0 -12 13 6" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>` : EYES.round.f(c) }
};
const BROWS = {
  soft: { n: 'Doux', f: s => `<path d="M-11 -24 Q0 -30 11 -24" stroke="#3a2a22" stroke-width="3.5" fill="none" stroke-linecap="round"/>` },
  angry: { n: 'Sévères', f: s => `<path d="M${-11 * s} -29 L${10 * s} -20" stroke="#3a2a22" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  high: { n: 'Surpris', f: s => `<path d="M-10 -30 Q0 -38 10 -30" stroke="#3a2a22" stroke-width="3.5" fill="none" stroke-linecap="round"/>` },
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
  blush: { n: 'Joues roses', f: () => `<ellipse cx="60" cy="118" rx="10" ry="6" fill="#ff7a8a" opacity=".45"/><ellipse cx="140" cy="118" rx="10" ry="6" fill="#ff7a8a" opacity=".45"/>` },
  none: { n: 'Aucune', f: () => '' }
};

/* ---------- accessoires (dessinés sur la tête) ---------- */
const ACC = {
  none: { n: 'Aucun', f: () => '' },
  glasses: { n: 'Lunettes rondes', f: () => `<g fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="4"><circle cx="74" cy="100" r="21"/><circle cx="126" cy="100" r="21"/></g><path d="M95 98 Q100 92 105 98 M53 96 L44 92 M147 96 L156 92" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  square: { n: 'Lunettes carrées', f: () => `<g fill="rgba(255,255,255,.18)" stroke="${INK}" stroke-width="4"><rect x="52" y="84" width="44" height="32" rx="7"/><rect x="104" y="84" width="44" height="32" rx="7"/></g><path d="M96 98 L104 98 M52 96 L44 92 M148 96 L156 92" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  sun: { n: 'Lunettes de soleil', f: () => `<g fill="#1f2937" stroke="${INK}" stroke-width="4"><rect x="50" y="84" width="48" height="30" rx="12"/><rect x="102" y="84" width="48" height="30" rx="12"/></g><path d="M98 96 L102 96" stroke="${INK}" stroke-width="4"/><path d="M58 92 L68 92 M110 92 L120 92" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/>` },
  headphones: { n: 'Casque audio', f: () => `<path d="M42 100 C36 28 164 28 158 100" stroke="#444" stroke-width="8" fill="none" stroke-linecap="round"/><rect x="32" y="88" width="16" height="36" rx="8" fill="#e5484d"/><rect x="152" y="88" width="16" height="36" rx="8" fill="#e5484d"/>` },
  catears: { n: 'Oreilles de chat', f: (c, hc) => `<path d="M48 64 L44 12 L86 40 Z" fill="${hc}" stroke="${shade(hc, -0.3)}" stroke-width="3" stroke-linejoin="round"/><path d="M152 64 L156 12 L114 40 Z" fill="${hc}" stroke="${shade(hc, -0.3)}" stroke-width="3" stroke-linejoin="round"/><path d="M55 50 L53 26 L72 40 Z M145 50 L147 26 L128 40 Z" fill="#ffb3c1"/>` },
  bunny: { n: 'Oreilles de lapin', f: (c, hc) => `<g stroke="${shade(hc, -0.3)}" stroke-width="3"><ellipse cx="72" cy="12" rx="12" ry="34" transform="rotate(-12 72 12)" fill="${hc}"/><ellipse cx="128" cy="12" rx="12" ry="34" transform="rotate(12 128 12)" fill="${hc}"/></g><ellipse cx="72" cy="14" rx="5.5" ry="24" transform="rotate(-12 72 14)" fill="#ffb3c1"/><ellipse cx="128" cy="14" rx="5.5" ry="24" transform="rotate(12 128 14)" fill="#ffb3c1"/>` },
  flower: { n: 'Fleur', f: () => `<g transform="translate(146 48)"><g fill="#ff8fb1" stroke="#e0527f" stroke-width="1.6"><circle cx="0" cy="-10" r="8"/><circle cx="10" cy="-3" r="8"/><circle cx="6" cy="9" r="8"/><circle cx="-6" cy="9" r="8"/><circle cx="-10" cy="-3" r="8"/></g><circle r="6" fill="#ffd23f" stroke="#c9961a" stroke-width="1.6"/></g>` },
  eyepatch: { n: 'Cache-œil', lvl: 3, f: () => `<path d="M40 84 L160 72" stroke="#222" stroke-width="4"/><ellipse cx="74" cy="100" rx="18" ry="21" fill="#222" stroke="#000" stroke-width="2"/>` },
  halo: { n: 'Auréole', lvl: 3, f: () => `<ellipse cx="100" cy="14" rx="36" ry="9" fill="none" stroke="#ffd23f" stroke-width="7"/>` },
  crown: { n: 'Couronne', lvl: 4, f: () => `<path d="M62 44 L70 14 L86 32 L100 8 L114 32 L130 14 L138 44 Z" fill="#ffd23f" stroke="#c9961a" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="28" r="5" fill="#e5484d"/><circle cx="76" cy="34" r="3.5" fill="#3b82f6"/><circle cx="124" cy="34" r="3.5" fill="#3b82f6"/>` }
};

/* ---------- costumes (inspirés des univers manga : pilote de robot, pirate, idole… ; dessins originaux) ---------- */
const SHIRT = c => `<path d="M34 200 C34 170 62 154 100 154 C138 154 166 170 166 200 Z" fill="${c}"/>`;
const star = (cx, cy, r, fill) => { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push((cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1)); } return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`; };
const COSTUMES = {
  tshirt: { n: 'T-shirt', lvl: 1, body: o => SHIRT(o), collar: o => `<path d="M84 154 Q100 172 116 154" stroke="${shade(o, -0.25)}" stroke-width="4" fill="none"/>` },
  hoodie: { n: 'Sweat à capuche', lvl: 1, back: o => `<path d="M44 164 C44 130 70 120 100 120 C130 120 156 130 156 164 Z" fill="${shade(o, -0.18)}"/>`, body: o => SHIRT(o), collar: o => `<path d="M84 154 Q100 174 116 154" stroke="${shade(o, -0.3)}" stroke-width="4" fill="none"/><path d="M92 164 L90 190 M108 164 L110 190" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },
  sailor: { n: 'Uniforme marin', lvl: 1, body: () => SHIRT('#2b3a67'), collar: () => `<path d="M62 158 L100 184 L138 158 L150 170 L100 200 L50 170 Z" fill="#fff" stroke="#2b3a67" stroke-width="2" stroke-linejoin="round"/><path d="M92 178 L100 170 L108 178 L116 192 L100 184 L84 192 Z" fill="#e5484d"/>` },
  pirate: { n: 'Pirate au chapeau de paille', lvl: 2, body: () => SHIRT('#e63946'), collar: sk => `<path d="M86 154 L100 198 L114 154 Z" fill="${sk}"/><circle cx="84" cy="180" r="3" fill="#ffd23f"/><circle cx="116" cy="180" r="3" fill="#ffd23f"/>`,
    head: () => `<ellipse cx="100" cy="58" rx="86" ry="18" fill="#e9c46a" stroke="#b8892b" stroke-width="3"/><path d="M56 56 C56 12 144 12 144 56 Z" fill="#f2d06b" stroke="#b8892b" stroke-width="3"/><path d="M57 50 C80 60 120 60 143 50 L144 40 C120 50 80 50 56 40 Z" fill="#d62828"/>` },
  idol: { n: 'Idole du futur', lvl: 2, body: () => SHIRT('#4b5563') + `<rect x="22" y="172" width="28" height="28" rx="9" fill="#b8c0cc"/><rect x="150" y="172" width="28" height="28" rx="9" fill="#b8c0cc"/>`, collar: () => `<path d="M94 156 L106 156 L110 188 L100 196 L90 188 Z" fill="#39c5bb"/><path d="M84 154 Q100 168 116 154" stroke="#e5e7eb" stroke-width="4" fill="none"/>`,
    head: () => `<path d="M46 100 C40 34 160 34 154 100" stroke="#4a4a4a" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="36" y="90" width="15" height="30" rx="7" fill="#39c5bb"/><rect x="149" y="90" width="15" height="30" rx="7" fill="#39c5bb"/><path d="M44 118 Q50 142 78 138" stroke="#4a4a4a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="80" cy="138" r="4.5" fill="#4a4a4a"/>` },
  ninja: { n: 'Ninja', lvl: 2, body: () => SHIRT('#243b6b') + `<path d="M36 190 L164 190" stroke="#e5484d" stroke-width="9"/>`, collar: () => `<path d="M84 154 Q100 170 116 154" stroke="#16264a" stroke-width="5" fill="none"/>`,
    mask: () => `<path d="M46 112 Q100 102 154 112 L152 136 C140 154 60 154 48 136 Z" fill="#243b6b"/><path d="M60 122 Q100 114 140 122" stroke="#16264a" stroke-width="2" fill="none"/>`,
    head: () => `<path d="M42 72 L158 72" stroke="#243b6b" stroke-width="12"/><rect x="76" y="58" width="48" height="28" rx="5" fill="#aeb8c4" stroke="#6b7684" stroke-width="2.5"/><path d="M92 72 L108 72 M100 64 L100 80" stroke="#6b7684" stroke-width="3" stroke-linecap="round"/>` },
  mecha: { n: 'Pilote de robot', lvl: 3, body: () => SHIRT('#f4f6fa') + `<rect x="30" y="160" width="32" height="28" rx="7" fill="#2f5fc4"/><rect x="138" y="160" width="32" height="28" rx="7" fill="#2f5fc4"/>`, collar: () => `<path d="M80 156 L120 156 L116 190 L84 190 Z" fill="#d83a34"/><rect x="93" y="168" width="14" height="7" rx="2" fill="#ffd23f"/><path d="M86 154 Q100 166 114 154" stroke="#2f5fc4" stroke-width="5" fill="none"/>`,
    head: () => `<path d="M42 76 C62 58 138 58 158 76" stroke="#2f5fc4" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M100 64 L80 20 L92 18 L100 42 L108 18 L120 20 Z" fill="#ffd23f" stroke="#a07a00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="68" r="5.5" fill="#38c172" stroke="#1f7a45" stroke-width="2"/>` },
  samourai: { n: 'Samouraï', lvl: 3, body: () => SHIRT('#8b1e2d') + `<rect x="34" y="184" width="132" height="16" fill="#1f1f1f"/>`, collar: () => `<path d="M82 154 L100 192 L118 154" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>`,
    head: (sk, hc) => `<ellipse cx="100" cy="16" rx="13" ry="11" fill="${hc}"/><rect x="93" y="22" width="14" height="9" rx="2" fill="#e5484d"/>` },
  hero: { n: 'Super-héros', lvl: 4, back: () => `<path d="M22 200 C12 160 48 146 100 146 C152 146 188 160 178 200 Z" fill="#d62828"/>`, body: () => SHIRT('#2563eb'), collar: () => star(100, 178, 14, '#ffd23f') + `<path d="M84 154 Q100 168 116 154" stroke="#1e40af" stroke-width="4" fill="none"/>`,
    under: () => `<path d="M48 92 Q100 74 152 92 L150 114 Q100 100 50 114 Z" fill="#d62828"/>` },
  wizard: { n: 'Magicien', lvl: 4, body: () => SHIRT('#6d3fb5') + `<circle cx="60" cy="184" r="3" fill="#ffd23f"/><circle cx="140" cy="178" r="3" fill="#ffd23f"/><circle cx="76" cy="196" r="2.4" fill="#ffd23f"/>`, collar: () => `<path d="M84 154 Q100 170 116 154" stroke="#ffd23f" stroke-width="4" fill="none"/>`,
    head: () => `<path d="M40 68 Q100 52 160 68 L112 8 Q100 -6 88 8 Z" fill="#6d3fb5" stroke="#4b2a85" stroke-width="3" stroke-linejoin="round"/><path d="M50 64 Q100 52 150 64" stroke="#ffd23f" stroke-width="7" fill="none"/>` + star(100, 34, 9, '#ffd23f') },
  astro: { n: 'Astronaute', lvl: 5, body: () => SHIRT('#f1f5f9') + `<rect x="34" y="180" width="132" height="10" fill="#f97316"/>`, collar: () => `<rect x="86" y="164" width="28" height="12" rx="3" fill="#cbd5e1"/><circle cx="94" cy="170" r="3" fill="#ef4444"/><circle cx="106" cy="170" r="3" fill="#22c55e"/>`,
    head: () => `<ellipse cx="100" cy="94" rx="70" ry="66" fill="rgba(186,230,253,.2)" stroke="#cbd5e1" stroke-width="6"/><path d="M52 64 Q64 44 86 36" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/><path d="M42 150 Q100 180 158 150" stroke="#cbd5e1" stroke-width="10" fill="none"/>` },
  chef: { n: 'Cuisinier', lvl: 5, body: () => SHIRT('#ffffff') + `<path d="M34 200 C34 170 62 154 100 154 C138 154 166 170 166 200" fill="none" stroke="#e2e8f0" stroke-width="3"/>`, collar: () => `<path d="M84 154 L100 166 L116 154 L112 166 L100 174 L88 166 Z" fill="#e5484d"/><circle cx="92" cy="182" r="3" fill="#9aa5b1"/><circle cx="108" cy="182" r="3" fill="#9aa5b1"/><circle cx="92" cy="194" r="3" fill="#9aa5b1"/><circle cx="108" cy="194" r="3" fill="#9aa5b1"/>`,
    head: () => `<path d="M62 54 L66 30 C44 30 42 0 68 4 C76 -4 92 -4 100 4 C108 -4 124 -4 132 4 C158 0 156 30 134 30 L138 54 Z" fill="#fff" stroke="#cbd5e1" stroke-width="3" stroke-linejoin="round"/>` }
};

/* ---------- dessin ---------- */
export const DEFAULT_AVATAR = { skin: SKINS[1], hair: 'short', hairColor: HAIRC[1], eyes: 'round', eyeColor: EYEC[2], brows: 'soft', nose: 'dot', mouth: 'smile', blush: 'blush', acc: 'none', costume: 'tshirt', outfitColor: OUTFITC[4], bg: BGC[1] };
const pickOf = (map, k, dflt) => map[k] || map[dflt];
export function avatarSvg(cfg) {
  const a = { ...DEFAULT_AVATAR, ...(cfg || {}) };
  const hair = pickOf(HAIR, a.hair, 'short'), eyes = pickOf(EYES, a.eyes, 'round'), brows = pickOf(BROWS, a.brows, 'soft');
  const nose = pickOf(NOSES, a.nose, 'dot'), mouth = pickOf(MOUTHS, a.mouth, 'smile'), blush = pickOf(BLUSH, a.blush, 'none');
  const acc = pickOf(ACC, a.acc, 'none'), cos = pickOf(COSTUMES, a.costume, 'tshirt');
  const sk = a.skin, o = a.outfitColor, hc = a.hairColor, ec = a.eyeColor;
  const eye = (x, side) => `<g transform="translate(${x} 100)">${eyes.f(ec, side)}</g>`;
  const brow = (x, s) => `<g transform="translate(${x} 100)">${brows.f(s)}</g>`;
  const costumeArg = cos === COSTUMES.pirate || cos === COSTUMES.samourai ? [sk, hc] : [o, hc];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="Avatar">` +
    `<rect width="200" height="200" fill="${a.bg}"/>` +
    (cos.back ? cos.back(o) : '') + (hair.back ? hair.back(hc) : '') +
    cos.body(o) +
    `<rect x="88" y="136" width="24" height="26" fill="${shade(sk, -0.1)}"/>` +
    (cos.collar ? cos.collar(cos === COSTUMES.pirate ? sk : o) : '') +
    `<ellipse cx="43" cy="100" rx="8" ry="11" fill="${sk}" stroke="${shade(sk, -0.2)}" stroke-width="2"/><ellipse cx="157" cy="100" rx="8" ry="11" fill="${sk}" stroke="${shade(sk, -0.2)}" stroke-width="2"/>` +
    `<ellipse cx="100" cy="94" rx="58" ry="54" fill="${sk}" stroke="${shade(sk, -0.18)}" stroke-width="2"/>` +
    (cos.under ? cos.under() : '') +
    blush.f() + eye(74, 'L') + eye(126, 'R') + nose.f(sk) + mouth.f() +
    (cos.mask ? cos.mask() : '') +
    (hair.front ? hair.front(hc) : '') +
    brow(74, 1) + brow(126, -1) +      // sourcils par-dessus la frange, comme en manga

    (cos.head ? cos.head(sk, hc) : '') +
    acc.f(o, hc) +
    `</svg>`;
}

/* ---------- options affichées dans l'éditeur ---------- */
const styleList = (map) => Object.keys(map).map(v => ({ v, n: map[v].n, lvl: map[v].lvl || 1 }));
const colorList = (arr) => arr.map(v => ({ v }));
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
// Tenues complètes : un clic règle costume, cheveux, yeux, bouche…
export const PRESETS = [
  { name: 'Pilote de robot', icon: '🤖', set: { costume: 'mecha', hair: 'spiky', hairColor: '#2b2b2b', eyes: 'cool', brows: 'angry', mouth: 'flat', blush: 'none', acc: 'none', bg: '#c7d2fe' } },
  { name: 'Pirate', icon: '🏴‍☠️', set: { costume: 'pirate', hair: 'short', hairColor: '#2b2b2b', eyes: 'round', brows: 'soft', mouth: 'open', blush: 'none', acc: 'none', bg: '#bfdbfe' } },
  { name: 'Idole turquoise', icon: '🎤', set: { costume: 'idol', hair: 'twin', hairColor: '#39c5bb', eyes: 'sparkle', brows: 'soft', mouth: 'smile', blush: 'blush', acc: 'none', eyeColor: '#0ea5a5', bg: '#99f6e4' } },
  { name: 'Ninja', icon: '🥷', set: { costume: 'ninja', hair: 'spiky', hairColor: '#2b2b2b', eyes: 'cool', brows: 'angry', mouth: 'flat', blush: 'none', acc: 'none', bg: '#e2e8f0' } },
  { name: 'Samouraï', icon: '⚔️', set: { costume: 'samourai', hair: 'bald', hairColor: '#2b2b2b', eyes: 'cool', brows: 'angry', mouth: 'flat', blush: 'none', acc: 'none', bg: '#fca5a5' } },
  { name: 'Super-héros', icon: '🦸', set: { costume: 'hero', hair: 'short', hairColor: '#5a3825', eyes: 'round', brows: 'high', mouth: 'grin', blush: 'none', acc: 'none', bg: '#fde68a' } },
  { name: 'Magicien', icon: '🧙', set: { costume: 'wizard', hair: 'long', hairColor: '#e5e7eb', eyes: 'sleepy', brows: 'soft', mouth: 'smile', blush: 'none', acc: 'glasses', bg: '#ddd6fe' } }
];

/* ---------- aléatoire / par défaut ---------- */
const rnd = arr => arr[Math.floor(Math.random() * arr.length)];
export function randomAvatar(level = 99) {
  const ok = map => Object.keys(map).filter(k => (map[k].lvl || 1) <= level);
  return { skin: rnd(SKINS.slice(0, 7)), hair: rnd(ok(HAIR)), hairColor: rnd(HAIRC), eyes: rnd(ok(EYES)), eyeColor: rnd(EYEC), brows: rnd(ok(BROWS)), nose: rnd(ok(NOSES)), mouth: rnd(ok(MOUTHS)),
    blush: rnd(ok(BLUSH)), acc: Math.random() < 0.7 ? 'none' : rnd(ok(ACC)), costume: rnd(ok(COSTUMES)), outfitColor: rnd(OUTFITC), bg: rnd(BGC) };
}
export function defaultAvatar(seed = '') {   // même prénom → même personnage de départ
  let h = 7; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pick = (arr, k) => arr[(h >> k) % arr.length];
  return { ...DEFAULT_AVATAR, skin: pick(SKINS.slice(0, 7), 1), hair: pick(['short', 'long', 'bob', 'twin', 'spiky', 'bun', 'ponytail'], 3), hairColor: pick(HAIRC, 5), eyes: pick(['round', 'sparkle', 'cool', 'dot'], 7),
    eyeColor: pick(EYEC, 9), outfitColor: pick(OUTFITC, 11), bg: pick(BGC, 13) };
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
    prev.innerHTML = avatarSvg(c);
    presets.innerHTML = PRESETS.map((p, i) => `<button class="av-preset${this.locked(COSTUMES[p.set.costume]) ? ' locked' : ''}" data-action="avPreset" data-arg="${i}"><span>${p.icon}</span><small>${p.name}</small></button>`).join('');
    tabs.innerHTML = PARTS.map(p => `<button class="av-tab${p.k === this.tab ? ' on' : ''}" data-action="avTab" data-arg="${p.k}"><span>${p.icon}</span><small>${p.label}</small></button>`).join('');
    const part = PARTS.find(p => p.k === this.tab);
    grid.innerHTML = part.values.map(it => {
      const sel = c[part.k] === it.v ? ' sel' : '';
      if (part.type === 'color') return `<button class="av-sw${sel}" data-action="avPick" data-arg="${it.v}" style="background:${it.v}" aria-label="${it.v}"></button>`;
      const lock = this.locked(it);
      return `<button class="av-opt${sel}${lock ? ' locked' : ''}" data-action="avPick" data-arg="${it.v}"><span class="av-th">${avatarSvg({ ...c, [part.k]: it.v })}</span><small>${it.n}${lock ? '<br>🔒 Niv. ' + it.lvl : ''}</small></button>`;
    }).join('');
  }
}

export const AVATAR_CSS = '.avsvg{display:block;width:100%;height:100%}' +
  '.av-preview{width:190px;height:190px;margin:0 auto 10px;border-radius:50%;overflow:hidden;border:4px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,.18)}' +
  '.av-presets{display:flex;gap:8px;overflow-x:auto;padding:8px 2px;margin-top:6px}' +
  '.av-preset,.av-tab{flex:none;background:#f3f6f9;border:2px solid transparent;border-radius:14px;padding:6px 10px;display:flex;flex-direction:column;align-items:center;gap:2px;color:#555;box-shadow:none}' +
  '.av-preset span,.av-tab span{font-size:24px;line-height:1.1}.av-preset small,.av-tab small{font-size:11px;font-weight:800}' +
  '.av-preset.locked{opacity:.5}.av-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 10px}.av-tab.on{border-color:#84d8ff;background:#ddf4ff;color:#1899d6}' +
  '.av-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:10px}' +
  '.av-opt{background:#fff;border:2px solid var(--border,#e5e5e5);border-radius:14px;padding:6px;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:none;color:#444}' +
  '.av-opt.sel,.av-sw.sel{border-color:#58cc02;box-shadow:0 0 0 3px rgba(88,204,2,.25)}.av-opt.locked{opacity:.55}' +
  '.av-th{display:block;width:70px;height:70px;border-radius:12px;overflow:hidden}.av-opt small{font-size:11px;font-weight:700;text-align:center}' +
  '.av-sw{width:100%;aspect-ratio:1/1;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #cbd5e1;padding:0}' +
  '.tav svg,.av svg,.big-av svg{display:block;width:100%;height:100%}.tav{overflow:hidden}' +
  '.av{width:46px;height:46px;border-radius:50%;overflow:hidden;flex:none;display:block}' +
  '.big-av{width:130px;height:130px;margin:4px auto 8px;border-radius:50%;overflow:hidden;border:4px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,.18)}';
