// Carnet : la vue agrandie de Cours (cahier.js), refaite le 23 déc. 2026 d'après la maquette validée par Damien. Même widget,
// même lecteur : ce fichier pose autour l'étagère (etagere.js), les chapitres en onglets, la trousse de feutres, la page,
// et un menu « ··· » pour le reste. Fermer rend le widget compact tel qu'il était.
// Annotations (table study_annotations) : surligner, souligner, noter un passage. Elles ne modifient jamais le fichier
// importé : elles visent le texte extrait par page + position + longueur et gardent le texte cité. Si ce texte ne se
// retrouve plus là (ni une seule fois ailleurs dans la page), l'annotation est dite « introuvable », jamais déplacée au hasard.
// Elles sont peintes avec l'API CSS Highlight : le texte du cours reste un seul nœud, la sélection et la copie du
// navigateur ne changent pas. Sans cette API (vieux navigateurs), les annotations restent listées dans la marge.
// Utilise el, button, plural, listOf (dashboard.html), cahierChapterAt, cahierFold (cahier.js), cartesLoad, cartesWidget (cartes.js),
// revisionsQueue (revisions.js), papTrousse, papMots, papTrait (papeterie.js), cahierEtagere (etagere.js).
const CARNET = { quote: 2000, note: 4000, signet: 80, colors: [['jaune', 'jaune'], ['vert', 'vert'], ['bleu', 'bleu'], ['rose', 'rose']] };

// Le passage du lecteur en (page, position, longueur) → un Range dans son bloc de texte ; null s'il n'est pas affiché.
function carnetRange(reader, page, pos, length) {
  if (!Number.isInteger(page)) return null;
  const blocks = [...reader.querySelectorAll(`.cahier-block[data-page="${page}"]`)].filter(b => b.firstChild);
  const contains = (b, offset) => +b.dataset.start <= offset && offset < +b.dataset.start + b.firstChild.length;
  const start = blocks.find(b => contains(b, pos)) ?? blocks.find(b => +b.dataset.start + b.firstChild.length === pos);
  if (!start) return null;
  const endAt = pos + length;
  const end = length ? blocks.findLast(b => +b.dataset.start < endAt) ?? start : start;
  const r = document.createRange();
  r.setStart(start.firstChild, pos - +start.dataset.start);
  r.setEnd(end.firstChild, Math.min(end.firstChild.length, endAt - +end.dataset.start));
  return r;
}
// La position dans le texte sous un point de l'écran.
function carnetCaret(x, y) {
  let node, off;
  if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); node = p?.offsetNode; off = p?.offset; }
  else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); node = r?.startContainer; off = r?.startOffset; }
  const block = node?.nodeType === 3 ? node.parentElement?.closest('.cahier-block') : null;
  return block ? { page: +block.dataset.page, pos: +block.dataset.start + off } : null;
}
// Le premier endroit du texte visible en haut du lecteur : ce qu'on garde pour un signet ou pour retrouver sa place
// quand la mise en page change (agrandir, réduire, tourner l'écran).
function carnetTop(reader) {
  const top = reader.getBoundingClientRect().top;
  for (const b of reader.querySelectorAll('.cahier-block')) {
    const r = b.getBoundingClientRect();
    if (r.bottom <= top + 4 || !b.firstChild) continue;
    if (r.top >= top) return { page: +b.dataset.page, pos: +b.dataset.start };
    return carnetCaret(r.left + 2, top + 6) ?? { page: +b.dataset.page, pos: +b.dataset.start };
  }
  return null;
}
function carnetScroll(reader, page, pos) {
  const r = carnetRange(reader, page, pos, 1);
  if (r) reader.scrollTop += r.getBoundingClientRect().top - reader.getBoundingClientRect().top - 2; // 2 px : carnetTop relit la même ligne
  return !!r;
}

