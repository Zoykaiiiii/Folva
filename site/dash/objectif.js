// Objectif de l'année : un nombre à atteindre, une case par jour qui s'allume quand on avance, un dessin en pixels qui se remplit.
// Maquette validée par Damien le 23 déc. 2026 : petit, grand, ouvert, vide, atteint, dans les 4 thèmes.
// - Un seul objectif par widget ; on en suit plusieurs en ajoutant le widget plusieurs fois (OBJECTIFS_MAX, dashboard.html).
// - L'année commence le jour où l'objectif est choisi. Un jour sans avancer reste neutre : ni rouge, ni série perdue.
// - « J'ai lu » (livres) allume la case du jour d'un ton plus clair, sans compter un livre.
// Enregistré dans widget_state : { v, cle, titre?, N, n, debut, jours, peu, fini?, avant? }. jours et peu sont des rangs comptés
// depuis debut (0 = le premier jour) ; avant garde l'état d'avant le dernier geste, pour « Annuler » le jour même.
// Couleurs et polices : dash/objectif.css. Ici, les données (testées par tests/objectif.test.cjs), la géométrie et les gestes.
// Utilise Q (quotidien/core.js), el, button, REDUCED_MOTION et qEcouter, lus au moment de l'appel.

const OBJECTIF = (() => {
  const JOURS = 365, MAX = 999999, TITRE_MAX = 30, RELANCE = 7;
  // saut : ce que − et + changent dans le nombre à atteindre. zvi : sa relance ; la réponse « C'est fait » avance d'un cran.
  const MODELES = {
    livres: { dessin: 'livres', nom: 'Livres', mot: 'livres', un: 'livre', N: 12, saut: 1, zvi: 'On lit quelques pages ce soir ?' },
    euros: { dessin: 'tirelire', nom: 'Économies', mot: '€', un: '€', N: 1000, saut: 100, zvi: 'On met {pas} € de côté ? Même petit, ça compte.' },
    courses: { dessin: 'basket', nom: 'Courses', mot: 'courses', un: 'course', N: 100, saut: 10, zvi: 'On va courir, même dix minutes ?' },
    seances: { dessin: 'haltere', nom: 'Sport', mot: 'séances', un: 'séance', N: 80, saut: 10, zvi: 'Une petite séance ?' },
    pages: { dessin: 'crayon', nom: 'Écriture', mot: 'pages', un: 'page', N: 200, saut: 10, zvi: 'On écrit une page ?' },
    voyages: { dessin: 'avion', nom: 'Voyages', mot: 'voyages', un: 'voyage', N: 4, saut: 1, zvi: 'Un voyage depuis la dernière fois ?' },
    morceaux: { dessin: 'note', nom: 'Musique', mot: 'morceaux', un: 'morceau', N: 20, saut: 1, zvi: 'On apprend un nouveau morceau ?' },
    autre: { dessin: 'etoile', nom: 'Autre', mot: '', un: '', N: 50, saut: 5, zvi: '« {titre} », on avance un peu ?' },
  };
  const milliers = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');
  const entier = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const propre = t => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, TITRE_MAX).trim() || 'Mon objectif';
  // Le bouton avance de 1, ou d'un montant rond pour l'argent : +20 € vers 1 000 €.
  const pasDe = o => o.cle === 'euros' ? [1000, 500, 200, 100, 50, 20, 10, 5, 2].find(p => p <= o.N / 50) ?? 1 : 1;
  const titre = o => o.titre ?? `${milliers(o.N)}\u00a0${o.N > 1 ? MODELES[o.cle].mot : MODELES[o.cle].un}`;
  const rang = (o, jour) => Q.ecart(o.debut, jour);
  const sansAvant = o => { if (!o) return null; const { avant, ...reste } = o; return reste; };

  // Relit ce qui est enregistré ; une donnée abîmée donne un widget vide plutôt qu'un widget cassé.
  function lire(d) {
    if (!d || typeof d !== 'object' || !Object.hasOwn(MODELES, d.cle) || !Q.valide(d.debut) || !entier(d.N, 1, MAX)) return null;
    const rangs = l => [...new Set(Array.isArray(l) ? l.filter(x => entier(x, 0, JOURS - 1)) : [])];
    const jours = rangs(d.jours), o = { v: 1, cle: d.cle, N: d.N, n: entier(d.n, 0, MAX) ? Math.min(d.n, d.N) : 0, debut: d.debut, jours, peu: rangs(d.peu).filter(x => !jours.includes(x)) };
    if (o.cle === 'autre') o.titre = propre(d.titre);
    if (o.n >= o.N) o.fini = Q.valide(d.fini) ? d.fini : d.debut;
    if (Q.valide(d.avant?.le)) o.avant = { le: d.avant.le, o: lire(sansAvant(d.avant.o)) };
    return o;
  }
  // k négatif : on retire (une erreur, de l'argent repris) ; aucune case ne s'allume.
  function avancer(o, k, jour) {
    const d = rang(o, jour), n = Math.max(0, Math.min(o.N, o.n + k)), note = k > 0 && d >= 0 && d < JOURS, { fini, ...reste } = sansAvant(o);
    return { ...reste, n, jours: note && !o.jours.includes(d) ? [...o.jours, d] : o.jours, peu: note ? o.peu.filter(x => x !== d) : o.peu, ...(n >= o.N && { fini: fini ?? jour }), avant: { le: jour, o: sansAvant(o) } };
  }
  // « J'ai lu » s'allume et s'éteint d'un clic. Le jour d'un livre fini est déjà allumé.
  function lu(o, jour) {
    const d = rang(o, jour);
    if (d < 0 || d >= JOURS || o.jours.includes(d)) return o;
    return { ...sansAvant(o), peu: o.peu.includes(d) ? o.peu.filter(x => x !== d) : [...o.peu, d] };
  }
  // garde : on corrige seulement le nombre ou le titre, l'avancée reste. Sinon, une nouvelle année commence aujourd'hui.
  function choisir({ cle, N, titre: t }, jour, ancien, garde) {
    const { fini, ...base } = garde ? sansAvant(ancien) : { v: 1, cle, n: 0, debut: jour, jours: [], peu: [] };
    const o = { ...base, N, n: Math.min(base.n, N), ...(cle === 'autre' && { titre: propre(t) }) };
    return { ...o, ...(o.n >= N && { fini: jour }), avant: { le: jour, o: sansAvant(ancien) } };
  }
  const annulable = (o, jour) => o?.avant?.le === jour;
  // Ce que Zvi dit d'un objectif en cours quand aucune case ne s'est allumée depuis sept jours, sinon null.
  function relance(d, jour) {
    const o = lire(d);
    if (!o || o.fini || rang(o, jour) >= JOURS) return null;
    const depuis = rang(o, jour) - Math.max(0, ...o.jours, ...o.peu);
    if (depuis < RELANCE) return null;
    return { depuis, texte: MODELES[o.cle].zvi.replace('{pas}', milliers(pasDe(o))).replace('{titre}', () => o.titre), libelle: o.cle === 'livres' ? 'J’ai lu' : 'C’est fait' };
  }
  return { JOURS, MAX, TITRE_MAX, MODELES, milliers, pasDe, titre, rang, lire, avancer, lu, choisir, annulable, relance };
})();
if (typeof module !== 'undefined') module.exports = { OBJECTIF };

