// La papeterie commune à Cours (cahier.js, carnet.js) et à Flashcards (cartes.js), d'après la maquette validée par Damien
// le 23 déc. 2026 : la trousse (quatre feutres et une gomme), les dessins de couverture en pixels, et les traits de
// surligneur d'une carte. Un trait = [début, fin, couleur] dans le texte ; sans couleur (anciennes cartes), il est jaune.
// Les textes viennent des gens : toujours posés avec textContent. Utilise el et button (dashboard.html).
const PAP_COULEURS = { jaune: ['#ffe34d', '#e0bb00'], rose: ['#ffadc9', '#e5709a'], vert: ['#aeeb9b', '#66bd4c'], bleu: ['#a3d8ff', '#4fa3dd'] };
const papCouleur = c => Object.hasOwn(PAP_COULEURS, c) ? c : 'jaune';
const papCalme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const papHasard = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

// --- Traits -------------------------------------------------------------------------------------------------------
// Passe un feutre (ou la gomme : couleur null) de a à b : ce qu'il y avait dessous est remplacé, le reste est gardé.
function papTrait(texte, traits, a, b, couleur) {
  const out = [];
  for (const [x, y, c] of traits) {
    if (y <= a || x >= b) { out.push([x, y, papCouleur(c)]); continue; }
    if (x < a) out.push([x, a, papCouleur(c)]);
    if (y > b) out.push([b, y, papCouleur(c)]);
  }
  if (couleur) out.push([a, b, couleur]);
  const net = [];
  for (let [x, y, c] of out.sort((p, q) => p[0] - q[0])) {
    while (x < y && /\s/.test(texte[x])) x++;
    while (y > x && /\s/.test(texte[y - 1])) y--;
    if (x >= y) continue;
    const avant = net.at(-1);
    // Deux traits voisins de la même couleur n'en font qu'un, espace comprise.
    if (avant && avant[2] === c && !texte.slice(avant[1], x).trim()) avant[1] = y;
    else net.push([x, y, c]);
  }
  return net;
}
// Le texte a été modifié : chaque trait suit ses mots, et disparaît avec eux.
function papSuivre(traits, avant, apres) {
  let d = 0, f = 0;
  const max = Math.min(avant.length, apres.length);
  while (d < max && avant[d] === apres[d]) d++;
  while (f < max - d && avant[avant.length - 1 - f] === apres[apres.length - 1 - f]) f++;
  const fin = avant.length - f, saut = apres.length - avant.length;
  const place = (n, bord) => n <= d ? n : n >= fin ? n + saut : bord;
  return traits.map(([x, y, c]) => [place(x, fin + saut), place(y, d), c]).filter(([x, y]) => x < y);
}
// Un trait commence et finit sur un mot entier, sans la ponctuation autour.
function papMots(texte, a, b) {
  const mot = c => c !== undefined && /[\p{L}\p{N}]/u.test(c);
  while (a < b && !mot(texte[a])) a++;
  while (b > a && !mot(texte[b - 1])) b--;
  if (a >= b) return null;
  while (mot(texte[a - 1])) a--;
  while (mot(texte[b])) b++;
  return [a, b];
}