window.cahierCarnet = function cahierCarnet(api) {
  const { box, body, view, sb } = api;
  let open = false, tab = 'cours', marks = [], marksFor = null, marksState = 'idle', lastColor = 'jaune', textes = null;
  let draft = null, barCtx = null, back = null, keepTop = null, sheet = null, selTimer = 0, gone = false;
  let rev = null; // { course, state, decks } : les paquets liés à ce cours
  let chapNotes = new Map(), chapNotesFor = null; // notes de chapitre (study_notes)
  let cache = false; // « Cacher le surligné »
  const vus = new Set(); // annotations dévoilées pendant que le surligné est caché
  const touch = matchMedia('(pointer:coarse)');
  let footerSelection = null;
  let marginOn = false;

  // --- Cadre -----------------------------------------------------------------------------------------------------
  // En haut : retour, titre, Réviser, « ··· », fermer. À gauche : les chapitres en onglets, puis la trousse. Au milieu : la
  // page. Tout le reste (recherche, notes, signet, texte, gestion du cours) est dans le menu « ··· ».
  const icon = d => `<svg viewBox="0 0 16 16" aria-hidden="true">${d}</svg>`;
  const ICONS = {
    signet: '<path d="M4.500 2.500h7v11L8 10.800 4.500 13.500z"/>',
    fermer: '<path d="M4 4l8 8M12 4l-8 8"/>',
    copier: '<rect x="5.500" y="5.500" width="8" height="8" rx="1.500"/><path d="M10.500 3.500v-.500A1 1 0 0 0 9.500 2H3a1 1 0 0 0-1 1v6.500a1 1 0 0 0 1 1h.500"/>',
    surligner: '<path d="M9.500 3l3.500 3.500-5.500 5.500H4v-3.500z"/><path d="M2.500 14h11"/>',
    souligner: '<path d="M4.500 2.500v5a3.500 3.500 0 0 0 7 0v-5M3.500 14h9"/>',
    gras: '<path d="M4.500 2.800h4.200a2.500 2.500 0 0 1 0 5H4.500zM4.500 7.800h4.900a2.700 2.700 0 0 1 0 5.400H4.500z" stroke-width="2"/>',
    note: '<path d="M2.500 3.500h11v7.500H8l-3 2.500v-2.500H2.500z"/><path d="M5 6.500h6M5 8.800h4"/>',
    plus: '<circle cx="3.500" cy="8" r=".800"/><circle cx="8" cy="8" r=".800"/><circle cx="12.500" cy="8" r=".800"/>',
    expliquer: '<path d="M8 2.200l1.500 4.300 4.300 1.500-4.300 1.500L8 13.800l-1.500-4.300L2.200 8l4.300-1.500z"/>',
    ajouter: '<path d="M8 3v10M3 8h10"/>',
  };
  const iconBtn = (cls, d, label, onClick) => {
    const b = button(`carnet-icon ${cls}`.trim(), '', onClick);
    b.innerHTML = icon(d);
    if (label) b.ariaLabel = label;
    return b;
  };
  // Un bouton avec icône et libellé visible.
  const labelBtn = (cls, d, label, onClick) => {
    const b = button(cls, '', onClick);
    b.innerHTML = icon(d);
    b.append(el('span', '', label));
    return b;
  };
  const top = el('header', 'carnet-top pap-tete');
  const backBtn = papIcone('carnet-back', 'retour', 'Retour à tes cours', () => setTab(tab === 'revisions' ? 'cours' : 'etagere'));
  const name = el('h3', 'carnet-name');
  const status = el('span', 'carnet-status');
  status.setAttribute('role', 'status');
  const reviseBtn = button('pap-btn fort carnet-reviser', 'Réviser', () => {
    const dus = rev?.decks.filter(d => d.due || d.fresh) ?? [];
    if (dus.length === 1) openReview(dus[0].name, false, reviseBtn);
    else setTab('revisions');
  });
  const moreBtn = papIcone('carnet-more-btn', 'plus', 'Plus d’actions', () => setMenu(menu.hidden));
  moreBtn.setAttribute('aria-expanded', 'false');
  const closeBtn = papIcone('carnet-close', 'fermer', 'Fermer', () => api.close());
  const find = Object.assign(el('input', 'carnet-find'), { type: 'search', placeholder: 'Chercher dans le cours', ariaLabel: 'Chercher dans le cours', autocomplete: 'off', maxLength: 80 });
  find.oninput = () => { if (tab !== 'cours') setTab('cours'); api.search(find.value); };
  find.onkeydown = e => { if (e.key === 'Escape' && !find.value) { e.stopPropagation(); setFind(false); moreBtn.focus(); } };
  let findOn = false;
  function setFind(on) {
    findOn = on;
    box.classList.toggle('carnet-find-on', on);
    if (on) find.focus();
    else if (find.value) { find.value = ''; api.search(''); }
  }

  // --- Le texte : police, taille, interligne, couleur de la page. Gardé sur cet appareil. ----------------------------
  const LOOK_KEY = 'renzvi:carnet-look';
  const LOOK0 = { police: 'editoriale', taille: 20, interligne: 1.65, papier: 'blanc' };
  const PAPIERS = [['blanc', 'Blanc', '#ffffff'], ['creme', 'Crème', '#fbf8f1'], ['gris', 'Gris', '#f1f2f4'], ['rose', 'Rose', '#fbf3f0'], ['vert', 'Vert d’eau', '#f0f6ef'], ['bleu', 'Bleu ciel', '#eff4fa'], ['nuit', 'Nuit', '#1b1c1f']];
  const POLICES = [['editoriale', 'Du thème'], ['sans', 'Sans empattement']];
  const INTERLIGNES = [[1.45, 'Serré'], [1.65, 'Normal'], [1.85, 'Aéré']];
  const clampN = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d;
  const dans = (list, v, d) => list.some(([k]) => k === v) ? v : d;
  let look = readLook();
  function readLook() {
    try {
      const l = JSON.parse(localStorage.getItem(LOOK_KEY) || 'null');
      // Avant le 23 déc. 2026, le carnet avait trois surfaces : « Sombre » devient la page de nuit, « Verre » la page blanche.
      if (l) return {
        police: dans(POLICES, l.police, LOOK0.police), taille: clampN(l.taille, 15, 26, LOOK0.taille), interligne: dans(INTERLIGNES, l.interligne, LOOK0.interligne),
        papier: l.surface === 'sombre' ? 'nuit' : l.surface === 'verre' ? 'blanc' : dans(PAPIERS, l.papier, LOOK0.papier),
      };
    } catch {}
    return { ...LOOK0 };
  }
  function applyLook(keep = true) {
    box.dataset.police = look.police;
    box.dataset.papier = look.papier;
    box.style.setProperty('--cn-size', `${look.taille}px`);
    box.style.setProperty('--cn-lh', String(look.interligne));
    if (look.papier === 'blanc') box.style.removeProperty('--cn-page'); else box.style.setProperty('--cn-page', PAPIERS.find(([k]) => k === look.papier)[2]);
    if (keep) try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch {}
  }
  function choix(label, list, value, onPick) {
    const g = el('div', 'carnet-look-row');
    g.setAttribute('role', 'group');
    g.ariaLabel = label;
    for (const [v, t] of list) {
      const b = button('carnet-look-opt', t, () => { onPick(v); applyLook(); for (const x of g.children) x.setAttribute('aria-pressed', x === b); });
      b.setAttribute('aria-pressed', v === value);
      g.append(b);
    }
    return g;
  }
  function drawLook() {
    const taille = Object.assign(el('input'), { type: 'range', min: 15, max: 26, value: look.taille, ariaLabel: 'Taille du texte' });
    taille.oninput = () => { look.taille = +taille.value; applyLook(); };
    const papiers = choix('Couleur de la page', PAPIERS, look.papier, v => { look.papier = v; });
    papiers.classList.add('carnet-look-papiers');
    [...papiers.children].forEach((b, i) => { b.style.setProperty('--t', PAPIERS[i][2]); b.ariaLabel = PAPIERS[i][1]; b.textContent = ''; });
    const titre = t => el('p', 'carnet-look-label', t);
    menu.replaceChildren(
      button('carnet-menu-btn', '← Retour', () => { drawMenu(); menu.querySelector('button')?.focus(); }),
      titre('Police'), choix('Police', POLICES, look.police, v => { look.police = v; }), titre('Taille'), taille,
      titre('Interligne'), choix('Interligne', INTERLIGNES, look.interligne, v => { look.interligne = v; }), titre('Page'), papiers,
      button('carnet-menu-btn', 'Réinitialiser', () => { look = { ...LOOK0 }; applyLook(); drawLook(); }));
  }
  applyLook(false);

  // --- Le menu « ··· » ------------------------------------------------------------------------------------------------
  const menu = el('div', 'carnet-menu carnet-papier');
  menu.hidden = true;
  menu.setAttribute('role', 'group');
  menu.ariaLabel = 'Plus d’actions';
  function setMenu(on) {
    menu.hidden = !on;
    moreBtn.setAttribute('aria-expanded', on);
    if (on) { drawMenu(); menu.querySelector('button')?.focus(); }
  }
  // Les actions de gestion sont celles du widget compact : mêmes boutons, mêmes confirmations.
  function drawMenu() {
    const item = (text, fn, cls = '') => button(`carnet-menu-btn ${cls}`.trim(), text, fn);
    const lu = tab === 'cours' && !!api.course()?.text_chars;
    const items = [];
    if (!reviseBtn.hidden && !reviseBtn.offsetParent) items.push(item(reviseBtn.textContent, () => { setMenu(false); reviseBtn.click(); }));
    if (lu) items.push(
      item('Chercher dans le cours', () => { setMenu(false); setFind(true); }),
      item(signetHere() ? 'Retirer le signet d’ici' : 'Poser un signet ici', () => { setMenu(false); toggleSignet(); }),
      item('Texte et page', () => { drawLook(); menu.querySelector('button')?.focus(); }));
    items.push(...api.tools().filter(t => !t.hidden).map(t => t.classList.contains('cahier-danger')
      ? item(t.textContent, () => { t.click(); drawMenu(); }, 'cahier-danger') // deux appuis : le menu reste ouvert
      : item(t.textContent, () => { setMenu(false); if (tab !== 'cours') setTab('cours'); t.click(); })));
    menu.replaceChildren(...items);
  }
  const acts = el('div', 'carnet-acts');
  acts.append(status, reviseBtn, moreBtn, closeBtn, menu);
  // En haut : le texte du cours ou ses notes. À gauche : tes cours.
  const onglets = el('div', 'carnet-onglets'), ongletCours = button('carnet-onglet', 'Texte', () => setTab('cours')), ongletNotes = button('carnet-onglet', 'Notes', () => setTab('notes'));
  onglets.setAttribute('role', 'group');
  onglets.ariaLabel = 'Afficher';
  onglets.append(ongletCours, ongletNotes);
  top.append(backBtn, name, onglets, find, acts);

  const side = el('nav', 'carnet-side');
  side.ariaLabel = 'Tes cours et leurs chapitres';
  const resume = button('pap-lien carnet-resume', '', () => { const b = back; back = null; if (b) api.reveal({ page: b.page, offset: b.pos, length: 0 }); });
  const chapters = el('ol', 'carnet-chapters');
  side.append(resume, chapters);

  // L'étagère : tes cours en cahiers (etagere.js).
  const rayon = cahierEtagere({ ...api, cartes: chargerCartes, ouvrir: (id, chapitre) => {
    if (id !== api.course()?.id) api.openCourse(id);
    if (chapitre != null && chapitre !== api.chapter()) api.openChapter(chapitre);
    back = null;
    setTab('cours');
    backBtn.focus({ preventScroll: true });
  } });

  const margin = el('aside', 'carnet-margin carnet-papier');
  margin.ariaLabel = 'Mes notes sur ce chapitre';
  const pane = el('div', 'carnet-pane carnet-papier');
  view.classList.add('carnet-papier');
  // La trousse, sous les chapitres. Un feutre en main : passer sur le texte le surligne. Aucun feutre : on sélectionne
  // comme d'habitude, et la barre propose copier, souligner, noter…
  const foot = el('div', 'carnet-foot');
  const oeil = button('pap-btn carnet-oeil', 'Cacher le surligné', () => {
    cache = !cache;
    vus.clear();
    oeil.textContent = cache ? 'Tout montrer' : 'Cacher le surligné';
    oeil.classList.toggle('fort', cache);
    oeil.setAttribute('aria-pressed', cache);
    hideBar();
    paint();
  });
  oeil.setAttribute('aria-pressed', 'false');
  const trousse = papTrousse({
    stylo: null, // aucun feutre en main à l'ouverture : sélectionner propose tout le menu
    change: k => { box.dataset.stylo = k ?? ''; hideBar(); },
    appui: k => { const s = tab === 'cours' && (footerSelection ?? api.selection()); if (!s) return false; passer(s, k); return true; },
  });
  box.dataset.stylo = trousse.stylo ?? '';
  foot.append(oeil, trousse.node);
  const selectionTools = el('div', 'carnet-foot-tools');
  selectionTools.setAttribute('role', 'group');
  selectionTools.ariaLabel = 'Annoter le passage';
  selectionTools.hidden = true;
  const highlight = labelBtn('carnet-tool', ICONS.surligner, 'Surligner', () => {
    if (footerSelection) style({ sel: footerSelection }, 'surligne');
  });
  const underline = labelBtn('carnet-tool', ICONS.souligner, 'Souligner', () => {
    if (footerSelection) style({ sel: footerSelection }, 'souligne');
  });
  const annotate = labelBtn('carnet-tool', ICONS.note, 'Note', () => {
    if (!footerSelection) return;
    noteFromSel(footerSelection);
    getSelection()?.removeAllRanges();
    hideBar();
  });
  const bold = labelBtn('carnet-tool', ICONS.gras, 'Gras', () => {
    if (footerSelection) style({ sel: footerSelection }, 'gras');
  });
  selectionTools.append(highlight, bold, underline, annotate);
  selectionTools.addEventListener('pointerdown', e => {
    if (!e.target.closest('button')) return;
    // Lit les derniers offsets des poignées avant que le bouton puisse prendre le focus.
    footerSelection = api.selection() ?? footerSelection;
    e.preventDefault();
  });
  foot.append(selectionTools);
  const bar = el('div', 'carnet-bar');
  bar.setAttribute('role', 'toolbar');
  bar.ariaLabel = 'Annoter le passage';
  bar.hidden = true;
  // Un appui sur la barre ne doit pas effacer la sélection du texte.
  bar.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
  const layer = el('div', 'carnet-layer');
  const parts = [top, side, rayon.node, margin, pane, foot, bar, layer];
  for (const n of parts) n.hidden = true;
  view.before(top, side);
  view.after(rayon.node, pane, bar, margin, layer);
  body.append(foot);

  let statusTimer;
  function tell(text, bad = false) {
    status.textContent = text;
    status.classList.toggle('bad', bad);
    clearTimeout(statusTimer);
    if (text) statusTimer = setTimeout(() => { status.textContent = ''; }, bad ? 9000 : 2500);
  }
  const reader = () => view.querySelector('.cahier-text');
  const chapterOf = m => { const c = api.course(); return c ? cahierChapterAt(c.chapters, m.page, m.at ?? m.pos) : 0; };
  const here = m => chapterOf(m) === api.chapter();
  const posOf = m => m.at ?? m.pos;

  function layout() { box.classList.toggle('carnet-margin-on', open && marginOn && tab === 'cours'); }
  function setTab(id) {
    if (id === tab) return;
    const r = reader();
    if (tab === 'cours' && r) keepTop = carnetTop(r);
    tab = id;
    if (id !== 'cours') { marginOn = false; setFind(false); }
    setMenu(false);
    hideBar();
    sync();
    if (id === 'etagere') { rayon.dessiner(); return; }
    if (id === 'cours') { const r2 = reader(); if (r2 && keepTop) carnetScroll(r2, keepTop.page, keepTop.pos); paint(); }
    if (id === 'revisions') loadRev();
  }

  // --- Annotations : chargement et repérage dans le texte ---------------------------------------------------------
  let marksLoad, charge = null;
  // « gras » arrive avec la migration 20261223180000 : tant que la base ne l'a pas, le bouton n'est pas montré.
  let avecGras = true;
  const champs = () => `id,kind,page,pos,length,quote,surligne,souligne,${avecGras ? 'gras,' : ''}color,note,created_at`;
  async function lireMarques(id) {
    const lire = () => sb.from('study_annotations').select(champs()).eq('course_id', id).order('page').order('pos');
    const q = await lire();
    if (q.error?.code !== '42703' || !avecGras) return q;
    avecGras = false;
    return lire();
  }
  async function loadMarks(c, garderBrouillon = false) {
    const loading = marksLoad = Symbol();
    marksFor = c.id;
    marks = [];
    textes = null;
    vus.clear();
    marksState = 'loading';
    if (!garderBrouillon) draft = null;
    drawMargin();
    const [q, text, notes] = await Promise.all([
      lireMarques(c.id),
      api.loadText(c).catch(() => null),
      sb.from('study_notes').select('chapter_id,body').eq('course_id', c.id),
    ]);
    if (gone || marksLoad !== loading) return;
    if (q.error || !text) { marksState = 'error'; drawMargin(); return; }
    marks = listOf(q.data);
    textes = text.pages;
    for (const m of marks) locate(m, text.pages);
    // Notes de chapitre : un plus. Si elles ne se chargent pas, les annotations restent utilisables.
    chapNotes = new Map(listOf(notes.data).map(n => [n.chapter_id, n.body]));
    chapNotesFor = c.id;
    marksState = 'ready';
    refresh();
  }
  // Le texte cité est-il toujours à sa place ? Sinon, une seule autre occurrence dans la page fait foi ; sinon, introuvable.
  function locate(m, pages) {
    const page = pages[m.page] ?? '';
    delete m.at;
    m.lost = false;
    if (page.slice(m.pos, m.pos + m.quote.length) === m.quote) return;
    const first = m.quote ? page.indexOf(m.quote) : -1;
    if (first >= 0 && page.indexOf(m.quote, first + 1) < 0) m.at = first; else m.lost = true;
  }
  function refresh() {
    paint();
    drawMargin();
    drawChapters();
    if (tab === 'notes') drawNotes();
  }

  const HL = ['carnet-souligne', 'carnet-gras', 'carnet-note', ...Object.keys(PAP_COULEURS).flatMap(c => [`carnet-${c}`, `carnet-cache-${c}`])];
  function paint() {
    if (!window.CSS?.highlights || !window.Highlight) return;
    for (const n of HL) CSS.highlights.delete(n);
    const r = reader();
    if (!open || tab !== 'cours' || !r) return;
    const groups = {}, fluo = {};
    const pose = (nom, page, pos, length) => { const range = carnetRange(r, page, pos, length); if (range) (groups[nom] ??= []).push(range); };
    for (const m of marks) {
      if (m.kind !== 'passage' || m.lost || !here(m)) continue;
      if (m.surligne && cache && !vus.has(m.id)) pose(`carnet-cache-${papCouleur(m.color)}`, m.page, posOf(m), m.length);
      else if (m.surligne) (fluo[m.page] ??= []).push(m);
      if (m.souligne) pose('carnet-souligne', m.page, posOf(m), m.length);
      if (m.gras) pose('carnet-gras', m.page, posOf(m), m.length);
      if (!m.surligne && !m.souligne && !m.gras) pose('carnet-note', m.page, posOf(m), m.length);
    }
    // Deux couleurs au même endroit : la dernière posée recouvre l'autre, comme sur du papier.
    for (const [page, list] of Object.entries(fluo)) {
      const texte = textes?.[page] ?? '';
      let traits = [];
      for (const m of list.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))) traits = papTrait(texte, traits, posOf(m), posOf(m) + m.length, papCouleur(m.color));
      for (const [a, b, c] of traits) pose(`carnet-${c}`, +page, a, b - a);
    }
    for (const [n, ranges] of Object.entries(groups)) CSS.highlights.set(n, new Highlight(...ranges));
  }

  // --- Écritures : jamais de succès affiché sans réponse de la base ------------------------------------------------
  const FAIL = 'Pas enregistré. Vérifie ta connexion, puis réessaie.';
  async function insert(row) {
    const c = api.course();
    if (!c || marksState !== 'ready') { tell(marksState === 'error' ? 'Les annotations ne sont pas disponibles pour le moment.' : 'Un instant, tes annotations se chargent…', marksState === 'error'); return null; }
    tell('Enregistrement…');
    const { data, error } = await sb.from('study_annotations').insert({ course_id: c.id, ...row }).select(champs()).single();
    if (gone) return null;
    if (error || !data) { tell(/limite/.test(error?.message ?? '') ? 'Tu as atteint le nombre maximal d’annotations.' : FAIL, true); return null; }
    if (api.course()?.id !== c.id) return null;
    marks.push(data);
    marks.sort((a, b) => a.page - b.page || a.pos - b.pos);
    tell('Enregistré');
    refresh();
    return data;
  }
  async function patch(m, fields) {
    tell('Enregistrement…');
    const { error } = await sb.from('study_annotations').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', m.id);
    if (gone) return false;
    if (error) { tell(FAIL, true); return false; }
    Object.assign(m, fields);
    tell('Enregistré');
    refresh();
    return true;
  }
  async function remove(m, muet = false) {
    if (!muet) tell('Suppression…');
    const { error } = await sb.from('study_annotations').delete().eq('id', m.id);
    if (gone) return false;
    if (error) { tell('Pas supprimé. Vérifie ta connexion, puis réessaie.', true); return false; }
    marks = marks.filter(x => x !== m);
    if (draft?.mark === m) draft = null;
    if (!muet) tell(m.kind === 'signet' ? 'Signet retiré' : 'Annotation retirée');
    refresh();
    return true;
  }
  const exact = s => marks.find(m => m.kind === 'passage' && !m.lost && m.page === s.page && posOf(m) === s.offset && m.length === s.length);
  const fromSel = s => ({ kind: 'passage', page: s.page, pos: s.offset, length: s.length, quote: s.text });
  const tooLong = s => { if (s.length <= CARNET.quote) return false; tell(`Passage trop long : ${CARNET.quote} caractères au plus.`, true); return true; };
  // Surligner, souligner et mettre en gras sont des gestes distincts, sur la même annotation : sans l'un ni l'autre ni note, elle disparaît.
  async function style(ctx, field, color) {
    const m = ctx.mark ?? exact(ctx.sel);
    if (color) lastColor = color;
    if (!m) {
      if (tooLong(ctx.sel)) return;
      const made = await insert({ ...fromSel(ctx.sel), [field]: true, color: lastColor });
      if (made) { getSelection()?.removeAllRanges(); hideBar(); }
      return;
    }
    const next = field !== 'surligne' ? { [field]: !m[field] } : m.surligne && (!color || m.color === color) ? { surligne: false } : { surligne: true, color: color ?? lastColor };
    const after = { ...m, ...next };
    if (!after.surligne && !after.souligne && !after.gras && !after.note) await remove(m); else await patch(m, next);
    getSelection()?.removeAllRanges();
    hideBar();
  }

  // --- Les feutres ------------------------------------------------------------------------------------------------
  // Pose le feutre k (ou la gomme) sur un passage, arrondi au mot entier. Ce qui est dessous sans note est remplacé.
  async function passer(sel, k) {
    getSelection()?.removeAllRanges();
    hideBar();
    if (marksState === 'loading') await charge; // un trait passé dès l'ouverture n'est pas perdu
    if (marksState !== 'ready' || !textes) { tell('Les annotations ne sont pas disponibles pour le moment.', true); return; }
    const page = textes[sel.page] ?? '', bornes = papMots(page, sel.offset, sel.offset + sel.length);
    if (!bornes) return;
    const [a, b] = bornes;
    const dessous = marks.filter(m => m.kind === 'passage' && m.surligne && !m.lost && m.page === sel.page && posOf(m) < b && posOf(m) + m.length > a);
    if (k === 'gomme') {
      for (const m of dessous) await (m.note || m.souligne || m.gras ? patch(m, { surligne: false }) : remove(m));
      return;
    }
    const s = { page: sel.page, offset: a, length: b - a, text: page.slice(a, b) };
    if (tooLong(s)) return;
    lastColor = k;
    const m = exact(s);
    if (m ? !await patch(m, { surligne: true, color: k }) : !await insert({ ...fromSel(s), surligne: true, color: k })) return;
    for (const x of dessous) if (x !== m && posOf(x) >= a && posOf(x) + x.length <= b && !x.note && !x.souligne && !x.gras) await remove(x, true);
    montrerMenu(s);
  }
  let trace = null;
  // À la souris : la sélection du navigateur, prise au relâchement (un double-clic surligne un mot).
  const onUp = e => {
    if (!open || tab !== 'cours' || cache || !trousse.stylo || e.pointerType === 'touch' || e.button || !e.target.closest?.('.cahier-open')) return;
    if (e.target.closest('.carnet-foot,.carnet-top,.carnet-side,.carnet-margin,.carnet-bar')) return;
    setTimeout(() => { const s = api.selection(); if (s) passer(s, trousse.stylo); });
  };
  document.addEventListener('pointerup', onUp);
  // Au doigt : glisser de côté surligne, glisser de haut en bas fait défiler (touch-action: pan-y).
  const doigtBas = e => {
    if (e.pointerType !== 'touch' || !e.isPrimary || !open || tab !== 'cours' || cache || !trousse.stylo || !e.target.closest('.cahier-block')) return;
    const p = carnetCaret(e.clientX, e.clientY);
    trace = p && { id: e.pointerId, a: p, b: p, x: e.clientX, bouge: false };
  };
  const doigtBouge = e => {
    if (trace?.id !== e.pointerId) return;
    trace.bouge ||= Math.abs(e.clientX - trace.x) > 8;
    const p = carnetCaret(e.clientX, e.clientY);
    if (!trace.bouge || p?.page !== trace.a.page) return;
    trace.b = p;
    const r = reader(), from = Math.min(trace.a.pos, p.pos), n = Math.abs(p.pos - trace.a.pos), range = n && r && carnetRange(r, p.page, from, n);
    if (range && window.Highlight) CSS.highlights.set('carnet-trace', new Highlight(range));
  };
  const doigtHaut = e => {
    if (trace?.id !== e.pointerId) return;
    const { a, b, bouge } = trace;
    trace = null;
    window.CSS?.highlights?.delete('carnet-trace');
    if (e.type === 'pointerup' && bouge && a.pos !== b.pos) passer({ page: a.page, offset: Math.min(a.pos, b.pos), length: Math.abs(a.pos - b.pos) }, trousse.stylo);
  };
  view.addEventListener('pointerdown', doigtBas);
  view.addEventListener('pointermove', doigtBouge);
  view.addEventListener('pointerup', doigtHaut);
  view.addEventListener('pointercancel', doigtHaut);

  // Le passage qu'on vient de surligner garde le menu sous la main (au doigt : un appui dessus l'ouvre).
  function montrerMenu(s) {
    const r = reader(), m = exact(s), range = m && !touch.matches && r && carnetRange(r, s.page, s.offset, s.length);
    if (range) showBar({ mark: m }, range.getBoundingClientRect());
  }

  // --- Barre d'outils de la sélection (ou d'une annotation existante) -----------------------------------------------
  function hideBar() {
    bar.hidden = true;
    barCtx = null;
    footerSelection = null;
    selectionTools.hidden = true;
    foot.classList.remove('carnet-foot-selecting');
  }
  function showFooter(sel) {
    bar.hidden = true;
    barCtx = null;
    footerSelection = sel;
    const mark = exact(sel);
    highlight.setAttribute('aria-pressed', !!mark?.surligne);
    underline.setAttribute('aria-pressed', !!mark?.souligne);
    bold.setAttribute('aria-pressed', !!mark?.gras);
    bold.hidden = !avecGras;
    annotate.ariaLabel = mark?.note ? 'Modifier la note' : 'Ajouter une note';
    foot.classList.add('carnet-foot-selecting');
    selectionTools.hidden = false;
  }
  function showBar(ctx, rect) {
    barCtx = ctx;
    const m = ctx.mark ?? (ctx.sel && exact(ctx.sel));
    const tool = (d, label, onClick, name) => { const b = labelBtn('carnet-tool', d, label, onClick); if (name) b.ariaLabel = name; return b; };
    const text = ctx.sel?.text ?? m?.quote ?? '';
    const copy = tool(ICONS.copier, 'Copier', async () => {
      try { await navigator.clipboard.writeText(text); tell('Copié'); } catch { tell('La copie est bloquée par le navigateur : utilise Ctrl + C.', true); }
      hideBar();
    });
    const gras = tool(ICONS.gras, 'Gras', () => style(ctx, 'gras'));
    gras.setAttribute('aria-pressed', !!m?.gras);
    gras.hidden = !avecGras;
    const ul = tool(ICONS.souligner, 'Souligner', () => style(ctx, 'souligne'));
    ul.setAttribute('aria-pressed', !!m?.souligne);
    const noteBtn = tool(ICONS.note, 'Note', () => { noteFromSel(ctx.sel, m); hideBar(); }, m?.note ? 'Modifier la note' : 'Ajouter une note');
    const dots = el('span', 'carnet-dots');
    dots.setAttribute('role', 'group');
    dots.ariaLabel = 'Couleur du surlignage';
    for (const [id, label] of CARNET.colors) {
      const d = button('carnet-dot', '', () => style(ctx, 'surligne', id));
      d.dataset.color = id;
      d.ariaLabel = `Surligner en ${label}`;
      d.setAttribute('aria-pressed', !!m?.surligne && m.color === id);
      dots.append(d);
    }
    const fin = ctx.sel ? tool(ICONS.expliquer, 'Expliquer', () => { hideBar(); api.explain(); }, 'Expliquer ce passage avec l’IA')
      : button('carnet-tool cahier-danger', 'Supprimer', async () => { await remove(m); hideBar(); });
    const items = [dots, gras, ul, noteBtn, copy, fin];
    bar.replaceChildren(...items);
    bar.hidden = false;
    place(rect);
  }
  // Au-dessus du passage à la souris ; dessous au doigt, où le navigateur affiche déjà ses poignées et son menu au-dessus.
  function place(rect, n = bar, haut = !touch.matches) {
    const w = n.offsetWidth, h = n.offsetHeight;
    const above = rect.top - h - 10, below = rect.bottom + 10;
    const y = (haut && above > 8) || below + h > innerHeight - 8 ? Math.max(8, above) : below;
    const x = Math.round(Math.max(8, Math.min(innerWidth - w - 8, rect.left + rect.width / 2 - w / 2)));
    n.style.left = `${x}px`;
    n.style.top = `${Math.round(y)}px`;
    // Le flou de la fenêtre (Glass) en fait le repère de « position: fixed » : on corrige l'écart mesuré.
    const got = n.getBoundingClientRect();
    n.style.left = `${x - (got.left - x)}px`;
    n.style.top = `${Math.round(y - (got.top - y))}px`;
  }
  const onSelection = () => {
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      if (!open || tab !== 'cours' || sheet) return;
      const s = api.selection();
      const sel = getSelection();
      if (s && sel?.rangeCount) {
        if (trousse.stylo && !touch.matches) return; // le feutre s'en charge au relâchement
        if (touch.matches) showFooter(s);
        else showBar({ sel: s }, sel.getRangeAt(0).getBoundingClientRect());
        return;
      }
      if (footerSelection) hideBar();
      if (barCtx?.sel && !bar.contains(document.activeElement)) hideBar();
    }, 160);
  };
  document.addEventListener('selectionchange', onSelection);
  // Un clic sur un passage déjà annoté ouvre ses réglages.
  const onClick = e => {
    if (!open || tab !== 'cours' || !e.target.closest?.('.cahier-block')) return;
    if (!getSelection()?.isCollapsed) return;
    const p = carnetCaret(e.clientX, e.clientY), r = reader();
    if (!p || !r) return hideBar();
    const hit = marks.filter(m => m.kind === 'passage' && !m.lost && m.page === p.page && p.pos >= posOf(m) && p.pos <= posOf(m) + m.length)
      .map(m => ({ m, range: carnetRange(r, m.page, posOf(m), m.length) }))
      .find(x => x.range && [...x.range.getClientRects()].some(b => e.clientX >= b.left - 2 && e.clientX <= b.right + 2 && e.clientY >= b.top - 2 && e.clientY <= b.bottom + 2));
    if (hit && cache && hit.m.surligne) { vus.has(hit.m.id) ? vus.delete(hit.m.id) : vus.add(hit.m.id); paint(); return; }
    if (hit && trousse.stylo === 'gomme' && hit.m.surligne) { passer({ page: hit.m.page, offset: posOf(hit.m), length: hit.m.length }, 'gomme'); return; }
    if (hit) showBar({ mark: hit.m }, hit.range.getBoundingClientRect()); else hideBar();
  };
  view.addEventListener('click', onClick);
  const onDown = e => {
    const t = e.target;
    if (!menu.hidden && !menu.contains(t) && !moreBtn.contains(t)) setMenu(false);
    if (barCtx?.mark && !bar.contains(e.target) && !e.target.closest?.('.cahier-block')) hideBar();
  };
  document.addEventListener('pointerdown', onDown);

  // --- Notes liées à un passage ------------------------------------------------------------------------------------
  function startNote(sel, mark) {
    if (!mark && sel && tooLong(sel)) return;
    // Un brouillon en cours n'est jamais jeté par l'ouverture d'un autre : on y revient d'abord.
    if (draft?.text.trim() && draft.text !== (draft.mark?.note ?? '') && (draft.mark ?? null) !== (mark ?? null)) {
      tell('Enregistre ou annule d’abord la note en cours.', true);
    } else draft = { mark: mark ?? null, sel: mark ? null : sel, text: mark?.note ?? '' };
    marginOn = true;
    layout();
    drawMargin();
    margin.querySelector('.carnet-draft textarea')?.focus();
  }
  // « Note » sur un passage neuf : le passage entre tout de suite dans « Mes notes », le commentaire est facultatif.
  async function noteFromSel(sel, m) {
    m ??= exact(sel);
    if (m) return startNote(null, m);
    if (tooLong(sel)) return;
    if (draft?.text.trim() && draft.text !== (draft.mark?.note ?? '')) { tell('Enregistre ou annule d’abord la note en cours.', true); return; }
    const made = await insert(fromSel(sel));
    if (made) { getSelection()?.removeAllRanges(); startNote(null, made); }
  }
  // « Ajouter une note » sans passage choisi : la note du chapitre.
  function startChapNote() {
    const c = api.course(), ch = c?.chapters[api.chapter()];
    if (!ch) return;
    if (draft?.text.trim() && !draft.chapitre && draft.text !== (draft.mark?.note ?? '')) { tell('Enregistre ou annule d’abord la note en cours.', true); return; }
    draft = { chapitre: true, course: c.id, chapter: ch.id, text: (chapNotesFor === c.id && chapNotes.get(ch.id)) || '' };
    marginOn = true;
    layout();
    drawMargin();
    margin.querySelector('.carnet-draft textarea')?.focus();
  }
  async function saveChapNote(d, text) {
    if (!api.user?.id) { tell(FAIL, true); return false; }
    const key = { user_id: api.user.id, course_id: d.course, chapter_id: d.chapter };
    tell('Enregistrement…');
    const { error } = text
      ? await sb.from('study_notes').upsert({ ...key, body: text, updated_at: new Date().toISOString() })
      : await sb.from('study_notes').delete().match(key);
    if (gone) return false;
    if (error) { tell(FAIL, true); return false; }
    if (chapNotesFor === d.course) text ? chapNotes.set(d.chapter, text) : chapNotes.delete(d.chapter);
    tell('Enregistré');
    return true;
  }
  async function saveDraft() {
    const d = draft, text = d.text.trim().slice(0, CARNET.note);
    if (d.chapitre) {
      if (await saveChapNote(d, text) && draft === d) { draft = null; drawMargin(); }
      return;
    }
    if (!text && !d.mark) { tell('Écris ta note avant de l’enregistrer.', true); return; }
    let ok;
    // Note vidée : le passage reste dans « Mes notes » ; on le retire avec « Supprimer ».
    if (d.mark) ok = (d.mark.note ?? '') === text || await patch(d.mark, { note: text || null });
    else ok = !!await insert({ ...fromSel(d.sel), note: text });
    // En cas de panne, le brouillon reste tel quel dans la marge.
    if (ok && draft === d) { draft = null; getSelection()?.removeAllRanges(); drawMargin(); }
  }
  function goTo(m) {
    const r = reader();
    if (r && tab === 'cours' && !back) { const t = carnetTop(r); if (t && (api.chapter() !== chapterOf(m))) back = t; }
    else if (tab !== 'cours' && keepTop && !back && api.chapter() !== chapterOf(m)) back = keepTop;
    if (tab !== 'cours') { tab = 'cours'; keepTop = null; }
    marginOn = false;
    api.reveal({ page: m.page, offset: posOf(m), length: m.length });
  }

  function markItem(m, withChapter) {
    const li = el('li', 'carnet-mark');
    li.dataset.color = m.surligne ? m.color : '';
    if (m.kind === 'signet') {
      const c = api.course();
      const go = button('carnet-go', '', () => goTo(m));
      go.append(el('strong', '', c?.chapters[chapterOf(m)]?.title ?? 'Chapitre'), el('span', '', m.lost ? 'Endroit introuvable dans le cours actuel' : `${m.quote}…`));
      go.disabled = m.lost;
      go.ariaLabel = `Aller au signet : ${c?.chapters[chapterOf(m)]?.title ?? ''}, ${m.quote}`;
      const x = button('link', 'Retirer', () => remove(m));
      x.ariaLabel = `Retirer le signet ${m.quote}`;
      li.append(go, x);
      return li;
    }
    const h = el('p', 'carnet-mark-h');
    h.innerHTML = icon(ICONS.signet);
    h.append(el('strong', '', withChapter ? api.course()?.chapters[chapterOf(m)]?.title ?? '' : headingOf(m)));
    li.append(h);
    const q = el('blockquote', 'carnet-quote', `« ${m.quote} »`);
    if (m.souligne) q.classList.add('souligne');
    li.append(q);
    if (m.note) li.append(el('p', 'carnet-notetext', m.note));
    if (m.lost) li.append(el('p', 'carnet-lost', 'Passage introuvable dans le cours actuel : l’annotation est gardée, mais plus affichée dans le texte.'));
    const row = el('div', 'carnet-markacts');
    if (!m.lost) {
      const see = button('link', 'Voir le passage', () => goTo(m));
      see.ariaLabel = `Voir le passage : ${m.quote.slice(0, 60)}`;
      row.append(see);
    }
    const edit = button('link', m.note ? 'Modifier la note' : 'Ajouter une note', () => { if (tab !== 'cours') goTo(m); startNote(null, m); });
    const del = button('link', 'Supprimer', () => remove(m));
    del.ariaLabel = `Supprimer l'annotation : ${m.quote.slice(0, 60)}`;
    row.append(edit, del);
    li.append(row);
    return li;
  }

  // Le sous-titre du cours sous lequel tombe un passage (sinon le titre du chapitre) : le nom de la note dans la marge.
  function headingOf(m) {
    const r = reader();
    let h = null;
    for (const b of r ? r.querySelectorAll('.cahier-block') : []) {
      const page = +b.dataset.page, start = +b.dataset.start;
      if (page > m.page || (page === m.page && start > posOf(m))) break;
      if (b.classList.contains('cahier-sous-titre')) h = b.textContent.trim();
    }
    return h ?? api.course()?.chapters[chapterOf(m)]?.title ?? 'Passage';
  }
  function chapItem(text) {
    const li = el('li', 'carnet-mark carnet-chapnote');
    const h = el('p', 'carnet-mark-h');
    h.innerHTML = icon(ICONS.signet);
    h.append(el('strong', '', 'Note du chapitre'));
    const row = el('div', 'carnet-markacts');
    row.append(button('link', 'Modifier', () => startChapNote()));
    li.append(h, el('p', 'carnet-notetext', text), row);
    return li;
  }
  function drawMargin() {
    const c = api.course();
    const hadKey = margin.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const items = [];
    const head = el('div', 'carnet-mhead');
    const titles = el('div', '');
    titles.append(el('h2', 'carnet-mtitle', 'Mes notes'), el('p', 'carnet-msub', 'Liées à ce chapitre'));
    const hide = iconBtn('carnet-mclose', ICONS.fermer, 'Masquer mes notes', () => { marginOn = false; layout(); ongletNotes.focus(); });
    head.append(titles, hide);
    items.push(head);
    if (draft) {
      const f = el('form', 'carnet-draft');
      const area = Object.assign(el('textarea', ''), { maxLength: CARNET.note, value: draft.text, placeholder: draft.chapitre ? 'Ta note sur ce chapitre' : 'Ta note sur ce passage', ariaLabel: draft.chapitre ? 'Note sur ce chapitre' : 'Note sur le passage cité' });
      area.dataset.key = 'brouillon';
      area.oninput = () => { draft.text = area.value; };
      const save = Object.assign(el('button', 'primary', 'Enregistrer la note'), { type: 'submit' });
      const cancel = button('ghost', 'Annuler', () => { draft = null; drawMargin(); });
      const row = el('div', 'carnet-draftacts');
      row.append(save, cancel);
      if (!draft.chapitre) f.append(el('blockquote', 'carnet-quote', `« ${draft.mark?.quote ?? draft.sel.text} »`));
      f.append(area, row);
      f.onsubmit = e => { e.preventDefault(); saveDraft(); };
      items.push(f);
    }
    const ch = c?.chapters[api.chapter()];
    const chapText = ch && chapNotesFor === c.id ? chapNotes.get(ch.id) : null;
    if (marksState === 'loading') items.push(el('p', 'carnet-hint system-message', 'Chargement de tes notes…'));
    else if (marksState === 'error') {
      items.push(el('p', 'carnet-hint bad system-message', 'Tes notes n’ont pas pu se charger. Le cours reste lisible.'), button('ghost system-message', 'Réessayer', () => c && loadMarks(c)));
    } else {
      const mine = marks.filter(m => m.kind === 'passage' && here(m));
      const ul = el('ul', 'carnet-marks');
      if (chapText && !draft?.chapitre) ul.append(chapItem(chapText));
      ul.append(...mine.map(m => markItem(m)));
      if (ul.children.length) items.push(ul);
      else if (!draft) items.push(el('p', 'carnet-hint', 'Rien ici pour l’instant. Sélectionne un passage, puis « Note ».'));
      const signets = marks.filter(m => m.kind === 'signet');
      if (signets.length) {
        items.push(el('h3', 'carnet-mh3', 'Signets'));
        const sl = el('ul', 'carnet-marks carnet-signets');
        sl.append(...signets.map(m => markItem(m)));
        items.push(sl);
      }
      if (marks.some(m => m.kind === 'passage')) items.push(button('link carnet-toutes', 'Toutes les notes du cours', () => setTab('notes')));
    }
    const foot = el('div', 'carnet-mfoot');
    const add = labelBtn('carnet-add', ICONS.ajouter, 'Ajouter une note', () => { const s = api.selection(); if (s) noteFromSel(s); else startChapNote(); });
    add.hidden = !!draft || marksState !== 'ready';
    foot.append(add);
    items.push(foot);
    margin.replaceChildren(...items);
    if (hadKey) margin.querySelector(`[data-key="${hadKey}"]`)?.focus();
  }

  // --- Signets : des endroits gardés exprès, à distinguer de la reprise automatique de la lecture ---------------------
  function signetHere() {
    const r = reader();
    if (!r || tab !== 'cours') return null;
    let visible;
    return marks.find(m => {
      if (m.kind !== 'signet' || m.lost || !here(m)) return false;
      const range = carnetRange(r, m.page, posOf(m), 1);
      if (!range) return false;
      const b = range.getBoundingClientRect();
      visible ??= r.getBoundingClientRect();
      return b.bottom > visible.top && b.top < visible.bottom;
    }) ?? null;
  }
  async function toggleSignet() {
    const on = signetHere(), r = reader();
    if (on) return remove(on);
    const t = r && carnetTop(r), c = api.course();
    if (!t || !c) return;
    const text = await api.loadText(c).catch(() => null);
    if (!text) return tell(FAIL, true);
    const quote = text.pages[t.page].slice(t.pos, t.pos + CARNET.signet).replace(/\s+$/, '');
    if (await insert({ kind: 'signet', page: t.page, pos: t.pos, length: 0, quote })) tell('Signet ajouté');
  }

  // --- « Mes notes » : toutes les notes du cours, avec de quoi revenir à leur passage -------------------------
  async function drawNotes() {
    const c = api.course();
    if (!c) return;
    const noted = marks.filter(m => m.kind === 'passage' && m.note), plain = marks.filter(m => m.kind === 'passage' && !m.note);
    const items = [el('h2', 'carnet-h', 'Notes')];
    if (marksState === 'loading') items.push(el('p', 'carnet-hint system-message', 'Chargement de tes notes…'));
    else if (marksState === 'error') items.push(el('p', 'carnet-hint bad system-message', 'Tes notes n’ont pas pu se charger.'), button('ghost system-message', 'Réessayer', () => loadMarks(c)));
    else {
      if (noted.length) { const ul = el('ul', 'carnet-marks'); ul.append(...noted.map(m => markItem(m, true))); items.push(ul); }
      else items.push(el('p', 'carnet-hint', 'Aucune note pour ce cours. Sélectionne un passage du texte, puis « Note ».'));
      if (plain.length) {
        items.push(el('h3', 'carnet-h3', 'Passages marqués'));
        const ul = el('ul', 'carnet-marks');
        ul.append(...plain.map(m => markItem(m, true)));
        items.push(ul);
      }
    }
    if (marksState === 'ready') items.splice(1, 0, button('pap-btn carnet-note-plus', 'Écrire une note', () => { setTab('cours'); startChapNote(); }));
    const chapNotes = el('div', 'carnet-chapnotes');
    items.push(chapNotes);
    pane.replaceChildren(...items);
    const { data } = await sb.from('study_notes').select('chapter_id,body').eq('course_id', c.id);
    if (gone || tab !== 'notes' || api.course() !== c || !listOf(data).length) return;
    chapNotes.append(el('h3', 'carnet-h3', 'Notes de chapitre'), ...listOf(data).map(n => {
      const d = el('div', 'carnet-mark'), i = c.chapters.findIndex(ch => ch.id === n.chapter_id);
      d.append(el('p', 'carnet-where', c.chapters[i]?.title ?? 'Chapitre retiré'), el('p', 'carnet-notetext', n.body));
      if (i >= 0) d.append(button('link', 'Ouvrir le chapitre', () => { keepTop = null; api.openChapter(i); setTab('cours'); }));
      return d;
    }));
  }

  function chargerCartes() { return cartesLoad(sb); }
  // --- « Réviser » : les paquets réellement liés à ce cours, révisés avec l'outil existant -------------------
  async function loadRev() {
    const c = api.course();
    if (!c) return;
    rev = { course: c.id, state: 'loading', decks: [] };
    drawRev();
    try {
      const [cards, links] = await Promise.all([cartesLoad(sb), sb.from('study_links').select('chapter_id,deck').eq('course_id', c.id)]);
      if (gone || api.course() !== c) return;
      const map = new Map();
      const deck = n => map.get(n) ?? map.set(n, { name: n, born: 0, chapters: [] }).get(n);
      for (const x of cards) if (x.course_id === c.id) deck(x.deck).born++;
      for (const l of listOf(links.data)) { const ch = c.chapters.find(k => k.id === l.chapter_id); if (ch) deck(l.deck).chapters.push(ch.title); }
      rev = { course: c.id, state: 'ready', decks: [...map.values()].map(d => {
        const mine = cards.filter(x => x.deck === d.name), q = revisionsQueue(mine);
        return { ...d, total: mine.length, due: q.due, fresh: q.fresh };
      }).filter(d => d.total).sort((a, b) => b.due - a.due || a.name.localeCompare(b.name, 'fr')) };
    } catch { if (gone) return; if (api.course() !== c) return; rev = { course: c.id, state: 'error', decks: [] }; }
    drawRev();
  }
  function drawRev() {
    const c = api.course(), n = rev.decks.reduce((s, d) => s + d.due + d.fresh, 0);
    reviseBtn.hidden = tab !== 'cours' || !rev.decks.length;
    reviseBtn.replaceChildren('Réviser', ...(n ? [el('span', 'carnet-reviser-n', ` ${plural(n, 'carte')}`)] : []));
    if (tab !== 'revisions' || !c) return;
    const items = [el('h2', 'carnet-h', 'Révisions'), el('p', 'carnet-sub', `${c.subject} — ${c.title}`)];
    if (rev.state === 'loading') items.push(el('p', 'carnet-hint system-message', 'Chargement de tes cartes…'));
    else if (rev.state === 'error') items.push(el('p', 'carnet-hint bad system-message', 'Tes cartes n’ont pas pu se charger.'), button('ghost system-message', 'Réessayer', loadRev));
    else if (!rev.decks.length) items.push(el('p', 'carnet-hint', 'Ce cours n’a pas encore de cartes. Ouvre Flashcards et choisis-le.'));
    else {
      const ul = el('ul', 'carnet-decks');
      for (const d of rev.decks) {
        const li = el('li', 'carnet-deck'), info = el('div', 'carnet-deckinfo');
        const from = [d.born ? `${plural(d.born, 'carte')} créée${d.born > 1 ? 's' : ''} depuis ce cours` : '', d.chapters.length ? `associé à ${d.chapters.map(t => `« ${t} »`).join(', ')}` : ''].filter(Boolean).join(' · ');
        info.append(el('strong', '', d.name), el('span', '', `${plural(d.total, 'carte')} · ${d.due ? `${d.due} à revoir` : 'rien à revoir aujourd’hui'}${d.fresh ? ` · ${plural(d.fresh, 'nouvelle')}` : ''}`), el('small', '', from));
        const go = button(d.due || d.fresh ? 'primary' : 'ghost', d.due || d.fresh ? 'Réviser' : 'S’entraîner', e => openReview(d.name, !(d.due || d.fresh), e.currentTarget));
        go.ariaLabel = `${d.due || d.fresh ? 'Réviser' : 'S’entraîner sur'} le paquet ${d.name}`;
        li.append(info, go);
        ul.append(li);
      }
      items.push(ul);
    }
    pane.replaceChildren(...items);
  }
  // La révision s'ouvre par-dessus le carnet et se referme sur lui : même cours, même chapitre, même endroit.
  function openReview(deck, libre, from) {
    const s = el('section', 'carnet-sheet');
    s.setAttribute('role', 'dialog');
    s.setAttribute('aria-modal', 'true');
    s.ariaLabel = `${libre ? 'S’entraîner' : 'Réviser'} · ${deck}`;
    for (const n of [top, side, view, pane, margin, foot]) n.inert = true;
    layer.append(s);
    sheet = { node: s, from, cleanup: null };
    try { sheet.cleanup = cartesWidget({ body: s, meta: el('p'), sb, data: { deck, libre }, save() {}, quitter: () => closeSheet() }) ?? null; }
    catch (e) { console.error(e); s.replaceChildren(el('p', 'msg', 'La révision n’a pas pu s’ouvrir.'), button('pap-btn', 'Retour au cours', () => closeSheet())); }
    s.tabIndex = -1;
    s.focus({ preventScroll: true });
  }
  function closeSheet(refocus = true) {
    if (!sheet) return;
    const s = sheet;
    sheet = null;
    try { s.cleanup?.(); } catch (e) { console.error(e); }
    s.node.remove();
    for (const n of [top, side, view, pane, margin, foot]) n.inert = false;
    loadRev();
    if (refocus) (s.from?.isConnected ? s.from : backBtn).focus();
  }
  // « Revoir dans le cours » depuis une carte : la révision se ferme, le Cahier montre le passage.
  const onRevoir = () => { if (open && sheet) { closeSheet(false); setTab('cours'); } };
  document.addEventListener('renzvi:revoir', onRevoir);

  // --- Synchronisation avec le Cahier --------------------------------------------------------------------------------
  function sync() {
    if (!open) return;
    const c = api.course();
    if (!c && tab !== 'etagere') { setTab('etagere'); return; }
    const etagere = tab === 'etagere';
    box.dataset.vue = tab;
    name.textContent = etagere ? 'Cours' : tab === 'revisions' ? `Réviser · ${c.title}` : c.title;
    backBtn.hidden = etagere;
    backBtn.ariaLabel = tab === 'revisions' ? 'Retour au texte' : 'Retour à tes cours';
    onglets.hidden = tab !== 'cours' && tab !== 'notes';
    ongletCours.setAttribute('aria-pressed', tab === 'cours');
    ongletNotes.setAttribute('aria-pressed', tab === 'notes');
    moreBtn.hidden = etagere;
    rayon.node.hidden = !etagere;
    foot.hidden = view.hidden = tab !== 'cours';
    side.hidden = onglets.hidden;
    pane.hidden = tab !== 'notes' && tab !== 'revisions';
    layout();
    if (etagere) { reviseBtn.hidden = true; return; }
    resume.hidden = !back;
    if (back) resume.textContent = 'Reprendre où tu en étais';
    drawChapters();
    if (marksFor !== c.id) charge = loadMarks(c);
    if (rev?.course !== c.id) loadRev(); else drawRev();
    if (tab === 'notes') drawNotes();
  }
  function drawChapters() {
    const c = api.course(), notes = marks.filter(m => m.kind === 'passage' && m.note).length + (chapNotesFor === c?.id ? chapNotes.size : 0);
    ongletNotes.textContent = notes ? `Notes (${notes})` : 'Notes';
    const had = chapters.contains(document.activeElement) ? document.activeElement.dataset.i : null, haut = chapters.scrollTop;
    const lignes = (c?.text_chars && c.chapters.length > 1 ? c.chapters : []).map((ch, i) => {
      const li = el('li'), n = marks.filter(m => m.kind === 'passage' && chapterOf(m) === i).length;
      const b = button('carnet-chapter', ch.title, () => { if (i === api.chapter() && tab === 'cours') return; back = null; if (i !== api.chapter()) { keepTop = null; api.openChapter(i); } setTab('cours'); });
      if (n) b.ariaLabel = `${ch.title}, ${plural(n, 'annotation')}`;
      b.dataset.i = i;
      if (i === api.chapter()) b.setAttribute('aria-current', 'true');
      li.append(b);
      return li;
    });
    // Tes cours, comme des intercalaires ; les chapitres du cours ouvert sont juste dessous.
    chapters.replaceChildren(...api.courses().flatMap(x => {
      const li = el('li', 'carnet-cours-li'), b = button('carnet-cours', x.title, () => { if (x.id === c?.id) return; back = keepTop = null; api.openCourse(x.id); });
      if (x.id === c?.id) b.setAttribute('aria-current', 'true');
      li.append(b);
      return x.id === c?.id ? [li, ...lignes] : [li];
    }));
    chapters.scrollTop = haut;
    if (had != null) chapters.querySelector(`[data-i="${had}"]`)?.focus({ preventScroll: true });
    // Le chapitre ouvert reste visible dans la liste, sans faire bouger la page.
    const li = (chapters.querySelector('.carnet-chapter[aria-current]') ?? chapters.querySelector('[aria-current]'))?.parentElement;
    if (li?.offsetParent) {
      const a = li.getBoundingClientRect(), z = chapters.getBoundingClientRect();
      if (a.top < z.top || a.bottom > z.bottom) chapters.scrollTop += a.top - z.top - 60;
      if (a.left < z.left || a.right > z.right) chapters.scrollLeft += a.left - z.left - 20;
    }
  }

  const onScroll = () => { if (barCtx) hideBar(); };
  const onResize = () => { if (open && (barCtx)) hideBar(); };
  addEventListener('resize', onResize);

  return {
    isOpen: () => open,
    rechargerNotes() { const c = api.course(); if (open && c) return loadMarks(c, true); },
    vue: id => setTab(id),
    // Le Cahier vient de redessiner son lecteur.
    drawn(r) {
      if (!open) return;
      r.addEventListener('scroll', onScroll, { passive: true });
      if (document.activeElement !== find) find.value = '';
      const c = api.course(), suite = c?.text_chars && c.chapters[api.chapter() + 1];
      if (suite) r.append(button('pap-btn carnet-suite', `Chapitre suivant : ${suite.title}`, () => { back = null; api.openChapter(api.chapter() + 1); }));
      paint();
      drawMargin();
    },
    sync,
    open(on, vue = 'cours') {
      const r = reader(), keep = r && carnetTop(r), atTop = r && r.scrollTop < 4;
      open = on;
      box.classList.toggle('pap', on);
      for (const n of parts) n.hidden = !on;
      bar.hidden = true;
      if (on) {
        look = readLook();
        applyLook(false);
        marksFor = rev = null;
        tab = vue; marginOn = false;
      }
      else { closeSheet(false); setMenu(false); setFind(false); hideBar(); view.hidden = false; back = null; delete box.dataset.vue; }
      layout();
      if (on) { sync(); if (tab === 'etagere') rayon.dessiner(); }
      paint();
      // La mise en page a changé : on retrouve le même endroit du texte, pas le même nombre de pixels.
      const r2 = reader();
      if (r2 && atTop) r2.scrollTop = 0;
      else if (r2 && keep) carnetScroll(r2, keep.page, keep.pos);
      if (on) closeBtn.focus({ preventScroll: true });
    },
    // Échap : ferme d'abord ce qui est ouvert par-dessus (menu, barre, révision, panneaux flottants).
    escape() {
      if (!menu.hidden) { setMenu(false); moreBtn.focus(); return true; }
      if (sheet) { closeSheet(); return true; }
      if (footerSelection) { getSelection()?.removeAllRanges(); hideBar(); return true; }
      if (!bar.hidden) { hideBar(); return true; }
      if (marginOn) { marginOn = false; layout(); ongletNotes.focus(); return true; }
      if (findOn) { setFind(false); moreBtn.focus(); return true; }
      if (tab !== 'etagere') { setTab(tab === 'cours' ? 'etagere' : 'cours'); return true; }
      return false;
    },
    destroy() {
      gone = true;
      clearTimeout(selTimer);
      clearTimeout(statusTimer);
      if (window.CSS?.highlights) for (const n of HL) CSS.highlights.delete(n);
      document.removeEventListener('selectionchange', onSelection);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('renzvi:revoir', onRevoir);
      removeEventListener('resize', onResize);
      document.removeEventListener('pointerup', onUp);
      view.removeEventListener('click', onClick);
    },
  };
};
