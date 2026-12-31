// Parcours des nouveaux comptes (funnel), validé par Damien le 20 déc. (maquette/funnel, variante pixels).
// Bienvenue → rôle → « gagner quoi ? » (selon le rôle) → date d'exam si « exams » → style → fond → ses widgets → « comment tu as connu Folva ? » → fin → les offres (dash/offres.js).
// Le funnel ne fait que poser les questions : preparer(réponses) range le tableau et le rend prêt pour l'écran final ;
// « Passer » range le tableau tel qu'il est montré, avec les réponses déjà données. fini() ouvre le tableau.
// En bas, une vague de pixels qui monte à chaque réponse, d'une couleur différente par écran ; une petite dans chaque case choisie (Damien, 28 déc. 2026, maquette/funnel-retouches).
// Une seule réponse possible (rôle, source) : une touche suffit, on passe à la suite.
// PC (≥ 1024 px, funnel.css) : la question à gauche, et à droite le tableau qui se compose en direct avec les réponses (vue()).
// Téléphone : ce même tableau est en haut des étapes « bienvenue », « style », « fond », « widgets » et « fin ». Ce sont les vrais widgets (Damien, 27 déc. 2026).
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
    bonjour: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    retour: '<path d="M15 5l-7 7 7 7"/>',
    apres: '<path d="M9 5l7 7-7 7"/>', melanger: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  };
  const svg = (d, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  const ROLES = [
    ['etudiant', 'Étudiant'], ['creatif', 'Créatif'],
    ['entrepreneur', 'Entrepreneur'], ['salarie', 'Salarié'],
    ['autre', 'Autre chose'],
  ];
  const BUTS = {
    etudiant: [['exams', 'Réussir mes exams'], ['focus', 'Me concentrer'], ['orga', 'M’organiser'], ['souffler', 'Souffler']],
    creatif: [['inspi', 'Trouver l’inspiration'], ['projets', 'Finir mes projets'], ['focus', 'Me concentrer'], ['souffler', 'Souffler']],
    entrepreneur: [['orga', 'Prioriser'], ['projets', 'Avancer mon projet'], ['habitudes', 'Tenir mes habitudes'], ['focus', 'Me concentrer']],
    salarie: [['orga', 'M’organiser'], ['focus', 'Me concentrer'], ['equilibre', 'Équilibre perso'], ['souffler', 'Souffler']],
    autre: [['orga', 'M’organiser'], ['focus', 'Me concentrer'], ['souffler', 'Souffler']],
  };
  // Les widgets du Gratuit, à cocher.
  const WIDGETS = [['bonjour', 'Bonjour'], ['taches', 'Tâches'], ['notes', 'Notes'], ['minuteur', 'Focus'], ['heure', 'Heure'], ['compte', 'Compte à rebours'], ['cahier', 'Cours'], ['cartes', 'Flashcards'], ['vol', 'Marée de focus']];
  const REPRISE = 'folva:funnel'; // les réponses, le temps de recharger la page dans l'autre langue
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
  const el = (tag, cls = '', html = '') => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ——— Les vagues de pixels (dash/mer.js, celle des offres). Numéros de couleur : PALETTES de prototype/components/landing/zvi-mer.ts. ———
  const EAUX = { lagune: 0, aube: 3, jardin: 3, braise: 1, lavande: 2, fumee: 4, noir: 4 }; // « Ton fond ? » : la couleur du fond choisi
  const ECRANS = { bienvenue: 0, role: 3, buts: 2, examen: 1, style: 5, widgets: 6, source: 7, fin: 2, offres: 2, installer: 2, accueil: 2 };
  const CASES = [6, 3, 5, 1, 0, 2, 7, 4, 1]; // une couleur par case
  function vague(box, CASE = 9, debut = 0) {
    const { creerMer, animer, houle } = window.folvaMer, toile = el('canvas'), m = creerMer(toile);
    let l = 0, h = 0, but = .5, eau = 0, palette = debut, avant = debut, passage = 0;
    box.append(toile);
    const image = (t, dt) => {
      if (!l) return;
      eau = calme() ? but : eau + (but - eau) * (1 - Math.exp(-dt * 2.5));
      passage = calme() ? 0 : Math.max(0, passage - dt / .9); // la nouvelle couleur remplace l'ancienne pixel par pixel
      m.peindre(t, dt, x => h * eau + houle(x / CASE + debut * 9, t) * Math.min(CASE * .5, h * .1), palette, avant, passage);
    };
    new ResizeObserver(() => { l = box.clientWidth; h = box.clientHeight; if (l && h) m.taille(l, h, CASE); if (calme()) image(1, 1); }).observe(box);
    const arreter = animer(box, image);
    // k de 0 (accueil) à 1 (tableau prêt).
    return { arreter, monter(k, couleur) {
      but = .34 + .4 * k;
      if (couleur !== palette) { avant = palette; palette = couleur; passage = 1; }
      if (calme()) image(1, 1);
    } };
  }

  // Le tableau en direct : apercu(réponses) donne sa disposition, carte(type, réponses) une vraie carte { box, dessiner, retirer }.
  // Il est dessiné à sa taille, puis réduit d'un bloc pour tenir dans son cadre : les cartes gardent leurs proportions.
  const ECART = 14, calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function vue(box, { apercu, carte }, langue) {
    const tableau = el('div', 'fv-tableau'), cartes = new Map();
    let grille = [];
    tableau.setAttribute('translate', 'yes'); // les cartes sont traduites comme celles du tableau (dash/anglais.js)
    const vide = el('p', 'fv-vide', 'Coche un widget,<br>il se pose ici.');
    box.append(tableau, vide);
    const taille = () => {
      const { clientWidth: w, clientHeight: h } = box;
      if (!w) return;
      // La page fait la taille du vrai tableau sur un ordinateur (les dessins changent avec la taille), et on cadre les cartes
      // posées : une seule carte se voit en grand, neuf tiennent toutes.
      const petit = w < 500, bord = petit ? 14 : Math.min(48, w * .06), W = 1100, H = 750, x = grille.length ? grille : [{ c: 0, r: 0, w: 12, h: 12 }];
      const c0 = Math.min(...x.map(q => q.c)), r0 = Math.min(...x.map(q => q.r)), c1 = Math.max(...x.map(q => q.c + q.w)), r1 = Math.max(...x.map(q => q.r + q.h));
      const pas = [(W + ECART) / 12, (H + ECART) / 12], L = (c1 - c0) * pas[0] - ECART, M = (r1 - r0) * pas[1] - ECART;
      const k = Math.min((w - 2 * bord) / L, (h - 2 * bord) / M, 1);
      tableau.style.cssText = `width:${W}px;height:${H}px;left:0;top:0;transform:translate(${(w - L * k) / 2 - c0 * pas[0] * k}px,${(h - M * k) / 2 - r0 * pas[1] * k}px) scale(${k})`;
    };
    new ResizeObserver(() => { taille(); cartes.get('bonjour')?.dessiner(); }).observe(box);
    const vider = garder => { for (const [type, c] of cartes) if (!garder?.(type)) { c.retirer(); cartes.delete(type); } };
    return { vider, dessiner(rep, src) {
      grille = apercu(rep);
      // Là où chaque carte se voit en ce moment, même en plein mouvement : un deuxième clic repart de là, sans saut.
      const t0 = tableau.getBoundingClientRect(), k0 = t0.width / tableau.offsetWidth || 1;
      const avant = new Map([...cartes].map(([type, { box: b }]) => { const q = b.getBoundingClientRect(); return [type, [(q.left - t0.left) / k0, (q.top - t0.top) / k0, q.width / k0, q.height / k0]]; }));
      box.style.backgroundImage = src ? `url("${src}")` : '';
      vide.hidden = !!grille.length;
      taille();
      // Une carte est refaite quand ce qu'elle montre a changé.
      const cle = type => JSON.stringify([langue.t('Continuer'), type === 'compte' ? rep.examen : ['taches', 'notes'].includes(type) && [rep.role, rep.buts.includes('exams')]]);
      vider(type => grille.some(q => q.type === type) && cartes.get(type).cle === cle(type));
      for (const { type, c, r, w, h } of grille) {
        const deja = cartes.get(type), n = deja ?? { ...carte(type, rep, langue.t), cle: cle(type) };
        const part = x => `calc((100% + ${ECART}px) * ${x} / 12`;
        n.box.style.cssText = `left:${part(c)});top:${part(r)});width:${part(w)} - ${ECART}px);height:${part(h)} - ${ECART}px)`;
        if (!deja) { avant.delete(type); cartes.set(type, n); tableau.append(n.box); }
        n.dessiner();
      }
      if (calme()) return;
      // Tout est dessiné : on mesure, puis on anime d'un coup (transform et opacity seulement, sans travail à chaque image).
      const vers = grille.map(({ type }) => { const b = cartes.get(type).box; return [type, b, b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight]; });
      for (const n of cartes.values()) n.elan?.cancel();
      let rang = 0;
      for (const [type, b, x1, y1, l1, m1] of vers) {
        const n = cartes.get(type), de = avant.get(type);
        if (!de) { // l'opacité va au bout même si la carte est déplacée en route
          const o = { duration: 520, delay: 60 + 45 * rang++, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' };
          b.animate({ opacity: [0, 1] }, o);
          n.elan = b.animate({ transform: ['translateY(18px) scale(.94)', 'none'] }, o);
          continue;
        }
        const [x, y, l, m] = de;
        if (l && l1 && Math.abs(x - x1) + Math.abs(y - y1) + Math.abs(l - l1) + Math.abs(m - m1) > 1) n.elan = b.animate({ transformOrigin: ['0 0', '0 0'], transform: [`translate(${x - x1}px,${y - y1}px) scale(${l / l1},${m / m1})`, 'none'] }, { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    } };
  }

  // choisi : réponses d'un tableau déjà pris sur la vitrine (page étudiante) ; on saute les questions et on ouvre l'écran final.
  // apercu(réponses) → [{ type, c, r, w, h }] et carte(type, réponses, t) : le tableau en direct, sans rien enregistrer. style(réponses) : met le thème choisi.
  // conseil(réponses) → les widgets que « Passer, choisis pour moi » coche ; melanger() → un nouvel ordre des cartes, gardé jusqu'à la fin.
  // vignettes(id du style, langue) → l'image d'une vraie carte dans ce style.
  // offres() → les réglages de folvaOffres ; un compte déjà abonné y voit son offre au lieu des trois.
  // nom : le prénom du compte (écran « Bienvenue » de la fin) ; fonds : [id, nom, image] ; envoyerPhoto(fichier) → { url } ou { message } (même envoi que Personnaliser).
  window.folvaFunnel = ({ nom = '', themes = [], theme = 'minimal', fonds = [], choisi, envoyerPhoto, apercu, carte: vraieCarte, style, vignette, conseil, melanger, offres, preparer, fini }) => {
    const rep = { role: null, buts: [], examen: null, widgets: null, modele: themes.some(([id]) => id === theme) ? theme : themes[0]?.[0], fond: fonds[0]?.[0] ?? null, source: null, ordre: melanger?.(), ...choisi };
    let photo = null, photoNote = '', saisie = null, pret = false, minuterie = 0; // saisie : l'exam en cours de frappe ; pret : le tableau rangé, une seule fois
    let repris = null;
    try { repris = JSON.parse(sessionStorage.getItem(REPRISE)); sessionStorage.removeItem(REPRISE); } catch {}
    if (choisi) repris = null;
    if (repris) { Object.assign(rep, repris.rep); saisie = repris.saisie; }
    const root = el('div', 'funnel');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    const page = el('div', 'fn-page');
    const pix = el('div', 'fn-pix');
    pix.setAttribute('aria-hidden', 'true');
    const eau = vague(pix);
    const boiteVue = el('div', 'fn-vue');
    boiteVue.setAttribute('aria-hidden', 'true');
    boiteVue.inert = true;
    const image = () => rep.fond === 'perso' ? photo : fonds.find(([id]) => id === rep.fond)?.[2];
    // Les vraies cartes parlent la langue de la page : on la recharge, et on reprend à la même question. Pas après une photo
    // envoyée ni sur l'écran final : le tableau s'ouvrira de toute façon dans la bonne langue.
    const langue = window.folvaFunnelLangue(root, () => {
      if (photo || ['fin', 'offres', 'installer', 'accueil'].includes(ici) || !window.folvaLangueChangee?.()) return aller(ici);
      try { sessionStorage.setItem(REPRISE, JSON.stringify({ rep, saisie, ici })); } catch { return aller(ici); }
      location.reload();
    });
    const direct = vue(boiteVue, { apercu, carte: vraieCarte }, langue), large = matchMedia('(min-width:1024px)');
    let styleMis = null;
    // PC : à droite, à chaque étape. Téléphone : dans la place que l'étape lui garde (.fn-place).
    const majVue = (r = rep) => {
      if (styleMis !== r.modele) style?.(r), styleMis = r.modele;
      const place = large.matches ? root : page.querySelector('.fn-place');
      // « Mélanger » : sur le tableau (PC) ou à côté de la question (téléphone). À deux cartes, il n'y a rien à mélanger.
      if (ici === 'widgets') { (large.matches ? root : page.querySelector('.fn-ecran')).append(melangeur); melangeur.hidden = r.widgets.length < 3; } else melangeur.remove();
      if (['offres', 'installer', 'accueil'].includes(ici)) return direct.vider();
      boiteVue.hidden = !place;
      if (!place) return;
      if (boiteVue.parentNode !== place) place === root ? page.after(boiteVue) : place.append(boiteVue);
      direct.dessiner(ici === 'widgets' ? r : complet(r), image());
    };
    large.addEventListener('change', () => { if (root.isConnected) majVue(); });
    root.append(page, boiteVue, pix);
    document.body.append(root);
    document.body.classList.add('funnel-ouvert');

    const vendre = () => window.folvaOffres && offres?.();
    let rangerOffres = null;
    // Les étapes dépendent des réponses : le rôle choisit les questions, « exams » ajoute la date.
    const etapes = () => ['bienvenue', 'role', 'buts', ...(rep.role === 'etudiant' && rep.buts.includes('exams') ? ['examen'] : []), ...(themes.length ? ['style'] : []), ...(fonds.length ? ['fond'] : []), 'widgets', 'source', 'fin', ...(vendre() ? ['offres'] : [])];
    let ici = 'bienvenue';
    const fermer = () => { clearTimeout(minuterie); eau.arreter(); arreterFondue(); rangerOffres?.(); direct.vider(); root.remove(); document.body.classList.remove('funnel-ouvert'); fini?.(); };
    const complet = r => r.widgets?.length ? r : { ...r, widgets: null }; // rien de coché : les widgets conseillés
    const passer = () => { preparer(complet(rep), langue.t); fermer(); };
    // Fin : « Bienvenue, prénom. », puis le tableau s'ouvre en pixels depuis le milieu (dash/pixel-mode.js), par-dessus le funnel.
    const ouvrir = () => {
      if (!window.folvaPixelMode) return fermer();
      document.body.classList.remove('funnel-ouvert');
      Promise.resolve(window.folvaPixelMode(() => fini?.(), root)).finally(() => { eau.arreter(); arreterFondue(); rangerOffres?.(); root.remove(); });
    };

    // Sur téléphone, avant d'ouvrir le tableau : l'app, une fois (dash/installer.js). Jamais dans l'app installée ni sur ordinateur.
    let appVue = false, appCas = null, arreterFondue = () => {};
    // La vague fondue de la connexion (dash/vague.js) y remplace les pixels, et reste jusqu'à l'ouverture du tableau.
    const fondre = () => {
      if (!window.folvaVague || root.querySelector('.fn-fondue')) return;
      const boite = el('div', 'fn-fondue', '<canvas></canvas>');
      boite.setAttribute('aria-hidden', 'true');
      root.prepend(boite);
      root.classList.add('fn-sans-pixels');
      arreterFondue = window.folvaVague(boite.firstChild, { palette: 0, part: 'fond', taille: () => 6 });
    };
    const proposerApp = () => !appVue && !!(appCas = window.folvaInstaller?.cas());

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
    const titre = (q, sous) => {
      const f = document.createDocumentFragment(), h = el('h1', 'fn-q', esc(q).replace(/ \?$/, '&nbsp;?'));
      h.tabIndex = -1;
      f.append(h);
      if (sous) f.append(el('p', 'fn-sous', esc(sous)));
      return f;
    };
    const continuer = (texte, ok, suite) => { const b = bouton('fn-btn', texte, suite); b.disabled = !ok; return b; };
    // Des cases à choisir : liste de [id, nom, dessin]. Rend le groupe ; maj() remet les choix à jour sans redessiner.
    const cases = (cls, nomGroupe, liste, pris, clic) => {
      const g = el('div', cls);
      g.setAttribute('role', 'group');
      g.ariaLabel = nomGroupe;
      g.maj = () => { for (const b of g.children) b.setAttribute('aria-pressed', String(pris(b.dataset.type))); };
      for (const [i, [id, nom, dessin]] of liste.entries()) {
        const b = bouton('fn-case', '', () => { clic(id); g.maj(); }), flots = el('span', 'fn-flots');
        b.dataset.type = id;
        flots.setAttribute('aria-hidden', 'true');
        vague(flots, 6, CASES[i]);
        b.append(flots, dessin, el('span', 'fn-nom', esc(nom)));
        g.append(b);
      }
      g.maj();
      return g;
    };
    const dessin = html => { const n = el('span', 'fn-dessin', html); n.setAttribute('aria-hidden', 'true'); return n; };
    // Un calendrier du mois. choisi() → 'AAAA-MM-JJ' ou '' ; clic(date) au choix d'un jour. Flèches du clavier : jour et semaine.
    const calendrier = (choisi, clic) => {
      const box = el('div', 'fn-cal'), en = root.lang === 'en', lieu = en ? 'en-US' : 'fr-FR', lundi = en ? 0 : 1;
      const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const auj = new Date(), dit = (d, o) => new Intl.DateTimeFormat(lieu, o).format(d);
      const mois = choisi() ? new Date(`${choisi()}T12:00`) : new Date();
      mois.setDate(1);
      const fleche = (nom, icone, n) => { const b = bouton('fn-retour', '', () => { mois.setMonth(mois.getMonth() + n); dessiner(); }); b.innerHTML = svg(icone); b.ariaLabel = nom; return b; };
      const avant = fleche('Mois précédent', ICO.retour, -1), nomMois = el('b'), tete = el('div', 'fn-cal-tete'), jours = el('div', 'fn-cal-jours');
      nomMois.setAttribute('aria-live', 'polite');
      tete.append(avant, nomMois, fleche('Mois suivant', ICO.apres, 1));
      box.append(tete, jours);
      const dessiner = () => {
        nomMois.textContent = dit(mois, { month: 'long', year: 'numeric' });
        avant.disabled = iso(mois).slice(0, 7) <= iso(auj).slice(0, 7);
        jours.replaceChildren(...Array.from({ length: 7 }, (_, i) => { const x = el('span', '', dit(new Date(2023, 0, 1 + lundi + i), { weekday: 'narrow' })); x.setAttribute('aria-hidden', 'true'); return x; }));
        const nb = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate();
        for (let j = 1; j <= nb; j++) {
          const d = new Date(mois.getFullYear(), mois.getMonth(), j), b = bouton('fn-jour', String(j), () => { clic(iso(d)); marquer(); });
          b.dataset.date = iso(d);
          b.ariaLabel = dit(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
          b.disabled = iso(d) < iso(auj);
          if (j === 1) b.style.gridColumnStart = (d.getDay() - lundi + 7) % 7 + 1;
          jours.append(b);
        }
        marquer();
      };
      const marquer = () => { for (const b of jours.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.date === choisi())); };
      jours.onkeydown = e => {
        const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        if (!n || !e.target.dataset.date) return;
        e.preventDefault();
        const d = new Date(`${e.target.dataset.date}T12:00`);
        d.setDate(d.getDate() + n);
        if (iso(d) < iso(auj)) return;
        if (iso(d).slice(0, 7) !== e.target.dataset.date.slice(0, 7)) { mois.setFullYear(d.getFullYear(), d.getMonth(), 1); dessiner(); }
        jours.querySelector(`[data-date="${iso(d)}"]`).focus();
      };
      dessiner();
      return box;
    };
    // « dans 12 jours », pour l'écran de l'exam et celui de la fin.
    const quand = date => { const n = Math.round((new Date(`${date}T12:00`) - new Date().setHours(12, 0, 0, 0)) / 864e5); return n > 1 ? `dans ${n} jours` : n ? 'demain' : 'aujourd’hui'; };
    const suivante = () => aller(etapes()[etapes().indexOf(ici) + 1]);
    // Une touche suffit : on voit son choix, puis la suite arrive. Un autre écran ouvert entre-temps annule.
    const puisSuivante = () => { clearTimeout(minuterie); minuterie = setTimeout(suivante, 650); };
    // Un autre rangement, vraiment différent de celui qu'on voit.
    const melangeur = bouton('fn-melanger', '', () => {
      const vu = JSON.stringify(apercu(rep));
      for (let i = 0; i < 20 && JSON.stringify(apercu(rep)) === vu; i++) rep.ordre = melanger();
      majVue();
    });
    melangeur.innerHTML = `${svg(ICO.melanger)}<span>Mélanger</span>`;

    const placeVue = () => el('div', 'fn-place');
    function aller(etape) {
      clearTimeout(minuterie);
      const reste = ici === etape && page.firstChild; // une case cochée redessine l'étape : elle ne rejoue pas son arrivée
      ici = etape;
      if (boiteVue.parentNode !== root) { boiteVue.hidden = true; page.after(boiteVue); } // jamais hors de la page : elle porte la bannière Bonjour du tableau
      rangerOffres?.();
      rangerOffres = null;
      const liste = etapes(), questions = liste.filter(e => e !== 'bienvenue' && e !== 'fin' && e !== 'offres'), k = questions.indexOf(etape);
      eau.monter(etape === 'bienvenue' ? 0 : k < 0 ? 1 : (k + 1) / (questions.length + 1), ECRANS[etape] ?? EAUX[rep.fond] ?? 0);
      root.classList.toggle('fn-sombre', ['fin', 'installer', 'accueil'].includes(etape));
      root.dataset.etape = etape;
      if (!reste && !['examen', 'installer', 'accueil'].includes(etape)) (window.folvaEtapes ??= []).push(etape); // mesure.js : l'étape vue, jamais les réponses
      const v = el('div', `fn-ecran fn-${etape}`);
      if (reste) v.style.animation = 'none';
      const bas = el('div', 'fn-bas');
      const sur = questions.length;
      if (etape === 'bienvenue') {
        v.append(placeVue(), el('div', 'fn-logo', '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="12" width="88" height="19" rx="9.5"/><rect x="6" y="40.5" width="60.5" height="19" rx="9.5"/><rect x="6" y="69" width="33" height="19" rx="9.5"/></svg>'));
        const h = el('h1', 'fn-titre', 'Bienvenue<br>sur Folva.');
        h.tabIndex = -1;
        v.append(h, el('p', 'fn-sous', 'Quelques questions, et on prépare un tableau qui te ressemble. Moins d’une minute.'));
        bas.append(bouton('fn-btn', 'Commencer', suivante), bouton('fn-lien', 'Passer, je découvre seul', passer));
      }
      else if (etape === 'role') {
        v.append(haut(sur, k), titre('Tu es plutôt…', 'Ça décide des questions suivantes.'));
        v.append(cases('fn-cases', 'Tu es plutôt…', ROLES.map(([id, nom]) => [id, nom, dessin(svg(ICO[id]))]), id => rep.role === id, id => {
          if (rep.role !== id) { Object.assign(rep, { role: id, buts: [], examen: null, widgets: null }); saisie = null; majVue(); }
          puisSuivante();
        }));
      }
      else if (etape === 'buts') {
        const go = continuer('Continuer', rep.buts.length > 0, suivante);
        v.append(haut(sur, k), titre('Tu aimerais gagner quoi avec Folva ?', 'Plusieurs choix possibles.'));
        v.append(cases('fn-cases', 'Plusieurs choix possibles.', BUTS[rep.role].map(([id, nom]) => [id, nom, dessin(svg(ICO[id] ?? ICO.autre))]), id => rep.buts.includes(id), id => {
          rep.buts = rep.buts.includes(id) ? rep.buts.filter(b => b !== id) : [...rep.buts, id];
          if (!rep.buts.includes('exams')) rep.examen = null;
          go.disabled = !rep.buts.length;
          majVue();
        }));
        bas.append(go);
      }
      else if (etape === 'examen') {
        v.append(haut(sur, k), titre('Ton prochain exam, c’est quand ?'));
        saisie ??= { titre: rep.examen?.titre ?? '', date: rep.examen?.date ?? '' };
        const nom = Object.assign(el('input', 'fn-champ'), { type: 'text', placeholder: 'Partiel de droit civil', maxLength: 60, autocomplete: 'off', value: saisie.titre });
        nom.ariaLabel = 'Nom de l’exam';
        const donne = () => saisie.date ? { titre: nom.value.trim() || langue.t('Mon exam'), date: saisie.date } : null;
        const go = continuer('Continuer', false, () => { rep.examen = donne(); suivante(); }), dans = el('p', 'fn-dans');
        dans.setAttribute('aria-live', 'polite');
        const verifier = () => {
          saisie.titre = nom.value;
          go.disabled = !saisie.date;
          dans.innerHTML = saisie.date ? `<b>${esc(donne().titre)}</b><span>, ${quand(saisie.date)}</span>` : '';
          if (v.isConnected) majVue({ ...rep, examen: donne() });
        };
        nom.oninput = verifier;
        const ligneNom = el('label', 'fn-champ-l', svg(ICO.exams));
        ligneNom.append(nom);
        v.append(ligneNom, calendrier(() => saisie.date, date => { saisie.date = date; verifier(); }), dans);
        verifier();
        bas.append(go, bouton('fn-lien', 'Pas d’exam prévu', () => { rep.examen = saisie = null; suivante(); }));
      }
      else if (etape === 'style') {
        v.append(haut(sur, k), titre('Ton style ?', 'Touche pour essayer. Tu pourras changer.'));
        const g = el('div', 'fn-styles');
        g.setAttribute('role', 'group');
        g.ariaLabel = 'Ton style ?';
        for (const [id, nom] of themes) {
          const b = bouton('fn-vignette', '', () => { rep.modele = id; maj(); majVue(); });
          b.dataset.type = id;
          b.innerHTML = `<span style="background-image:url('${vignette(id, root.lang)}')"></span>${esc(nom)}`;
          g.append(b);
        }
        const maj = () => { for (const b of g.children) b.setAttribute('aria-pressed', String(rep.modele === b.dataset.type)); };
        maj();
        v.append(placeVue(), g);
        bas.append(continuer('Continuer', !!rep.modele, suivante));
      }
      else if (etape === 'fond') {
        v.append(haut(sur, k), titre('Ton fond ?', 'Tu pourras le changer.'));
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
        v.append(placeVue(), g);
        if (photoNote) { const n = el('p', 'fn-note', esc(photoNote)); n.setAttribute('role', 'alert'); v.append(n); }
        bas.append(continuer('Continuer', !!rep.fond, suivante));
      }
      else if (etape === 'widgets') {
        // L'exam qu'on vient de donner garde sa carte ; le reste se coche.
        rep.widgets ??= rep.examen ? ['compte'] : [];
        v.append(haut(sur, k), titre('Tes widgets ?', 'Coche ce que tu veux. Tu pourras changer.'));
        const go = continuer('Continuer', rep.widgets.length > 0, suivante), maj = () => { go.disabled = !rep.widgets.length; g.maj(); majVue(); };
        const g = cases('fn-cases fn-tuiles', 'Widgets', WIDGETS.map(([type, nom]) => [type, nom, window.renzviIcone?.(type) ?? dessin(svg(ICO[type] ?? ICO.autre))]), type => rep.widgets.includes(type), type => {
          rep.widgets = rep.widgets.includes(type) ? rep.widgets.filter(x => x !== type) : [...rep.widgets, type];
          maj();
        });
        v.append(placeVue(), g);
        bas.append(go, bouton('fn-lien', 'Choisis pour moi', () => { rep.widgets = conseil(rep); rep.ordre = melanger?.(); maj(); }));
      }
      else if (etape === 'source') {
        v.append(haut(sur, k), titre('Comment tu as connu Folva ?', 'Dernière question.'));
        v.append(cases('fn-cases', 'Comment tu as connu Folva ?', SOURCES.map(s => [s, s, dessin(LOGOS[s])]), s => rep.source === s, s => { rep.source = s; puisSuivante(); }));
        bas.append(bouton('fn-lien', 'Passer cette question', suivante)); // facultative : on ne force pas à dire d'où on vient
      }
      else if (etape === 'fin') {
        if (!pret) { preparer(rep, langue.t); pret = true; }
        v.append(el('p', 'fn-etape fn-pret', 'Ton Folva est prêt'));
        const h = el('h1', 'fn-q', 'Voilà ton tableau.');
        h.tabIndex = -1;
        v.append(h, el('p', 'fn-sous', choisi ? 'Celui que tu as pris. Tout se déplace et se change.'
          : rep.examen && rep.widgets?.includes('compte') ? `<b>${esc(rep.examen.titre)}</b><span>, c’est ${quand(rep.examen.date)}. Ton compte à rebours tourne déjà.</span>`
          : 'Préparé avec tes réponses. Tout se déplace et se change.'));
        v.append(placeVue());
        bas.append(vendre() ? bouton('fn-btn', 'Continuer', () => aller('offres')) : bouton('fn-btn', 'Voir mon tableau', () => aller(proposerApp() ? 'installer' : 'accueil')));
      }
      else if (etape === 'offres') {
        const o = window.folvaOffres({ ...vendre(), entrer: (b, id) => { if (proposerApp()) return aller('installer'); b.disabled = true; window.folvaOffres.noyer(root, id, nom ? `Bienvenue,<br>${esc(nom)}.` : 'Bienvenue<br>sur Folva.'); setTimeout(ouvrir, 2200); } });
        rangerOffres = o.fermer;
        v.append(o.ecran);
      }
      else if (etape === 'installer') {
        const app = window.folvaInstaller, integre = appCas === 'integre';
        fondre();
        if (!appVue) app.noter('fin-app-vue');
        appVue = true;
        const h = el('h1', 'fn-q', integre ? 'Ouvre Folva dans ton navigateur' : 'Folva est mieux en app');
        h.tabIndex = -1;
        const sous = el('p', 'fn-sous', integre ? 'Rien ne s’installe depuis TikTok ou Instagram. Touche les trois points, puis « Ouvrir dans le navigateur ».' : 'Pour une meilleure expérience, on te recommande fortement de la mettre sur ton téléphone.');
        const tel = el('div', 'fn-tel', `<img src="${app.image(root.lang)}" alt="Le tableau Folva en plein écran sur un téléphone" width="601" height="1300">`);
        const entrer = raison => { if (raison) app.noter(raison); aller('accueil'); };
        const ici = bouton('fn-lien', 'Continuer ici', () => entrer('fin-app-non'));
        const agir = integre ? bouton('fn-btn', 'Copier le lien', async () => {
          app.noter('fin-app-oui');
          try { await navigator.clipboard.writeText(`${location.origin}/dashboard.html`); agir.textContent = 'Lien copié, colle-le dans ton navigateur'; }
          catch { agir.textContent = 'Écris folva.app dans ton navigateur'; }
        }) : bouton('fn-btn', 'Installer Folva', async () => {
          app.noter('fin-app-oui');
          if (appCas !== 'natif') return app.gestes({ langue: root.lang, fin: true, ici: () => entrer('fin-app-arret') });
          agir.disabled = true;
          if (!await app.natif()) return entrer('fin-app-arret');
          h.textContent = 'Folva est installée';
          sous.textContent = 'Ouvre-la depuis son icône, sur ton écran d’accueil.';
          agir.remove();
          ici.onclick = () => entrer();
        });
        v.append(h, sous, tel);
        bas.append(ici, agir);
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
      if (etape === 'examen') { melangeur.remove(); v.querySelector('.fn-champ').oninput(); } else majVue(); // l'étape « examen » dessine la sienne, avec la date en cours de saisie
      (v.querySelector('h1') ?? v).focus({ preventScroll: true });
    }
    // L'offre payée se confirme pendant cet écran : il se met à jour tout seul.
    document.addEventListener('renzvi:plan', function change() {
      if (!root.isConnected) return document.removeEventListener('renzvi:plan', change);
      if (ici === 'offres' && !root.querySelector('.of-noyade')) aller('offres');
    });
    aller(choisi ? 'fin' : etapes().includes(repris?.ici) ? repris.ici : 'bienvenue');
    if (repris) root.querySelector('.fn-langue [aria-pressed=true]')?.focus({ preventScroll: true });
  };
})();