// Un texte avec ses traits. cache : les passages surlignés sont pleins, un appui les montre. mots : chaque mot est un
// élément à part, pour savoir lequel est sous le doigt. muet : les passages cachés ne se touchent pas (recto d'une carte).
function papTexte(p, texte, traits, { cache = false, vus = new Set(), neuf = null, muet = false } = {}) {
  const mots = (a, b) => texte.slice(a, b).split(/(\s+)/).filter(Boolean).map(t => {
    const n = el('span', /\S/.test(t) ? 'pap-mot' : '', t);
    n.dataset.a = a;
    n.dataset.b = a += t.length;
    return n;
  });
  const out = [];
  let at = 0;
  traits.forEach(([a, b, c], i) => {
    out.push(...mots(at, a));
    const m = el('mark', 'pap-trait');
    m.dataset.c = papCouleur(c);
    m.dataset.i = i;
    if (neuf && a <= neuf[0] && b >= neuf[1]) m.classList.add('pap-neuf');
    m.append(...mots(a, b));
    if (cache && !vus.has(i)) { m.classList.add('pap-cache'); m.setAttribute('aria-label', muet ? 'mot masqué' : 'Montrer le passage caché'); m.setAttribute('role', muet ? 'img' : 'button'); if (!muet) m.tabIndex = 0; }
    out.push(m);
    at = b;
  });
  out.push(...mots(at, texte.length));
  p.replaceChildren(...out);
}
// Glisser sur les mots pour les surligner. lire() rend { texte, traits, stylo, cache } ; poser(traits, [a, b]) les garde ;
// montrer(i) dévoile un passage caché.
function papGlisser(p, { lire, poser, montrer }) {
  let g = null;
  const sous = e => {
    const m = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pap-mot');
    return m && p.contains(m) ? [+m.dataset.a, +m.dataset.b] : null;
  };
  const bornes = () => papMots(lire().texte, Math.min(g.a[0], g.b[0]), Math.max(g.a[1], g.b[1]));
  const essai = () => {
    const { texte, traits, stylo } = lire(), b = bornes();
    papTexte(p, texte, b ? papTrait(texte, traits, ...b, stylo === 'gomme' ? null : stylo) : traits);
  };
  const cachee = e => { const m = e.target.closest?.('.pap-cache'); if (m) { e.preventDefault(); e.stopPropagation(); montrer(+m.dataset.i); } return !!m; };
  p.addEventListener('pointerdown', e => {
    if (e.button || lire().cache || !lire().stylo) return;
    const m = sous(e);
    if (!m) return;
    g = { a: m, b: m, id: e.pointerId };
    try { p.setPointerCapture(e.pointerId); } catch {} // les mots sont redessinés sous le doigt : le geste reste au paragraphe
    if (e.pointerType !== 'touch') { e.preventDefault(); essai(); }
  });
  p.addEventListener('pointermove', e => {
    if (g?.id !== e.pointerId) return;
    const m = sous(e);
    if (m && (m[0] !== g.b[0] || e.pointerType === 'touch')) { g.b = m; essai(); }
  });
  const fin = garde => e => {
    if (g?.id !== e.pointerId) return;
    const b = bornes(), { texte, traits, stylo } = lire();
    g = null;
    // Le doigt est parti faire défiler : rien n'est surligné.
    if (garde && b) poser(papTrait(texte, traits, ...b, stylo === 'gomme' ? null : stylo), b);
    else papTexte(p, texte, traits);
  };
  // Sur la page : relâcher en dehors du texte termine quand même le trait.
  const leve = fin(true), annule = fin(false);
  p.addEventListener('pointerdown', () => { addEventListener('pointerup', leve, { once: true }); addEventListener('pointercancel', annule, { once: true }); });
  p.addEventListener('click', cachee);
  p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') cachee(e); });
}

// --- La trousse ---------------------------------------------------------------------------------------------------
// Un appui prend un feutre, un deuxième le repose. change(stylo) est appelé à chaque fois. appui(k) rend true quand il a
// servi le feutre à autre chose (surligner la sélection) : il reste alors pris.
const PAP_STYLOS = [['jaune', 'Feutre jaune'], ['rose', 'Feutre rose'], ['vert', 'Feutre vert'], ['bleu', 'Feutre bleu'], ['gomme', 'Gomme']];
function papTrousse({ stylo = 'jaune', change = () => {}, appui = () => false } = {}) {
  const node = el('div', 'pap-trousse');
  node.setAttribute('role', 'group');
  node.ariaLabel = 'Feutres';
  let pris = stylo;
  const dessin = k => k === 'gomme'
    ? '<rect x="7" y="14" width="30" height="60" rx="7" fill="#f3f3f1"/><rect x="5" y="46" width="34" height="120" rx="4" fill="#5b6b7a"/><rect x="5" y="58" width="34" height="7" fill="#fff"/>'
    : `<path d="M16 4L29 0V22H16Z" fill="${PAP_COULEURS[k][1]}"/><path d="M12 20H32V36H12Z" fill="#f3f3f1"/><rect x="6" y="34" width="32" height="130" rx="7" fill="${PAP_COULEURS[k][0]}"/><rect x="6" y="58" width="32" height="7" fill="${PAP_COULEURS[k][1]}"/>`;
  const btns = PAP_STYLOS.map(([k, nom]) => {
    const b = button('pap-stylo', '', () => prendre(!appui(k) && pris === k ? null : k));
    b.innerHTML = `<svg aria-hidden="true" width="44" height="150" viewBox="0 0 44 150">${dessin(k)}</svg>`;
    b.ariaLabel = nom;
    b.dataset.stylo = k;
    b.addEventListener('pointerdown', e => e.preventDefault()); // la sélection du texte reste en place
    return b;
  });
  node.append(...btns);
  const peindre = () => { for (const b of btns) b.setAttribute('aria-pressed', b.dataset.stylo === pris); };
  function prendre(k) { pris = k; peindre(); change(k); }
  peindre();
  return { node, get stylo() { return pris; }, prendre };
}

