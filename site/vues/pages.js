// Présentation « Pages » (disposition par défaut depuis le 16 nov.) : les widgets d'un mode rangés sur des pages
// horizontales, comme l'écran d'accueil d'un téléphone. Un mode (Study, Chill…) est un usage ; ses pages rangent ses
// widgets. Chaque page est une grille de 12 colonnes sur 6 rangées qui tient dans l'écran ; on passe d'une page à l'autre
// en balayant (défilement horizontal natif et aimanté), par les points
// du bas, ou au clavier depuis les points. « + » ajoute une page vide.
// Appui long sur un widget, ou « Disposer les widgets » : édition. On glisse un widget sur les cases, on tire son coin pour
// changer sa taille ; on le tient contre le bord droit ou gauche pour l'emmener sur la page voisine (au-delà de la dernière,
// une page provisoire, gardée seulement si on y pose le widget). Jamais de chevauchement : une place refusée est signalée.
// Sans souris : la liste « Page » de chaque widget en édition le déplace vers une autre page du mode.
// Comme toute présentation (contrat : applyVue dans dashboard.html) : ne crée, ne copie, ne relance aucun widget et ne les
// déplace pas dans la page ; seules des propriétés de style changent, toutes retirées par leave().
// Places enregistrées : { n: nombre de pages, t: noms (vide = « Page N »), d: { id: { p, c, r, w, h } } }
// (page, colonne, rangée, largeur et hauteur en cases). Une page vide créée exprès reste jusqu'à ce qu'on la supprime.
// Sur téléphone (< 728 px), rien ne défile en hauteur (Damien, 1er janv. 2027) : une page trop haute est montrée sur plusieurs écrans qu'on fait
// glisser. Ce découpage n'est jamais enregistré : « page » est l'écran affiché, pageDe() dit de quelle page enregistrée il vient.
window.vuePages = function vuePages(ctx) {
  const { board } = ctx;
  // Grille fine (Damien, 19 déc. 2026) : 12 rangées, pour mélanger petits et grands widgets comme un vrai dashboard.
  // Les places enregistrées avant (6 rangées, sans « g: 2 ») sont converties en doublant rangée et hauteur.
  const COLS = 12, ROWS = 12, PHONE_COLS = 4, NARROW = 728, PRESS_MS = 500, MOVE_PX = 8, MIN_CELL_H = 32, DOTS_MAX = 9, CARTE_MIN = 128;
  const EDGE_PX = 44, DWELL_MS = 650, MAX_PAGES = 12, MAX_NAME = 24;
  // Plus de nombre maximal de widgets par page (Damien, 19 déc. 2026) : seule la place compte.
  // Pages permises par l'offre (Gratuit : 2 par mode, Damien 12 déc.) ; jamais moins que celles qui existent déjà.
  const plafond = () => Math.min(MAX_PAGES, ctx.maxPages?.() ?? MAX_PAGES);
  // Taille minimale utile de chaque widget, en cases (colonnes, rangées), sur la grille de l'ordinateur.
  // Study garde le sélecteur et le bouton visibles même avec une police agrandie à la largeur minimale.
  const MIN = { heure: [3, 2], minuteur: [4, 6], cartes: [4, 6], cahier: [4, 6], vol: [4, 6], semaine: [4, 4], habitudes: [4, 4], ambiance: [4, 6], lecture: [4, 6], inspiration: [4, 6], respiration: [3, 6], playlist: [4, 4], quiz: [4, 6], schemas: [4, 6], repas: [4, 6] };
  // Un widget dessiné (face des thèmes Pixel, Glow, Minimal Dark) tient en petit carré : 2 colonnes sur 3 rangées.
  const DESSINES = ['pixel', 'glow', 'minimal', 'glass', 'nuit', 'trait', 'masse'];
  const dessine = id => DESSINES.includes(document.documentElement.dataset.modele) && (ctx.box(id)?.dataset.verrou != null || !!ctx.box(id)?.querySelector(':scope > .t-face:not([hidden])'));
  // Taille de départ d'un widget qui n'a pas encore de place, selon son préréglage (en cases de la grille fine).
  const PRESET = { s: [4, 4], m: [4, 6], l: [8, 6] };
  // Widget dessiné : petit carré, large ou grand, comme les widgets d'un téléphone.
  const PRESET_DESSIN = { s: [2, 3], m: [4, 3], l: [4, 6] };
  // Agenda en grand : sept colonnes lisibles demandent deux largeurs de carte.
  const GRAND_DESSIN = { agenda: [8, 6] };
  // Disposition des canvas validés par Damien (19 déc. 2026, maquette/themes-widgets/*-canvas.html), en cases : [c, r, w, h].
  // Prise d'un coup quand le mode passe aux widgets dessinés ; ensuite chacun range comme il veut.
  const CANVAS = {
    bonjour: [0, 0, 4, 3], minuteur: [4, 0, 2, 3], compte: [6, 0, 2, 3], vol: [8, 0, 4, 3],
    cahier: [0, 3, 4, 6], semaine: [4, 3, 4, 3], taches: [8, 3, 4, 3],
    revisions: [4, 6, 2, 3], cartes: [6, 6, 2, 3], habitudes: [8, 6, 4, 3],
    notes: [0, 9, 2, 3], quiz: [2, 9, 2, 3], raccourcis: [4, 9, 4, 3], heure: [8, 9, 2, 3], guide: [10, 9, 2, 3],
    respiration: [0, 0, 4, 6], ambiance: [4, 0, 4, 3], playlist: [8, 0, 4, 3], lecture: [4, 3, 4, 3], pause: [8, 3, 2, 3], jardin: [10, 3, 2, 3],
    inspiration: [0, 6, 4, 3], cinq: [4, 6, 2, 3], fenetre: [6, 6, 4, 3], puzzle: [10, 6, 2, 3],
  };
  // Version de la disposition du canvas : la changer la réapplique une fois (v2 : Bonjour devient une carte).
  const CANVAS_V = 'dessin2';
  const typeOf = id => ctx.box(id)?.dataset.widget ?? id;
  const dessinPartout = () => DESSINES.includes(document.documentElement.dataset.modele);
  // Jamais un départ d'appui long : un contrôle, un champ, un texte modifiable, un dessin, un lecteur, une poignée.
  const NEVER = 'button,a,input,textarea,select,label,option,summary,[contenteditable]:not([contenteditable=false]),canvas,iframe,video,audio,svg,img,[role=slider],[role=listbox],[role=option],[role=button],[tabindex],.notes,.comet-dial,.pg-move,.pg-size,.pg-remove';
  const off = new AbortController(), signal = off.signal;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => motion.matches;
  const narrow = () => innerWidth < NARROW;
  const gapOf = () => parseFloat(getComputedStyle(board).getPropertyValue('--gap')) || 16;
  const minOf = id => dessine(id) ? [2, 3] : MIN[ctx.box(id)?.dataset.widget ?? id] ?? [3, 4];
  const node = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text ?? '' });
  // Dernière page vue, par mode et par appareil.
  const memoKey = `renzvi:pg:${ctx.mode ?? ''}`;
  const remember = () => { try { localStorage.setItem(memoKey, String(page)); } catch {} };

  let state = clean(ctx.places());
  let page = (() => { try { return Number(localStorage.getItem(memoKey)) || 0; } catch { return 0; } })();
  let lay = null; // ce qui est affiché : { n: écrans, d: places, rows, of: page enregistrée de chaque écran }
  let editing = false, press = null, gesture = null, m = null, shownN = 1, temp = -1;
  const touched = new Set(), snaps = [], cells = [], empties = [];
  const viewport = board.parentElement;
  let slides = [];
  const stopSlide = () => {
    for (const a of slides) a.cancel();
    slides = [];
  };
  motion.addEventListener('change', () => { if (reduced()) stopSlide(); }, { signal });

  function clean(raw) {
    const d = {};
    const k = raw?.g === 2 ? 1 : 2;
    for (const [id, q] of Object.entries(raw?.d ?? {})) if (q && [q.p, q.c, q.r, q.w, q.h].every(Number.isInteger) && q.p >= 0) d[id] = { p: q.p, c: q.c, r: q.r * k, w: q.w, h: q.h * k };
    const n = clamp(Number.isInteger(raw?.n) && raw.n > 0 ? raw.n : 1, 1, MAX_PAGES);
    const t = Array.from({ length: n }, (_, i) => typeof raw?.t?.[i] === 'string' ? raw.t[i].trim().slice(0, MAX_NAME) : '');
    return { n, t, d, ...(/^dessin2?$/.test(raw?.k) && { k: raw.k }) };
  }
  const pageDe = e => lay?.of[e] ?? Math.min(e, state.n - 1);
  const ecranDe = p => narrow() ? phoneLayout().of.indexOf(p) : p;
  const nomEcran = e => state.t[pageDe(e)] || `Page ${e + 1}`;
  const name = p => state.t[p] || `Page ${p + 1}`;
  const overlaps = (a, b) => a.p === b.p && a.c < b.c + b.w && b.c < a.c + a.w && a.r < b.r + b.h && b.r < a.r + a.h;
  const inside = q => q.p >= 0 && q.c >= 0 && q.r >= 0 && q.c + q.w <= COLS && q.r + q.h <= ROWS;
  // Une place est libre si elle tient dans la page et ne chevauche rien.
  const fits = (d, id, q) => inside(q) && Object.entries(d).every(([o, x]) => o === id || !overlaps(q, x));
  // La première place libre à partir d'une page, rangée après rangée ; la page suivante si celle-ci est pleine.
  function firstFree(d, id, w, h, from = 0) {
    for (let p = from; p < 99; p++) for (let r = 0; r + h <= ROWS; r++) for (let c = 0; c + w <= COLS; c++) {
      const q = { p, c, r, w, h };
      if (fits(d, id, q)) return q;
    }
    return { p: 99, c: 0, r: 0, w, h };
  }
  function startSize(id) {
    const q = dessine(id) && CANVAS[typeOf(id)];
    if (q) return [q[2], q[3]];
    const box = ctx.box(id), presets = dessine(id) ? { ...PRESET_DESSIN, l: GRAND_DESSIN[typeOf(id)] ?? PRESET_DESSIN.l } : PRESET, [w0, h0] = presets[box?.dataset.size] ?? presets.m, [mw, mh] = minOf(id);
    // Une largeur réglée à la poignée dans la grille habituelle (sur 12 colonnes) est reprise telle quelle.
    return [clamp((!dessine(id) && Number(box?.dataset.span)) || w0, mw, COLS), clamp(h0, mh, ROWS)];
  }
  // Assez de pages pour tous les widgets placés ; les noms suivent.
  function fitPages() {
    const used = Math.max(0, ...Object.values(state.d).map(q => q.p + 1));
    state.n = clamp(Math.max(state.n, used), 1, 99);
    while (state.t.length < state.n) state.t.push('');
    state.t.length = state.n;
  }
  // Chaque widget du mode garde sa place si elle est valide ; sinon (nouveau widget, place abîmée) la première libre,
  // en partant de la page affichée. Rien de ce qui est bien placé ne bouge.
  function seed() {
    const ids = ctx.ids(), d = {}, arrived = [];
    let changed = Object.keys(state.d).some(id => !ids.includes(id));
    // Premier passage aux widgets dessinés : la disposition du canvas, d'un coup, sur la première page.
    if (dessinPartout() && state.k !== CANVAS_V && ids.some(dessine)) {
      const canvas = {};
      for (const id of ids) { const q = CANVAS[typeOf(id)]; if (q && dessine(id)) { const place = { p: 0, c: q[0], r: q[1], w: q[2], h: q[3] }; if (fits(canvas, id, place)) canvas[id] = place; } }
      state = { n: state.n, t: state.t, d: canvas, k: CANVAS_V };
      changed = true;
    }
    for (const id of ids) {
      const q = state.d[id];
      if (!q) continue;
      const [mw, mh] = minOf(id), fixed = { ...q, w: clamp(q.w, mw, COLS), h: clamp(q.h, mh, ROWS) };
      if (fits(d, id, fixed)) { d[id] = fixed; if (fixed.w !== q.w || fixed.h !== q.h) changed = true; } else changed = true;
    }
    for (const id of ids) if (!d[id]) {
      // Un widget dessiné qui revient prend sa place du canvas si elle est libre.
      const q = state.k && dessine(id) && CANVAS[typeOf(id)], spot = q && { p: 0, c: q[0], r: q[1], w: q[2], h: q[3] };
      if (spot && fits(d, id, spot)) d[id] = spot;
      else { const [w, h] = startSize(id); d[id] = firstFree(d, id, w, h, state.d[id] ? 0 : pageDe(page)); }
      arrived.push(id); changed = true;
    }
    state = { n: state.n, t: state.t, d, ...(state.k && { k: state.k }) };
    fitPages();
    return { changed, arrived };
  }
  const save = () => { const { n, t, d, k } = state; ctx.save(structuredClone({ g: 2, ...(k && { k }), n: temp >= 0 ? n - 1 : n, t: temp >= 0 ? t.slice(0, -1) : t, d })); };

  // Hauteur disponible sous l'en-tête, avec la place des points en dessous (et de la barre de l'iPhone, que « bottom » compte déjà).
  function hauteur() {
    const top = board.getBoundingClientRect().top + scrollY;
    return innerHeight - top - 64 - (narrow() ? Math.max(0, (parseFloat(getComputedStyle(dots).bottom) || 10) - 10) : 0);
  }
  // Cartes l'une au-dessus de l'autre sur un écran de téléphone : deux à quatre selon sa hauteur, trois rangées chacune.
  const phoneRows = () => 3 * clamp(Math.floor((hauteur() + gapOf()) / (CARTE_MIN + gapOf())), 2, 4);
  // Téléphone : les widgets d'une page, dans l'ordre de l'ordinateur, rangés sur autant d'écrans qu'il faut. Les petites cartes dessinées
  // (3 colonnes ou moins sur l'ordinateur) vont deux par deux ; une petite qui reste seule prend toute la largeur (Damien, 27 déc. 2026).
  // Une carte qui ne tient plus va sur l'écran suivant ; les suivantes, plus petites, bouchent le trou.
  function phoneLayout(places = state.d, rows = phoneRows()) {
    const d = {}, of = [];
    for (let p = 0; p < state.n; p++) {
      const order = ctx.ids().filter(id => places[id]?.p === p).sort((a, b) => places[a].r - places[b].r || places[a].c - places[b].c);
      const first = of.push(p) - 1, pris = [0];
      const poser = (h, ...ids) => {
        let e = pris.findIndex(r => r + h <= rows);
        if (e < 0) { e = pris.push(0) - 1; of.push(p); }
        ids.forEach((id, i) => { d[id] = { p: first + e, c: 2 * i, r: pris[e], w: PHONE_COLS / ids.length, h }; });
        pris[e] += h;
      };
      const dessinees = new Set(order.filter(dessine)), basse = id => dessinees.has(id) && places[id].h <= 5;
      const petites = new Set(order.filter(id => basse(id) && places[id].w <= 3));
      // Une petite sans voisine : Temps de focus, lisible aussi en petit, se met à côté d'elle.
      const focus = petites.size % 2 && order.find(id => basse(id) && !petites.has(id) && typeOf(id) === 'semaine');
      if (focus) petites.add(focus);
      let seule = null;
      for (const id of order) {
        if (!petites.has(id)) poser(dessinees.has(id) ? (basse(id) ? 3 : 6) : clamp(places[id].h, 4, rows), id);
        else if (seule) { poser(3, seule, id); seule = null; }
        else seule = id;
      }
      if (seule) poser(3, seule);
    }
    return { n: of.length, d, rows, of };
  }

  function measure(rows) {
    const gap = gapOf(), cols = narrow() ? PHONE_COLS : COLS;
    const grid = viewport.parentElement.getBoundingClientRect(), width = document.documentElement.clientWidth;
    const left = grid.left, right = width - grid.right, W = grid.width;
    const fit = Math.max(rows * MIN_CELL_H + (rows - 1) * gap, hauteur());
    const ch = (fit - (rows - 1) * gap) / rows;
    const cw = Math.floor((W - (cols - 1) * gap) / cols * 64) / 64;
    return { gap, cols, W, left, right, width, H: rows * ch + (rows - 1) * gap, cw, ch };
  }
  // Chaque page occupe la largeur du viewport, marges comprises.
  const startOf = p => p * m.width;
  const nearest = () => {
    return clamp(Math.round(viewport.scrollLeft / m.width), 0, shownN - 1);
  };
  const area = (q, cols) => {
    const start = 2 * (q.p * cols + q.c) + 1;
    return { col: `${start} / span ${2 * q.w - 1}`, row: `${q.r + 1} / span ${q.h}` };
  };
  const pageColumn = p => area({ p, c: 0, r: 0, w: m.cols, h: 1 }, m.cols).col;
  const gridRect = () => {
    const { top, height } = board.getBoundingClientRect();
    return new DOMRect(viewport.getBoundingClientRect().left + m.left, top, m.W, height);
  };
  const onPageIds = (p, d = state.d) => ctx.ids().filter(id => d[id]?.p === p);
  const pageNodes = p => [
    ...onPageIds(p, lay.d).map(ctx.box),
    ...[...empties, ...cells].filter(box => Math.floor((parseInt(box.style.gridColumnStart) - 1) / (2 * m.cols)) === p),
  ].filter(box => !box.matches('.lifted,.zoomed'));
  function paint() {
    stopSlide();
    const avant = pageDe(page), cols = m?.cols;
    lay = narrow() ? phoneLayout() : { ...state, rows: ROWS, of: state.t.map((_, p) => p) };
    m = measure(lay.rows);
    if (cols && cols !== m.cols) page = lay.of.indexOf(avant); // téléphone tourné : on reste sur la même page du mode
    shownN = lay.n;
    page = clamp(page, 0, lay.n - 1);
    board.dataset.vue = 'pages';
    viewport.style.setProperty('--pg-left', `${m.left}px`);
    viewport.style.setProperty('--pg-right', `${m.right}px`);
    board.style.setProperty('--pg-track-width', `${lay.n * m.width - m.left}px`);
    // Les pistes d'espacement font tenir chaque grille et ses marges dans une largeur d'écran exacte.
    const columns = `${`var(--pg-cw) ${m.gap}px `.repeat(m.cols - 1)}var(--pg-cw)`;
    const span = m.cols * m.cw + (m.cols - 1) * m.gap;
    const previous = lay.n > 1 ? `repeat(${lay.n - 1}, ${columns} ${m.width - span}px) ` : '';
    board.style.setProperty('--pg-columns', `${previous}${columns} ${m.width - span - m.left}px`);
    board.style.setProperty('--pg-rows', lay.rows);
    board.style.setProperty('--pg-cw', `${m.cw}px`);
    board.style.setProperty('--pg-ch', `${m.ch}px`);
    board.style.setProperty('--pg-h', `${m.H}px`);
    for (const id of ctx.ids()) {
      const q = lay.d[id], box = ctx.box(id);
      if (!q || !box) continue;
      const a = area(q, m.cols);
      box.style.gridColumn = a.col;
      box.style.gridRow = a.row;
      touched.add(id);
    }
    // Un repère invisible par page : c'est sur lui que le défilement s'aimante.
    while (snaps.length > lay.n) snaps.pop().remove();
    while (snaps.length < lay.n) { const s = node('div', 'pg-snap'); s.ariaHidden = 'true'; board.prepend(s); snaps.push(s); }
    snaps.forEach((s, p) => { s.style.gridColumn = pageColumn(p); });
    drawEmpties(lay);
    drawCells();
    drawDots();
    viewport.scrollTo({ left: startOf(page), behavior: 'instant' });
  }

  // Damien (19 déc. 2026) : une page vide reste vide, sans message ; on la remplit en y glissant des widgets.
  function drawEmpties() {
    for (const e of empties.splice(0)) e.remove();
  }

  // ---------- Points de pagination ----------
  const dots = node('nav', 'pg-dots');
  dots.ariaLabel = 'Pages du mode';
  dots.dataset.zoomInert = '';
  viewport.after(dots);
  const label = node('span', 'pg-name');
  label.setAttribute('aria-live', 'polite');
  function goTo(p, focusDot = false, instant = false) {
    const from = page;
    page = clamp(p, 0, shownN - 1);
    const offset = startOf(page) - viewport.scrollLeft;
    const step = Math.sign(page - from) * m.width;
    if (!instant && !step && !offset) return slides;
    const keyframes = [];
    if (!instant && !reduced() && step) {
      const running = new Set(slides.filter(a => a.playState === 'running' || a.playState === 'paused').map(a => a.effect.target));
      const translate = box => running.has(box) ? parseFloat(getComputedStyle(box).translate) || 0 : 0;
      const outgoing = pageNodes(from), distance = startOf(page) - startOf(from);
      const shift = offset - distance + translate(outgoing[0]);
      for (const box of outgoing) keyframes.push([box, offset + translate(box), distance - step]);
      const incoming = pageNodes(page);
      for (const box of incoming) keyframes.push([box, running.has(box) ? offset + translate(box) : step + shift, 0]);
      // Un second changement peut commencer alors que des cartes de la première page sont encore visibles.
      const travel = -step - shift;
      for (const box of running) {
        if (outgoing.includes(box) || incoming.includes(box) || box.matches('.lifted,.zoomed')) continue;
        const { left, right } = box.getBoundingClientRect();
        if (right <= 0 || left >= m.width || (left + travel < m.width && right + travel > 0)) continue;
        const start = offset + translate(box);
        keyframes.push([box, start, start + travel]);
      }
    }
    stopSlide();
    viewport.scrollTo({ left: startOf(page), behavior: 'instant' });
    const easing = getComputedStyle(board).getPropertyValue('--ease').trim() || 'ease-out';
    slides = keyframes.map(([box, start, end]) => box.animate(
      [{ translate: `${start}px` }, { translate: `${end}px` }], { duration: 230, easing },
    ));
    remember();
    markDots();
    if (focusDot) dots.querySelector('[aria-current=page]')?.focus({ preventScroll: true });
    return slides;
  }
  function selectPage(p, focusDot) {
    ctx.cancelFavorite?.();
    return goTo(p, focusDot);
  }
  function drawDots() {
    dots.replaceChildren();
    const group = node('div', 'pg-group');
    if (shownN > DOTS_MAX) {
      // Trop de pages pour des points lisibles : précédente, « page 2 sur 12 », suivante.
      const prev = node('button', 'pg-step', '‹'), next = node('button', 'pg-step', '›'), where = node('span', 'pg-where');
      prev.type = next.type = 'button';
      prev.ariaLabel = 'Page précédente';
      next.ariaLabel = 'Page suivante';
      prev.onclick = () => selectPage(page - 1);
      next.onclick = () => selectPage(page + 1);
      where.setAttribute('aria-live', 'polite');
      group.append(prev, where, next);
    } else {
      for (let p = 0; p < shownN; p++) {
        const b = node('button', `pg-dot${lay.of[p] === temp ? ' temp' : ''}`);
        b.type = 'button';
        const nom = state.t[lay.of[p]];
        b.ariaLabel = nom ? `Aller à la page ${p + 1} : ${nom}` : `Aller à la page ${p + 1}`;
        b.append(node('i', ''));
        b.onclick = () => selectPage(p);
        group.append(b);
      }
    }
    const add = node('button', 'pg-add');
    add.type = 'button';
    add.ariaLabel = 'Ajouter une page';
    add.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>';
    add.disabled = state.n >= MAX_PAGES || temp >= 0;
    add.onclick = () => addPage();
    dots.append(group, add, label);
    markDots();
  }
  function markDots() {
    // Modèle Illustratif (labo) : la pastille dit toujours le nom de la page, même sans nom choisi.
    label.textContent = state.t[pageDe(page)] || '';
    label.hidden = !label.textContent;
    const where = dots.querySelector('.pg-where');
    if (where) {
      where.textContent = `${nomEcran(page)} · ${page + 1} sur ${shownN}`;
      const [prev, next] = dots.querySelectorAll('.pg-step');
      prev.disabled = page === 0;
      next.disabled = page === shownN - 1;
      return;
    }
    dots.querySelectorAll('.pg-dot').forEach((b, p) => {
      if (p === page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      b.tabIndex = p === page ? 0 : -1;
    });
  }
  // Au clavier : les flèches passent d'une page à l'autre depuis les points.
  dots.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: -99, End: 99 }[e.key];
    if (step == null || !e.target.closest('.pg-group')) return;
    e.preventDefault();
    selectPage(page + step, true);
  }, { signal });
  // Le défilement (doigt, pavé tactile, points) dit sur quelle page on est.
  viewport.addEventListener('scroll', () => {
    cancelPress();
    const p = nearest();
    if (p !== page) { page = p; remember(); markDots(); ctx.say(`${nomEcran(page)}, ${page + 1} sur ${shownN}`); }
    if (!('onscrollend' in window)) { clearTimeout(rest); rest = setTimeout(align, 160); }
  }, { signal, passive: true });
  // Au repos, la page est pile dans le cadre. L'aimantation du navigateur le fait d'habitude, mais un geste interrompu
  // (pavé tactile lancé puis lâché, défilement doux coupé par un nouveau rendu) pouvait s'arrêter entre deux pages
  // et couper les widgets des bords. scrollend quand il existe, sinon un court délai sans défilement.
  let rest = 0;
  function align() {
    clearTimeout(rest);
    if (!m || gesture || document.body.classList.contains('dragging')) return;
    page = nearest();
    markDots();
    const want = startOf(page);
    if (Math.abs(viewport.scrollLeft - want) > 1) viewport.scrollTo({ left: want, behavior: reduced() ? 'instant' : 'smooth' });
  }
  viewport.addEventListener('scrollend', align, { signal });
  viewport.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) stopSlide(); }, { signal, passive: true });
  let swipe = null;
  viewport.addEventListener('touchstart', e => {
    stopSlide();
    swipe = reduced() && !gesture && !blocked() && !e.target.closest(NEVER) && e.touches.length === 1 ? e.touches[0] : null;
  }, { signal, passive: true });
  viewport.addEventListener('touchcancel', () => { swipe = null; }, { signal });
  viewport.addEventListener('touchend', e => {
    if (!swipe) return;
    const end = e.changedTouches[0], dx = end.clientX - swipe.clientX, dy = end.clientY - swipe.clientY;
    swipe = null;
    if (gesture || blocked() || Math.abs(dx) < Math.max(40, Math.abs(dy) * 1.5)) return;
    selectPage(page - Math.sign(dx));
  }, { signal, passive: true });

  // ---------- Pages : ajouter, renommer, supprimer, déplacer un widget ----------
  function addPage() {
    if (state.n >= MAX_PAGES) return ctx.say(`${MAX_PAGES} pages au maximum dans un mode.`);
    if (state.n >= plafond() && ctx.verrou?.(`Une ${state.n + 1}e page dans un mode`)) return;
    state.n++;
    state.t.push('');
    paint();
    save();
    goTo(shownN - 1);
    ctx.say(`${nomEcran(shownN - 1)} ajoutée. Elle est vide pour l'instant.`);
    return state.n - 1;
  }
  function renamePage(p, text) {
    if (p < 0 || p >= state.n) return;
    state.t[p] = String(text ?? '').trim().slice(0, MAX_NAME);
    drawDots();
    save();
  }
  // Où vont les widgets d'une page supprimée : la page d'avant (la suivante pour la première).
  const destination = p => p > 0 ? p - 1 : 1;
  function removePage(p) {
    if (state.n < 2 || p < 0 || p >= state.n) return null;
    const to = destination(p), moving = onPageIds(p), target = to > p ? to - 1 : to;
    const d = Object.fromEntries(Object.entries(state.d).filter(([id]) => !moving.includes(id)).map(([id, q]) => [id, { ...q, p: q.p > p ? q.p - 1 : q.p }]));
    state.t.splice(p, 1);
    state.n--;
    // Chaque widget garde sa taille et prend la première place libre de la page d'arrivée (ou des suivantes si elle est pleine).
    const spilled = [];
    for (const id of moving) { const q = state.d[id]; d[id] = firstFree(d, id, q.w, q.h, target); if (d[id].p !== target) spilled.push(id); }
    state.d = d;
    fitPages();
    page = ecranDe(target);
    paint();
    save();
    goTo(page);
    return { moved: moving.length, target, spilled: spilled.length };
  }
  function reveal(id, options) {
    const q = (narrow() ? phoneLayout() : state).d[id];
    if (!q) return;
    if (!options) return goTo(q.p);
    const { signal: opening, animate } = options;
    const animations = goTo(q.p, false, !animate);
    const cancel = () => animations.forEach(a => a.cancel());
    opening.addEventListener('abort', cancel, { once: true });
    return Promise.allSettled(animations.map(a => a.finished)).then(() => opening.removeEventListener('abort', cancel));
  }
  // ---------- Édition ----------
  const bar = node('div', 'pg-bar');
  bar.setAttribute('role', 'region');
  bar.ariaLabel = 'Disposition des pages';
  bar.dataset.zoomInert = '';
  bar.hidden = true;
  const done = node('button', 'primary', 'Terminer');
  done.type = 'button';
  done.onclick = () => edit(false);
  bar.append(node('p', 'pg-hint', 'Glisse pour déplacer, tire le coin pour agrandir.'), done);
  document.body.append(bar);
  const drop = node('div', 'pg-drop');
  drop.ariaHidden = 'true';
  drop.hidden = true;
  // Bords de l'écran pendant un glisser : on y tient le widget pour passer à la page voisine.
  const edges = ['left', 'right'].map(side => { const e = node('div', `pg-edge pg-edge-${side}`); e.ariaHidden = 'true'; e.hidden = true; e.append(node('span', '')); document.body.append(e); return e; });

  // Des cases discrètes sous les widgets, seulement pendant l'édition.
  function drawCells() {
    for (const c of cells.splice(0)) c.remove();
    if (!editing || narrow()) return;
    for (let p = 0; p < state.n; p++) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cell = node('div', 'pg-cell');
      cell.ariaHidden = 'true';
      cell.style.gridColumn = area({ p, c, r, w: 1, h: 1 }, COLS).col;
      cell.style.gridRow = `${r + 1}`;
      cells.push(cell);
    }
    board.prepend(...cells);
  }
  function handles(id, on) {
    const box = ctx.box(id);
    if (!box) return;
    box.querySelectorAll(':scope > .pg-move, :scope > .pg-size, :scope > .pg-remove').forEach(h => h.remove());
    if (!on) return;
    const title = ctx.title(id);
    const move = node('button', 'pg-move');
    move.type = 'button';
    move.ariaLabel = `Déplacer ${title} : flèches pour changer de case, Maj et flèches pour changer sa taille`;
    move.innerHTML = '<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="4.5" cy="2.5" r="1.5"/><circle cx="9.5" cy="2.5" r="1.5"/><circle cx="4.5" cy="7" r="1.5"/><circle cx="9.5" cy="7" r="1.5"/><circle cx="4.5" cy="11.5" r="1.5"/><circle cx="9.5" cy="11.5" r="1.5"/></svg>';
    move.addEventListener('keydown', e => keyMove(e, id), { signal });
    const size = node('button', 'pg-size');
    size.type = 'button';
    size.ariaLabel = `Changer la taille de ${title} : flèches`;
    size.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 7v6H7M13 13 8.5 8.5"/></svg>';
    size.addEventListener('keydown', e => keyMove(e, id, true), { signal });
    // Retirer de la page (demande de Damien : à la place de la poignée en pointillés, qui ne sert plus qu'au clavier).
    // Le widget quitte cette page seulement : son contenu, ses données et les autres modes ne changent pas.
    const del = node('button', 'pg-remove');
    del.type = 'button';
    del.ariaLabel = `Retirer ${title} de la page`;
    del.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="pg-lid" d="M2.5 4.5h11M6.5 4.5V3h3v1.5"/><path d="M4 4.5l.7 8.5h6.6l.7-8.5M6.8 7v4M9.2 7v4"/></svg>';
    del.addEventListener('click', () => ctx.remove?.(id), { signal });
    box.append(del, move, size);
  }
  function edit(on) {
    if (on === editing) return;
    if (!on) endGesture();
    editing = on;
    document.body.classList.toggle('pages-editing', on);
    bar.hidden = !on;
    for (const id of ctx.ids()) handles(id, on);
    drawEmpties(narrow() ? phoneLayout() : { ...state, rows: ROWS });
    drawCells();
    drawDots();
    if (on) { done.focus({ preventScroll: true }); ctx.say('Disposition : glisse un widget, ou utilise ses poignées au clavier.'); }
    else ctx.say('Disposition terminée.');
  }

  // Place proposée pendant un geste : verte si elle est libre, rouge et refusée sinon.
  function showDrop(q, ok) {
    const a = area(q, m.cols);
    drop.style.gridColumn = a.col;
    drop.style.gridRow = a.row;
    drop.classList.toggle('bad', !ok);
    drop.textContent = ok ? '' : 'Place occupée';
    if (!drop.isConnected) board.append(drop);
    drop.hidden = false;
  }
  // Glissement vers la nouvelle place sans recalculer la grille.
  function settle(box, before) {
    if (reduced() || !before) return;
    const after = box.getBoundingClientRect();
    const dx = before.left - after.left, dy = before.top - after.top;
    if (!dx && !dy) return;
    // Le widget animé peut passer devant le titre d'un voisin qu'on veut saisir.
    box.animate([
      { transform: `translate(${dx}px,${dy}px)`, pointerEvents: 'none' },
      { transform: 'none', pointerEvents: 'none' },
    ], { duration: 200, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  function commit(id, q, verb) {
    state.d[id] = q;
    fitPages();
    if (narrow()) page = phoneLayout().d[id].p;
    paint();
    if (editing) for (const i of ctx.ids()) handles(i, true);
    save();
    ctx.say(`${ctx.title(id)} ${verb} : ${name(q.p)}, colonne ${q.c + 1}, rangée ${q.r + 1}, ${q.w} colonnes sur ${q.h} rangées.`);
  }
  // Page provisoire au-delà de la dernière : elle n'existe que le temps du glisser.
  function openTemp() {
    if (temp >= 0 || state.n >= plafond()) return false;
    temp = state.n;
    state.n++;
    state.t.push('');
    paint();
    return true;
  }
  function closeTemp(keep) {
    if (temp < 0) return;
    temp = -1;
    if (keep) return;
    state.n--;
    state.t.length = state.n;
    paint();
  }

  const unfloat = box => { for (const k of ['position', 'left', 'top', 'width', 'height', 'margin', 'zIndex', 'transform']) box.style[k] = ''; };
  function startDrag(box, pointerId, x0, y0, held = false) {
    const id = box.dataset.instance, from = { ...state.d[id] }, fromPage = page;
    if (!from.w) return;
    stopSlide();
    const start = box.getBoundingClientRect(), origin = gridRect();
    let moved = false, edgeLocked = false, q = from, ok = true, lastX = x0, lastY = y0, dwell = null, side = '', armX = 0;
    try { board.setPointerCapture(pointerId); } catch { return; }
    // Téléphone : ce que donnerait chaque place libre de la page, une seule fois par ordre de cartes différent.
    let essais = { page: -1, list: [] };
    const placesVisibles = () => {
      const p = pageDe(page), others = onPageIds(p).filter(o => o !== id), vus = new Set(), list = [];
      const essayer = place => {
        const ordre = others.filter(o => state.d[o].r < place.r || state.d[o].r === place.r && state.d[o].c < place.c).join();
        if (vus.has(ordre) || !fits(state.d, id, place)) return;
        vus.add(ordre);
        const vu = phoneLayout({ ...state.d, [id]: place }, lay.rows).d[id];
        if (vu.p === page) list.push({ place, vu });
      };
      if (from.p === p) essayer(from);
      for (let r = 0; r <= ROWS - from.h; r++) for (let c = 0; c <= COLS - from.w; c++) essayer({ ...from, p, c, r });
      return list;
    };
    // La case visée : celle où tombe le coin haut-gauche du widget, sur la page affichée (pas sur le défilement en cours).
    const aim = () => {
      const origin = gridRect();
      if (lastY < origin.top || lastY > origin.bottom) {
        q = { ...from, p: -1 };
        ok = false;
        drop.hidden = true;
        return;
      }
      if (narrow()) {
        // Parmi les places libres de la page enregistrée, celle qui amène la carte au plus près du doigt sur cet écran.
        if (essais.page !== page) essais = { page, list: placesVisibles() };
        let proche = Infinity, but = null;
        for (const essai of essais.list) {
          const { c, r, w, h } = essai.vu;
          const d = Math.hypot(lastX - origin.left - (c + w / 2) * (m.cw + m.gap), lastY - origin.top - (r + h / 2) * (m.ch + m.gap));
          if (d < proche) { proche = d; but = essai; }
        }
        ok = !!but;
        q = but?.place ?? { ...from, p: -1 };
        if (but) showDrop(but.vu, true); else drop.hidden = true;
        return;
      }
      const c = Math.round((start.left + lastX - x0 - origin.left) / (m.cw + m.gap));
      const r = Math.round((start.top + lastY - y0 - origin.top) / (m.ch + m.gap));
      const next = { p: page, c: clamp(c, 0, COLS - from.w), r: clamp(r, 0, ROWS - from.h), w: from.w, h: from.h };
      if (next.c === q.c && next.r === q.r && next.p === q.p) return;
      q = next;
      ok = fits(state.d, id, q);
      showDrop(q, ok);
    };
    const stopDwell = () => { clearTimeout(dwell); dwell = null; side = ''; for (const e of edges) e.classList.remove('on'); };
    // Tenu contre un bord : après un court instant, une seule page de plus ; le widget reste dans la main.
    const watchEdge = () => {
      const right = lastX >= Math.min(innerWidth, origin.right) - EDGE_PX, left = lastX <= Math.max(0, origin.left) + EDGE_PX;
      const want = right ? 'right' : left && page > 0 ? 'left' : '';
      // Un widget qu'on ramène vers le milieu ne compte pas comme tenu contre le bord, même s'il y est encore.
      const leaving = want && want === side && (want === 'right' ? lastX < armX - 8 : lastX > armX + 8);
      if (!right && !left) edgeLocked = false;
      if (edgeLocked || want === side && !leaving) return;
      if (leaving) { stopDwell(); return; }
      stopDwell();
      if (!want) return;
      side = want;
      armX = lastX;
      const edge = edges[want === 'left' ? 0 : 1];
      edge.firstChild.textContent = want === 'left' ? nomEcran(page - 1) : page + 1 < shownN ? nomEcran(page + 1) : temp >= 0 || state.n >= plafond() ? 'Dernière page' : 'Nouvelle page';
      edge.classList.add('on');
      dwell = setTimeout(() => {
        dwell = null;
        if (want === 'left') goTo(page - 1);
        else if (page + 1 < shownN) goTo(page + 1);
        else if (openTemp()) goTo(shownN - 1);
        q = { ...q, p: -1 };
        aim();
        markValidity();
        edgeLocked = true;
        side = '';
        edge.classList.remove('on');
      }, DWELL_MS);
    };
    const markValidity = () => {
      if (ok) delete box.dataset.dropError;
      else box.dataset.dropError = renzviT('invalidDrop');
    };
    const follow = (trackEdge = true) => {
      const dx = lastX - x0, dy = lastY - y0;
      if (!held && !moved && Math.hypot(dx, dy) < LAYOUT_DRAG_PX) return;
      if (!moved) {
        moved = true;
        box.classList.add('lifted');
        document.body.classList.add('dragging');
        for (const ed of edges) ed.hidden = false;
        // Le widget tenu flotte au-dessus de l'écran : la page qui défile ne le rogne pas. Ses voisins ont des places
        // fixes, rien ne bouge derrière lui ; sa taille ne change pas, son contenu non plus.
        Object.assign(box.style, { position: 'fixed', left: `${start.left}px`, top: `${start.top}px`, width: `${start.width}px`, height: `${start.height}px`, margin: '0', zIndex: '50' });
      }
      box.style.transform = `translate(${dx}px,${dy}px)`;
      if (trackEdge) watchEdge();
      aim();
      markValidity();
    };
    const move = e => {
      if (e.pointerId !== pointerId) return;
      lastX = e.clientX;
      lastY = e.clientY;
      follow();
    };
    const finish = keep => {
      board.removeEventListener('pointermove', move);
      board.removeEventListener('pointerup', up);
      board.removeEventListener('pointercancel', cancel);
      board.removeEventListener('lostpointercapture', lost);
      if (board.hasPointerCapture(pointerId)) board.releasePointerCapture(pointerId);
      stopDwell();
      for (const ed of edges) ed.hidden = true;
      gesture = null;
      drop.hidden = true;
      if (!moved) return;
      suppressClick = true;
      const before = box.getBoundingClientRect();
      box.classList.remove('lifted');
      delete box.dataset.dropError;
      document.body.classList.remove('dragging');
      unfloat(box);
      const same = q.p === from.p && q.c === from.c && q.r === from.r;
      const placed = keep && ok && q.p >= 0 && !same;
      // La page provisoire ne reste que si le widget y est posé.
      closeTemp(placed && q.p === temp);
      if (placed) commit(id, q, 'est posé');
      else {
        if (keep && !ok) ctx.say(`Cette place est occupée : ${ctx.title(id)} reste où il était.`);
        else if (!keep) ctx.say(`Déplacement annulé : ${ctx.title(id)} reste où il était.`);
        // Annulé ou refusé : retour à la page de départ, rien d'enregistré.
        if (page !== fromPage) goTo(fromPage);
      }
      settle(box, before);
    };
    const up = e => {
      if (e.pointerId !== pointerId) return;
      if (moved && (e.clientX !== lastX || e.clientY !== lastY)) move(e);
      finish(true);
    };
    const cancel = e => { if (!e || e.pointerId === pointerId) finish(false); };
    const lost = e => { if (e.target === board) cancel(e); };
    board.addEventListener('pointermove', move);
    board.addEventListener('pointerup', up);
    board.addEventListener('pointercancel', cancel);
    board.addEventListener('lostpointercapture', lost);
    gesture = { cancel };
    if (held) follow(false);
  }

  function startResize(e, box) {
    const id = box.dataset.instance, from = { ...state.d[id] }, [mw, mh] = minOf(id);
    stopSlide();
    const origin = gridRect();
    const left = origin.left + from.c * (m.cw + m.gap), top = origin.top + from.r * (m.ch + m.gap);
    let last = from, resizing = false;
    e.preventDefault();
    e.stopPropagation();
    const grip = e.target.closest('.pg-size');
    grip.setPointerCapture(e.pointerId);
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!resizing) {
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < LAYOUT_DRAG_PX) return;
        resizing = true;
        box.classList.add('resizing');
        document.body.classList.add('layout-resizing');
      }
      // Relatif au point de départ : sur la grille fine, la poignée est plus haute qu'une demi-rangée.
      const w = clamp(from.w + Math.round((ev.clientX - e.clientX) / (m.cw + m.gap)), mw, COLS - from.c);
      const h = clamp(from.h + Math.round((ev.clientY - e.clientY) / (m.ch + m.gap)), mh, ROWS - from.r);
      const q = { ...from, w, h };
      if (q.w === last.w && q.h === last.h) return;
      // Une taille libre s'applique tout de suite (le contenu suit) ; une taille qui toucherait un voisin est montrée, refusée.
      if (fits(state.d, id, q)) {
        last = q;
        state.d[id] = q;
        const a = area(q, COLS);
        box.style.gridColumn = a.col;
        box.style.gridRow = a.row;
        drop.hidden = true;
      } else showDrop(q, false);
    };
    const finish = keep => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', cancel);
      grip.removeEventListener('lostpointercapture', cancel);
      if (grip.hasPointerCapture(e.pointerId)) grip.releasePointerCapture(e.pointerId);
      gesture = null;
      if (!resizing) return;
      drop.hidden = true;
      box.classList.remove('resizing');
      document.body.classList.remove('layout-resizing');
      if (!keep) { state.d[id] = from; paint(); ctx.say('Taille annulée.'); return; }
      if (last.w !== from.w || last.h !== from.h) commit(id, last, 'change de taille');
    };
    const up = ev => { if (ev.pointerId === e.pointerId) finish(true); };
    const cancel = ev => { if (!ev || ev.pointerId === e.pointerId) finish(false); };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', cancel);
    grip.addEventListener('lostpointercapture', cancel);
    gesture = { cancel };
  }
  function endGesture() { gesture?.cancel(); }

  // Clavier : flèches pour changer de case, Maj et flèches (ou la poignée de taille) pour la taille.
  function keyMove(e, id, sizing = false) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const q = state.d[id], [mw, mh] = minOf(id);
    const next = sizing || e.shiftKey
      ? { ...q, w: clamp(q.w + d[0], mw, COLS), h: clamp(q.h + d[1], mh, ROWS) }
      : { ...q, c: q.c + d[0], r: q.r + d[1] };
    if (next.c === q.c && next.r === q.r && next.w === q.w && next.h === q.h) return ctx.say('Taille minimale ou maximale atteinte.');
    if (!fits(state.d, id, next)) return ctx.say(inside(next) ? 'Place occupée.' : 'Bord de la page. Pour changer de page, utilise la liste « Page » du widget.');
    const box = ctx.box(id), before = box.getBoundingClientRect();
    commit(id, next, sizing || e.shiftKey ? 'change de taille' : 'est déplacé');
    settle(box, before);
    box.querySelector(sizing ? '.pg-size' : '.pg-move')?.focus();
  }

  board.addEventListener('pointerdown', e => {
    if (!editing || gesture || !e.isPrimary || e.button !== 0) return;
    const box = e.target.closest('.widget');
    // Toucher le fond pendant l'édition la termine, comme sur un téléphone.
    if (!box) { if (e.target === board || e.target.classList.contains('pg-cell')) edit(false); return; }
    if (box.parentElement !== board || box.classList.contains('zoomed')) return;
    if (e.target.closest('.pg-size')) return startResize(e, box);
    if (!e.target.closest('.pg-move') && !moveSurface(e.target, box)) return;
    e.preventDefault();
    startDrag(box, e.pointerId, e.clientX, e.clientY);
  }, { signal });
  let suppressClick = false;
  function interrupt() { cancelPress(); endGesture(); }
  addEventListener('pointerdown', e => {
    suppressClick = false;
    if (!e.isPrimary) interrupt();
  }, { capture: true, signal });
  addEventListener('click', e => {
    if (!suppressClick || !e.detail) return;
    suppressClick = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, { capture: true, signal });
  addEventListener('blur', interrupt, { signal });
  addEventListener('pagehide', interrupt, { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) interrupt(); }, { signal });
  // Pendant un glissement au doigt, la page ne défile pas.
  board.addEventListener('touchmove', e => { if (gesture) e.preventDefault(); }, { signal, passive: false });

  // ---------- Appui long : entrer en édition depuis un widget ----------
  const ring = node('div', 'lp-ring');
  document.body.append(ring);
  function moveSurface(t, box) {
    // Widget dessiné (Pixel, Glow, Minimal Dark, Illustratif) : la face cache l'en-tête, on l'attrape par la face, hors boutons et liens.
    const face = t.closest('.t-face, .face');
    if (face?.parentElement === box) return !t.closest('button,a,input,textarea,[role=button],.pg-move,.pg-size,.pg-remove');
    const head = t.closest('.head');
    return head?.parentElement === box && !head.contains(t.closest(NEVER));
  }
  const blocked = () => !!document.querySelector('dialog[open], .widget.zoomed') || document.documentElement.classList.contains('zoom-lock') || document.body.classList.contains('customizing');
  function cancelPress() {
    if (!press) return;
    clearTimeout(press.timer);
    clearTimeout(press.show);
    ring.classList.remove('on');
    press = null;
  }
  board.addEventListener('pointerdown', e => {
    if (editing || press || e.button !== 0 || !e.isPrimary || blocked()) return;
    const box = e.target.closest('.widget');
    if (!box || box.parentElement !== board || !moveSurface(e.target, box)) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, box };
    press.show = setTimeout(() => {
      ring.style.left = `${press.x}px`;
      ring.style.top = `${press.y}px`;
      ring.classList.add('on');
    }, 140);
    press.timer = setTimeout(() => {
      const { box: b, id, x, y } = press;
      cancelPress();
      if (blocked()) return;
      navigator.vibrate?.(10);
      edit(true);
      // Le doigt est encore posé : le widget suit tout de suite, sans relâcher.
      startDrag(b, id, x, y, true);
    }, PRESS_MS);
  }, { signal });
  addEventListener('pointermove', e => { if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > MOVE_PX) cancelPress(); }, { signal });
  addEventListener('pointerup', cancelPress, { signal });
  addEventListener('pointercancel', cancelPress, { signal });
  document.addEventListener('selectionchange', () => { if (press && String(getSelection()).length) cancelPress(); }, { signal });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !editing || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    if (gesture) endGesture(); else edit(false);
  }, { signal });

  // Fenêtre tournée ou redimensionnée, menu latéral replié : les cases se recalculent, on reste sur la même page.
  let frame = 0;
  const repaint = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { endGesture(); paint(); });
  };
  addEventListener('resize', repaint, { signal });
  const widths = new ResizeObserver(() => { if (m && (viewport.parentElement.getBoundingClientRect().width !== m.W || document.documentElement.clientWidth !== m.width)) repaint(); });
  widths.observe(viewport.parentElement);
  widths.observe(document.documentElement);
  const density = new MutationObserver(() => { if (m && gapOf() !== m.gap) repaint(); });
  density.observe(document.documentElement, { attributeFilter: ['data-densite'] });

  function relayout() {
    const { changed, arrived } = seed();
    paint();
    if (editing) for (const id of ctx.ids()) handles(id, true);
    if (changed) save();
    // Un widget qu'on vient d'ajouter se montre, même si sa page était pleine et qu'il est allé sur la suivante.
    if (arrived.length === 1 && lay.d[arrived[0]].p !== page && ctx.ids().length > 1) { reveal(arrived[0]); ctx.say(`${ctx.title(arrived[0])} est sur ${name(state.d[arrived[0]].p)}.`); }
  }

  function leave() {
    widths.disconnect();
    density.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(rest);
    endGesture();
    if (editing) edit(false);
    off.abort();
    cancelPress();
    for (const id of touched) {
      const box = ctx.box(id);
      if (!box) continue;
      box.style.gridColumn = box.style.gridRow = '';
      unfloat(box);
      box.classList.remove('lifted', 'resizing');
      handles(id, false);
    }
    stopSlide();
    for (const n of [...snaps, ...cells, ...empties, ...edges, drop, dots, bar, ring]) n.remove();
    document.body.classList.remove('dragging', 'pages-editing');
    board.removeAttribute('data-vue');
    for (const v of ['--pg-columns', '--pg-track-width', '--pg-rows', '--pg-cw', '--pg-ch', '--pg-h']) board.style.removeProperty(v);
    for (const v of ['--pg-left', '--pg-right']) viewport.style.removeProperty(v);
  }

  relayout();
  // Annuler un retrait : le widget revient à sa place d'avant si elle est encore libre, sinon à la première place libre.
  function placeAgain(id, q) {
    if (q && [q.p, q.c, q.r, q.w, q.h].every(Number.isInteger) && q.p < state.n && fits(state.d, id, q)) state.d[id] = { ...q };
    relayout();
  }
  // Même grille et mêmes contraintes que le glisser, y compris sur le téléphone qui l'affiche en pile.
  function prevoirPlace(id, args, origine) {
    if (gesture || temp >= 0) return { ok: false, message: 'Termine le déplacement en cours.' };
    const q = state.d[id] ?? origine;
    const [w, h] = q ? [q.w, q.h] : startSize(id);
    const p = args.page != null ? args.page - 1 : state.d[id]?.p ?? pageDe(page);
    if (!Number.isInteger(p) || p < 0 || p >= state.n) return { ok: false, message: 'Cette page est introuvable dans ce mode.' };
    const [mw, mh] = minOf(id);
    const place = { p, c: args.colonne != null ? args.colonne - 1 : q?.c ?? 0, r: args.ligne != null ? args.ligne - 1 : q?.r ?? 0, w: args.largeur ?? w, h: args.hauteur ?? h };
    if (![place.c, place.r, place.w, place.h].every(Number.isInteger) || place.w < mw || place.h < mh) {
      return { ok: false, message: `Ce widget demande au minimum ${mw} colonnes sur ${mh} lignes.` };
    }
    if (!fits(state.d, id, place) && args.colonne == null && args.ligne == null && args.largeur == null && args.hauteur == null) {
      const libre = firstFree(state.d, id, w, h, p);
      if (libre.p === p) return { ok: true, place: libre };
    }
    return fits(state.d, id, place) ? { ok: true, place } : { ok: false, message: 'La place demandée est occupée ou dépasse la grille.' };
  }
  return {
    relayout, leave, edit, reveal, placeAgain, bounds: gridRect,
    prevoirPlace, poser: (id, q) => commit(id, q, 'est placé'),
    place: id => state.d[id] ? { ...state.d[id] } : null,
    // Pour le panneau Personnaliser : les pages du mode, celle affichée, et leur gestion.
    pages: () => Array.from({ length: state.n - (temp >= 0 ? 1 : 0) }, (_, p) => ({ name: name(p), custom: !!state.t[p], count: onPageIds(p).length })),
    current: () => pageDe(page),
    destination: p => destination(p),
    add: addPage, rename: renamePage, remove: removePage, goTo: p => selectPage(ecranDe(p)), max: MAX_PAGES,
  };
};