// ---------- Les dessins ----------
const OBJECTIF_DESSIN = (() => {
  const { JOURS, MODELES } = OBJECTIF;
  // 1 : ton principal, 2 : ombre, 3 : lumière, 4 : la planche de l'étagère, toujours là.
  const DESSINS = {
    basket: `
........................
.........111............
..2.....11111...........
.221....1133311.........
.2111..111111111........
.21111111111333111......
.111111111111111111111..
.1111111211211333112111.
.11111121121111111121111
.11111121121111111211111
.11111211211111111211111
333333333333333333333333
33333333333333333333333.
.2222222222222222222222.`,
    tirelire: `
.........333............
........33333...........
........33233....2......
........33233...221.....
.......2222222..2211....
.....1111111111112211...
.22.111111111111111111..
2.21111111111111112211..
.2.111111111111111221122
...111111111111111111123
...111111111111111111122
...111111111111111111123
....11111111111111111122
....111111111111111111..
.....1111111111111111...
.....1111.......1111....
.....1111.......1111....
.....2222.......2222....`,
    haltere: `
..22............22..
.1122..........2211.
.1122..........2211.
11122..........22111
11122333333333322111
11122333333333322111
11122..........22111
.1122..........2211.
.1122..........2211.
..22............22..`,
    crayon: `
...........33.
..........3333
.........22333
........11223.
.......111122.
......111111..
.....111111...
....111111....
...111111.....
..111111......
.331111.......
.33311........
2333..........
22............`,
    avion: `
........3........
.......333.......
.......121.......
.......111.......
.......111.......
......11111......
.....1111111.....
...11111111111...
.111111111111111.
11111.11111.11111
222....111....222
.......111.......
.......111.......
......11111......
....111111111....
....22..1..22....
........2........`,
    note: `
.....11111111
.....11111111
.....33333333
.....11....11
.....11....11
.....11....11
.....11....11
.....11....11
..11111.11111
.1111111.1111
.1111111.1111
.11111..1111.
..222....22..`,
    etoile: `
........3........
........3........
........3........
.......333.......
.......333.......
......11111......
.111111111111111.
..1111111111111..
...11111111111...
....111111111....
.....1111111.....
.....1111111.....
....111111111....
....222...222....
....22.....22....
.................`,
  };
  // L'étagère : un livre par unité jusqu'à 24, rangés sur deux planches.
  const etagere = N => {
    const parRang = Math.ceil(N / 2), large = N > 12 ? 1 : 2, L = parRang * (large + 1) - 1, rangs = [];
    for (let r = 0; r < 2; r++) {
      const g = Array.from({ length: 7 }, () => Array(L + 2).fill('.'));
      for (let i = 0; i < parRang && r * parRang + i < N; i++) {
        const h = [6, 5, 6, 4, 6, 5, 4, 6][(i * 3 + r * 2) % 8], x0 = 1 + i * (large + 1);
        for (let y = 6 - h; y < 6; y++) for (let x = x0; x < x0 + large; x++) g[y][x] = y === 7 - h ? '3' : '1';
      }
      g[6].fill('4');
      rangs.push(...g);
    }
    return rangs.map(l => l.join('')).join('\n');
  };
  const planche = y => y < 7 ? 0 : 1;
  // Les pixels d'un dessin, dans l'ordre où ils s'allument : de gauche à droite, planche par planche, ou de bas en haut.
  const ORDRES = {
    basket: (a, b) => a.x - b.x || b.y - a.y,
    livres: (a, b) => planche(a.y) - planche(b.y) || a.x - b.x || b.y - a.y,
    haut: (a, b) => b.y - a.y || a.x - b.x,
  };
  const DEJA = new Map();
  function modele(o) {
    const nom = MODELES[o.cle].dessin, un = nom === 'livres' && o.N <= 24, cle = un ? `livres ${o.N}` : nom;
    if (DEJA.has(cle)) return DEJA.get(cle);
    const lignes = (nom === 'livres' ? etagere(un ? o.N : 12) : DESSINS[nom]).trim().split('\n'), px = [], fixes = [];
    lignes.forEach((l, y) => [...l].forEach((c, x) => c === '4' ? fixes.push({ x, y }) : c !== '.' && px.push({ x, y, t: c - 1 })));
    px.sort(ORDRES[nom] ?? ORDRES.haut);
    const D = { W: Math.max(...lignes.map(l => l.length)), H: lignes.length, px, fixes };
    DEJA.set(cle, D);
    return D;
  }
  // Combien de pixels allumés : au même rythme que le chiffre ; les livres, un livre entier à la fois.
  function allumes(o, D = modele(o)) {
    if (o.n >= o.N) return D.px.length;
    if (o.cle === 'livres' && o.N <= 24) {
      const parRang = Math.ceil(o.N / 2), l = o.N > 12 ? 2 : 3;
      return D.px.filter(q => planche(q.y) * parRang + Math.floor((q.x - 1) / l) < o.n).length;
    }
    return o.n ? Math.max(1, Math.floor(o.n / o.N * D.px.length)) : 0;
  }
  const carre = (x, y, s, r) => {
    if (!r) return `M${x} ${y}h${s}v${s}h${-s}z`;
    const c = +(s - 2 * r).toFixed(2), a = `a${r} ${r} 0 0 1 `;
    return `M${+(x + r).toFixed(2)} ${y}h${c}${a}${r} ${r}v${c}${a}${-r} ${r}h${-c}${a}${-r} ${-r}v${-c}${a}${r} ${-r}z`;
  };
  // n : pixels allumés (par défaut, ceux de l'avancée). eteint : 'of' en cours, 're' au repos dans la liste des choix.
  function dessin(o, p, rond, n, eteint = 'of') {
    const D = modele(o), s = p - (p > 12 ? 2 : p > 2 ? 1 : 0), r = +(s * rond).toFixed(2), tons = {};
    n ??= allumes(o, D);
    const mets = (ton, q) => { tons[ton] = (tons[ton] ?? '') + carre(q.x * p, q.y * p, s, r); };
    for (const q of D.fixes) mets('fixe', q);
    D.px.forEach((q, i) => mets((i < n ? 'on' : eteint) + q.t, q));
    return { w: D.W * p, h: D.H * p, p, s, D, n, svg: Object.entries(tons).map(([k, d]) => `<path d="${d}" fill="var(--o-${k})"${k.startsWith('on') ? ' class="obj-lueur"' : ''}/>`).join('') };
  }

  // Un hasard toujours pareil : les pixels ne sautent pas d'un dessin à l'autre.
  const hasard = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  // Les 365 pixels en désordre, bien répartis dans une zone de proportion r, tant qu'aucun objectif n'est choisi.
  const TAS = new Map();
  function tas(r) {
    if (TAS.has(r)) return TAS.get(r);
    const l = [];
    for (let i = 0; i < JOURS; i++) {
      let mieux = -1, garde;
      for (let j = 0; j < 9; j++) {
        const x = hasard(i * 9 + j + 1, 51), y = hasard(i * 9 + j + 1, 53), ecart = l.reduce((v, [a, b]) => Math.min(v, ((x - a) * r) ** 2 + (y - b) ** 2), 9);
        if (ecart > mieux) { mieux = ecart; garde = [x, y]; }
      }
      l.push(garde);
    }
    l.sort((a, b) => a[0] - b[0]);
    TAS.set(r, l);
    return l;
  }
  const MOIS = globalThis.folvaLocale?.startsWith('en') ? 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
    : ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  // L'année : une case par jour, une colonne par semaine, à partir de debut. auj : rang d'aujourd'hui.
  // plie : deux moitiés l'une sous l'autre, espacées de plie rangées. demi : seulement la moitié en cours. nuage : en désordre.
  function annee({ jours = [], peu = [] } = {}, { debut, auj }, p, rond, { plie = 0, demi = false, nuage } = {}) {
    const dec = Q.jourSemaine(debut), moitie = auj + dec > 188 ? 1 : 0;
    const s = nuage?.s ?? p - (p > 12 ? 3 : p > 9 ? 2 : p > 2.5 ? 1 : .5), r = +(s * rond).toFixed(2), lus = new Set(jours), vus = new Set(peu), desordre = nuage && tas(+(nuage.w / nuage.h).toFixed(1));
    const place = d => {
      const k = d + dec, c = Math.floor(k / 7), l = k % 7;
      return plie || demi ? { x: c % 27 * p, y: (l + (plie && c > 26 ? plie : 0)) * p, c: c % 27 } : { x: c * p, y: l * p, c };
    };
    const ou = d => nuage ? { x: Math.round(desordre[d][0] * (nuage.w - s)), y: Math.round(desordre[d][1] * (nuage.h - s)), c: 0 } : place(d);
    let eteint = '';
    const on = {};
    for (let d = 0; d < JOURS; d++) {
      if (demi && (d + dec > 188 ? 1 : 0) !== moitie) continue;
      const { x, y, c } = ou(d), ton = lus.has(d) ? 'lit' : vus.has(d) ? 'peu' : null;
      if (!ton) { eteint += carre(x, y, s, r); continue; }
      // Huit vagues : en thème Pixel, les cases allumées respirent l'une après l'autre.
      const cle = `${ton} ${Math.floor((c * 90 + y / p * 40) % 3200 / 400)}`;
      on[cle] = (on[cle] ?? '') + carre(x, y, s, r);
    }
    let svg = `<path d="${eteint}" fill="var(--o-jour)"/><g class="obj-lueur">${Object.entries(on).map(([k, d]) => { const [ton, vague] = k.split(' '); return `<path class="obj-vague" style="--w:${-vague * 400}ms" d="${d}" fill="var(--o-${ton})"/>`; }).join('')}</g>`;
    if (!nuage && auj >= 0 && auj < JOURS) {
      const { x, y } = place(auj), g = p > 12 ? 3 : p > 9 ? 2 : 1.5;
      svg += `<rect x="${x - g}" y="${y - g}" width="${s + 2 * g}" height="${s + 2 * g}" rx="${rond ? r + g * .7 : 0}" fill="none" stroke="var(--o-auj)" stroke-width="${p > 12 ? 2.5 : 1.5}"/>`;
    }
    // Le nom de chaque mois au-dessus de sa première semaine ; le premier, seulement s'il a la place.
    const mois = [], premier = `${debut.slice(0, 7)}-01`;
    for (let i = 0; i < 13 && !nuage; i++) {
      const jour = Q.plusMois(premier, i), d = Q.ecart(debut, jour), k = d + dec;
      if (d >= 0 && d < JOURS - 6) mois.push({ nom: MOIS[jour.slice(5, 7) - 1], c: Math.floor(k / 7) + (k % 7 > 2 ? 1 : 0) });
    }
    if (mois[0]?.c > 2) mois.unshift({ nom: MOIS[debut.slice(5, 7) - 1], c: 0 });
    return { svg, p, s, ou, mois, w: nuage ? nuage.w : (plie || demi ? 27 : 53) * p, h: nuage ? nuage.h : (7 + plie) * p };
  }

  // ---------- Où va chaque chose ----------
  // t : 'pixel', 'glow', 'minimal' ou 'verre' (Glass, et les anciennes apparences). largeur(texte, taille, graisse) : mesuré.
  const ROND = { pixel: 0, glow: .28, minimal: .3, verre: .3 }, GRAS = { pixel: 800, glow: 800, minimal: 500, verre: 700 };
  const demiPas = v => Math.floor(v * 2) / 2;
  const situation = (o, jour) => {
    const debut = o?.debut ?? jour, auj = Q.ecart(debut, jour);
    return { debut, auj, etat: !o ? 'vide' : o.fini ? 'atteint' : auj >= JOURS ? 'passe' : 'cours', pas: o ? OBJECTIF.pasDe(o) : 1 };
  };
  // La plus grande taille qui tient dans la place ; au plus petit, la fin est coupée par « … ».
  const tient = (texte, place, gras, taille, mini, largeur, ecart = 0) => {
    for (let t = taille; t > mini; t -= .5) if (largeur(texte, t, gras) + ecart * t * texte.length <= place) return t;
    return mini;
  };

  // Fermé : petit carré, grand rectangle, et tout ce qu'on peut faire en tirant le coin du widget.
  function poseCarte(o, { W, H, t, jour, largeur }) {
    const px = t === 'pixel', min = t === 'minimal', glow = t === 'glow', verre = t === 'verre', rond = ROND[t], gras = GRAS[t];
    const petit = W < 234 || (W < 320 && W < H * 1.25), haut = H > 194, bas = H < 150, serre = W < 150, m = px || serre ? 14 : verre ? 22 : 20;
    const sit = situation(o, jour), { etat, pas } = sit, fini = etat === 'atteint', passe = etat === 'passe';
    const g = { petit, sit, m, nom: o ? OBJECTIF.titre(o) : petit ? 'Ton objectif' : 'Objectif de l’année', titre: px ? { left: m, top: 14 } : { left: m, top: verre ? 18 : 17 } };
    g.drapeau = min && W >= 130;
    const nomTaille = (place, icone = g.drapeau ? 22 : 0) => {
      const [tn, gn, mini, ecart] = px ? [11, 700, 10, 0] : glow ? [12, 800, 10, .05] : min ? [13, 500, 12, 0] : [18, 700, serre ? 12 : 14, -.01];
      const nom = glow ? g.nom.toUpperCase() : g.nom;
      g.nomPlace = place;
      g.nomTaille = tient(nom, place - icone - 3, gn, tn, mini, largeur, ecart); // 3 : la page écrit un peu plus large que la mesure
      g.nomLarge = icone + largeur(nom, g.nomTaille, gn) + ecart * g.nomTaille * nom.length;
    };
    if (!o) {
      nomTaille(W - 2 * m);
      if (petit) {
        const w = W - 26, h = H - 108;
        if (h > 14) { g.an = annee(undefined, sit, 4, rond, { nuage: { w, h, s: Math.min(3, demiPas(Math.sqrt(.35 * w * h / JOURS))) } }); g.ouAn = { left: 13, top: 38 }; }
        g.choisir = { left: m, width: W - 2 * m, bottom: px ? 12 : 16 }; // width : un bouton ne s'étire pas entre left et right dans tous les navigateurs
      } else {
        const top = px ? 30 : 38, sous = px ? 6 : 8, zone = H - top - sous - (bas ? 26 : 34);
        g.pIdee = Math.max(2, Math.min(9, Math.floor((zone - (bas ? 0 : 10)) / 18), Math.floor((W - 2 * m + 12) / 75)));
        g.idees = { left: m - 6, right: m - 6, top, bottom: sous + Math.max(0, Math.round((zone - 18 * g.pIdee) / 2) - 12) };
      }
      return g;
    }
    const D = modele(o), livres = o.cle === 'livres' && !fini && !passe, bw = pas > 999 ? 72 : pas > 99 ? 62 : pas > 9 ? 54 : 44, bh = 44;
    let taille, bout = 0; // bout : place prise à droite du chiffre
    if (petit) {
      // Carte étroite (tablette en hauteur) : le bouton passe sous le chiffre, sur toute la largeur.
      const pile = passe ? serre : W < 130 && H > 180, monte = pile ? passe || fini ? 20 : 50 : 0, droite = serre ? 10 : 14;
      nomTaille(W - 2 * m);
      // Pixel : le nom est au-dessus du chiffre ; trop long pour tenir à côté du bouton, il monte d'un cran.
      const leve = px && !fini && (!!o.titre || (!pile && g.nomLarge > W - m - droite - (passe ? 82 : bw) - 6));
      const tete = px ? 14 : min ? 82 : verre ? 42 : 40, pied = (px ? leve ? 75 : 62 : min ? 17 : 57) + monte, zone = H - tete - pied;
      taille = px ? 30 : min ? 40 : 34;
      if (px) g.titre = { left: m, bottom: (leve ? 59 : 46) + monte };
      g.chiffre = min ? { left: m, top: 36 } : { left: m, bottom: (px ? 12 : 15) + monte };
      g.plus = pile ? { left: droite, width: W - 2 * droite, bottom: 12 } : { width: bw, right: droite, ...(min ? { top: o.titre ? 35 : 30 } : { bottom: 12 }) };
      g.fin = pile ? { left: m, bottom: px ? 14 : 13 } : min ? { right: m, top: 50 } : { right: m, bottom: px ? 16 : 20 };
      bout = pile ? m : fini ? m + 56 : passe ? m + 78 : droite + bw + 6;
      // Carte basse : le dessin fini passe à droite du chiffre, plutôt que minuscule au-dessus ; « Atteint » se lit déjà dans le dessin.
      const cote = fini && bas && !px;
      if (cote) { delete g.fin; bout = m; taille = 32; }
      const x = m + largeur(OBJECTIF.milliers(o.n).replace(/\d/g, '0'), taille, gras) + 6;
      if (cote && W - 10 - x >= D.W * 2) {
        g.de = dessin(o, Math.floor(Math.min((W - 10 - x) / D.W, (H - 48) / D.H)), rond);
        g.ouDe = { left: Math.round((x + W - 10 - g.de.w) / 2), top: Math.round((H + 26 - g.de.h) / 2) };
        bout = W - g.ouDe.left + 4;
      } else if (fini) {
        g.de = dessin(o, Math.max(2, Math.min(haut ? 9 : 6, Math.floor(Math.min((W - 24) / D.W, (H - (px ? 72 : min ? 92 : 98) - monte) / D.H)))), rond);
        g.ouDe = { left: Math.round((W - g.de.w) / 2), top: px ? Math.round((H - 62 - monte - g.de.h) / 2) : min ? H - 16 - monte - g.de.h : Math.round(38 + (H - 92 - monte - g.de.h) / 2) };
      } else {
        // Carte trop basse pour les douze mois : la moitié de l'année en cours.
        const demi = zone < 60, p = Math.max(1.5, demiPas(Math.min((W - 26) / 27, zone / (demi ? 7 : 15), 9)));
        g.an = annee(o, sit, p, rond, demi ? { demi } : { plie: 8 });
        const reste = zone - g.an.h - 14, gauche = Math.round((W - g.an.w) / 2);
        if (reste >= 56) { // grand écran : le dessin trouve sa place au-dessus de l'année
          g.de = dessin(o, Math.min(9, Math.floor(Math.min((W - 24) / D.W, reste / D.H))), rond);
          const y = Math.round(tete + (zone - g.de.h - 14 - g.an.h) / 2);
          g.ouDe = { left: Math.round((W - g.de.w) / 2), top: y };
          g.ouAn = { left: gauche, top: y + g.de.h + 14 };
        } else g.ouAn = { left: gauche, top: min ? H - pied - g.an.h : px && !leve ? Math.round((H - 66 - monte - g.an.h) / 2) + 2 : Math.round(tete + (zone - g.an.h) / 2) };
      }
    } else {
      const sous = haut ? 20 : 17, plie = H > 290 && W < 620, plus = Math.max(0, H - 215), y0 = px ? 0 : (haut ? 42 : 36) + (verre ? 5 : 0);
      taille = px ? 30 + Math.min(14, plus / 8) : haut ? Math.min(110, 64 + plus * .3) : 54;
      g.chiffre = px ? { left: m, bottom: 12 } : { left: m, top: y0 };
      if (px) g.titre = { left: m, bottom: Math.round(taille) + 16 };
      const p = demiPas(Math.min((W - 2 * Math.min(m, 19) + 3) / (plie ? 27 : 53), (H - sous - Math.max(62, Math.min(92, H * .53))) / (plie ? 15 : 7), 16));
      const an = annee(o, sit, p, rond, { plie: plie ? 8 : 0 }), ouAn = { left: Math.round((W - an.w) / 2), top: px ? 15 : H - sous - an.h };
      const cy = Math.round(14 + (ouAn.top - 14 - bh) / 2);
      g.plus = { width: bw, ...(px ? { right: 14, bottom: 12 } : { right: 20, top: cy }) };
      if (fini) {
        g.de = dessin(o, Math.max(2, Math.floor(Math.min(Math.min(W / 2, W - (px ? 22 : 30) - m - 128) / D.W, (H - (px ? 26 : 36)) / D.H))), rond);
        g.ouDe = { left: W - g.de.w - (px ? 22 : 30), top: Math.round((H - g.de.h) / 2) };
        g.fin = { left: m, ...(px ? { top: 14 } : { bottom: 20 }) };
      } else {
        Object.assign(g, { an, ouAn });
        const droite = W - (px ? 14 : 20) - (passe ? 80 : bw) - (px ? 20 : 16) - (livres ? 88 : 0), large = Math.min(haut ? Math.min(W * .45, 150 + plus * .6) : 150, droite - m - 64);
        const poser = dessus => {
          const marge = dessus > 14 ? 8 : 14, libre = px ? H - 24 - ouAn.top - an.h : ouAn.top - marge - dessus;
          g.de = dessin(o, Math.max(2, Math.min(haut ? 6 + Math.floor(plus / 30) : 5, Math.floor(Math.min(large / D.W, libre / D.H)))), rond);
          g.ouDe = px ? { left: o.titre ? droite - g.de.w : Math.round((86 + droite - g.de.w) / 2), top: H - 12 - g.de.h } : { left: droite - g.de.w, top: Math.round(dessus + (ouAn.top - (marge - 14 ? 8 : 0) - dessus - g.de.h) / 2) };
        };
        // Un nom trop long pour tenir à gauche du dessin : le dessin descend d'une ligne. Carte basse : c'est le nom qui raccourcit.
        const cote = px || bas;
        poser(o.titre && !cote ? 38 : 14);
        nomTaille(cote ? g.ouDe.left - m - 8 : W - 2 * m);
        if (!cote && !o.titre && g.nomLarge > g.ouDe.left - m - 8) poser(38);
        if (passe) g.fin = px ? { right: 14, bottom: 26 } : { right: 20, top: cy + 13 };
      }
      if (fini) nomTaille(g.ouDe.left - m - 8);
      if (livres) g.peu = { ...g.plus, width: 80, right: g.plus.right + bw + 8 };
      if (!px) taille = Math.min(taille, fini ? taille : g.ouAn.top - y0 - 3);
    }
    // Le chiffre ne touche ni le bouton ni le dessin. Un titre libre ne dit pas le nombre à atteindre : il suit, « 38/100 », s'il a la place.
    const libre = petit ? W - m - bout : g.ouDe.left - 10 - m, but = (o.titre || passe) && !fini ? `/${OBJECTIF.milliers(o.N)}` : '';
    const chiffres = OBJECTIF.milliers(but ? o.N : o.n).replace(/\d/g, '0'); // tous les chiffres ont la largeur du 0 (tabular-nums)
    const entre = (mini, sur) => { let t = Math.floor(taille); while (t > mini && largeur(chiffres, t, gras) + (sur ? largeur(sur, t * .42, 600) + t * .12 : 0) > libre) t--; return t; };
    g.sur = but && entre(22, but) > 22 ? but : '';
    g.taille = g.sur ? entre(22, g.sur) : entre(11, '');
    g.annuler = { left: m - 8, ...(px ? { bottom: g.titre.bottom - 14 } : { top: 4 }) };
    delete g[etat === 'cours' ? 'fin' : 'plus'];
    return g;
  }

  // Ouvert : la maquette de 1240 × 836 (390 × 844 sur téléphone), mise à l'échelle de la vraie place. nouveau : l'écran du choix.
  function poseScene(o, { W: W0, H: H0, t, jour, largeur, nouveau, libre }) {
    const px = t === 'pixel', rond = ROND[t], gras = GRAS[t], tel = W0 < 860 || W0 < H0 * 1.05, b = px && !tel ? 4 : 0;
    const z = tel ? (W0 < 390 ? W0 / 390 : Math.max(1, Math.min(1.6, W0 / 390, H0 / 760))) : Math.min(1, W0 / (1240 - 2 * b));
    const W = W0 / z, H = Math.max(H0 / z, tel ? 600 : 560), m = tel ? 20 : 52 - b, sit = situation(o, jour), { etat, pas } = sit, fini = etat === 'atteint', arret = fini || etat === 'passe';
    const g = { z, W, H, tel, sit, m, b, nom: nouveau ? 'Objectif de l’année' : OBJECTIF.titre(o), titre: tel ? { left: m, top: 60 } : { left: m, top: 40 - b } };
    g.nomPlace = tel ? W - 2 * m - (z < .9 ? 58 : 0) : W - 2 * m - 180; // sur un très petit téléphone, le titre passe à côté de la croix
    g.nomTaille = tient(g.nom, g.nomPlace, 800, tel ? 24 : 30, tel ? 16 : 24, largeur, -.02);
    if (nouveau) {
      const y = tel ? 526 : 444 - b, h = Math.min(tel ? 292 : 300, H - y - (tel ? 22 : 44)), w = W - 2 * m;
      if (h > 40) { g.an = annee(undefined, situation(null, jour), tel ? 13 : 21.5, rond, { nuage: { w, h, s: Math.min(tel ? 10 : 18.5, Math.sqrt(.366 * w * h / JOURS)) } }); g.ouAn = { left: m, top: H - h - (tel ? 22 : 44) }; }
      const cote = tel ? { left: m, width: w } : { left: 760 - b, width: 428 };
      g.choix = { left: m, top: 104 - b, width: tel ? w : 620 };
      g.champTitre = libre ? { ...cote, top: tel ? 298 : 106 - b } : null;
      g.but = { ...cote, top: tel ? (libre ? 354 : 306) : (libre ? 176 : 122) - b };
      g.butTaille = L => Math.floor(Math.min(tel ? 80 : 116, (cote.width - (tel ? 124 : 136)) / (L * .62)));
      g.mot = libre ? null : { ...cote, top: tel ? 392 : 254 - b };
      g.lancer = { ...cote, top: tel ? 446 : 330 - b };
      return g;
    }
    const D = modele(o), numero = OBJECTIF.milliers(o.n), but = (o.titre || etat === 'passe') && !fini ? `/${OBJECTIF.milliers(o.N)}` : '', L = but ? OBJECTIF.milliers(o.N).length * 1.3 + .3 : numero.length;
    g.sur = but;
    if (tel) {
      const plie = W < 480 ? 10 : 0, p = demiPas(Math.min((W - 2 * m + 3) / (plie ? 27 : 53), H < 640 ? 12 : 16));
      g.an = annee(o, sit, p, rond, { plie });
      g.ouAn = { left: m, top: H - 21 - g.an.h };
      g.mois = g.an.mois.map(({ nom, c }) => ({ nom, left: Math.min(m + (plie ? c % 27 : c) * p, W - m - 30), top: g.ouAn.top + (plie && c > 26 ? plie * p : 0) - 19 }));
      // Le dessin puis le chiffre se partagent la hauteur qui reste.
      const zone = g.ouAn.top - 137, r = zone - 90, s = Math.min(r, Math.max(304, .81 * r), 420), hD = .62 * s, y0 = 104 + (zone - 90 - s) * .1, x = W / 390;
      g.hN = .38 * s;
      g.de = dessin(o, Math.max(2, Math.floor(Math.min((fini ? 270 : 330) * x / D.W, (fini ? .9 : 1) * hD / D.H, 16))), rond);
      g.ouDe = { left: fini ? Math.round((W - g.de.w) / 2) : m, top: Math.round(y0 + hD / 2 - g.de.h / 2) };
      g.yN = y0 + hD + 20;
      g.taille = Math.floor(Math.min(g.hN * 1.02, (W - 140) / (L * .62)));
      const yR = g.yN + g.hN + 22, c = Math.max(56, Math.min(76, g.hN));
      g.x0 = m;
      g.rang = { left: m, right: m, top: yR + (arret ? 4 : 0), height: 48 };
      g.plus = { right: 0, top: g.yN + g.hN / 2 - c / 2 - yR, width: c, height: c, fontSize: pas > 999 ? 17 : pas > 99 ? 20 : 24 };
      g.fin = { left: m, top: g.yN + g.hN - 4 };
    } else {
      const p = demiPas((W - 2 * m + 4) / 53), haut = 96 - b;
      g.an = annee(o, sit, p, rond);
      g.ouAn = { left: m, top: H - 72 - g.an.h };
      g.mois = g.an.mois.map(({ nom, c }) => ({ nom, left: Math.min(m + c * p, W - m - 34), top: g.ouAn.top + g.an.h + 6 }));
      const zone = g.ouAn.top - haut, k = Math.min(1, (zone - 24) / 326), cy = haut + zone * .468, ecart = 36 * k, bh = Math.round(Math.max(46, 68 * k));
      g.hN = 222 * k;
      g.yN = cy - (g.hN + ecart + bh) / 2 - 3;
      g.x0 = 700 - b;
      g.de = dessin(o, Math.max(2, Math.min(23, Math.floor(Math.min(560 / D.W, Math.min(420, zone - 40) / D.H)))), rond);
      g.ouDe = { left: m, top: Math.round(cy - g.de.h / 2) };
      g.taille = Math.floor(Math.min(230 * k, 480 / (L * .62)));
      g.rang = { left: g.x0, right: m, top: g.yN + g.hN + ecart + (arret ? 14 : 0), height: bh };
      g.plus = { width: pas > 99 ? 140 : pas > 9 ? 108 : 88, height: bh };
      g.fin = { left: g.x0, top: g.yN + g.hN };
    }
    if (etat !== 'cours') delete g.plus;
    if (!arret) delete g.fin;
    return g;
  }

  // Des pixels qui scintillent autour du dessin fini, sans jamais toucher le texte.
  function etincelles(g, W, H, rond, m, garde) {
    let html = '';
    for (let i = 0; i < m; i++) {
      const a = i / m * 6.283 + hasard(i, 31) * .4, { w, h, s } = g.de;
      const x = Math.round(g.ouDe.left + w / 2 + Math.cos(a) * w * (.56 + hasard(i, 33) * .16)), y = Math.round(g.ouDe.top + h / 2 + Math.sin(a) * h * (.58 + hasard(i, 35) * .22));
      if (garde(x, y, s)) html += `<i style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;border-radius:${s * rond}px;background:var(--o-on${i % 3});--w:${-Math.round(hasard(i, 37) * 2400)}ms"></i>`;
    }
    return html;
  }

  // ---------- Les pixels qui volent ----------
  // Une toile par-dessus le widget. Chaque carré suit une courbe de (x0, y0) à (x1, y1), part à t et dure d (ms).
  // avant : visible avant de partir ; garde : visible jusque-là après son arrivée ; fuite : il s'éteint en volant.
  function pluie(v, carres) {
    const debut = performance.now();
    v.vols = [...(v.vols ?? []), ...carres.map(q => ({ ...q, debut }))];
    if (v.image) return;
    const doux = u => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2, sortie = u => 1 - (1 - u) ** 3;
    const { toile, racine } = v, W = racine.offsetWidth, H = racine.offsetHeight, z = Math.min(2, (devicePixelRatio || 1) * (v.g?.z ?? 1)), c = toile.getContext('2d');
    toile.width = W * z;
    toile.height = H * z;
    c.scale(z, z);
    const image = maintenant => {
      c.clearRect(0, 0, W, H);
      v.vols = v.vols.filter(q => maintenant - q.debut < Math.max(q.t + q.d, q.garde ?? 0));
      for (const q of v.vols) {
        const u = (maintenant - q.debut - q.t) / q.d;
        if ((u < 0 && !q.avant) || (u > 1 && !q.garde)) continue;
        const f = Math.max(0, Math.min(1, u)), e = q.fuite ? sortie(f) : doux(f), i = 1 - e, s = q.s0 + (q.s1 - q.s0) * e;
        const x = Math.round((i * i * q.x0 + 2 * i * e * q.cx + e * e * q.x1) * 2) / 2, y = Math.round((i * i * q.y0 + 2 * i * e * q.cy + e * e * q.y1 + (q.chute ?? 0) * f * f) * 2) / 2;
        c.globalAlpha = q.fuite ? Math.max(0, 1 - f * f) : 1;
        c.fillStyle = q.c;
        if (v.rond) { c.beginPath(); c.roundRect(x, y, s, s, s * v.rond); c.fill(); } else c.fillRect(x, y, s, s);
      }
      if (v.vols.length) v.image = requestAnimationFrame(image); else arreter(v);
    };
    v.image = requestAnimationFrame(image);
  }
  function arreter(v) {
    cancelAnimationFrame(v.image);
    v.image = 0;
    v.vols = [];
    v.toile.width = v.toile.height = 0; // rend la mémoire de la toile
  }
  // Le +1 : le bouton éclate, quelques pixels filent vers la case du jour et vers le dessin.
  function eclat(de, vers, tons, s) {
    const l = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + hasard(i, 2) * .5, r = 26 + hasard(i, 5) * 34 + s * 2, x1 = de.x + Math.cos(a) * r, y1 = de.y + Math.sin(a) * r * .85;
      l.push({ x0: de.x - s / 2, y0: de.y - s / 2, cx: (de.x + x1) / 2, cy: (de.y + y1) / 2, x1, y1, s0: s * 1.25, s1: s * .6, c: tons[i % 4], t: hasard(i, 7) * 60, d: 420 + hasard(i, 3) * 220, fuite: true, chute: 10 });
    }
    vers.forEach((v, i) => l.push({ x0: de.x - s / 2, y0: de.y - s / 2, cx: (de.x + v.x) / 2 + (hasard(i, 6) - .5) * 60, cy: Math.min(de.y, v.y) - 26 - hasard(i, 8) * 26, x1: v.x, y1: v.y, s0: s * 1.3, s1: v.s, c: v.c, t: i * 22, d: 520 + i * 16 }));
    return l;
  }
  // L'objectif atteint : les 365 pixels de l'année se lèvent, forment le dessin, puis une gerbe part du dessin.
  function gerbe(g, f, c) {
    const l = [], { D, p, s, w, h } = f.de, P = D.px, n = Math.max(JOURS, P.length), cx = f.ouDe.left + w / 2, cy = f.ouDe.top + h / 2;
    for (let i = 0; i < n; i++) {
      const ici = g.an.ou(i % JOURS), q = P[Math.floor(i * P.length / n)], x0 = g.ouAn.left + ici.x, y0 = g.ouAn.top + ici.y, x1 = f.ouDe.left + q.x * p, y1 = f.ouDe.top + q.y * p, a = hasard(i, 11) * 6.28;
      l.push({ x0, y0, cx: (x0 + x1) / 2 + Math.cos(a) * 90, cy: (y0 + y1) / 2 + Math.sin(a) * 70, x1, y1, s0: g.an.s, s1: s, c: c[`on${q.t}`], t: 120 + ici.c * 9 + hasard(i, 13) * 160, d: 760 + hasard(i, 17) * 260, garde: 1640 });
    }
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * 6.283 + hasard(i, 21) * .3, r = w * .5 + hasard(i, 23) * w * .75, x0 = cx + Math.cos(a) * w * .2, y0 = cy + Math.sin(a) * h * .2, x1 = cx + Math.cos(a) * r, y1 = cy + Math.sin(a) * r * .8;
      l.push({ x0, y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, x1, y1, s0: s * 1.2, s1: s * .5, c: c[`on${i % 3}`], t: 1640 + hasard(i, 27) * 90, d: 700 + hasard(i, 29) * 500, fuite: true, chute: 46 });
    }
    return l;
  }
  // L'objectif choisi : les 365 pixels en désordre se rangent, l'année commence.
  function rangement(g, f, c) {
    return Array.from({ length: JOURS }, (_, d) => {
      const a = g.an.ou(d), b = f.an.ou(d), x0 = g.ouAn.left + a.x, y0 = g.ouAn.top + a.y, x1 = f.ouAn.left + b.x, y1 = f.ouAn.top + b.y;
      return { x0, y0, cx: (x0 + x1) / 2 + (hasard(d, 41) - .5) * 60, cy: Math.min(y0, y1) - 20 - hasard(d, 43) * 50, x1, y1, s0: g.an.s, s1: f.an.s, c, t: b.c * (f.tel ? 14 : 8) + hasard(d, 45) * 90, d: 620 + hasard(d, 47) * 220, avant: true, garde: 1300 };
    });
  }
  return { ROND, GRAS, modele, allumes, dessin, annee, poseCarte, poseScene, etincelles, pluie, arreter, eclat, gerbe, rangement };
})();

