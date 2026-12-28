// Carnet : la vue agrandie de Cours (cahier.js), refaite le 27 déc. 2026 d'après la maquette « Version A » validée par Damien.
// L'étagère (etagere.js, un cahier par matière), puis la matière (ses chapitres et leurs pages), puis la page en plein écran :
// quatre onglets Cours, Fiche, Cartes, Notes (fiche.js), le nom de la page qui ouvre la liste des pages, et une barre noire sur
// la sélection. Ajouter une page : ajout.js. Dans la base, une ligne de study_courses est un chapitre, « subject » est sa
// matière et « chapters » la liste de ses pages.
// Annotations (table study_annotations) : surligner, souligner, noter un passage. Elles ne modifient jamais le fichier
// importé : elles visent le texte extrait par page + position + longueur et gardent le texte cité. Si ce texte ne se
// retrouve plus là (ni une seule fois ailleurs dans la page), l'annotation est dite « introuvable », jamais déplacée au hasard.
// Elles sont peintes avec l'API CSS Highlight : le texte du cours reste un seul nœud, la sélection et la copie du
// navigateur ne changent pas. Sans cette API (vieux navigateurs), les annotations restent listées dans la marge.
// Utilise el, button, plural, listOf (dashboard.html), cahierChapterAt, cahierFold (cahier.js), cartesLoad (cartes.js),
// papTrait (papeterie.js), cahierEtagere, cahierMatiere (etagere.js), cahierFiche, cahierPageCartes (fiche.js), cahierAjout (ajout.js).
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
  let draft = null, barCtx = null, keepTop = null, selTimer = 0, gone = false;
  let chapNotes = new Map(), chapNotesFor = null; // notes de chapitre (study_notes)
  const touch = matchMedia('(pointer:coarse)');
  let livre = null; // la matière ouverte (cahierLivre)

  // --- Cadre -----------------------------------------------------------------------------------------------------
  // En haut : retour, nom de la page, onglets, « ··· », fermer. Au milieu : la page. En bas : l'action de l'onglet.
  // Le reste (recherche, signet, texte, gestion du chapitre) est dans le menu « ··· ».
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
    bas: '<path d="M4 6l4 4 4-4"/>',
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
  const backBtn = papIcone('carnet-back', 'retour', 'Retour à tes cours', () => retour());
  const name = el('h3', 'carnet-name', 'Cours');
  const pageNom = Object.assign(el('span'), { translate: false }), pageBtn = button('carnet-page-btn', '', () => setPages(pages.hidden));
  pageBtn.append(pageNom);
  pageBtn.insertAdjacentHTML('beforeend', icon(ICONS.bas));
  pageBtn.setAttribute('aria-expanded', 'false');
  const status = el('span', 'carnet-status');
  status.setAttribute('role', 'status');
  const moreBtn = papIcone('carnet-more-btn', 'plus', 'Plus d’actions', () => setMenu(menu.hidden));
  moreBtn.setAttribute('aria-expanded', 'false');
  const closeBtn = papIcone('carnet-close', 'fermer', 'Fermer', () => { if (tab !== 'ajout' || ajout.peutQuitter()) api.close(); });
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
  const PAPIERS = [['blanc', 'Du thème', '#ffffff'], ['creme', 'Crème', '#fbf8f1'], ['gris', 'Gris', '#f1f2f4'], ['rose', 'Rose', '#fbf3f0'], ['vert', 'Vert d’eau', '#f0f6ef'], ['bleu', 'Bleu ciel', '#eff4fa'], ['nuit', 'Nuit', '#1b1c1f']];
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
  const menu = el('div', 'carnet-menu');
  menu.hidden = true;
  menu.setAttribute('role', 'group');
  menu.ariaLabel = 'Plus d’actions';
  function setMenu(on) {
    if (on) setPages(false);
    menu.hidden = !on;
    moreBtn.setAttribute('aria-expanded', on);
    if (on) { drawMenu(); menu.querySelector('button')?.focus(); }
  }
  // Les actions de gestion sont celles du widget compact : mêmes boutons, mêmes confirmations.
  function drawMenu() {
    const item = (text, fn, cls = '') => button(`carnet-menu-btn ${cls}`.trim(), text, fn);
    const lu = tab === 'cours' && !!api.course()?.text_chars;
    const items = [];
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
  acts.append(status, moreBtn, closeBtn, menu);

  // La liste des pages du chapitre, sous le nom de la page.
  const pages = el('div', 'carnet-pages');
  pages.hidden = true;
  pages.setAttribute('role', 'group');
  pages.ariaLabel = 'Pages du chapitre';
  function setPages(on) {
    pages.hidden = !on;
    pageBtn.setAttribute('aria-expanded', on);
    if (!on) return;
    setMenu(false);
    const c = api.course();
    const plus = labelBtn('carnet-page', ICONS.ajouter, 'Ajouter une page', () => { setPages(false); ajouter({ course: c }); });
    pages.replaceChildren(...c.chapters.map((ch, i) => {
      const b = button('carnet-page', '', () => { setPages(false); if (i !== api.chapter()) allerPage(i); });
      b.append(Object.assign(el('span', '', ch.title), { translate: false }));
      if (i === api.chapter()) b.setAttribute('aria-current', 'true');
      return b;
    }), plus);
    (pages.querySelector('[aria-current]') ?? plus).focus();
  }

  const onglets = el('div', 'carnet-onglets');
  onglets.setAttribute('role', 'group');
  onglets.ariaLabel = 'Afficher';
  const ONGLETS = [['cours', 'Cours'], ['fiche', 'Fiche'], ['cartes', 'Cartes'], ['notes', 'Notes']];
  const PAGE = new Set(ONGLETS.map(([k]) => k));
  onglets.append(...ONGLETS.map(([k, t]) => Object.assign(button('carnet-onglet', t, () => setTab(k)), { value: k })));
  top.append(backBtn, name, pageBtn, pages, find, onglets, acts);

  const margin = el('form', 'carnet-note'); // la note en cours d'écriture
  const pane = el('div', 'carnet-pane'), pied = el('div', 'carnet-pied');

  // L'étagère (tes cahiers) et la matière ouverte.
  const rayon = cahierEtagere({ ...api, cartes: () => cartesLoad(sb), importer: choix => ajouter({ choix }),
    ouvrirLivre: cle => { livre = cle; setTab('matiere'); backBtn.focus({ preventScroll: true }); },
    ouvrir: (id, page) => { ouvrirPage(id, page); backBtn.focus({ preventScroll: true }); } });
  const matiere = cahierMatiere({ ...api, pane, ouvrir: ouvrirPage, ajouter,
    ranger: c => { ouvrirPage(c.id); api.modifier('matiere'); } });
  function ouvrirPage(id, page) {
    if (id !== api.course()?.id) api.openCourse(id);
    if (page != null && page !== api.chapter()) api.openChapter(page);
    keepTop = null;
    setTab('cours');
  }
  function allerPage(i) { keepTop = null; api.openChapter(i); dessinerOnglet(); }

  // La page ouverte, telle que la fiche et les cartes en ont besoin.
  async function passage() {
    const c = api.course(), i = api.chapter(), ch = c?.chapters[i];
    if (!ch) return null;
    const { pages: textes } = await api.loadText(c);
    // Le chargement remet les pages en ordre : on relit celle qui est ouverte.
    const la = c.chapters.findIndex(x => x.id === ch.id), k = la < 0 ? i : la;
    return { c, i: k, ch: c.chapters[k], ...iaChapitre(textes, cahierSlices(textes, c.chapters[k], c.chapters[k + 1])), textes,
      ici: onglet => !gone && open && api.course() === c && api.chapter() === k && (!onglet || onglet === tab) };
  }
  const vues = { sb, pane, pied, tell, passage, figure: api.figure, surligner: surlignerFiche, aller: id => id === tab ? dessinerOnglet() : setTab(id) };
  const fiche = cahierFiche(vues), cartes = cahierPageCartes(vues);
  const ajout = cahierAjout({ pane, pied, api, sb, quitter: () => setTab(ajoutDepuis) });
  let ajoutDepuis = 'etagere';
  function ajouter(quoi) {
    if (tab !== 'ajout') ajoutDepuis = tab;
    setTab('ajout');
    ajout.ouvrir(quoi);
  }

  const bar = el('div', 'carnet-bar');
  bar.setAttribute('role', 'toolbar');
  bar.ariaLabel = 'Annoter le passage';
  bar.hidden = true;
  // Un appui sur la barre ne doit pas effacer la sélection du texte ; au doigt, les poignées ont pu bouger depuis.
  bar.addEventListener('pointerdown', e => {
    if (!e.target.closest('button')) return;
    if (barCtx?.sel) barCtx.sel = api.selection() ?? barCtx.sel;
    e.preventDefault();
  });
  const parts = [top, rayon.node, pane, pied, margin, bar];
  for (const n of parts) n.hidden = true;
  view.before(top);
  view.after(rayon.node, pane, pied, margin, bar);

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

  // Retour : la page mène à sa matière, la matière à l'étagère.
  function retour() {
    if (tab === 'ajout') return ajout.retour();
    if (PAGE.has(tab)) { livre = cahierLivre(api.course()); return setTab('matiere'); }
    setTab('etagere');
  }
  function setTab(id) {
    if (id === tab) return;
    if (tab === 'ajout') ajout.vider();
    const r = reader();
    if (tab === 'cours' && r) keepTop = carnetTop(r);
    tab = id;
    if (id !== 'cours') { draft = null; setFind(false); }
    setMenu(false);
    setPages(false);
    hideBar();
    sync();
    dessinerOnglet();
  }
  // Le contenu de l'onglet ouvert (l'ajout de page se dessine lui-même).
  function dessinerOnglet() {
    cartes.arreter();
    if (tab !== 'ajout') { pane.replaceChildren(); pied.replaceChildren(); pane.scrollTop = 0; }
    if (tab === 'etagere') return rayon.dessiner();
    if (tab === 'matiere') return matiere.dessiner(livre);
    if (tab === 'cours') { const r = reader(); if (r && keepTop) carnetScroll(r, keepTop.page, keepTop.pos); paint(); fiche.sousLeCours(); }
    if (tab === 'fiche') fiche.dessiner();
    if (tab === 'cartes') cartes.dessiner();
    if (tab === 'notes') drawNotes();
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
    if (tab === 'notes') drawNotes();
  }

  const HL = ['carnet-souligne', 'carnet-gras', 'carnet-note', ...Object.keys(PAP_COULEURS).map(c => `carnet-${c}`)];
  function paint() {
    if (!window.CSS?.highlights || !window.Highlight) return;
    for (const n of HL) CSS.highlights.delete(n);
    const r = reader();
    if (!open || tab !== 'cours' || !r) return;
    const groups = {}, fluo = {};
    const pose = (nom, page, pos, length) => { const range = carnetRange(r, page, pos, length); if (range) (groups[nom] ??= []).push(range); };
    for (const m of marks) {
      if (m.kind !== 'passage' || m.lost || !here(m)) continue;
      if (m.surligne) (fluo[m.page] ??= []).push(m);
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
      if (!made) return;
      getSelection()?.removeAllRanges();
      hideBar();
      // Une couleur passée sur un passage déjà surligné prend sa place ; un mot en gras, souligné ou noté reste.
      const fin = posOf(made) + made.length;
      if (field === 'surligne') for (const x of marks.filter(x => x !== made && x.id !== made.id && x.kind === 'passage' && !x.lost && x.page === made.page && x.surligne && !x.gras && !x.souligne && !x.note && posOf(x) >= posOf(made) && posOf(x) + x.length <= fin)) await remove(x, true);
      return;
    }
    const next = field !== 'surligne' ? { [field]: !m[field] } : m.surligne && (!color || m.color === color) ? { surligne: false } : { surligne: true, color: color ?? lastColor };
    const after = { ...m, ...next };
    if (!after.surligne && !after.souligne && !after.gras && !after.note) await remove(m); else await patch(m, next);
    getSelection()?.removeAllRanges();
    hideBar();
  }

  // Les passages importants trouvés par l'IA, posés l'un après l'autre sous les yeux, comme au feutre. Ce que la personne a
  // déjà surligné ou noté reste tel quel.
  async function surlignerFiche(p, passages) {
    await charge;
    if (marksState !== 'ready' || !p.ici()) return;
    const neufs = passages.flatMap(({ debut, longueur, couleur }) => {
      const ou = p.position(debut), quote = ou && p.textes[ou.page].slice(ou.offset, ou.offset + longueur);
      if (!quote || quote !== p.texte.slice(debut, debut + longueur)) return [];
      if (marks.some(m => m.kind === 'passage' && !m.lost && m.page === ou.page && posOf(m) < ou.offset + longueur && posOf(m) + m.length > ou.offset)) return [];
      return [{ course_id: p.c.id, kind: 'passage', page: ou.page, pos: ou.offset, length: longueur, quote, surligne: true, color: papCouleur(couleur) }];
    });
    if (!neufs.length) return;
    const { data, error } = await sb.from('study_annotations').insert(neufs).select(champs());
    if (error) return tell('Ta fiche est prête, mais le surlignage du cours n’a pas été gardé.', true);
    if (gone || api.course() !== p.c) return;
    const r = reader();
    if (tab === 'cours' && p.ici() && r && window.Highlight && !papCalme()) {
      for (const m of listOf(data)) {
        const depart = performance.now();
        for (let k = 0; k < 1 && p.ici('cours');) {
          await new Promise(requestAnimationFrame);
          k = Math.min(1, (performance.now() - depart) / 260);
          const range = carnetRange(r, m.page, m.pos, Math.max(1, Math.round(m.length * k)));
          if (range) CSS.highlights.set('carnet-trace-' + m.color, new Highlight(range));
        }
        marks.push(m);
        CSS.highlights.delete('carnet-trace-' + m.color);
        paint();
      }
      await new Promise(ok => setTimeout(ok, 700)); // le temps de voir la page surlignée
    } else marks.push(...listOf(data));
    marks.sort((a, b) => a.page - b.page || a.pos - b.pos);
    refresh();
  }

  // --- Barre d'outils de la sélection (ou d'une annotation existante) -----------------------------------------------
  function hideBar() {
    bar.hidden = true;
    barCtx = null;
  }
  function showBar(ctx, rect) {
    barCtx = ctx;
    const m = ctx.mark ?? exact(ctx.sel);
    const tool = (label, onClick, name) => { const b = button('carnet-tool', label, onClick); if (name) b.ariaLabel = name; return b; };
    const gras = tool('Gras', () => style(ctx, 'gras'));
    gras.setAttribute('aria-pressed', !!m?.gras);
    gras.hidden = !avecGras;
    const ul = tool('Souligner', () => style(ctx, 'souligne'));
    ul.setAttribute('aria-pressed', !!m?.souligne);
    const copy = tool('Copier', async () => {
      try { await navigator.clipboard.writeText(ctx.sel?.text ?? m?.quote ?? ''); tell('Copié'); } catch { tell('La copie est bloquée par le navigateur : utilise Ctrl + C.', true); }
      hideBar();
    });
    const suite = el('div', 'carnet-extra'), plus = tool('', () => { suite.hidden = !suite.hidden; plus.setAttribute('aria-expanded', !suite.hidden); if (rect) place(rect); }, 'Plus');
    plus.classList.add('carnet-plus');
    plus.innerHTML = icon(ICONS.plus);
    plus.setAttribute('aria-expanded', 'false');
    suite.hidden = true;
    suite.append(gras, ul, copy);
    const noteBtn = tool('Note', () => { noteFromSel(ctx.sel, m); hideBar(); }, m?.note ? 'Modifier la note' : 'Ajouter une note');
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
    const fin = ctx.sel ? tool('Expliquer', () => { hideBar(); api.explain(); }, 'Expliquer ce passage avec l’IA')
      : tool('Supprimer', async () => { await remove(m); hideBar(); });
    bar.replaceChildren(dots, noteBtn, fin, plus, suite);
    bar.hidden = false;
    place(rect);
  }
  // Au-dessus du passage à la souris ; dessous au doigt, où le navigateur affiche déjà ses poignées et son menu au-dessus.
  function place(rect, n = bar, haut = !touch.matches) {
    const w = n.offsetWidth, h = n.offsetHeight;
    const above = rect.top - h - 10, below = rect.bottom + 10;
    const bas = innerHeight - 8 - (touch.matches ? 70 : 0); // au doigt, les onglets sont en bas
    const y = (haut && above > 8) || below + h > bas ? Math.max(8, above) : below;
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
      if (!open || tab !== 'cours') return;
      const s = api.selection();
      const sel = getSelection();
      if (s && sel?.rangeCount) {
        showBar({ sel: s }, sel.getRangeAt(0).getBoundingClientRect());
        return;
      }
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
    if (hit) showBar({ mark: hit.m }, hit.range.getBoundingClientRect()); else hideBar();
  };
  view.addEventListener('click', onClick);
  const onDown = e => {
    const t = e.target;
    if (!menu.hidden && !menu.contains(t) && !moreBtn.contains(t)) setMenu(false);
    if (!pages.hidden && !pages.contains(t) && !pageBtn.contains(t)) setPages(false);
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
    drawMargin();
    margin.querySelector('textarea')?.focus();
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
    drawMargin();
    margin.querySelector('textarea')?.focus();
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
      if (await saveChapNote(d, text) && draft === d) { draft = null; refresh(); }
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
    keepTop = null;
    if (tab !== 'cours') setTab('cours');
    api.reveal({ page: m.page, offset: posOf(m), length: m.length });
  }

  // Le panneau pour écrire une note : le passage cité, puis le texte.
  function drawMargin() {
    margin.hidden = !open || !draft;
    if (margin.hidden) return margin.replaceChildren();
    const area = Object.assign(el('textarea', ''), { maxLength: CARNET.note, value: draft.text, placeholder: draft.chapitre ? 'Ta note sur cette page' : 'Ta note sur ce passage', ariaLabel: draft.chapitre ? 'Note sur cette page' : 'Note sur le passage cité' });
    const ici = margin.contains(document.activeElement);
    area.oninput = () => { draft.text = area.value; };
    const save = Object.assign(el('button', 'pap-btn fort', 'Enregistrer la note'), { type: 'submit' }), row = el('div', 'carnet-draftacts');
    row.append(save, button('pap-btn', 'Annuler', () => { draft = null; drawMargin(); }));
    const m = draft.mark, items = [];
    if (!draft.chapitre) { const q = el('p', 'carnet-cite'); q.translate = false; papTexte(q, (m?.quote ?? draft.sel.text).slice(0, 160), m?.surligne ? [[0, Math.min(160, m.quote.length), m.color]] : []); items.push(q); }
    margin.replaceChildren(...items, area, row);
    margin.onsubmit = e => { e.preventDefault(); saveDraft(); };
    if (ici) area.focus();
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

  // --- « Mes notes » : celles de la page ouverte, à côté de leur passage ----------------------------------------------
  function drawNotes() {
    const c = api.course(), ch = c?.chapters[api.chapter()];
    if (!ch) return;
    const items = [el('h2', 'page-titre', 'Mes notes')];
    pied.replaceChildren();
    if (marksState === 'loading') items.push(el('p', 'page-sous system-message', 'Chargement de tes notes…'));
    else if (marksState === 'error') items.push(el('p', 'page-sous system-message', 'Tes notes n’ont pas pu se charger.'), button('pap-btn system-message', 'Réessayer', () => loadMarks(c)));
    else {
      const ligne = (cite, corps, ...actes) => {
        const li = el('li', 'page-note'), droite = el('div'), bas = el('div', 'page-note-actes');
        bas.append(...actes);
        droite.append(...(corps ? [Object.assign(el('p', '', corps), { translate: false })] : []), bas);
        li.append(cite, droite);
        return li;
      };
      const liste = el('ul', 'page-notes'), page = chapNotesFor === c.id && chapNotes.get(ch.id);
      if (page) liste.append(ligne(el('b', '', 'Sur toute la page'), page, button('pap-lien', 'Modifier', startChapNote)));
      // Les passages notés, et ceux qu'on ne voit nulle part ailleurs : gardés sans couleur, ou perdus dans le texte.
      for (const m of marks.filter(x => x.kind === 'passage' && here(x) && (x.note || x.lost || (!x.surligne && !x.souligne && !x.gras)))) {
        const cite = button('page-cite', '', () => goTo(m)), q = el('span');
        cite.disabled = m.lost;
        cite.translate = false;
        cite.ariaLabel = `Voir le passage : ${m.quote.slice(0, 60)}`;
        papTexte(q, m.quote, m.surligne ? [[0, m.quote.length, m.color]] : []);
        cite.append(q);
        const li = ligne(cite, m.note, button('pap-lien', m.note ? 'Modifier' : 'Écrire une note', () => startNote(null, m)), button('pap-lien', 'Supprimer', () => remove(m)));
        if (m.lost) li.lastChild.prepend(el('p', 'page-perdu', 'Ce passage n’est plus dans le cours.'));
        liste.append(li);
      }
      const signets = marks.filter(m => m.kind === 'signet' && here(m));
      for (const m of signets) { const b = button('page-cite', '', () => goTo(m)); b.disabled = m.lost; b.append(Object.assign(el('span', '', `${m.quote}…`), { translate: false })); liste.append(ligne(b, null, el('span', '', 'Signet'), button('pap-lien', 'Retirer', () => remove(m)))); }
      if (liste.children.length) items.push(liste);
      else items.push(el('p', 'page-sous', 'Sélectionne un passage du cours, puis « Note ».'));
      pied.replaceChildren(button('pap-btn fort page-go', 'Écrire une note', startChapNote));
    }
    pane.replaceChildren(...items);
  }

  // --- Synchronisation avec le Cahier --------------------------------------------------------------------------------
  function sync() {
    if (!open) return;
    const c = api.course();
    if (!c && PAGE.has(tab)) { setTab('etagere'); return; }
    const etagere = tab === 'etagere', page = PAGE.has(tab);
    box.dataset.vue = tab;
    name.hidden = !etagere;
    backBtn.hidden = etagere;
    backBtn.ariaLabel = page ? 'Retour aux chapitres' : tab === 'ajout' ? 'Retour' : 'Retour à tes cours';
    pageBtn.hidden = onglets.hidden = moreBtn.hidden = !page;
    for (const b of onglets.children) b.setAttribute('aria-pressed', b.value === tab);
    rayon.node.hidden = !etagere;
    view.hidden = tab !== 'cours';
    pane.hidden = etagere || tab === 'cours';
    pied.hidden = etagere || tab === 'matiere';
    drawMargin();
    if (!page) return;
    pageNom.textContent = c.chapters[api.chapter()]?.title ?? c.title;
    if (marksFor !== c.id) charge = loadMarks(c);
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
      const c = api.course(), suite = c?.chapters[api.chapter() + 1];
      if (suite) r.append(button('pap-btn carnet-suite', `Page suivante : ${suite.title}`, () => allerPage(api.chapter() + 1)));
      paint();
      if (tab === 'cours') fiche.sousLeCours();
    },
    sync,
    ajouter,
    enAjout: () => open && tab === 'ajout',
    open(on, vue = 'cours') {
      const r = reader(), keep = r && carnetTop(r), atTop = r && r.scrollTop < 4;
      open = on;
      box.classList.toggle('pap', on);
      for (const n of parts) n.hidden = !on;
      bar.hidden = true;
      if (on) {
        look = readLook();
        applyLook(false);
        marksFor = null;
        tab = vue;
      }
      else { ajout.vider(); cartes.arreter(); setMenu(false); setPages(false); setFind(false); hideBar(); draft = null; margin.hidden = true; view.hidden = false; delete box.dataset.vue; }
      if (on) { keepTop = null; sync(); dessinerOnglet(); }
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
      if (!pages.hidden) { setPages(false); pageBtn.focus(); return true; }
      if (!bar.hidden) { getSelection()?.removeAllRanges(); hideBar(); return true; }
      if (draft) { if (draft.text.trim() === (draft.mark?.note ?? '')) { draft = null; drawMargin(); } else tell('Enregistre ou annule d’abord la note en cours.', true); return true; }
      if (findOn) { setFind(false); moreBtn.focus(); return true; }
      if (tab !== 'etagere') { retour(); return true; }
      return false;
    },
    destroy() {
      gone = true;
      clearTimeout(selTimer);
      clearTimeout(statusTimer);
      if (window.CSS?.highlights) for (const n of HL) CSS.highlights.delete(n);
      document.removeEventListener('selectionchange', onSelection);
      document.removeEventListener('pointerdown', onDown);
      removeEventListener('resize', onResize);
      view.removeEventListener('click', onClick);
    },
  };
};