// --- Dessins de couverture ----------------------------------------------------------------------------------------
// Tirés de la matière ; matière inconnue : son initiale. Chaque pixel : [x, y, ombre].
const PAP_LETTRES = { A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31] };
const PAP_DESSINS = {
  adn() { const l = []; for (let y = 0; y < 22; y++) { const s = Math.sin(y * .42 + .5), a = Math.round(7 + 6 * s), b = Math.round(7 - 6 * s); if (y % 3 === 1) for (let x = Math.min(a, b) + 2; x < Math.max(a, b) - 1; x++) l.push([x, y, 1]); for (const x of [a, b]) l.push([x, y, 0], [x + 1, y, 0]); } return [16, 22, l]; },
  bastille() { const l = []; for (const [x0, h] of [[0, 17], [7, 22], [14, 17]]) for (let x = 0; x < 6; x++) for (let y = 22 - h; y < 22; y++) { if (y < 24 - h && x > 1 && x < 4) continue; if (x > 1 && x < 4 && y > 26 - h && y < 30 - h) continue; if (x0 === 7 && x > 1 && x < 4 && y > 16) continue; l.push([x0 + x, y, 0]); } for (const a of [6, 13]) for (let y = 10; y < 22; y++) l.push([a, y, 1]); return [20, 22, l]; },
  courbe() { const l = []; for (let y = 0; y < 22; y++) l.push([2, y, 1]); for (let x = 0; x < 20; x++) if (x !== 2) l.push([x, 19, 1]); let av = null; for (let x = 4; x < 20; x++) { const y = Math.round(16 - 14 * Math.exp(-(((x - 11.5) / 3.4) ** 2))); for (let k = Math.min(y, av ?? y); k <= Math.max(y, av ?? y); k++) l.push([x, k, 0]); av = y; } return [20, 22, l]; },
  initiale(c) { const l = []; PAP_LETTRES[c].forEach((r, y) => { for (let x = 0; x < 5; x++) if (r >> (4 - x) & 1) for (let i = 0; i < 9; i++) l.push([x * 3 + i % 3, y * 3 + Math.floor(i / 3), 0]); }); return [15, 21, l]; },
};
function papDessin(nom) {
  const plat = nom.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const lettre = /[a-z]/.exec(plat)?.[0].toUpperCase() ?? 'C';
  const [w, h, px] = /biolog|\bsvt\b|cellule|genetique|\badn\b/.test(plat) ? PAP_DESSINS.adn() : /histoire|revolution/.test(plat) ? PAP_DESSINS.bastille()
    : /\bmath|fonction|algebre|statisti|analyse/.test(plat) ? PAP_DESSINS.courbe() : PAP_DESSINS.initiale(lettre);
  const box = el('span', 'pap-dessin');
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" style="--w:${w};--h:${h}">${px.map(([x, y, o]) => `<rect x="${x}" y="${y}" width=".82" height=".82"${o ? ' class="pap-ombre"' : ''}${papHasard(x + 3, y + 7) > .94 ? ` data-vif style="--d:${-Math.round(papHasard(x, y) * 3600)}ms"` : ''}/>`).join('')}</svg>`;
  return box;
}
const PAP_ICONES = {
  retour: '<path d="M15 4l-8 8 8 8"/>', fermer: '<path d="M5 5l14 14M19 5L5 19"/>', tourner: '<path d="M4 9h11a5 5 0 0 1 0 10h-4M8 5L4 9l4 4"/>',
  plus: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
};
function papIcone(cls, d, nom, fn) {
  const b = button(`pap-icone ${cls}`, '', fn);
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${PAP_ICONES[d]}</svg>`;
  b.ariaLabel = nom;
  return b;
}