// ---------- Le widget ----------
window.objectifWidget = function objectifWidget({ body, data, save, face, open, peer, apercu, instance = 'objectif' }) {
  const O = OBJECTIF, G = OBJECTIF_DESSIN, boite = body.parentElement;
  const FLECHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/></svg>', CROIX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  let o = O.lire(data), vu = o; // vu : ce qui est dessiné ; il suit o avec le retard des pixels en vol, jamais l'enregistrement
  let vole = null, frais = false, finFrais = 0, saisie = null, creation = null, jourVu = '';
  const retards = new Set(), jour = () => Q.aujourdhui();
  const theme = () => { const m = document.documentElement.dataset.modele; return ['pixel', 'glow', 'minimal'].includes(m) ? m : 'verre'; };
  const regle = document.createElement('canvas').getContext('2d');

  // Poser un élément : des pixels, ou caché si la pose ne le prévoit pas.
  const poser = (n, place, plus) => {
    n.hidden = !place;
    if (!place) return;
    for (const k of ['left', 'top', 'right', 'bottom', 'width', 'height', 'fontSize', 'maxWidth']) { const v = plus?.[k] ?? place[k]; n.style[k] = v === undefined ? '' : `${v}px`; }
  };
  // N'écrit que ce qui change : la traduction du site (dash/language.js) n'est pas défaite à chaque dessin.
  const ecrire = (n, texte) => { if (n.ecrit !== texte) { n.ecrit = texte; n.textContent = texte; } };
  const croquis = (n, d, ou) => { n.style.display = d ? '' : 'none'; if (!d) return; n.setAttribute('width', d.w); n.setAttribute('height', d.h); n.style.left = `${ou?.left ?? 0}px`; n.style.top = `${ou?.top ?? 0}px`; n.innerHTML = d.svg; };
  const svg = classe => { const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); n.setAttribute('class', classe); n.setAttribute('aria-hidden', 'true'); return n; };
  const icone = (n, dessin, texte = '') => { n.innerHTML = dessin; if (texte) n.append(el('span', '', texte)); return n; };

  // Les deux vues (fermée, ouverte) ont les mêmes pièces.
  function vue(racine) {
    const v = {
      racine, an: svg('obj-an'), de: svg('obj-de'), et: el('div', 'obj-et'), nom: el('div', 'obj-nom'), n: el('b', 'obj-n'), valeur: el('span'), sur: el('span', 'obj-sur'), fin: el('p', 'obj-fin'), dit: el('span', 'sr'),
      plus: button('obj-plus', '', e => avance(O.pasDe(o), e.currentTarget)), peu: icone(button('obj-second obj-peu', '', e => noterLecture(e.currentTarget)), '<i></i>', 'J’ai lu'),
      annuler: icone(button('obj-annuler', '', () => annule()), FLECHE, 'Annuler'), halo: el('i', 'obj-halo'), toile: Object.assign(el('canvas', 'obj-toile'), { width: 0, height: 0 }),
    };
    v.an.setAttribute('role', 'img');
    v.an.removeAttribute('aria-hidden');
    v.texte = el('span', 'obj-nom-texte');
    v.nom.append(icone(el('span', 'obj-drapeau'), '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 22V4M4 4h12l-2 4 2 4H4"/></svg>'), v.texte);
    v.n.append(v.valeur, v.sur);
    v.dit.setAttribute('role', 'status');
    v.peu.ariaLabel = 'J’ai lu aujourd’hui';
    for (const n of [v.nom, v.halo, v.toile, v.et]) n.setAttribute('aria-hidden', 'true'); // le h2 du widget porte déjà le nom
    return v;
  }
  const mesure = v => { const police = getComputedStyle(v.racine).fontFamily; return (texte, taille, gras) => { regle.font = `${gras} ${taille}px ${police}`; return regle.measureText(texte).width; }; };

  // ——— Fermée : la face du widget. Cliquer ailleurs que sur un bouton l'ouvre (face, dashboard.html).
  const toit = el('div', 't-face face'), carte = vue(el('div', 'obj obj-carte'));
  toit.append(carte.racine);
  carte.choisir = button('obj-fort obj-choisir', 'Choisir', () => ouvrir());
  carte.idees = el('div', 'obj-idees');
  for (const cle of ['livres', 'euros', 'courses']) {
    const b = button('', '', () => ouvrir(cle)), d = svg('');
    b.append(d, el('span', '', O.titre({ cle, N: O.MODELES[cle].N })));
    b.dessine = (p, rond) => croquis(d, G.dessin({ cle, N: O.MODELES[cle].N, n: 0 }, p, rond, 0, 're'));
    carte.idees.append(b);
  }
  carte.racine.append(carte.an, carte.de, carte.et, carte.nom, carte.n, carte.fin, carte.annuler, carte.peu, carte.plus, carte.choisir, carte.idees, carte.halo, carte.toile, carte.dit);
  carte.taille = () => ({ W: toit.clientWidth, H: toit.clientHeight });
  carte.pose = etat => G.poseCarte(etat, { ...carte.taille(), t: theme(), jour: jour(), largeur: mesure(carte) });
  carte.peindre = () => {
    const g = commun(carte), { W, H } = carte.taille(), rond = carte.rond;
    poser(carte.choisir, g.choisir);
    poser(carte.idees, g.idees);
    carte.nom.firstChild.style.display = g.drapeau ? '' : 'none';
    carte.racine.dataset.basse = H < 150;
    if (g.idees) for (const b of carte.idees.children) b.dessine(g.pIdee, rond);
    const px = theme() === 'pixel', annulable = frais && !!g.plus && O.annulable(vu, jour());
    carte.racine.dataset.format = g.petit ? 'petit' : 'grand';
    poser(carte.annuler, annulable && g.annuler);
    carte.nom.hidden = annulable;
    poser(carte.plus, !vole && g.plus);
    poser(carte.peu, !vole && g.peu);
    if (g.fin) ecrire(carte.fin, vu.fini ? g.petit ? 'Atteint' : `Atteint le ${Q.dateCourte(vu.fini).replace(/^1 /, '1er ')}` : 'Année finie');
    carte.et.innerHTML = vu?.fini && !vole ? G.etincelles(g, W, H, rond, g.petit ? 9 : 16, (x, y) => x > 8 && x < W - 10 && y > 8 && y < H - 10 && !(x < (g.petit ? W : 150) && y > H - (g.petit ? 52 : 0)) && !(!px && y < 40 && x < 130)) : '';
  };

  // ——— Ouverte : dans le contenu du widget, qui prend tout le panneau (dash/objectif.css).
  const scene = vue(el('div', 'obj obj-scene'));
  scene.rang = el('div', 'obj-rang');
  scene.mois = el('div', 'obj-mois');
  scene.autre = button('obj-second', 'Autre nombre', () => { saisie = String(O.pasDe(o)); dessiner(); scene.champ.focus(); scene.champ.select(); });
  scene.nouveau = button('obj-fort', 'Nouvel objectif', () => choix({ cle: o.cle, N: null, titre: '' }));
  const pasSaisie = sens => () => { saisie = String(Math.max(-o.n, Math.min(O.MAX, nombre(saisie) + sens * O.pasDe(o)))); dessiner(); };
  scene.moins = button('obj-second obj-rond', '−', pasSaisie(-1));
  scene.davantage = button('obj-second obj-rond', '+', pasSaisie(1));
  scene.moins.ariaLabel = 'Moins';
  scene.davantage.ariaLabel = 'Plus';
  scene.champ = Object.assign(el('input', 'obj-champ'), { type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: 7 });
  scene.champ.oninput = () => { saisie = scene.champ.value; dessiner(); };
  scene.champ.onkeydown = e => {
    if (e.key === 'Enter') { e.preventDefault(); ajouter(); }
    if (e.key === 'Escape') { e.preventDefault(); finSaisie(); } // Échap ferme la saisie, pas le widget
  };
  scene.ajouter = button('obj-fort obj-ajouter', 'Ajouter', () => ajouter());
  scene.finSaisie = icone(button('obj-second obj-rond', '', () => finSaisie()), CROIX);
  scene.finSaisie.ariaLabel = 'Fermer la saisie';
  scene.rang.append(scene.plus, scene.autre, scene.peu, scene.moins, scene.champ, scene.davantage, scene.ajouter, scene.finSaisie, scene.nouveau, scene.annuler);
  // Le choix : de vrais boutons radio, donc les flèches du clavier marchent sans rien ajouter.
  scene.choix = el('div', 'obj-choix');
  scene.choix.setAttribute('role', 'radiogroup');
  scene.choix.ariaLabel = 'Quel objectif ?';
  for (const [cle, m] of Object.entries(O.MODELES)) {
    const l = el('label'), r = Object.assign(el('input', 'sr'), { type: 'radio', name: `objectif-${instance}`, value: cle }), d = svg('');
    let clic = false;
    l.onpointerdown = () => { clic = true; };
    r.onchange = () => { creation = { ...creation, cle, N: null }; dessiner(); if (clic && cle === 'autre') scene.champTitre.focus(); clic = false; };
    l.append(r, d, el('span', '', m.nom));
    l.dessine = (p, rond, pris) => { r.checked = pris; croquis(d, G.dessin({ cle, N: Math.min(m.N, 12), n: 0 }, p, rond, pris ? 9999 : 0, 're')); };
    scene.choix.append(l);
  }
  scene.champTitre = Object.assign(el('input', 'obj-champ obj-champ-titre'), { type: 'text', maxLength: O.TITRE_MAX, placeholder: 'Ton titre', autocomplete: 'off' });
  scene.champTitre.ariaLabel = 'Titre de ton objectif';
  scene.champTitre.oninput = () => { creation.titre = scene.champTitre.value; };
  scene.but = el('div', 'obj-but');
  const pasBut = sens => () => {
    const { saut, N } = O.MODELES[creation.cle], a = creation.N || N;
    creation.N = Math.max(1, Math.min(O.MAX, sens > 0 ? (Math.floor(a / saut) + 1) * saut : (Math.ceil(a / saut) - 1) * saut));
    dessiner();
  };
  const butMoins = button('obj-second obj-rond', '−', pasBut(-1)), butPlus = button('obj-second obj-rond', '+', pasBut(1));
  butMoins.ariaLabel = 'Moins';
  butPlus.ariaLabel = 'Plus';
  scene.champBut = Object.assign(el('input'), { type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: 7 });
  scene.champBut.ariaLabel = 'Nombre à atteindre';
  scene.champBut.oninput = () => { creation.N = Math.max(0, nombre(scene.champBut.value)); dessiner(); };
  for (const n of [scene.champBut, scene.champTitre]) n.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); lancer(); } };
  scene.but.append(butMoins, scene.champBut, butPlus);
  scene.mot = el('p', 'obj-mot');
  scene.lancer = button('obj-fort obj-lancer', 'Commencer', () => lancer());
  scene.changer = button('obj-changer', 'Changer', () => creation ? choix(null) : choix({ cle: o.cle, N: o.N, titre: o.titre ?? '', garde: true }));
  scene.racine.append(scene.nom, scene.an, scene.mois, scene.de, scene.et, scene.n, scene.fin, scene.rang, scene.choix, scene.champTitre, scene.but, scene.mot, scene.lancer, scene.halo, scene.toile, scene.dit);
  body.append(scene.racine, scene.changer);
  scene.taille = () => ({ W: body.clientWidth, H: body.clientHeight });
  scene.pose = (etat, nouveau = false) => G.poseScene(etat, { ...scene.taille(), t: theme(), jour: jour(), largeur: mesure(scene), nouveau, libre: creation?.cle === 'autre' });
  scene.peindre = () => {
    if (!vu) creation ??= { cle: 'livres', N: null, titre: '' };
    const { W, H } = scene.taille(), g = commun(scene), nouveau = !!creation, enCours = !nouveau && !!g.plus && !vole, s = enCours && saisie !== null;
    const r = scene.racine;
    Object.assign(r.style, { width: `${g.W}px`, height: `${g.H}px`, transform: g.z === 1 ? '' : `scale(${g.z})` });
    r.dataset.format = g.tel ? 'tel' : 'pc';
    if (scene.moisVus !== (scene.moisVus = JSON.stringify(g.mois ?? []))) scene.mois.replaceChildren(...(g.mois ?? []).map(({ nom, left, top }) => { const n = el('span', '', nom); n.style.cssText = `left:${left}px;top:${top}px`; return n; }));
    scene.mois.style.opacity = vole === 'range' ? 0 : '';
    poser(scene.rang, vole !== 'range' && g.rang);
    poser(scene.plus, enCours && (!s || g.tel) && g.plus);
    scene.autre.hidden = !enCours || s;
    scene.peu.hidden = !enCours || s || vu.cle !== 'livres' || vu.jours.includes(O.rang(vu, jour())); // jour déjà compté : plus rien à noter, « Annuler » prend sa place
    for (const n of [scene.moins, scene.champ, scene.davantage, scene.ajouter, scene.finSaisie]) n.hidden = !s;
    if (s) {
      const k = nombre(saisie);
      if (scene.champ.value !== saisie) scene.champ.value = saisie;
      ecrire(scene.ajouter, k < 0 ? 'Retirer' : 'Ajouter');
      const mot = O.MODELES[vu.cle].mot;
      scene.champ.ariaLabel = !mot ? 'Combien ?' : mot === '€' ? 'Combien d’euros ?' : `Combien de ${mot} ?`;
    }
    scene.nouveau.hidden = nouveau || !g.fin || !!vole;
    scene.annuler.hidden = nouveau || s || !!vole || !O.annulable(vu, jour());
    if (g.fin) ecrire(scene.fin, vu.fini ? `Atteint le ${dateEntiere(vu.fini)}` : 'Année finie');
    scene.et.innerHTML = !nouveau && vu?.fini && !vole ? G.etincelles(g, g.W, g.H, scene.rond, g.tel ? 12 : 20, (x, y, c) => x > 10 && x + c < (g.tel ? g.W - 10 : 690) && y > (g.tel ? 104 : 96) && y + c < (g.tel ? g.yN - 4 : g.ouAn.top - 17)) : '';
    poser(scene.choix, nouveau && g.choix);
    poser(scene.champTitre, nouveau && g.champTitre);
    poser(scene.but, nouveau && g.but);
    poser(scene.mot, nouveau && g.mot);
    poser(scene.lancer, nouveau && g.lancer);
    scene.changer.hidden = !vu || !!vole || (!nouveau && !g.plus);
    ecrire(scene.changer, nouveau ? 'Retour' : 'Changer');
    if (nouveau) {
      const m = O.MODELES[creation.cle], N = creation.N ?? m.N, ecrit = N ? document.activeElement === scene.champBut ? String(N) : O.milliers(N) : '';
      for (const l of scene.choix.children) l.dessine(g.tel ? 3 : 6, scene.rond, l.firstChild.value === creation.cle);
      if (scene.champBut.value !== ecrit) scene.champBut.value = ecrit;
      scene.champBut.placeholder = O.milliers(m.N);
      scene.champBut.style.fontSize = `${g.butTaille((ecrit || O.milliers(m.N)).length)}px`;
      if (scene.champTitre.value !== creation.titre) scene.champTitre.value = creation.titre;
      ecrire(scene.mot, m.mot === '€' ? N > 1 ? 'euros' : 'euro' : N > 1 ? m.mot : m.un);
      ecrire(scene.lancer, memeObjectif() ? 'Enregistrer' : 'Commencer');
    }
  };
  // « 23 décembre », « 1er janvier », avec l'année si ce n'est pas celle d'aujourd'hui.
  const dateEntiere = k => { const [a, m, j] = k.split('-').map(Number); return new Date(a, m - 1, j).toLocaleDateString(folvaLocale, { day: 'numeric', month: 'long', ...(k.slice(0, 4) !== jour().slice(0, 4) && { year: 'numeric' }) }).replace(/^1 /, '1er '); };
  // Ce qu'on tape : des chiffres, avec un moins devant pour retirer.
  const nombre = texte => { const n = Math.min(O.MAX, Number(String(texte).replace(/\D/g, '')) || 0); return /^\s*[-−]/.test(texte) ? -n : n; };

  // Ce que les deux vues dessinent pareil.
  function commun(v) {
    const t = theme(), nouveau = v === scene && !!creation, g = v.g = v.pose(vu, nouveau), envol = !!vole;
    v.rond = G.ROND[t];
    croquis(v.an, g.an, g.ouAn);
    croquis(v.de, g.de, g.ouDe);
    for (const n of [v.an, v.de]) { n.style.opacity = envol ? 0 : ''; n.style.transition = vole === 'fete' ? 'opacity .25s .1s' : 'none'; }
    const allumes = vu ? vu.jours.length + vu.peu.length : 0;
    v.an.setAttribute('aria-label', `${allumes} jour${allumes > 1 ? 's' : ''} allumé${allumes > 1 ? 's' : ''} sur ${O.JOURS}`);
    poser(v.nom, g.titre, { maxWidth: g.nomPlace, fontSize: g.nomTaille });
    // Le titre libre est écrit par la personne : la traduction du site n'y touche pas.
    v.texte.translate = !vu?.titre || nouveau;
    ecrire(v.texte, g.nom);
    v.n.hidden = !vu || nouveau;
    if (!v.n.hidden) {
      ecrire(v.valeur, O.milliers(vu.n));
      ecrire(v.sur, g.sur);
      poser(v.n, g.chiffre ?? { left: g.x0 - (t === 'pixel' ? 0 : g.tel ? 5 : 10), top: g.yN }, { fontSize: g.taille });
      v.n.style.lineHeight = g.hN ? `${g.hN}px` : 1;
      ecrire(v.plus, `+${O.milliers(g.sit.pas)}`);
      v.plus.ariaLabel = `Ajouter ${g.sit.pas} ${vu.titre ? `: ${vu.titre}` : O.MODELES[vu.cle].un}`;
      const d = g.sit.auj, livre = vu.jours.includes(d);
      v.peu.setAttribute('aria-pressed', livre || vu.peu.includes(d));
      v.peu.disabled = livre;
    }
    poser(v.fin, !vole && !nouveau && g.fin);
    return g;
  }

  function dessiner() {
    jourVu = jour();
    const fermee = carte.taille().W, ouverte = scene.taille().W; // lues ensemble, avant d'écrire : une seule mise en page
    if (fermee) carte.peindre();
    if (ouverte) scene.peindre();
    // Le nom du widget suit l'objectif, pour les lecteurs d'écran et la vue agrandie.
    const h2 = boite?.querySelector(':scope > .head > h2'), agrandir = boite?.querySelector(':scope > .head > .zoom'), nom = vu ? O.titre(vu) : 'Objectif de l’année';
    if (h2) ecrire(h2, nom);
    if (agrandir) agrandir.ariaLabel = `${agrandir.getAttribute('aria-pressed') === 'true' ? 'Réduire' : 'Agrandir'} ${nom}`;
  }
  const visible = () => scene.taille().W ? scene : carte.taille().W ? carte : null;
  // Montre un nouvel état : le chiffre glisse, un lecteur d'écran entend où on en est.
  function montrer(etat, dit) {
    const avant = vu, v = visible();
    vu = etat;
    dessiner();
    if (!v) return;
    if (avant && etat && avant.n !== etat.n && !REDUCED_MOTION()) v.valeur.animate([{ transform: `translateY(${etat.n > avant.n ? '.35em' : '-.35em'})`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
    if (etat) v.dit.textContent = dit ?? (etat.fini ? `Objectif atteint : ${O.titre(etat)}` : `${O.milliers(etat.n)} sur ${O.milliers(etat.N)}`);
  }
  const plusTard = (ms, fn) => { const id = setTimeout(() => { retards.delete(id); fn(); }, ms); retards.add(id); };
  function calmer() {
    for (const id of retards) clearTimeout(id);
    retards.clear();
    for (const v of [carte, scene]) G.arreter(v);
    vole = null;
  }
  const garder = () => save(o ?? { v: 1 });
  // Le centre d'un bouton, dans le repère de la vue (elle peut être mise à l'échelle).
  const centre = (v, b) => { const r = b.getBoundingClientRect(), R = v.racine.getBoundingClientRect(), k = v.racine.offsetWidth / R.width; return { x: (r.left + r.width / 2 - R.left) * k, y: (r.top + r.height / 2 - R.top) * k }; };
  // Les couleurs du thème, lues au moment du geste : une toile ne comprend pas les variables CSS.
  const couleurs = v => Object.fromEntries(['on0', 'on1', 'on2', 'lit', 'peu', 'jour'].map(k => { v.halo.style.color = `var(--o-${k})`; return [k, getComputedStyle(v.halo).color]; }));
  const presser = b => b.animate([{ transform: 'scale(1)' }, { transform: 'scale(.86)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.3,1.6,.6,1)' });
  const caseDuJour = v => { const { an, ouAn, sit } = v.g, q = an.ou(Math.max(0, Math.min(O.JOURS - 1, sit.auj))); return { x: ouAn.left + q.x, y: ouAn.top + q.y, s: an.s }; };
  function halo(v, { x, y, s }) {
    Object.assign(v.halo.style, { left: `${x - 2}px`, top: `${y - 2}px`, width: `${s + 4}px`, height: `${s + 4}px` });
    v.halo.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${s > 12 ? 2.4 : 4.2})`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }

  // Avancer : enregistré tout de suite, dessiné quand les pixels arrivent. Des clics rapides comptent tous.
  function avance(k, bouton) {
    if (!o || o.fini || vole || !k || O.rang(o, jour()) >= O.JOURS) return;
    const avant = o, etat = o = O.avancer(o, k, jour()), v = visible();
    garder();
    frais = true;
    clearTimeout(finFrais);
    finFrais = setTimeout(() => { frais = false; dessiner(); }, 6500);
    if (!v || k < 0 || REDUCED_MOTION()) { montrer(etat); return suite(v, etat); }
    const depuis = bouton?.isConnected && bouton.offsetWidth ? bouton : v.plus, de = centre(v, depuis), c = couleurs(v), g = v.g;
    presser(depuis);
    if (etat.fini) {
      const f = v.pose(etat);
      vole = 'fete';
      G.pluie(v, G.gerbe(g, f, c));
      dessiner();
      return plusTard(1560, () => { vole = null; montrer(etat); suite(v, etat); });
    }
    const ici = { ...caseDuJour(v), c: c.on0 }, vers = [ici, ici];
    if (g.de) {
      const { D, p, s } = g.de, a = G.allumes(avant, D), b = G.allumes(etat, D), pas = Math.max(1, Math.ceil((b - a) / 14));
      for (let i = a; i < b; i += pas) vers.push({ x: g.ouDe.left + D.px[i].x * p, y: g.ouDe.top + D.px[i].y * p, s, c: c[`on${D.px[i].t}`] });
    }
    G.pluie(v, G.eclat(de, vers, [c.on0, c.on2, c.on0, c.on1], g.an.s));
    plusTard(540, () => { montrer(etat); halo(v, ici); });
  }
  // Une fois l'objectif atteint, +1 disparaît : au clavier, le focus passe au bouton suivant.
  const suite = (v, etat) => { if (v === scene && etat.fini && (document.activeElement === document.body || !document.activeElement)) scene.nouveau.focus(); };
  function noterLecture(bouton) {
    if (!o || vole) return;
    const allume = !o.peu.includes(O.rang(o, jour())), etat = O.lu(o, jour()), v = visible();
    if (etat === o) return;
    o = etat;
    garder();
    const dit = allume ? 'Lecture du jour notée' : 'Lecture du jour retirée';
    if (!v || !allume || REDUCED_MOTION()) return montrer(etat, dit);
    const c = couleurs(v), ici = { ...caseDuJour(v), c: c.peu }, depuis = bouton?.offsetWidth ? bouton : v.plus;
    presser(depuis);
    G.pluie(v, G.eclat(centre(v, depuis), [ici, ici, ici], [c.peu, c.on2, c.peu, c.on2], v.g.an.s));
    plusTard(540, () => { montrer(etat, dit); halo(v, ici); });
  }
  function annule() {
    if (!O.annulable(o, jour())) return;
    calmer();
    o = o.avant.o;
    frais = false;
    garder();
    montrer(o, o ? `Annulé : ${O.milliers(o.n)} sur ${O.milliers(o.N)}` : undefined);
    const v = visible();
    if (v) (o ? v.plus : scene.choix.querySelector(':checked'))?.focus({ preventScroll: true });
  }
  const finSaisie = () => { saisie = null; dessiner(); scene.autre.focus(); };
  function ajouter() {
    const k = nombre(saisie);
    if (!k) return scene.champ.focus();
    avance(k, scene.ajouter);
    saisie = null;
    // Pendant la fête, le dessin suit son propre rythme : ne pas redessiner par-dessus.
    if (!vole) { scene.peindre(); scene.autre.focus(); }
  }
  // Passer de l'objectif à l'écran du choix, et retour.
  function choix(c) {
    calmer();
    creation = c;
    saisie = null;
    dessiner();
    (c ? scene.choix.querySelector(':checked') : scene.changer)?.focus();
  }
  const memeObjectif = () => !!creation?.garde && creation.cle === o.cle;
  function ouvrir(cle) {
    if (document.body.matches('.customizing,.pages-editing,.dragging')) return;
    creation = cle ? { cle, N: null, titre: '' } : null;
    open?.();
  }
  function lancer() {
    if (vole || !creation) return;
    const garde = memeObjectif(), { cle, titre } = creation, N = creation.N || O.MODELES[cle].N, g = scene.g;
    const etat = O.choisir({ cle, N, titre }, jour(), o, garde);
    if (garde && N === o.N && etat.titre === o.titre) return choix(null);
    o = etat;
    garder();
    const fin = () => { vole = null; montrer(o, garde ? undefined : `Objectif choisi : ${O.titre(o)}`); (o.fini ? scene.nouveau : scene.plus).focus({ preventScroll: true }); };
    creation = null;
    if (garde || !g.an || REDUCED_MOTION()) return fin();
    vu = o;
    vole = 'range';
    const f = scene.pose(o);
    G.pluie(scene, G.rangement(g, f, couleurs(scene).jour));
    dessiner();
    plusTard(1260, fin);
  }

  // ——— Brancher.
  if (face) face(toit, () => { saisie = null; if (!vole) creation = null; dessiner(); }); // rappelé quand la vue agrandie se ferme
  else boite?.append(toit);
  const tailles = new ResizeObserver(() => dessiner());
  tailles.observe(toit);
  tailles.observe(body);
  const apparence = new MutationObserver(() => dessiner());
  apparence.observe(document.documentElement, { attributes: true, attributeFilter: ['data-modele', 'data-theme', 'data-texte'] });
  // Les textes sont mesurés : une police arrivée après le premier dessin change leur largeur.
  document.fonts?.addEventListener('loadingdone', dessiner);
  const debrancher = () => { tailles.disconnect(); apparence.disconnect(); document.fonts?.removeEventListener('loadingdone', dessiner); };
  if (apercu) return debrancher;
  // Minuit passé, le tableau resté ouvert : le contour avance d'une case.
  const horloge = setInterval(() => { if (jourVu !== jour() && !vole) dessiner(); }, 30000);
  // La relance de Zvi : « C'est fait » avance d'un cran, « J'ai lu » note la lecture du jour.
  const relance = e => { if (e.detail?.id === instance && o) { if (o.cle !== 'livres') avance(O.pasDe(o)); else if (!o.peu.includes(O.rang(o, jour()))) noterLecture(); } };
  document.addEventListener('renzvi:objectif', relance);
  const stop = peer ? qEcouter(instance, instance, () => { calmer(); o = vu = O.lire(peer('objectif')); dessiner(); }) : null;
  return () => {
    calmer();
    clearTimeout(finFrais);
    clearInterval(horloge);
    debrancher();
    document.removeEventListener('renzvi:objectif', relance);
    stop?.();
  };
};

// ---------- Zvi passe la tête ----------
// Les comptes sans Zvi (Gratuit et Pro) ne le voient que pour cette relance : une petite bulle, deux réponses, puis il repart.
// Mêmes gestes que dans le chat (prototype/chat/bulle.tsx) : il réfléchit, le texte s'écrit, les réponses arrivent.
window.objectifZvi = function objectifZvi({ texte, action }) {
  if (document.querySelector('.obj-zvi')) return;
  const POSES = {
    calme: '......vv....\n......vv....\n.....s......\n...xxxxxx...\n..xxxxxxxx..\n.xxxxxxxxxx.\n.xxkxxxxkxx.\n.xxkxxxxkxx.\n.xxkxxxxkxx.\n.xxxwwwwxxx.\n.xxxwwwwxxx.\n..xxwwwwxx..\n..ss....ss..',
    content: '.....vv.....\n.....vv.....\n.....s......\nx..xxxxxx..x\nxxxxxxxxxxxx\n.xxxxxxxxxx.\n.xxkxxxxkxx.\n.xkxkxxkxkx.\n.xxxxxxxxxx.\n.xxxwwwwxxx.\n.xxxwwwwxxx.\n..xxwwwwxx..\n..ss....ss..',
  };
  const TEINTES = { x: '#7be495', s: '#3fb765', w: '#d9f8e1', k: '#1b1b1d', v: '#ffd43b' };
  const zone = el('div', 'obj-zvi'), bulle = el('div', 'obj-bulle'), phrase = el('p', '', texte), actions = el('div', 'obj-bulle-actions'), corps = el('div', 'obj-zvi-corps');
  const pose = nom => {
    const t = {};
    POSES[nom].split('\n').forEach((l, y) => [...l].forEach((c, x) => { if (c !== '.') t[c] = (t[c] ?? '') + `M${x} ${y}h1v1h-1z`; }));
    corps.innerHTML = `<svg viewBox="0 0 12 15" shape-rendering="crispEdges" role="img" aria-label="Zvi"><rect x="3" y="14" width="6" height="1" fill="#a3a6ae" opacity=".8"/><g>${Object.entries(t).map(([k, d]) => `<path d="${d}" fill="${TEINTES[k]}"/>`).join('')}</g></svg>`;
  };
  let minuterie = 0, partie = 0;
  const partir = () => {
    clearTimeout(minuterie);
    clearTimeout(partie);
    CSS.highlights?.delete('obj-zvi');
    if (REDUCED_MOTION()) return zone.remove();
    zone.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(8px)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' }).finished.then(() => zone.remove());
  };
  // Il s'en va seul au bout de trente secondes, sauf si on est en train de lui répondre.
  const attendre = () => { partie = setTimeout(() => zone.matches(':hover, :focus-within') ? attendre() : partir(), 30000); };
  actions.append(button('', action.libelle, () => {
    clearTimeout(partie);
    action.faire();
    pose('content');
    bulle.remove();
    if (!REDUCED_MOTION()) corps.animate([{ transform: 'none' }, { transform: 'translateY(-6px)' }, { transform: 'none' }], { duration: 320, iterations: 3, easing: 'steps(2)' });
    partie = setTimeout(partir, 2600);
  }), button('', 'Plus tard', partir));
  bulle.setAttribute('role', 'status');
  bulle.append(phrase, actions);
  pose('calme');
  zone.append(bulle, corps);
  document.body.append(zone);
  attendre();
  // Les lettres à venir sont transparentes : les mots ne changent pas de ligne et la phrase reste entière pour les lecteurs d'écran.
  if (REDUCED_MOTION() || !CSS.highlights) return;
  actions.style.visibility = 'hidden';
  let n = 0;
  const lettre = () => {
    const noeud = phrase.firstChild, long = noeud?.length ?? 0;
    if (!zone.isConnected || n >= long) { CSS.highlights.delete('obj-zvi'); actions.style.visibility = ''; return; }
    const reste = document.createRange();
    reste.setStart(noeud, n);
    reste.setEnd(noeud, long);
    CSS.highlights.set('obj-zvi', new Highlight(reste));
    const pause = n === 0 ? 650 : /[.,?!]/.test(noeud.data[n - 1]) ? 220 : 26;
    n++;
    minuterie = setTimeout(lettre, pause);
  };
  lettre();
};
