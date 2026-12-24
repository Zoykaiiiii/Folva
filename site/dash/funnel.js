// Parcours des nouveaux comptes (funnel), validé par Damien le 20 déc. (maquette/funnel, variante pixels).
// Bienvenue → rôle → « gagner quoi ? » (selon le rôle) → une question du rôle → date d'exam si « exams » → style → fond → « comment tu as connu Folva ? » → fin → les offres (dash/offres.js).
// Le funnel ne fait que poser les questions : preparer(réponses) range le tableau et rend { grille, raisons } pour l'écran final ;
// preparer(null) (« Passer ») donne le tableau par défaut. fini() ouvre le tableau.
// Téléphone : une colonne, les pixels en bas de l'écran (épars au début, ils se rangent en blocs à chaque réponse).
// PC (≥ 1024 px, funnel.css) : la question à gauche, et à droite le tableau qui se compose en direct avec les réponses (vue()).
(() => {
  const ICO = {
    etudiant: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c2 2 10 2 12 0v-5"/>',
    creatif: '<path d="M12 3a9 9 0 100 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-2 2.5-2H18a3 3 0 003-3c0-4.5-4-8.5-9-8.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    entrepreneur: '<path d="M5 19c2-6 6-11 14-14-3 8-8 12-14 14z"/><path d="M9 15l-3-3"/>',
    salarie: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>',
    autre: '<circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/>',
    exams: '<path d="M4 22V4M4 4h12l-2 4 2 4H4"/>', orga: '<path d="M4 7l2 2 4-4M4 17l2 2 4-4M14 7h6M14 17h6"/>',
    focus: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', souffler: '<path d="M3 8h10a3 3 0 10-3-3M3 16h14a3 3 0 11-3 3M3 12h17"/>',
    inspi: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3z"/>',
    projets: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M8 13h5"/>',
    argent: '<rect x="2" y="6" width="20" height="13" rx="3"/><circle cx="12" cy="12.5" r="2.5"/>',
    habitudes: '<path d="M4 12a8 8 0 108-8M4 4v5h5"/>', equilibre: '<path d="M12 3v18M5 8h14M5 8l-3 6h6zM19 8l-3 6h6z"/>',
    retour: '<path d="M15 5l-7 7 7 7"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  };
  const svg = (d, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  const ROLES = [
    ['etudiant', 'Étudiant', 'Lycée, fac, prépa'], ['creatif', 'Créatif', 'Design, vidéo, musique'],
    ['entrepreneur', 'Entrepreneur', 'Projet, freelance'], ['salarie', 'Salarié', 'Bureau ou télétravail'],
    ['autre', 'Autre chose', 'Un peu de tout'],
  ];
  const BUTS = {
    etudiant: [['exams', 'Réussir mes exams', 'Réviser sans stress'], ['focus', 'Me concentrer', 'Moins de téléphone'], ['orga', 'M’organiser', 'Tâches, cours, dates'], ['souffler', 'Souffler', 'Pauses, musique']],
    creatif: [['inspi', 'Trouver l’inspiration', 'Images, idées'], ['projets', 'Finir mes projets', 'Avancer pas à pas'], ['focus', 'Me concentrer', 'Sessions de focus'], ['souffler', 'Souffler', 'Pauses, musique']],
    entrepreneur: [['orga', 'Prioriser', 'Ce qui compte d’abord'], ['projets', 'Avancer mon projet', 'Échéances, notes'], ['habitudes', 'Tenir mes habitudes', 'Un rythme régulier'], ['focus', 'Me concentrer', 'Sessions de focus']],
    salarie: [['orga', 'M’organiser', 'Tâches, rendez-vous'], ['focus', 'Me concentrer', 'Sessions de focus'], ['equilibre', 'Équilibre perso', 'Couper le soir'], ['souffler', 'Souffler', 'Pauses, respiration']],
    autre: [['orga', 'M’organiser', 'Tâches, notes'], ['focus', 'Me concentrer', 'Sessions de focus'], ['souffler', 'Souffler', 'Pauses, musique']],
  };
  const DETAIL = {
    etudiant: ['Tu es en…', [['lycee', 'Lycée'], ['fac', 'Fac'], ['prepa', 'Prépa ou concours'], ['ecole', 'École (commerce, ingé, art…)'], ['autre', 'Autre']]],
    creatif: ['Tu crées quoi ?', [['design', 'Design'], ['video', 'Vidéo'], ['musique', 'Musique'], ['ecriture', 'Écriture'], ['autre', 'Autre']]],
    entrepreneur: ['Ton projet en est où ?', [['idee', 'C’est encore une idée'], ['lance', 'C’est lancé'], ['equipe', 'On est une équipe'], ['autre', 'Autre']]],
    salarie: ['Tu bosses où ?', [['bureau', 'Au bureau'], ['teletravail', 'En télétravail'], ['mixte', 'Les deux'], ['autre', 'Autre']]],
  };
  const SOURCES = ['TikTok', 'Instagram', 'YouTube', 'Un ami', 'Google', 'Autre'];
  // Logos officiels : tracés Simple Icons (CC0, repris des chartes des marques) et « G » de Google, couleurs des marques.
  const TT = 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z';
  const LOGOS = {
    TikTok: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="7" fill="#000"/><g transform="translate(5 5) scale(.5833)"><path d="${TT}" fill="#25f4ee" transform="translate(-.7 -.6)"/><path d="${TT}" fill="#fe2c55" transform="translate(.7 .6)"/><path d="${TT}" fill="#fff"/></g></svg>`,
    Instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="fn-ig" cx=".3" cy="1.07" r="1.25"><stop offset="0" stop-color="#ffdd55"/><stop offset=".1" stop-color="#ffdd55"/><stop offset=".5" stop-color="#ff543e"/><stop offset="1" stop-color="#c837ab"/></radialGradient></defs><rect width="24" height="24" rx="7" fill="url(#fn-ig)"/><path transform="translate(5 5) scale(.5833)" fill="#fff" d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg>',
    YouTube: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x=".5" y=".5" width="23" height="23" rx="6.5" fill="#fff" stroke="#e6e6e3"/><path transform="translate(3.5 3.5) scale(.7083)" fill="#ff0000" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
    'Un ami': `<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="7" fill="#f2f2f0"/><g fill="none" stroke="#111" stroke-width="1.7" stroke-linecap="round"><circle cx="9.5" cy="9.5" r="2.6"/><path d="M4.8 17.5c.6-2.4 2.5-3.7 4.7-3.7s4.1 1.3 4.7 3.7"/><circle cx="16" cy="9.8" r="2.1"/><path d="M15.6 13.8c1.8 0 3.2 1.1 3.7 3"/></g></svg>`,
    Google: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x=".5" y=".5" width="23" height="23" rx="6.5" fill="#fff" stroke="#e6e6e3"/><g transform="translate(5 5) scale(.5833)"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></g></svg>',
    Autre: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="7" fill="#f2f2f0"/><g fill="#111"><circle cx="7.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="16.5" cy="12" r="1.4"/></g></svg>',
  };
  // Aperçu de chaque thème : trois cartes aux couleurs du thème.
  const APERCU = {
    pixel: ['#ddd', 'background:#e8e8e6;box-shadow:inset 0 0 0 2px #fff', '#1a1a1a'],
    glow: ['#2a2a30', 'background:radial-gradient(circle at 30% 20%,#6d5cff,#2b1f7a)', '#fff'],
    minimal: ['#3a4250', 'background:linear-gradient(180deg,#1c1d20,#141517)', '#fff'],
    glass: ['linear-gradient(160deg,#7aa0c8,#2f4a6a)', 'background:rgb(255 255 255/.4);box-shadow:inset 0 0 0 1px rgb(255 255 255/.6);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)', '#17191c'],
  };

  const el = (tag, cls = '', html = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ——— Pixels : N cases, chacune avec une place « éparse » et une place « rangée » (blocs de 5 × 3, comme des cartes). ———
  // Grille de 40 × 16 cases de 9 px, sur 360 × 144 px (en %).
  const COLS = 40, ROWS = 16, N = 150;
  function pixels(box) {
    let g = 7;
    const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
    const slots = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const bx = Math.floor(x / 6), by = Math.floor(y / 4);
      if (bx % 2 === by % 2 && x % 6 < 5 && y % 4 < 3) slots.push([x, y]);
    }
    slots.sort(() => r() - .5);
    const pts = Array.from({ length: N }, (_, i) => {
      // Éparse : plus dense vers le bas de l'écran.
      const ey = ROWS - 1 - Math.floor(Math.pow(r(), 1.8) * ROWS), ex = Math.floor(r() * COLS);
      const n = el('i');
      n.dataset.ton = String(Math.floor(r() * 3));
      if (r() < .08) n.dataset.vif = '';
      box.append(n);
      return { n, e: [ex, ey], s: slots[i % slots.length] };
    });
    // Les pixels vivent : toutes les 0,7 s, quelques pixels épars glissent ailleurs et quelques blocs scintillent.
    let kNow = 0;
    const bouge = setInterval(() => {
      if (!box.isConnected) return clearInterval(bouge);
      for (const [i, p] of pts.entries()) {
        if (r() > .1) continue;
        if (i < kNow * N) { p.n.dataset.ton = String(Math.floor(r() * 3)); continue; }
        p.e = [Math.min(COLS - 1, Math.max(0, p.e[0] + Math.round((r() - .5) * 6))), Math.min(ROWS - 1, Math.max(0, p.e[1] + Math.round((r() - .5) * 4)))];
        placer(i, p);
      }
    }, 700);
    const placer = (i, p) => {
      const k = kNow, range = i < k * N, [x, y] = range ? p.s : p.e;
      p.n.style.left = `${(x / COLS) * 100}%`;
      p.n.style.top = `${(y / ROWS) * 100}%`;
      p.n.style.opacity = range ? '1' : String(Math.max(0, 1 - k * 1.3) * (y / ROWS) * 1.2);
      p.n.classList.toggle('range', range);
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) clearInterval(bouge);
    return k => {
      // k de 0 (épars) à 1 (rangé) : les k × N premiers rejoignent un bloc, les autres restent épars et s'éclaircissent.
      kNow = k;
      pts.forEach((p, i) => placer(i, p));
    };
  }

  // PC : le tableau en direct. apercu(réponses) donne sa disposition ; les cartes gardent leur élément et glissent à leur nouvelle place.
  const coche = (texte, fait) => `<span class="fv-tache${fait ? ' fait' : ''}">${texte}</span>`;
  const traits = (...l) => l.map(w => `<span class="fv-trait" style="width:${w}%"></span>`).join('');
  const DEDANS = {
    bonjour: r => `<b>Bonjour${r.nom ? ` ${esc(r.nom)}` : ''}.</b>`,
    compte: r => `<b>${r.jours} j</b><small>${esc(r.examen)}</small>`,
    minuteur: () => '<b>25:00</b>',
    heure: () => `<b>${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</b>`,
    vol: () => '<b>LYS</b><small>Prêt</small>',
    cahier: () => traits(92, 78, 86, 64, 90, 72),
    revisions: () => '<b>12</b><small>à revoir</small>',
    cartes: () => '<b>Recto</b><small>Appuie pour voir la réponse</small>',
    taches: () => coche('Relire le cours', true) + coche('Faire la fiche') + coche('Préparer demain'),
    notes: () => traits(88, 70, 80),
  };
  function vue(box, apercu) {
    const tableau = el('div', 'fv-tableau'), cartes = new Map();
    box.append(tableau);
    return (rep, nom, src) => {
      const grille = apercu(rep), rangs = Math.max(...grille.map(q => q.r + q.h));
      const [, style, encre] = APERCU[rep.modele] ?? APERCU.minimal;
      const jours = rep.examen?.date ? Math.max(0, Math.round((Date.parse(rep.examen.date) - Date.parse(new Date().toLocaleDateString('sv'))) / 864e5)) : 12;
      box.style.backgroundImage = src ? `url("${src}")` : '';
      tableau.style.setProperty('--rangs', rangs);
      for (const [type, n] of cartes) if (!grille.some(q => q.type === type)) { n.remove(); cartes.delete(type); }
      for (const q of grille) {
        const neuve = !cartes.has(q.type), n = cartes.get(q.type) ?? el('div');
        n.className = `fv-carte${neuve ? ' neuve' : ''}${q.w < 3 ? ' petite' : ''}`;
        n.style.cssText = `${style};color:${encre};left:${q.c * 100 / 12}%;top:${q.r * 100 / rangs}%;width:calc(${q.w * 100 / 12}% - 12px);height:calc(${q.h * 100 / rangs}% - 12px)`;
        n.innerHTML = `<em>${esc(q.titre)}</em>${DEDANS[q.type]?.({ nom, jours, examen: rep.examen?.titre || 'Prochaine échéance' }) ?? ''}`;
        if (neuve) { cartes.set(q.type, n); tableau.append(n); }
      }
    };
  }

  // choisi : réponses d'un tableau déjà pris sur la vitrine (page étudiante) ; on saute les questions et on ouvre l'écran final.
  // apercu(réponses) → [{ type, titre, c, r, w, h }] sans rien enregistrer (tableau de droite sur PC).
  // offres() → les réglages de folvaOffres ; un compte déjà abonné y voit son offre au lieu des trois.
  // nom : le prénom du compte (écran « Bienvenue » de la fin) ; fonds : [id, nom, image] ; envoyerPhoto(fichier) → { url } ou { message } (même envoi que Personnaliser).
  window.folvaFunnel = ({ nom = '', themes = [], theme = 'minimal', fonds = [], choisi, envoyerPhoto, apercu, offres, preparer, fini }) => {
    const rep = { role: null, buts: [], detail: null, examen: null, modele: themes.some(([id]) => id === theme) ? theme : themes[0]?.[0], fond: fonds[0]?.[0] ?? null, source: null, ...choisi };
    let photo = null, photoNote = '', saisie = null, pret = null; // saisie : l'exam en cours de frappe ; pret : le tableau rangé, une seule fois
    const prenom = nom;
    const root = el('div', 'funnel');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    const page = el('div', 'fn-page');
    const pix = el('div', 'fn-pix');
    const ranger = pixels(pix);
    const boiteVue = el('div', 'fn-vue');
    boiteVue.setAttribute('aria-hidden', 'true');
    const dessinerVue = apercu && vue(boiteVue, apercu);
    const image = () => rep.fond === 'perso' ? photo : fonds.find(([id]) => id === rep.fond)?.[2];
    const majVue = () => dessinerVue?.(rep, nom, image());
    const langue = window.folvaFunnelLangue(root, () => aller(ici));
    root.append(page, ...(apercu ? [boiteVue] : []), pix);
    document.body.append(root);
    document.body.classList.add('funnel-ouvert');

    const vendre = () => window.folvaOffres && offres?.();
    let rangerOffres = null;
    // Les étapes dépendent des réponses : le rôle choisit les questions, « exams » ajoute la date.
    const etapes = () => ['bienvenue', 'role', 'buts', ...(DETAIL[rep.role] ? ['detail'] : []), ...(rep.role === 'etudiant' && rep.buts.includes('exams') ? ['examen'] : []), ...(themes.length ? ['style'] : []), ...(fonds.length ? ['fond'] : []), 'source', 'fin', ...(vendre() ? ['offres'] : [])];
    let ici = 'bienvenue';
    const fermer = () => { rangerOffres?.(); root.remove(); document.body.classList.remove('funnel-ouvert'); fini?.(); };
    const passer = () => { preparer?.(null); fermer(); };
    // Fin : « Bienvenue, prénom. », puis le tableau s'ouvre en pixels depuis le milieu (dash/pixel-mode.js), par-dessus le funnel.
    const ouvrir = () => {
      if (!window.folvaPixelMode) return fermer();
      document.body.classList.remove('funnel-ouvert');
      Promise.resolve(window.folvaPixelMode(() => fini?.(), root)).finally(() => { rangerOffres?.(); root.remove(); });
    };

    const bouton = (cls, texte, action) => { const b = el('button', cls); b.type = 'button'; b.textContent = texte; b.onclick = action; return b; };
    const haut = (n, k) => {
      const h = el('div', 'fn-haut');
      const back = bouton('fn-retour', '', () => aller(etapes()[etapes().indexOf(ici) - 1]));
      back.innerHTML = svg(ICO.retour);
      back.ariaLabel = 'Question précédente';
      const segs = el('div', 'fn-segs');
      segs.setAttribute('role', 'progressbar');
      segs.ariaLabel = 'Avancement';
      segs.setAttribute('aria-valuemin', '0'); segs.setAttribute('aria-valuemax', String(n)); segs.setAttribute('aria-valuenow', String(k));
      for (let i = 0; i < n; i++) segs.append(el('i', i < k ? 'on' : i === k ? 'ici' : ''));
      h.append(back, segs, bouton('fn-passer', 'Passer', passer));
      return h;
    };
    const titre = (etape, q, sous) => {
      const f = document.createDocumentFragment();
      f.append(el('p', 'fn-etape', esc(etape)));
      const h = el('h1', 'fn-q', esc(q).replace(/ \?$/, '&nbsp;?'));
      h.tabIndex = -1;
      f.append(h);
      if (sous) f.append(el('p', 'fn-sous', esc(sous)));
      return f;
    };
    const continuer = (texte, ok, suite) => { const b = bouton('fn-btn', texte, suite); b.disabled = !ok; return b; };
    const carte = (id, nom, sous, choisi, clic) => {
      const b = bouton('fn-carte', '', clic);
      b.innerHTML = `<span class="fn-dessin">${svg(ICO[id] ?? ICO.autre)}</span><b>${esc(nom)}</b><span>${esc(sous)}</span>`;
      b.setAttribute('aria-pressed', String(choisi));
      return b;
    };
    const ligne = (contenu, choisi, clic) => {
      const b = bouton('fn-ligne', '', clic);
      b.innerHTML = `${contenu}<span class="fn-radio" aria-hidden="true"></span>`;
      b.setAttribute('aria-pressed', String(choisi));
      return b;
    };
    const suivante = () => aller(etapes()[etapes().indexOf(ici) + 1]);

    function aller(etape) {
      ici = etape;
      rangerOffres?.();
      rangerOffres = null;
      const liste = etapes(), questions = liste.filter(e => e !== 'bienvenue' && e !== 'fin' && e !== 'offres'), k = questions.indexOf(etape);
      ranger(etape === 'bienvenue' ? 0 : etape === 'fin' || etape === 'offres' || etape === 'accueil' ? 1 : (k + 1) / (questions.length + 1));
      root.classList.toggle('fn-sombre', etape === 'fin' || etape === 'accueil');
      root.dataset.etape = etape;
      const v = el('div', `fn-ecran fn-${etape}`);
      const bas = el('div', 'fn-bas');
      const num = k + 1, sur = questions.length;
      if (etape === 'bienvenue') {
        v.append(el('div', 'fn-logo', '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="12" width="88" height="19" rx="9.5"/><rect x="6" y="40.5" width="60.5" height="19" rx="9.5"/><rect x="6" y="69" width="33" height="19" rx="9.5"/></svg>'));
        const h = el('h1', 'fn-titre', 'Bienvenue<br>sur Folva.');
        h.tabIndex = -1;
        v.append(h, el('p', 'fn-sous', 'Quelques questions, et on prépare un tableau qui te ressemble. Moins d’une minute.'));
        bas.append(bouton('fn-btn', 'Commencer', suivante), bouton('fn-lien', 'Passer, je découvre seul', passer));
      }
      else if (etape === 'role') {
        v.append(haut(sur, k), titre(`Question ${num}`, 'Tu es plutôt…', 'Ça décide des questions suivantes.'));
        const g = el('div', 'fn-cartes');
        g.setAttribute('role', 'group');
        for (const [id, nom, sous] of ROLES) g.append(carte(id, nom, sous, rep.role === id, () => {
          if (rep.role !== id) { Object.assign(rep, { role: id, buts: [], detail: null, examen: null }); saisie = null; }
          aller('role');
        }));
        g.lastChild.classList.add('large');
        v.append(g);
        bas.append(continuer('Continuer', !!rep.role, suivante));
      }
      else if (etape === 'buts') {
        v.append(haut(sur, k), titre(`Question ${num}`, 'Tu aimerais gagner quoi avec Folva ?', 'Plusieurs choix possibles.'));
        const g = el('div', 'fn-cartes');
        g.setAttribute('role', 'group');
        for (const [id, nom, sous] of BUTS[rep.role]) g.append(carte(id, nom, sous, rep.buts.includes(id), () => {
          rep.buts = rep.buts.includes(id) ? rep.buts.filter(b => b !== id) : [...rep.buts, id];
          if (!rep.buts.includes('exams')) rep.examen = null;
          aller('buts');
        }));
        v.append(g);
        bas.append(continuer('Continuer', rep.buts.length > 0, suivante));
      }
      else if (etape === 'detail') {
        const [q, choix] = DETAIL[rep.role];
        v.append(haut(sur, k), titre(`Question ${num}`, q));
        const l = el('div', 'fn-liste');
        for (const [id, nom] of choix) l.append(ligne(`<span>${esc(nom)}</span>`, rep.detail === id, () => { rep.detail = id; aller('detail'); }));
        v.append(l);
        bas.append(continuer('Continuer', !!rep.detail, suivante));
      }
      else if (etape === 'examen') {
        v.append(haut(sur, k), titre(`Question ${num} · parce que tu veux réussir tes exams`, 'Ton prochain exam, c’est quand ?', 'On lance le compte à rebours pour toi.'));
        const nom = Object.assign(el('input', 'fn-champ'), { type: 'text', placeholder: 'Partiel de droit civil', maxLength: 60, autocomplete: 'off', value: saisie?.titre ?? rep.examen?.titre ?? '' });
        nom.ariaLabel = 'Nom de l’exam';
        const date = Object.assign(el('input', 'fn-champ'), { type: 'date', value: saisie?.date ?? rep.examen?.date ?? '' });
        date.ariaLabel = 'Date de l’exam';
        const auj = new Date(), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        date.min = iso(auj);
        const go = continuer('Continuer', false, () => { rep.examen = { titre: nom.value.trim() || langue.t('Mon exam'), date: date.value }; suivante(); });
        const verifier = () => {
          saisie = { titre: nom.value, date: date.value };
          go.disabled = !(date.value && date.value >= date.min);
          dessinerVue?.({ ...rep, examen: { titre: nom.value.trim(), date: go.disabled ? '' : date.value } }, prenom, image());
        };
        nom.oninput = date.oninput = date.onchange = verifier;
        const ligneNom = el('label', 'fn-champ-l', svg(ICO.exams));
        ligneNom.append(nom);
        const ligneDate = el('label', 'fn-champ-l', svg(ICO.cal) + '<span>Date</span>');
        ligneDate.append(date);
        v.append(ligneNom, ligneDate);
        verifier();
        bas.append(go, bouton('fn-lien', 'Pas d’exam prévu', () => { rep.examen = saisie = null; suivante(); }));
      }
      else if (etape === 'style') {
        v.append(haut(sur, k), titre(`Question ${num}`, 'Ton style ?', 'Tu pourras changer quand tu veux.'));
        const g = el('div', 'fn-cartes');
        g.setAttribute('role', 'group');
        for (const [id, nom] of themes) {
          const [bg, card, txt] = APERCU[id] ?? APERCU.minimal;
          const b = bouton('fn-theme', '', () => { rep.modele = id; aller('style'); });
          b.innerHTML = `<span class="fn-ap" style="background:${bg}" aria-hidden="true"><i style="${card}"></i><i style="${card}"></i><i style="${card}"></i><em style="color:${txt}">25:00</em></span>${esc(nom)}`;
          b.setAttribute('aria-pressed', String(rep.modele === id));
          g.append(b);
        }
        v.append(g);
        bas.append(continuer('Continuer', !!rep.modele, suivante));
      }
      else if (etape === 'fond') {
        const nomTheme = themes.find(([id]) => id === rep.modele)?.[1] ?? '';
        v.append(haut(sur, k), titre(`Question ${num}`, 'Ton fond ?', `Avec ton style ${nomTheme}. Tu pourras le changer.`));
        const src = image();
        const [, card, txt] = APERCU[rep.modele] ?? APERCU.minimal;
        const ap = el('div', 'fn-apercu');
        ap.setAttribute('aria-hidden', 'true');
        if (src) ap.style.backgroundImage = `url("${src}")`;
        ap.innerHTML = [['Aujourd’hui', '18:30'], ['Focus', '25:00'], ['Vol', 'LYS'], ['Exam', '12 j'], ['Tâches', '1/4']].map(([a, b]) => `<i style="${card};color:${txt}">${a}<b>${b}</b></i>`).join('');
        const g = el('div', 'fn-fonds');
        g.setAttribute('role', 'group');
        g.ariaLabel = 'Fonds';
        for (const [id, nom, img] of fonds) {
          const b = bouton('fn-vignette', '', () => { rep.fond = id; aller('fond'); });
          b.innerHTML = `<span style="background-image:url('${img}')"></span>${esc(nom)}`;
          b.setAttribute('aria-pressed', String(rep.fond === id));
          g.append(b);
        }
        if (envoyerPhoto) {
          const fichier = Object.assign(el('input'), { type: 'file', accept: 'image/*', hidden: true });
          const b = bouton(`fn-vignette ${photo ? 'perso' : 'plus'}`, '', () => (photo && rep.fond !== 'perso' ? (rep.fond = 'perso', aller('fond')) : fichier.click()));
          b.innerHTML = photo ? `<span style="background-image:url('${photo}')"></span>Ta photo` : `<span>${svg('<path d="M12 5v14M5 12h14"/>')}</span>Ta photo`;
          b.setAttribute('aria-pressed', String(rep.fond === 'perso'));
          if (!photo) b.ariaLabel = 'Ajouter ta photo';
          fichier.onchange = async () => {
            const f = fichier.files[0];
            fichier.value = '';
            if (!f) return;
            b.disabled = true;
            b.lastChild.textContent = 'Envoi…';
            let r;
            try { r = await envoyerPhoto(f); } catch { r = {}; }
            if (r?.url) { photo = r.url; rep.fond = 'perso'; photoNote = ''; }
            else photoNote = r?.message || "L'envoi n'a pas abouti. Réessaie.";
            if (ici === 'fond') aller('fond');
          };
          g.append(b, fichier);
        }
        v.append(ap, g);
        if (photoNote) { const n = el('p', 'fn-note', esc(photoNote)); n.setAttribute('role', 'alert'); v.append(n); }
        bas.append(continuer('Continuer', !!rep.fond, suivante));
      }
      else if (etape === 'source') {
        v.append(haut(sur, k), titre(k === sur - 1 ? 'Dernière question' : `Question ${num}`, 'Comment tu as connu Folva ?'));
        const l = el('div', 'fn-liste');
        for (const s of SOURCES) l.append(ligne(`<span class="fn-logo-r">${LOGOS[s]}</span><span>${esc(s)}</span>`, rep.source === s, () => { rep.source = s; aller('source'); }));
        v.append(l);
        bas.append(continuer('Voir mon Folva', true, suivante));
      }
      else if (etape === 'fin') {
        const { grille = [], raisons = [] } = pret ??= preparer?.(rep) ?? {};
        v.append(el('p', 'fn-etape fn-pret', 'Ton Folva est prêt'));
        const h = el('h1', 'fn-q', 'Voilà ton tableau.');
        h.tabIndex = -1;
        v.append(h, el('p', 'fn-sous', choisi ? 'Celui que tu as pris. Tout se déplace et se change.' : 'Préparé avec tes réponses. Tout se déplace et se change.'));
        // La vraie disposition du tableau, en petit : les cartes se posent une par une.
        const mini = el('div', 'fn-mini');
        mini.setAttribute('aria-hidden', 'true');
        mini.style.gridTemplateRows = `repeat(${Math.max(1, ...grille.map(q => q.r + q.h))}, 1fr)`;
        for (const [i, q] of [...grille].sort((a, b) => a.r - b.r || a.c - b.c).entries()) {
          const c = el('i', '', `<em>${esc(q.titre)}</em>`);
          c.style.gridArea = `${q.r + 1} / ${q.c + 1} / span ${q.h} / span ${q.w}`;
          c.style.animationDelay = `${0.2 + i * 0.09}s`;
          mini.append(c);
        }
        const l = el('ul', 'fn-ajouts');
        l.ariaLabel = 'Ce qu’on a préparé';
        for (const [i, a] of raisons.entries()) {
          const li = el('li', '', `<b>${esc(a.raison)}</b><span>${esc(a.titres.join(', '))}</span>`);
          li.style.animationDelay = `${0.4 + grille.length * 0.09 + i * 0.12}s`;
          l.append(li);
        }
        v.append(mini, l);
        bas.append(vendre() ? bouton('fn-btn', 'Continuer', () => aller('offres')) : bouton('fn-btn', 'Ouvrir mon Folva', () => aller('accueil')));
      }
      else if (etape === 'offres') {
        const o = window.folvaOffres({ ...vendre(), entrer: (b, id) => { b.disabled = true; window.folvaOffres.noyer(root, id, nom ? `Bienvenue,<br>${esc(nom)}.` : 'Bienvenue<br>sur Folva.'); setTimeout(ouvrir, 2200); } });
        rangerOffres = o.fermer;
        v.append(o.ecran);
      }
      else if (etape === 'accueil') {
        const h = el('h1', 'fn-titre', nom ? `Bienvenue,<br>${esc(nom)}.` : 'Bienvenue<br>sur Folva.');
        h.tabIndex = -1;
        v.append(h, el('p', 'fn-sous', 'Ton tableau arrive.'));
        setTimeout(ouvrir, 1600);
      }
      if (etape !== 'offres') v.append(bas);
      page.replaceChildren(v, ...(etape === 'accueil' ? [] : [langue.choix]));
      if (etape === 'offres') root.scrollTop = 0;
      if (etape !== 'examen') majVue(); // l'étape « examen » dessine la sienne, avec la date en cours de saisie
      (v.querySelector('h1') ?? v).focus({ preventScroll: true });
    }
    // L'offre payée se confirme pendant cet écran : il se met à jour tout seul.
    document.addEventListener('renzvi:plan', function change() {
      if (!root.isConnected) return document.removeEventListener('renzvi:plan', change);
      if (ici === 'offres' && !root.querySelector('.of-noyade')) aller('offres');
    });
    aller(choisi ? 'fin' : 'bienvenue');
  };
})();
