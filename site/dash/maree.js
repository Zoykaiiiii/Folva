// La Marée de focus (maquette « Marée, version finale » validée par Damien le 28 déc. 2026) : la mer monte sur un écran blanc,
// puis on descend dans les grands fonds, avec le temps restant en gros pixels au milieu. Elle remplace le Vol de focus.
// « vol » et « flight » restent les noms internes : les données déjà enregistrées et les tableaux des gens en dépendent.
// Même technique que dash/vague.js : un pixel de canvas par case, agrandi par le navigateur.
(() => {
  const rvb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  // Une palette par style (maquettes « en petit et en grand » validées le 28 déc. 2026). eau : du plus profond à l'écume ; fond : les grands fonds ;
  // haut, bas : l'heure hors de l'eau, puis dedans ; vif : la queue des poissons ; ombre : fonce l'eau derrière l'heure (négatif : l'éclaircit) ; max : dernière teinte avant l'écume.
  const teintes = (eau, fond, ciel, haut, bas, vif, ombre = 1.9, max = 6) => ({ eau: eau.split(' ').map(rvb), fond: fond.split(' ').map(rvb), ciel: rvb(ciel), haut: rvb(haut), bas: rvb(bas), vif: rvb(vif), ombre, max });
  const PALETTES = {
    glass: teintes('#071a3a #0c2f66 #13509f #2280d3 #56b0ea #a9dbf3 #e9f7ff', '#02060f #040e22 #071a3a #0c2f66 #13509f #2280d3 #56b0ea', '#ffffff', '#071a3a', '#ffffff', '#f7b83d'),
    minimal: teintes('#0a0a0b #17171a #28282c #404046 #74747c #b9b9c0 #ffffff', '#050506 #0a0a0b #121214 #1e1e21 #303035 #4a4a51 #8a8a93', '#0d0d0f', '#ffffff', '#ffffff', '#f08a7c'),
    glow: teintes('#160b48 #2a1690 #4527d6 #3f6bff #35b6ff #8be9ff #e6fdff', '#0a0524 #140a44 #26127e #4a1fb8 #8a35e0 #d055ee #ff9be8', '#081238', '#ffffff', '#ffffff', '#ffd45e'),
    pixel: teintes('#8a8a86 #969692 #a4a4a0 #b2b2ae #c1c1bd #cfcfcb #e2a22e', '#6e6e6a #7a7a76 #868682 #93938f #a2a29e #b0b0ac #e2a22e', '#e8e8e5', '#1a1a1a', '#1a1a1a', '#e2a22e', -2.6, 5),
  };
  // Famille Classic : la même eau grise, sur papier noir ou blanc, le poisson en rouge.
  const CLASSIC = [['#141416', '#f5f5f2', '#ff4b3a'], ['#ffffff', '#111111', '#d7261e']].map(([ciel, haut, vif]) => teintes('#0a0a0b #17171a #28282c #404046 #74747c #b9b9c0 #ffffff', '#050506 #0a0a0b #121214 #1e1e21 #303035 #4a4a51 #8a8a93', ciel, haut, '#ffffff', vif));
  const modele = () => document.documentElement.dataset.modele, theme = () => `${modele()} ${document.documentElement.dataset.theme}`;
  const hasard = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const borne = v => Math.min(1, Math.max(0, v));
  const doux = (a, b, v) => { v = borne((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const mele = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const rampe = (p, f, max) => { f = Math.min(max, Math.max(0, f)); const b = Math.floor(f); return mele(p[b], p[Math.min(6, b + 1)], doux(.5, 1, f - b)); };
  const houle = (x, y, t) => Math.sin(x * .17 + t * .42 + Math.sin(y * .14 - t * .3) * 1.7) + Math.sin(y * .15 - t * .35 + Math.sin(x * .11 + t * .24) * 1.9);
  const crete = (x, t, k) => Math.sin(x * .085 + t * .5 + k * 2.1) * 2.1 + Math.sin(x * .19 - t * .36 + k * 1.3) * 1.2 + Math.sin(x * .031 + t * .21 + k) * 2.4;
  // Chiffres et lettres de 5 × 7 cases. MIN et SEC se disent pareil dans les trois langues du tableau.
  const SIGNES = {
    0: '01110 11011 11011 11011 11011 11011 01110', 1: '00110 01110 00110 00110 00110 00110 01111', 2: '01110 11011 00011 00110 01100 11000 11111',
    3: '01110 11011 00011 00110 00011 11011 01110', 4: '00011 00111 01111 11011 11111 00011 00011', 5: '11111 11000 11110 00011 00011 11011 01110',
    6: '01110 11000 11110 11011 11011 11011 01110', 7: '11111 00011 00110 00110 01100 01100 01100', 8: '01110 11011 11011 01110 11011 11011 01110',
    9: '01110 11011 11011 01111 00011 00011 01110', M: '10001 11011 10101 10101 10001 10001 10001', I: '01110 00100 00100 00100 00100 00100 01110',
    N: '10001 11001 11001 10101 10011 10011 10001', S: '01111 10000 10000 01110 00001 00001 11110', E: '11111 10000 10000 11110 10000 10000 11111',
    H: '11011 11011 11011 11111 11011 11011 11011', C: '01111 10000 10000 10000 10000 10000 01111',
  };
  const POISSON = ['1.11.', '.1111', '1.11.'], CHANGE = 20; // CHANGE : images pendant lesquelles une case de chiffre qui change va plus vite
  // Plus la session avance, plus celui qui vient parler est gros (Damien, 31 déc. 2026). # corps, o ventre, * nageoires, @ œil.
  const GROS = [
    ['**....####...', '***.#######..', '.**#######@##', '***.ooooooo..', '**....oooo...'],
    ['.....***.......', '*...######.....', '**.#########...', '**########@##..', '.*###########..', '**.oooooooooo..', '*....oooooo....', '......**.......'],
    ['..........****........', '*.......########......', '**....############....', '***.###############...', '.**#############@###..', '..*#################..', '***.oooooooooooooo#...', '**....oooooooooo......', '*........oooo.........', '..........**..........'],
    ['.................*..............', '................***.............', '*..............****.............', '**..........##########..........', '***.....##################......', '.***.#######################....', '..*#######################@###..', '..*#############################', '.***.########################...', '***.....ooooooooooooooooo.......', '**..........ooooooooooo.........', '*..............****.............', '...............***..............', '...............**...............'],
    ['**..***...............................', '***.***.............###########.......', '.*****..........##################....', '..***........######################...', '...##.....##########################..', '...###..#############################.', '...###################################', '....##############################@###', '.....#################################', '......###########################oooo.', '........######ooooooooooooooooooooooo.', '...........ooooo.oooo.oooo.oooo.ooo...', '..............ooo.oooo.oooo.oooo......', '.................****.ooo.ooo.........', '................****..................'],
  ];
  // Il vient au bout de quelques secondes, puis toutes les trois minutes ; entre-temps, le même traverse sans rien dire.
  const PAROLE = { tous: 180, debut: 8, arrive: 4, reste: 10, part: 5, muets: [70, 125], traverse: 16 };
  // e : secondes de session. Rend { n, k, x (0 à 1 : hors de l'écran, à sa place, sorti), dit }, ou null si personne ne passe.
  function visite(e, total) {
    const n = Math.floor(e / PAROLE.tous), v = e - n * PAROLE.tous, k = Math.min(GROS.length - 1, Math.floor(n * PAROLE.tous / total * GROS.length));
    const w = v - PAROLE.debut, { arrive, reste, part } = PAROLE;
    if (w >= 0 && w < arrive + reste + part) return { n, k, x: w < arrive ? .5 * (1 - (1 - w / arrive) ** 3) : w < arrive + reste ? .5 : .5 + .5 * ((w - arrive - reste) / part) ** 2, dit: w >= arrive - .6 && w < arrive + reste };
    const m = PAROLE.muets.find(m => v >= m && v < m + PAROLE.traverse);
    return m === undefined ? null : { n, k, x: (v - m) / PAROLE.traverse, dit: false };
  }

  // Ce qu'il dit : une fois sur deux, quelque chose de vrai pris dans le tableau ; sinon un encouragement, selon sa taille.
  // donnees : { taches: [{ text, done }], objectifs: [{ titre, n, N }] }, déjà limitées à ce que la personne voit.
  const ENCOURAGE = [
    ['Je suis tout petit, mais j’avance.', 'Plus tu restes, plus on est gros en bas.', 'Un petit coup de nageoire, et c’est parti.'],
    ['Tu as trouvé le bon courant.', 'Une chose à la fois. Même moi, je fais comme ça.', 'La surface peut attendre.'],
    ['Garde ce rythme, il te va bien.', 'Tes notifications ne savent pas nager.', 'Ici, personne ne te dérange.'],
    ['Je n’avance que vers l’avant. Toi aussi.', 'Je ne mords pas. Les distractions, si.', 'Tu es loin de la surface. Continue.'],
    ['Tu es au plus profond. Tout est calme.', 'Respire. Le plus dur est derrière toi.', 'Je ne parle qu’à ceux qui descendent jusqu’ici.'],
  ];
  function parole({ taches = [], objectifs = [] }, n, k, hasard = Math.random) {
    const court = t => { const s = t.trim().replace(/\s+/g, ' '); return s.length > 44 ? `${s.slice(0, 43).trimEnd()}…` : s; };
    const valables = taches.filter(t => typeof t?.text === 'string' && t.text.trim()), ouvertes = valables.filter(t => !t.done), faites = valables.length - ouvertes.length, vrais = [];
    for (const t of ouvertes.slice(0, 3)) vrais.push(`« ${court(t.text)} » : une fois fait, tu seras plus léger.`, `Pense à « ${court(t.text)} ». Tu vas y arriver.`);
    if (ouvertes.length > 1) vrais.push(`Il te reste ${ouvertes.length} tâches. Une à la fois.`);
    if (faites > 1) vrais.push(`Déjà ${faites} tâches cochées. Belle nage.`);
    if (valables.length && !ouvertes.length) vrais.push('Toutes tes tâches sont cochées. Je suis impressionné.');
    for (const o of objectifs) vrais.push(o.n > 0 ? `« ${court(o.titre)} » : tu en es à ${o.n} sur ${o.N}. Continue.` : `« ${court(o.titre)} » : chaque session t’en rapproche.`);
    const liste = vrais.length && n % 2 === 0 ? vrais : ENCOURAGE[k];
    return liste[Math.floor(hasard() * liste.length)];
  }
  const calme = matchMedia('(prefers-reduced-motion: reduce)');

  // À partir d'une heure : « 1h », « 1h05 » (Damien, 29 déc. 2026).
  const heures = m => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
  // Ce qui s'affiche : les heures, les minutes, puis les secondes de la dernière minute (un chrono qui bouge sans cesse distrait).
  const affiche = reste => reste > 59 * 60000 ? [heures(Math.ceil(reste / 60000)).toUpperCase(), ''] : reste > 60000 ? [String(Math.ceil(reste / 60000)), 'MIN'] : [String(Math.max(0, Math.ceil(reste / 1000))), 'SEC'];

  // Le dessin seul. Rend image(secondes, secondes depuis l'image d'avant, avancée de 0 à 1, texte ou null).
  // clair : le ciel reste transparent, la matière de la carte se voit derrière.
  function peintre(cv, l, h, clair) {
    const g = cv.getContext('2d'), T = PALETTES[modele()] ?? (window.folvaClassic?.est() ? CLASSIC[document.documentElement.dataset.theme === 'dark' ? 0 : 1] : PALETTES.glass);
    // Une petite carte a des cases plus petites : la taille suit aussi la hauteur, pour que l'heure y tienne toujours.
    const etroit = l < 700, s = Math.max(3, Math.min(Math.max(9, Math.round(l / 128)), Math.round(h / 32))), X = Math.ceil(l / s), Y = Math.ceil(h / s), N = X * Y, petit = Y < 45, ampleur = Math.min(1, Y / 64);
    // Hors de l'eau, l'heure est posée sur la carte : elle prend l'encre du thème, claire en sombre.
    const encre = clair && getComputedStyle(cv.parentElement).getPropertyValue('--ink').trim(), haut = /^#[\da-f]{6}$/i.test(encre) ? rvb(encre) : T.haut;
    cv.width = X; cv.height = Y;
    cv.parentElement?.style.setProperty('--case', `${s}px`);
    cv.style.width = `${X * s}px`; cv.style.height = `${Y * s}px`;
    const img = g.createImageData(X, Y), D = img.data, etat = new Float32Array(N * 3), but = new Float32Array(N * 3), vif = new Uint8Array(N), ciel = new Uint8Array(N);
    D.fill(255);
    const grain = Float32Array.from({ length: N }, (_, i) => hasard(i % X, Math.floor(i / X)) - .5);
    const surface = new Float32Array(X);
    let masque = new Uint8Array(N), ecrit = null, rl = 1, rh = 1, premier = true, pair = false;

    function ecrire(texte) {
      const cle = texte?.join(' ') ?? '';
      if (cle === ecrit) return;
      ecrit = cle; masque = new Uint8Array(N);
      if (!texte) return;
      const [nombre, unite] = texte, large = nombre.length * 6 - 1; // la taille est celle de deux chiffres au moins : passer de 10 à 9 minutes ne fait pas grossir l'heure
      const z = Math.max(1, Math.min(6, Math.floor(X * .8 / Math.max(11, large)), Math.floor(Y * (petit ? .45 : .4) / 7)));
      const poser = (mot, x0, y0, z) => [...mot].forEach((c, n) => SIGNES[c].split(' ').forEach((ligne, j) => [...ligne].forEach((q, i) => {
        if (q === '1') for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) { const x = x0 + (n * 6 + i) * z + a, y = y0 + j * z + b; if (x >= 0 && x < X && y >= 0 && y < Y) masque[y * X + x] = 1; }
      })));
      const haut = 7 * z + 3 + 7, y0 = Math.round((Y - haut) / 2);
      poser(nombre, Math.round((X - large * z) / 2), y0, z);
      poser(unite, Math.round((X - 17) / 2), y0 + 7 * z + 3, 1);
      rl = large * z / 2 + (petit ? 5 : 9); rh = haut / 2 + (petit ? 4 : 7);
    }

    let invite = null, place = null; // le gros poisson de l'image, et où il est (pour sa bulle)
    function scene(t, p, monte) {
      const u = borne(p / .6), niveau = Y * ((petit ? .83 : .90) - 1.03 * u * u * (3 - 2 * u) + .16 * (1 - monte)), fond = doux(.55, 1, p), cx = X / 2, cy = Y / 2;
      const pose = (i, c) => { i *= 3; but[i] = c[0]; but[i + 1] = c[1]; but[i + 2] = c[2]; };
      for (let x = 0; x < X; x++) {
        const loin = niveau + (crete(x, t, 1) - 4.5) * ampleur, milieu = niveau + (crete(x * .93 + 20, t, 2.4) - 1) * ampleur, pres = surface[x] = niveau + (crete(x * 1.08 + 50, t, 4) + 3.5) * ampleur;
        for (let y = 0; y < Y; y++) {
          const i = y * X + x, chiffre = masque[i];
          ciel[i] = !chiffre && y < Math.min(loin, milieu, pres);
          if (y < pres) { pose(i, chiffre ? haut : y >= milieu ? T.eau[y - milieu < 1.1 ? 6 : 4] : y >= loin ? T.eau[5] : T.ciel); continue; }
          if (chiffre) { pose(i, T.bas); continue; }
          if (y - pres < 1.2) { pose(i, T.eau[6]); continue; }
          const ombre = ecrit ? T.ombre * Math.exp(-(((x - cx) / rl) ** 4 + ((y - cy) / rh) ** 4)) : 0; // plus foncé derrière l'heure, pour qu'elle se lise
          const rayon = Math.max(0, Math.sin((x + y * .55) * .13 + t * .13) + Math.sin((x + y * .5) * .071 - t * .09) - .75) * (1 - y / Y * .9) * 1.5 * (1 - fond);
          const f = 4.3 - (y - pres) / Y * 3.7 - fond * .7 + houle(x, y, t * .85) * .6 + rayon - ombre + grain[i] * .45;
          pose(i, fond ? mele(rampe(T.eau, f, T.max), rampe(T.fond, f + 1.5, T.max), fond * .85) : rampe(T.eau, f, T.max));
        }
      }
      if (petit) return;
      if (invite) nager(t);
      // Poissons et bulles : seulement sous l'eau et en grand, jamais sur l'heure.
      const point = (x, y, c) => { if (x >= 0 && x < X && y >= 0 && y < Y && y > surface[x] + 2 && !masque[y * X + x]) pose(y * X + x, c); };
      const tour = X + 60;
      (etroit ? [.13, .80, .90] : [.17, .74, .88]).forEach((bande, b) => {
        const sens = b % 2 ? -1 : 1, vitesse = (2.4 + b * .6) * sens;
        for (let i = 0; i < (etroit ? 4 : 7); i++) {
          const o = b * 31 + i, x0 = Math.round(((vitesse * t + i * 5.2 + hasard(o, 2) * 3 + b * tour * .37) % tour + tour) % tour - 30);
          const y0 = Math.round(Y * bande + (hasard(o, 5) - .5) * 11 + Math.sin(t * .7 + o) * 1.3), queue = Math.sin(t * 5 + o) > .5;
          POISSON.forEach((ligne, j) => [...ligne].forEach((q, k) => {
            if (q === '1' && !(k === 0 && queue)) point(x0 + (sens > 0 ? k : 4 - k), y0 + j, mele(T.max < 6 ? T.haut : mele(T.eau[6], T.eau[5], hasard(o, j)), k > 2 ? T.vif : T.eau[4], fond * .9));
          }));
        }
      });
      for (let i = 0; i < 9; i++) point(Math.round(hasard(i, 3) * X + Math.sin(t * .8 + i) * 1.6), Math.round(Y * (1 - (t * (.05 + hasard(i, 1) * .04) + hasard(i, 9)) % 1)), T.eau[5]);
    }

    // Le gros poisson : au-dessus de l'heure quand l'eau y monte, sinon dessous ; tant que la mer est basse, il sort la tête. Sur téléphone, il reste au-dessus des boutons.
    function nager(t) {
      const dessin = GROS[invite.k], L = dessin[0].length, H = dessin.length, arret = Math.round((etroit ? X / 2 : X * .18) - L / 2);
      const x0 = Math.round(invite.x < .5 ? -L - 2 + (arret + L + 2) * invite.x * 2 : arret + (X + 2 - arret) * (invite.x * 2 - 1));
      const milieu = surface[Math.min(X - 1, Math.max(0, x0 + (L >> 1)))], haute = Y * (etroit ? .24 : .27);
      const y0 = Math.round((milieu < haute - H ? haute - H / 2 : Math.min(Math.max(milieu - H * .45, Y * .83 - H / 2), Y - H - (etroit ? 80 / s : 2))) + (calme.matches ? 0 : Math.sin(t * .9) * 1.2));
      const pixel = T.max < 6, tons = { '#': pixel ? T.haut : T.eau[5], o: pixel ? T.eau[5] : T.eau[6], '*': T.vif, '@': pixel ? T.ciel : T.eau[0] };
      const plein = (x, y) => (dessin[y]?.[x] ?? '.') !== '.';
      for (let k = -1; k <= L; k++) {
        const bat = calme.matches ? 0 : Math.round(Math.sin(t * 4 + k * .35) * Math.max(0, 1 - k / (L * .4)) * H * .09); // la queue ondule, la tête reste droite
        for (let j = -1; j <= H; j++) {
          const x = x0 + k, y = y0 + j + bat, i = y * X + x;
          if (x < 0 || x >= X || y < 0 || y >= Y || masque[i]) continue;
          const c = plein(k, j) ? tons[dessin[j][k]] : !pixel && (plein(k - 1, j) || plein(k + 1, j) || plein(k, j - 1) || plein(k, j + 1)) ? T.eau[1] : null; // un contour foncé, pour qu'il se voie aussi hors de l'eau
          if (c) { but[i * 3] = c[0]; but[i * 3 + 1] = c[1]; but[i * 3 + 2] = c[2]; ciel[i] = 0; }
        }
      }
      place = { x: (x0 + L * .6) * s, y: (y0 - 1) * s };
    }

    return (t, dt, p, texte, qui) => {
      invite = petit ? null : qui; if (!invite) place = null;
      ecrire(texte);
      const net = premier || !dt;
      // La scène se calcule une image sur deux ; les couleurs, elles, glissent à chaque image.
      if (net || (pair = !pair)) scene(t, p, net && !dt ? 1 : doux(0, 1.8, t));
      const k = net ? 1 : 1 - Math.exp(-dt / .16), vite = Math.max(k, .3);
      for (let i = 0, a = 0, b = 0; i < N; i++, a += 3, b += 4) {
        vif[i] = masque[i] ? CHANGE : vif[i] && vif[i] - 1;
        const q = vif[i] ? vite : k;
        for (let c = 0; c < 3; c++) D[b + c] = etat[a + c] += (but[a + c] - etat[a + c]) * q;
        D[b + 3] = clair && ciel[i] ? 0 : 255;
      }
      premier = false;
      g.putImageData(img, 0, 0);
      return place;
    };
  }

  // La mer d'une session, dans l'écran ou dans la carte (petite). lire() rend { reste, total } en ms ; fini : la mer continue, l'heure s'en va.
  // donnees() : ce que les gros poissons peuvent citer, lu à chaque passage (en grand seulement).
  // neuve : la mer arrive par le bas ; sinon elle reprend là où l'autre taille l'avait laissée. Rend { fin(), arret() }, ou null sans dessin possible.
  let temps = 0;
  function ouvrir(boite, lire, { petite = false, neuve = false, donnees } = {}) {
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    if (!cv.getContext('2d')) return null;
    temps = neuve ? 0 : Math.max(temps, 6);
    const bulle = donnees && Object.assign(document.createElement('p'), { className: 'maree-parole' });
    let dit = -1, dessin, style, avant = 0, fini = false, image = 0, visible = !petite, pause = 0, mesure = false;
    const mesurer = () => { style = theme(); if (boite.clientWidth && boite.clientHeight) dessin = peintre(cv, boite.clientWidth, boite.clientHeight, petite); avant = 0; };
    const boucle = n => {
      if (petite && !boite.isConnected) return arret(); // carte retirée ou fermée
      image = requestAnimationFrame(boucle);
      // La petite mer coûte peu : dix images par seconde au plus, et moins si la machine peine (voir carte() plus bas).
      if (mesure && avant) { mesure = false; pause = Math.min(3000, Math.max(100, (n - avant - 33) * 12)); }
      if (avant && n - avant < (calme.matches ? 500 : petite ? pause : 0)) return;
      if (!visible || (petite && document.querySelector('dialog[open], #flight:not([hidden])'))) return;
      if (style !== theme()) mesurer();
      const dt = Math.min(petite ? .5 : .1, (n - (avant || n)) / 1000), { reste, total } = lire();
      avant = n; mesure = petite;
      // Mouvement réduit : la mer ne bouge pas, seuls l'heure et le niveau suivent.
      if (!calme.matches) temps += dt;
      const qui = bulle && !fini && reste > 60000 ? visite((total - reste) / 1000, total / 1000) : null; // la dernière minute est à l'heure seule
      if (qui && calme.matches) qui.x = .5;
      const ou = dessin?.(calme.matches ? 6 : temps, calme.matches ? 0 : dt || .001, fini ? 1 : borne(1 - reste / total), fini ? null : affiche(reste), qui && (qui.dit || !calme.matches) ? qui : null);
      if (bulle) parler(qui, ou);
    };
    function parler(qui, ou) {
      if (qui?.dit && dit !== qui.n) { dit = qui.n; bulle.textContent = parole(donnees() ?? {}, qui.n, qui.k); }
      bulle.toggleAttribute('data-dit', !!qui?.dit);
      if (!ou || !qui.dit) return;
      const l = bulle.offsetWidth, x = Math.min(boite.clientWidth - l - 16, Math.max(16, ou.x - l / 2));
      bulle.style.translate = `${Math.round(x)}px ${Math.round(Math.max(16, ou.y - bulle.offsetHeight - 10))}px`;
    }
    boite.prepend(cv);
    if (bulle) boite.append(bulle);
    mesurer();
    const taille = new ResizeObserver(mesurer), vue = petite && new IntersectionObserver(l => { visible = l.at(-1).isIntersecting; });
    taille.observe(boite);
    if (vue) vue.observe(boite);
    image = requestAnimationFrame(boucle);
    function arret() { cancelAnimationFrame(image); taille.disconnect(); if (vue) vue.disconnect(); cv.remove(); bulle?.remove(); }
    return { fin() { fini = true; avant = 0; }, arret };
  }

  // La petite mer des cartes : trois vagues au bas de la carte, le reste transparent. Elle ne bouge que si la carte est à l'écran.
  // Teintes de chaque style : vague du fond, vague du milieu, écume, eau, eau profonde.
  const BLEU = ['#a9dbf3', '#56b0ea', '#e9f7ff', '#2280d3', '#13509f'];
  const EAUX = {
    minimal: ['#13509f', '#2280d3', '#a9dbf3', '#0c2f66', '#071a3a'], glow: ['#3f86d8', '#6fb4ee', '#e9f7ff', '#1c5fae', '#13478a'], pixel: ['#cfcfcb', '#b9b9b5', '#e2a22e', '#a4a4a0', '#8a8a86'],
    gris: ['#d5d5d8', '#b9b9c0', '#ffffff', '#74747c', '#404046'], grisNuit: ['#35353a', '#4a4a51', '#f5f5f2', '#28282c', '#1e1e21'],
  };
  const eaux = () => EAUX[modele()] ?? (['nuit', 'trait', 'masse'].includes(modele()) ? EAUX[document.documentElement.dataset.theme === 'dark' ? 'grisNuit' : 'gris'] : BLEU);
  function carte() {
    const cv = Object.assign(document.createElement('canvas'), { className: 'maree-carte' }), t0 = performance.now();
    cv.setAttribute('aria-hidden', 'true');
    const g = cv.getContext('2d');
    let faite = '', visible = false, enCours = false;
    const tracer = () => {
      const X = Math.ceil(cv.clientWidth / 5), Y = Math.ceil(cv.clientHeight / 5);
      if (!X || !Y || (calme.matches && faite === `${X},${Y},${theme()}`)) return;
      if (faite !== `${X},${Y},${theme()}`) { cv.width = X; cv.height = Y; faite = `${X},${Y},${theme()}`; }
      const couleurs = eaux().map(rvb), img = g.createImageData(X, Y), t = calme.matches ? 6 : 6 + (performance.now() - t0) / 1000;
      for (let x = 0; x < X; x++) {
        const a = 4.5 + crete(x * 1.6, t, 1) * .6, b = 6.5 + crete(x * 1.5 + 20, t, 2.4) * .6, c = 9.5 + crete(x * 1.7 + 50, t, 4) * .6;
        for (let y = 0; y < Y; y++) {
          const q = y >= c ? (y - c < 1 ? 2 : houle(x * 1.5, y * 1.5, t) - (y - c) / Y * 2.4 > -.7 ? 3 : 4) : y >= b ? (y - b < 1 ? 2 : 1) : y >= a ? 0 : -1;
          if (q >= 0) img.data.set([...couleurs[q], 255], (y * X + x) * 4);
        }
      }
      g.putImageData(img, 0, 0);
    };
    // Hors de l'écran, cachée ou retirée, la mer s'arrête ; elle repart si la carte revient. Rien ne bouge derrière une fenêtre ouverte ou une session.
    // Cinq images par seconde au plus, et moins si la machine peine : le repos vaut douze fois le temps que l'image a coûté.
    const tour = () => {
      enCours = visible;
      if (!visible) return;
      if (!document.querySelector('dialog[open], #flight:not([hidden])') && !cv.closest('.widget')?.querySelector('.maree-vive')) tracer();
      const debut = performance.now();
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(tour, Math.min(3000, Math.max(200, (performance.now() - debut - 33) * 12)))));
    };
    if (g) new IntersectionObserver(entrees => { visible = entrees.at(-1).isIntersecting; if (visible && !enCours) tour(); }).observe(cv);
    return cv;
  }

  // La molette du temps : les minutes défilent sous le doigt, de 5 en 5, et s'arrêtent toujours sur un nombre.
  // Glisser, lancer, toucher un voisin, défilement horizontal ou flèches du clavier. change(minutes) : à chaque nombre qui passe ; fin() : le choix est fait.
  const PAS = 5, RANGS = 9;
  function molette({ valeur, min, max, nom, texte, change, fin }) {
    const root = Object.assign(document.createElement('div'), { className: 'molette', tabIndex: 0 });
    root.setAttribute('role', 'spinbutton');
    root.ariaLabel = nom;
    root.ariaValueMin = min;
    root.ariaValueMax = max;
    const rangs = Array.from({ length: RANGS }, () => {
      const n = document.createElement('span'), b = document.createElement('b'), u = document.createElement('small');
      n.setAttribute('aria-hidden', 'true');
      u.textContent = 'min';
      n.append(b, u);
      root.append(n);
      return n;
    });
    const premier = min / PAS, dernier = max / PAS, tenir = i => Math.min(dernier, Math.max(premier, i));
    const rang = v => tenir(Math.round(v / PAS));
    let pos = rang(valeur), but = pos, ecart = 90, corps = 46, image = 0, geste = null, pause = 0;
    function peindre() {
      const centre = Math.round(pos);
      for (let i = centre - 4; i <= centre + 4; i++) {
        const n = rangs[((i % RANGS) + RANGS) % RANGS], d = i - pos, loin = Math.abs(d);
        n.hidden = i < premier || i > dernier;
        if (n.hidden) continue;
        const m = i === rang(valeur) ? valeur : i * PAS, t = m < 60 ? String(m) : heures(m); // Zvi peut demander 12 minutes
        if (n.firstChild.textContent !== t) n.firstChild.textContent = t;
        // « 1h05 » est plus large que « 55 » : il rétrécit pour laisser voir ses voisins.
        const serre = m < 60 ? 1 : Math.min(1, ecart / (corps * t.length * .62 * .75));
        n.lastChild.style.opacity = m < 60 ? Math.max(0, 1 - loin * 2.5) : 0;
        n.style.opacity = loin < 1 ? 1 - loin * .55 : Math.max(0, .45 - (loin - 1) * .2);
        n.style.transform = `translate(-50%,-50%) translateX(${(d * ecart).toFixed(1)}px) scale(${(serre * Math.max(.46, 1 - loin * .54)).toFixed(3)})`;
      }
    }
    function dire(i) {
      if (i * PAS === valeur) return;
      valeur = i * PAS;
      marquer();
      change(valeur);
    }
    function marquer() { root.ariaValueNow = valeur; root.ariaValueText = texte(valeur); }
    function glisser() {
      cancelAnimationFrame(image);
      if (calme.matches || !root.isConnected) { pos = but; return peindre(); }
      const duree = Math.abs(but - pos) > 2 ? 230 : 90;
      let avant = performance.now();
      image = requestAnimationFrame(function pas(t) {
        pos += (but - pos) * (1 - Math.exp(-Math.max(0, t - avant) / duree));
        avant = t;
        if (Math.abs(but - pos) < .01) pos = but; else image = requestAnimationFrame(pas);
        peindre();
      });
    }
    // Le temps choisi compte tout de suite, même si les nombres finissent de défiler.
    function choisir(i) { but = tenir(i); dire(but); fin(); glisser(); }
    // Avant 5 minutes, la molette résiste au lieu de s'arrêter net.
    const suivre = p => { cancelAnimationFrame(image); pos = p < premier ? premier - (premier - p) * .25 : p > dernier ? dernier : p; but = tenir(Math.round(pos)); dire(but); peindre(); };

    root.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.stopPropagation(); // ni appui long du tableau, ni page qui glisse
      cancelAnimationFrame(image);
      geste = { id: e.pointerId, x: e.clientX, pos, bouge: false, traces: [[e.timeStamp, pos]] };
    });
    root.addEventListener('pointermove', e => {
      if (geste?.id !== e.pointerId) return;
      const dx = e.clientX - geste.x;
      if (!geste.bouge) { if (Math.abs(dx) < 5) return; geste.bouge = true; root.setPointerCapture(e.pointerId); }
      suivre(geste.pos - dx / ecart);
      geste.traces.push([e.timeStamp, pos]);
      if (geste.traces.length > 5) geste.traces.shift();
    });
    const lacher = e => {
      if (geste?.id !== e.pointerId) return;
      const { bouge, traces } = geste, [t0, p0] = traces[0];
      geste = null;
      if (bouge) {
        const vite = e.type === 'pointerup' && e.timeStamp - traces.at(-1)[0] < 100 ? (pos - p0) / Math.max(16, e.timeStamp - t0) : 0;
        return choisir(Math.round(pos + vite * 320));
      }
      if (e.type !== 'pointerup') return glisser();
      const r = root.getBoundingClientRect();
      choisir(but + Math.round((e.clientX - r.left - r.width / 2) / ecart)); // deux touches rapides comptent pour deux
    };
    root.addEventListener('pointerup', lacher);
    root.addEventListener('pointercancel', lacher);
    root.addEventListener('pointerleave', e => { if (geste && !geste.bouge) lacher(Object.assign(new PointerEvent('pointercancel', { pointerId: e.pointerId }))); });
    root.addEventListener('wheel', e => {
      const d = e.shiftKey ? e.deltaY || e.deltaX : e.deltaX;
      if (!d || (!e.shiftKey && Math.abs(d) <= Math.abs(e.deltaY))) return; // le défilement vertical reste à la page
      e.preventDefault();
      e.stopPropagation();
      suivre(pos + d / ecart);
      clearTimeout(pause);
      pause = setTimeout(() => choisir(Math.round(pos)), 120);
    }, { passive: false });
    root.addEventListener('keydown', e => {
      const i = { ArrowUp: but + 1, ArrowRight: but + 1, ArrowDown: but - 1, ArrowLeft: but - 1, PageUp: but + 6, PageDown: but - 6, Home: premier, End: dernier }[e.key];
      if (i == null || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();
      choisir(i);
    });
    new ResizeObserver(() => { if (root.clientWidth) { corps = parseFloat(getComputedStyle(rangs[0].firstChild).fontSize); ecart = Math.min(corps * 2.1, Math.max(58, root.clientWidth * .3)); peindre(); } }).observe(root);
    marquer();
    peindre();
    return { root, poser(v) { valeur = v; but = rang(v); marquer(); glisser(); } };
  }

  window.folvaMaree = { ouvrir, carte, affiche, molette, visite, parole };
})();
