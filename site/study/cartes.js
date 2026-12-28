// Study S2 : les flashcards, refaites le 23 déc. 2026 d'après la maquette de Damien : des paquets épais, une vraie carte
// qu'on retourne, qu'on surligne et qui part sur sa pile. Deux types : question/réponse, et texte à trous (les mots
// surlignés sont masqués). Les traits sont gardés comme positions dans le texte ([début, fin, couleur], papeterie.js). Une carte créée depuis le Cahier garde la référence du passage
// (cours, page, position, longueur) pour « Revoir dans le cours », sans recopier le cours. Les cartes sont faites par l'IA à
// partir d'un cours (aucune création à la main, aucun import : décision de Damien du 23 déc. 2026). Les cartes sont dans la table
// study_cards, chaque réponse dans study_reviews (pour la répétition espacée de S3). Le texte d'une carte est toujours
// affiché avec textContent : le HTML d'un CSV importé reste du texte.
// S3 : chaque réponse passe par la répétition espacée FSRS (ts-fsrs, vendor/ts-fsrs-5.4.2, global FSRS) et fixe la
// prochaine échéance de la carte. Le calcul est local, sans IA ; study_answer l'enregistre avec la réponse.
// Utilise el, button, plural, listOf et dayKey, définis par dashboard.html ; cahierFold vient de cahier.js, les pap* de
// papeterie.js, revisionsDue et revisionsDayEnd de revisions.js.
const CARTES = { front: 1000, back: 2000, deck: 60, cards: 3000, batch: 500, holes: 20, csvBytes: 1048576, page: 1000 };
const CARTES_FIELDS = 'id,deck,kind,front,back,holes,course_id,src_page,src_offset,src_length,version,last_rating,last_reviewed_at,created_at,fsrs,due';
const RATING = { again: 1, hard: 2, good: 3, easy: 4 };
let cartesScheduler = null;

// L'état FSRS de la carte (ou une carte neuve), puis le résultat de chaque réponse possible.
function cartesFsrsCard(card, now) {
  const f = card.fsrs;
  if (!f) return FSRS.createEmptyCard(now);
  return { ...f, due: new Date(f.due), last_review: f.last_review ? new Date(f.last_review) : undefined };
}
function cartesPlan(card, rating, now = new Date()) {
  cartesScheduler ??= FSRS.fsrs(FSRS.generatorParameters());
  const next = cartesScheduler.next(cartesFsrsCard(card, now), now, rating).card;
  const fsrs = {
    due: next.due.toISOString(), stability: next.stability, difficulty: next.difficulty, elapsed_days: next.elapsed_days,
    scheduled_days: next.scheduled_days, learning_steps: next.learning_steps, reps: next.reps, lapses: next.lapses, state: next.state,
    last_review: (next.last_review ?? now).toISOString(),
    // Le jour où la carte a été vue pour la première fois : sert à limiter les nouvelles cartes par jour.
    first: card.fsrs?.first ?? dayKey(now),
  };
  return { fsrs, due: fsrs.due };
}
// Le délai avant la prochaine révision, en mots courts : « 10 min », « 3 j ».
function cartesDelay(fromIso, now = new Date()) {
  const m = Math.max(1, Math.round((new Date(fromIso) - now) / 60000));
  if (m < 60) return `${m} min`;
  if (m < 1440) return `${Math.round(m / 60)} h`;
  const d = Math.round(m / 1440);
  if (d < 31) return `${d} j`;
  if (d < 365) return `${Math.round(d / 30)} mois`;
  return `${Math.round(d / 365)} an${d >= 730 ? 's' : ''}`;
}
// Enregistre une réponse : 'ok', 'stale' (la carte a changé ou un autre onglet a déjà répondu) ou 'error'.
async function cartesAnswer(sb, card, rating, now = new Date()) {
  const plan = cartesPlan(card, rating, now);
  const { data, error } = await sb.rpc('study_answer', { p_card: card.id, p_version: card.version, p_prev: card.last_reviewed_at ?? null, p_rating: rating, p_fsrs: plan.fsrs, p_due: plan.due });
  if (error) return 'error';
  if (!data) return 'stale';
  const fields = { fsrs: plan.fsrs, due: plan.due, last_rating: rating, last_reviewed_at: data };
  Object.assign(card, fields);
  document.dispatchEvent(new CustomEvent('renzvi:reponse', { detail: { id: card.id, version: card.version, fields } }));
  return 'ok';
}
// Lien « Revoir dans le cours » d'une carte créée depuis le Cahier.
function cartesSourceLink(card, say) {
  if (!card.course_id) return null;
  return button('link', 'Revoir dans le cours', () => {
    const detail = { course: card.course_id, page: card.src_page ?? 0, offset: card.src_offset ?? 0, length: card.src_length ?? 0, found: false };
    document.dispatchEvent(new CustomEvent('renzvi:revoir', { detail }));
    if (detail.found === 'absent') say("Le cours de cette carte n'existe plus.", true);
    else if (!detail.found) say('Ajoute le widget Cours à ton écran pour revoir ce passage.', true);
  });
}
// La face d'une carte dans Révisions du jour : question ou phrase à trous, puis la réponse une fois révélée, avec ses traits.
function cartesFace(card, revealed) {
  const face = el('div', 'pap cartes-card');
  face.tabIndex = -1; // un clic sur la carte donne le focus au widget : les raccourcis clavier marchent ensuite
  const front = el('p', 'cartes-face', card.front);
  if (card.kind === 'trou') papTexte(front, card.front, card.holes, { cache: !revealed, muet: true });
  face.append(el('p', 'cartes-deck', card.deck), front);
  if (revealed && card.kind === 'qa') { const back = el('p', 'cartes-back'); papTexte(back, card.back, card.holes); face.append(back); }
  return face;
}
const cartesKey = (front, back) => cahierFold(`${front}\u0000${back}`.replace(/\s+/g, ' ').trim());

const cartesValidHoles = (front, holes) => listOf(holes).filter(h => Array.isArray(h) && Number.isInteger(h[0]) && Number.isInteger(h[1]) && h[0] >= 0 && h[0] < h[1] && h[1] <= front.length).sort((a, b) => a[0] - b[0]).filter((h, i, all) => i === 0 || h[0] >= all[i - 1][1]);
function cartesBrackets(front, holes) {
  let out = '', at = 0;
  for (const [a, b] of cartesValidHoles(front, holes)) { out += `${front.slice(at, a)}[${front.slice(a, b)}]`; at = b; }
  return out + front.slice(at);
}

// CSV avec « ; », « , » ou tabulation (le premier trouvé sur la première ligne), guillemets doubles à la manière d'Excel.
function cartesCsv(text) {
  text = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const head = text.slice(0, text.indexOf('\n') >>> 0).replace(/"[^"]*"/g, '');
  const counts = [';', '\t', ','].map(d => [d, head.split(d).length]);
  const sep = counts.reduce((best, c) => c[1] > best[1] ? c : best)[0];
  const rows = [];
  let row = [], field = '', quoted = false, line = 1, rowLine = 1;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else if (ch === undefined) { row.push(field); rows.push({ line: rowLine, cells: row }); }
      else { if (ch === '\n') line++; field += ch; }
    } else if (ch === '"' && !field) quoted = true;
    else if (ch === sep) { row.push(field); field = ''; }
    else if (ch === '\n' || ch === undefined) {
      row.push(field);
      if (row.some(c => c.trim())) rows.push({ line: rowLine, cells: row });
      row = []; field = ''; line++; rowLine = line;
    } else field += ch;
  }
  return rows;
}

// Toutes les cartes de la personne, par tranches : la base n'en renvoie que 1000 par demande.
async function cartesLoad(sb) {
  const all = [];
  for (let from = 0; from < CARTES.cards; from += CARTES.page) {
    const { data, error } = await sb.from('study_cards').select(CARTES_FIELDS).order('created_at').order('id').range(from, from + CARTES.page - 1);
    if (error) throw error;
    all.push(...data);
    if (data.length < CARTES.page) break;
  }
  return all;
}
const cartesChanged = () => document.dispatchEvent(new CustomEvent('renzvi:cartes'));

// Fait faire des cartes par l'IA et les range. part : { texte, position, cle } ; deja : les cartes du paquet. Rend
// { data } ou { message }, et le solde restant si l'IA a travaillé.
async function cartesParIA(sb, { c, deck, part, deja }) {
  const cles = new Set(deja.map(k => cartesKey(k.front, k.back)));
  const neuves = res => listOf(res?.cartes).filter(k => k.source && k.question && k.reponse && !cles.has(cartesKey(k.question.slice(0, CARTES.front), k.reponse.slice(0, CARTES.back))));
  // Déjà payé mais jamais rangé (connexion coupée) : on reprend ce résultat, sans rien débiter.
  const avant = await iaPrecedent(sb, 'cartes', part.cle).catch(() => null);
  let cartes = avant ? neuves(avant.resultat) : [], solde;
  if (!cartes.length || cartes.length < listOf(avant.resultat?.cartes).filter(k => k.source).length) {
    const r = await iaDemander(sb, { travail: crypto.randomUUID(), type: 'cartes', texte: part.texte, cle: part.cle });
    if (!r.ok) return { message: r.message };
    solde = r.solde;
    cartes = neuves(r.resultat); // une carte dont la source n'est pas dans le cours n'est jamais gardée
  }
  if (!cartes.length) return { solde, message: 'L’IA n’a rien trouvé de nouveau à demander ici. Essaie un autre chapitre.' };
  const { data, error } = await sb.from('study_cards').insert(cartes.map(k => {
    const p = part.position(k.source.debut);
    return { deck, kind: 'qa', front: k.question.slice(0, CARTES.front), back: k.reponse.slice(0, CARTES.back), holes: [], course_id: c.id, ...(p && { src_page: p.page, src_offset: p.offset, src_length: Math.max(1, Math.min(5000, k.source.longueur)) }) };
  })).select(CARTES_FIELDS);
  if (error) return { solde, message: /limite/.test(error.message ?? '') ? `Tu as atteint la limite de ${CARTES.cards} cartes.` : 'Tes cartes sont prêtes, mais pas rangées. Vérifie ta connexion et réessaie : tu ne paieras pas deux fois.' };
  return { solde, data: listOf(data) };
}

// Les traits d'une carte (colonne holes) : sur la réponse pour une question/réponse, sur la phrase pour une carte à trous,
// où ils sont aussi les mots masqués.
const cartesTexte = card => card.kind === 'trou' ? card.front : card.back;
const cartesPropres = card => cartesValidHoles(cartesTexte(card), card.holes);

// Garde les traits d'une carte pendant une séance. Dès que son contenu change, la base remet le rythme de révision à zéro :
// surligner n'est pas corriger, on le remet donc juste après. Un seul envoi à la fois par carte ; cartesAnswer l'attend.
// shortcut: deux écritures, donc un rythme perdu si la connexion tombe entre les deux ; le faire dans le déclencheur
// study_cards_version à la prochaine migration.
function cartesSurligner(sb, card, traits, say) {
  card.holes = traits;
  card.envoi = (card.envoi ?? Promise.resolve()).then(async () => {
    if (card.holes !== traits) return; // un trait plus récent part juste après
    const { data, error } = await sb.from('study_cards').update({ holes: traits }).eq('id', card.id).select('version').single();
    if (error || !data) return say("Ton surlignage n'a pas été enregistré. Vérifie ta connexion.", true);
    card.version = data.version;
    if (card.fsrs || card.last_reviewed_at) {
      const rythme = { fsrs: card.fsrs, due: card.due, last_rating: card.last_rating, last_reviewed_at: card.last_reviewed_at };
      const remettre = () => sb.from('study_cards').update(rythme).eq('id', card.id);
      if ((await remettre()).error && (await remettre()).error) {
        Object.assign(card, { fsrs: null, due: null, last_rating: null, last_reviewed_at: null });
        say('Surlignage gardé, mais cette carte repart comme une nouvelle dans tes révisions.', true);
      }
    }
    const { version, fsrs, due, last_rating, last_reviewed_at } = card;
    document.dispatchEvent(new CustomEvent('renzvi:traits', { detail: { id: card.id, fields: { holes: traits, version, fsrs, due, last_rating, last_reviewed_at } } }));
  }, () => {});
  return card.envoi;
}

// Corriger une carte (les cartes sont créées par l'IA, décision de Damien du 23 déc. 2026) : deux fiches,
// la question et la réponse, et la trousse pour surligner les mots à retenir. Sans question, les mots surlignés
// deviennent les mots à retrouver (carte à trous).
// close(saved) est appelé à la fin.
function cartesForm({ sb, card, decks = [], close }) {
  const form = el('form', 'pap fc-form');
  form.noValidate = true;
  const trou = card.kind === 'trou';
  const zone = (cls, nom, value, max, placeholder) => Object.assign(el('textarea', cls), { ariaLabel: nom, value: value ?? '', maxLength: max, placeholder });
  const front = zone('fc-champ', 'Question', trou ? '' : card.front, CARTES.front, 'Laisse vide pour faire retrouver les mots surlignés');
  const back = zone('fc-champ fc-champ-dessus', 'Réponse', trou ? card.front : card.back, CARTES.back, 'Écris la réponse');
  let traits = papTrait(back.value, cartesValidHoles(back.value, card.holes), 0, 0, null), avant = back.value;

  // Les traits sont peints dans une copie du texte, posée juste derrière le champ.
  const fond = el('div', 'fc-fond');
  fond.setAttribute('aria-hidden', 'true');
  const peindre = neuf => { papTexte(fond, back.value, traits, { neuf }); fond.append('\n'); fond.scrollTop = back.scrollTop; };
  const surligner = couleur => {
    const b = back.selectionStart < back.selectionEnd && papMots(back.value, back.selectionStart, back.selectionEnd);
    if (!b) return false;
    traits = papTrait(back.value, traits, ...b, couleur === 'gomme' ? null : couleur);
    peindre(b);
    back.setSelectionRange(back.selectionEnd, back.selectionEnd); // la sélection cacherait le trait
    return true;
  };
  const trousse = papTrousse({ appui: k => surligner(k) });
  back.oninput = () => { traits = papSuivre(traits, avant, back.value); avant = back.value; peindre(); };
  back.onscroll = () => { fond.scrollTop = back.scrollTop; };
  back.onpointerup = () => setTimeout(() => { if (trousse.stylo) surligner(trousse.stylo); }); // la sélection est posée après l'événement
  peindre();

  const fiche = (nom, ...dedans) => { const f = el('div', 'fc-fiche'); f.append(el('span', 'fc-nom', nom), ...dedans); return f; };
  const pile = el('div', 'fc-pile-champ');
  pile.append(fond, back);
  const fiches = el('div', 'fc-fiches');
  fiches.append(fiche('Question', front), fiche('Réponse', pile));

  const list = Object.assign(el('datalist'), { id: `cartes-decks-${crypto.randomUUID().slice(0, 8)}` });
  list.append(...decks.map(d => Object.assign(el('option'), { value: d })));
  const deck = Object.assign(el('input', 'fc-paquet-champ'), { type: 'text', maxLength: CARTES.deck, autocomplete: 'off', value: card.deck ?? decks[0] ?? '', placeholder: 'Biologie, Chapitre 2…' });
  deck.setAttribute('list', list.id);
  const paquet = el('label', 'fc-paquet', 'Paquet');
  paquet.append(deck, list);
  const status = el('p', 'pap-note fc-statut');
  status.setAttribute('role', 'status');
  const submit = Object.assign(el('button', 'pap-btn fort', 'Enregistrer'), { type: 'submit' });
  const bas = el('div', 'fc-bas');
  bas.append(paquet, submit);
  form.append(fiches, bas, status, el('p', 'fc-aide', 'Surligne les mots à retenir'), trousse.node);

  form.onsubmit = async e => {
    e.preventDefault();
    const fail = (text, focus) => { status.textContent = text; focus?.focus(); };
    status.textContent = '';
    const q = front.value.trim(), r = back.value.trim(), holes = papSuivre(traits, back.value, r);
    const row = { deck: deck.value.replace(/\s+/g, ' ').trim().slice(0, CARTES.deck), kind: q ? 'qa' : 'trou', front: q || r, back: q ? r : '', holes };
    if (!r) return fail('Écris la réponse.', back);
    if (!q && !holes.length) return fail('Écris la question, ou surligne les mots à faire retrouver.', front);
    if (!q && r.length > CARTES.front) return fail(`Sans question, le texte s'arrête à ${CARTES.front} caractères.`, back);
    if (holes.length > CARTES.holes) return fail(`${CARTES.holes} passages surlignés au plus par carte.`);
    if (!row.deck) return fail('Indique le paquet de cette carte.', deck);
    submit.disabled = true;
    const { error } = await sb.from('study_cards').update(row).eq('id', card.id);
    submit.disabled = false;
    if (error) return fail("La carte n'a pas été enregistrée. Vérifie ta connexion et réessaie.");
    cartesChanged();
    close(true, row);
  };
  return { form, focus: () => (front.value || trou ? back : front).focus({ preventScroll: true }) };
}

// quitter : la séance ouverte depuis un cours (carnet.js). Elle commence tout de suite, sur ce qui est à revoir (data.libre :
// tout le paquet), et rend la main au cours au lieu de montrer les paquets.
function cartesWidget({ body, meta, data, save, sb, user, open, quitter }) {
  const box = body.closest('.widget');
  let cards = [], state = 'loading', mode = 'paquets', deck = typeof data?.deck === 'string' ? data.deck : '';
  // seance : { deck, file (cartes à passer), revoir, su, total }. Elle reste en mémoire quand on revient aux paquets.
  let seance = null, dos = false, cache = false, vus = new Set(), part = false, stylo = 'jaune';
  let armed = null, gone = false, editing = null;
  // cours : pour choisir sur quoi l'IA fait des cartes. choix : { cours, pages, i } (i = -1 : tout le cours). travail : une demande est partie.
  let cours = [], choix = null, travail = false;

  const view = el('div', 'pap fc');
  const note = el('p', 'pap pap-note fc-note');
  note.setAttribute('role', 'status');
  body.append(view, note);
  const say = text => { note.textContent = text; };
  const carte = id => cards.find(c => c.id === id);
  const decks = () => [...new Set(cards.map(c => c.deck))].sort((a, b) => a.localeCompare(b, 'fr'));
  const duDeck = d => cards.filter(c => c.deck === d);
  const dues = list => { const fin = revisionsDayEnd(); return list.filter(c => revisionsDue(c, fin)).length; };

  function setMode(m) { mode = m; say(''); draw(); }
  function commencer(d, ids) {
    // L'ordre : ce qui est à revoir aujourd'hui, puis les cartes jamais vues, puis les autres (la plus ancienne d'abord).
    const fin = revisionsDayEnd(), rang = c => revisionsDue(c, fin) ? 0 : c.fsrs ? 2 : 1;
    const file = ids ?? duDeck(d).sort((a, b) => rang(a) - rang(b) || (a.last_reviewed_at ?? '').localeCompare(b.last_reviewed_at ?? '')).map(c => c.id);
    seance = { deck: d, file, revoir: [], su: [], total: file.length, avant: ids && seance ? seance.avant + seance.su.length : 0 };
    face();
  }
  const face = () => { dos = part = false; vus = new Set(); };
  function ouvrir(d) {
    if (deck !== d) save({ deck: deck = d });
    if (seance?.deck !== d || !seance.file.length) commencer(d);
    face();
    cache = false;
    open?.();
    setMode('seance');
    view.querySelector('.fc-recto')?.focus({ preventScroll: true });
  }

  async function load() {
    if (!cards.length) { state = 'loading'; draw(); }
    let lues;
    if (!quitter) cahierLoadCourses(sb, 'id,subject,title,text_chars,chapters,created_at').then(({ data }) => { if (!gone && data) { cours = data; if (state === 'ready' && mode === 'paquets') draw(); } }, () => {});
    try { lues = await cartesLoad(sb); } catch { if (!gone && !cards.length) { state = 'error'; draw(); } return; }
    if (gone) return;
    for (const c of lues) c.holes = cartesPropres(c);
    cards = lues;
    state = 'ready';
    if (quitter && !seance) { commencer(deck, data.libre ? undefined : revisionsQueue(duDeck(deck)).ids); mode = 'seance'; }
    // Une carte modifiée ou supprimée ailleurs ne casse pas la séance en cours.
    if (seance) for (const k of ['file', 'revoir', 'su']) seance[k] = seance[k].filter(carte);
    if (!['edit', 'creer'].includes(mode)) draw();
    else resume();
  }
  // La carte fermée du tableau lit ce texte : ce qui est à revoir aujourd'hui, sinon le nombre de cartes.
  function resume() { const n = dues(cards); meta.textContent = !cards.length ? '' : n ? `${n} à revoir` : plural(cards.length, 'carte'); }

  function tete(titre, retour, ...gestes) {
    const t = el('header', 'pap-tete');
    if (retour) t.append(papIcone('', 'retour', 'Retour', retour));
    t.append(el('h3', '', titre), ...gestes);
    return t;
  }
  const paquets = quitter ?? (() => setMode('paquets'));

  function draw() {
    if (quitter && mode === 'paquets') mode = 'seance'; // pas de paquets dans une séance ouverte depuis un cours
    if (state === 'ready') resume(); else meta.textContent = '';
    view.dataset.mode = state === 'ready' ? mode : state;
    if (state === 'loading') return view.replaceChildren(el('p', 'system-message', 'Chargement de tes cartes…'));
    if (state === 'error') return view.replaceChildren(el('p', '', "Tes cartes n'ont pas pu se charger."), button('pap-btn system-message', 'Réessayer', load));
    if (mode === 'edit' && editing) return drawForm();
    if (mode === 'creer' && choix) return drawCreer();
    if (!cards.length && !cours.length) return drawVide();
    if (mode === 'gerer') return drawList();
    if (mode === 'seance' && seance) return seance.file.length ? drawSeance() : drawFin();
    drawPaquets();
  }

  function versCours() {
    const detail = {};
    document.dispatchEvent(new CustomEvent('renzvi:etagere', { detail }));
    if (!detail.ok) say('Ajoute le widget Cours à ton écran pour importer un cours.');
  }
  function drawVide() {
    view.dataset.mode = 'vide';
    const dessin = el('div', 'fc-blancs');
    dessin.setAttribute('aria-hidden', 'true');
    dessin.innerHTML = '<i></i><i></i><i><b></b><b></b><b></b></i>';
    const texte = el('div', 'fc-vide-texte'), rang = el('div', 'fc-rang');
    rang.append(button('pap-btn fort', 'Ajouter un cours', versCours));
    texte.append(el('p', 'fc-gros', 'Ajoute un cours, l’IA en fait des cartes'), rang);
    view.replaceChildren(tete('Flashcards'), dessin, texte);
  }

  // Chaque paquet a l'épaisseur de ses cartes.
  function drawPaquets() {
    const grille = el('div', 'fc-tas-grille');
    for (const d of decks()) {
      const liste = duDeck(d), n = dues(liste), neuves = liste.filter(c => !c.fsrs).length;
      const b = button('fc-tas', '', () => ouvrir(d));
      const epais = Math.min(7, Math.ceil(liste.length / 4));
      b.style.setProperty('--n', epais);
      for (let i = epais; i > 0; i--) { const f = el('i', i % 2 ? 'pair' : ''); f.style.setProperty('--i', i); b.append(f); }
      const haut = el('span', 'fc-tas-haut'), bas = el('span', 'fc-tas-bas');
      bas.append(el('span', n ? 'fc-pastille' : '', n ? `${n} à revoir` : neuves ? plural(neuves, 'nouvelle') : 'À jour'), el('span', '', plural(liste.length, 'carte')));
      haut.append(el('b', '', d), bas, papDessin(d));
      b.append(haut);
      grille.append(b);
    }
    // Les cours qui n'ont pas encore de cartes : un appui, et l'IA les fait.
    for (const c of cours.filter(c => c.text_chars && !cards.some(k => k.course_id === c.id || k.deck === nomPaquet(c)))) {
      const b = button('fc-tas fc-tas-neuf', '', () => choisir(c)), haut = el('span', 'fc-tas-haut'), bas = el('span', 'fc-tas-bas');
      bas.append(el('span', '', 'Créer les cartes'));
      haut.append(el('b', '', c.title), bas, papDessin(c.subject || c.title));
      b.append(haut);
      grille.append(b);
    }
    view.replaceChildren(tete('Flashcards', null, ...(cours.some(c => c.text_chars) ? [] : [button('pap-btn', 'Ajouter un cours', versCours)])), grille);
  }

  // --- L'IA fait les cartes d'un cours : le coût est affiché avant, et compté par le serveur (ia.js) ----------------
  const nomPaquet = c => c.title.slice(0, CARTES.deck);
  async function choisir(c) {
    say('Ouverture du cours…');
    let pages;
    try {
      const { data: blob, error } = await sb.storage.from('cours').download(`${user.id}/${c.id}/texte.json`);
      if (error || !blob) throw error;
      pages = listOf(JSON.parse(await blob.text())?.pages).filter(p => typeof p === 'string');
      if (!pages.length) throw new Error('vide');
    } catch { if (!gone) say('Ce cours n’a pas pu s’ouvrir. Vérifie ta connexion.'); return; }
    if (gone) return;
    const chapitres = listOf(c.chapters).length ? cahierTidy(c.chapters, pages) : [{ title: 'Tout le cours', page: 0, offset: 0 }];
    const part = (nom, de, a) => ({ nom, cle: `${c.id}:${de.page}.${de.offset}:cartes${a ? '' : '-fin'}`.slice(0, 200), ...iaChapitre(pages, cahierSlices(pages, de, a)) });
    const parts = chapitres.length > 1 ? [{ ...part('Tout le cours', { page: 0, offset: 0 }), cle: `${c.id}:tout:cartes` }, ...chapitres.map((h, i) => part(h.title, h, chapitres[i + 1]))] : [{ ...part('Tout le cours', { page: 0, offset: 0 }), cle: `${c.id}:tout:cartes` }];
    choix = { cours: c, parts: parts.filter(p => p.texte.trim()), i: 0, infos: null };
    if (!choix.parts.length) { choix = null; say('Ce cours ne contient pas de texte à lire.'); return; }
    setMode('creer');
    const ici = choix;
    ici.infos = await iaInfos(sb).catch(() => ({ grille: null }));
    if (gone || choix !== ici || mode !== 'creer') return;
    // Un cours trop long pour une seule demande : on part du premier chapitre qui passe.
    if (cout(0)?.trop) ici.i = Math.max(0, ici.parts.findIndex((p, i) => !cout(i)?.trop));
    draw();
  }
  const cout = i => iaCout(choix.infos?.grille, 'cartes', choix.parts[i].texte.length);

  function drawCreer() {
    const { cours: c, parts, infos } = choix, prix = infos && cout(choix.i);
    const boite = el('div', 'fc-creer'), dessin = el('div', 'fc-blancs');
    dessin.setAttribute('aria-hidden', 'true');
    dessin.innerHTML = '<i></i><i></i><i><b></b><b></b><b></b></i>';
    dessin.toggleAttribute('data-travail', travail);
    const texte = el('div', 'fc-vide-texte');
    if (travail) texte.append(el('p', 'fc-gros', 'L’IA lit ton cours'));
    else {
      if (parts.length > 1) {
        const liste = el('div', 'fc-parts');
        liste.setAttribute('role', 'group');
        liste.ariaLabel = 'Partie du cours';
        parts.forEach((p, i) => {
          const b = button('fc-part', p.nom, () => { choix.i = i; say(''); draw(); view.querySelector('.fc-part[aria-pressed=true]')?.focus({ preventScroll: true }); });
          b.setAttribute('aria-pressed', i === choix.i);
          if (cout(i)?.trop) { b.disabled = true; b.append(el('span', '', 'trop long')); }
          liste.append(b);
        });
        texte.append(liste);
      }
      const go = button('pap-btn fort', infos?.essai ? 'Créer 3 cartes pour essayer' : prix ? `Créer les cartes · ${plural(prix.credits, 'crédit')}` : 'Créer les cartes', creer);
      go.disabled = !prix || prix.trop;
      const rang = el('div', 'fc-rang');
      rang.append(go);
      texte.append(rang, el('p', 'fc-solde', !infos ? 'Calcul du coût…' : !infos.grille ? 'L’IA n’est pas disponible pour le moment.' : prix.trop ? 'Ce cours est trop long pour l’IA. Découpe-le en chapitres dans Cours.'
        : infos.essai ? 'Ton essai gratuit, une seule fois : 3 cartes au plus.' : `10 cartes au plus à la fois.${infos.solde == null ? '' : ` Il te reste ${plural(infos.solde, 'crédit')}.`}`));
    }
    boite.append(dessin, texte);
    view.replaceChildren(tete(c.title, () => { choix = null; setMode(duDeck(deck).length && seance?.deck === nomPaquet(c) ? 'gerer' : 'paquets'); }), boite);
  }

  async function creer() {
    if (travail || !choix.infos?.essai && window.renzviVerrou?.('L’IA')) return;
    const { cours: c, parts, i } = choix, ici = choix, paquetIA = nomPaquet(c);
    travail = true;
    say('');
    draw();
    const r = await cartesParIA(sb, { c, deck: paquetIA, part: parts[i], deja: duDeck(paquetIA) });
    travail = false;
    if (r.solde !== undefined && ici.infos) { if (ici.infos.essai) ici.infos.essai = false; else ici.infos.solde = r.solde; }
    if (!r.data) { if (gone) return; if (mode === 'creer' && choix === ici) draw(); return say(r.message); }
    if (!gone && mode === 'creer' && choix === ici) {
      cards.push(...r.data.filter(k => !carte(k.id)));
      choix = null;
      save({ deck: deck = paquetIA });
      seance = null;
      commencer(paquetIA, r.data.map(k => k.id));
      setMode('seance');
      say(`${plural(r.data.length, 'carte')} créée${r.data.length > 1 ? 's' : ''}. Relis-les : l’IA peut se tromper.`);
      view.querySelector('.fc-recto')?.focus({ preventScroll: true });
    }
    cartesChanged();
  }

  const taille = t => t.length <= 44 ? 1 : t.length <= 120 ? 2 : t.length <= 300 ? 3 : 4;
  // Une carte posée se reconnaît à ses traits de feutre.
  function mini(id, i, graine) {
    const m = el('i', 'fc-mini'), couleurs = [...new Set((carte(id)?.holes ?? []).map(h => papCouleur(h[2])))].slice(0, 2);
    m.style.setProperty('--tourne', `${((papHasard(i, graine) - .5) * 14).toFixed(1)}deg`);
    m.style.setProperty('--i', i);
    for (const c of couleurs) { const t = el('b', 'pap-trait'); t.dataset.c = c; m.append(t); }
    if (couleurs.length < 2) m.append(el('b'));
    return m;
  }

  function drawSeance() {
    const card = carte(seance.file[0]), scene = el('div', 'fc-seance');
    // Les deux piles, et le bouton qui y envoie la carte.
    const cote = (cls, nom, ids, graine, ok) => {
      const c = el('div', `fc-cote ${cls}`), pile = el('div', 'fc-pile');
      pile.setAttribute('aria-hidden', 'true');
      pile.append(...ids.slice(-12).map((id, i) => mini(id, i, graine)));
      const b = button(`pap-btn${ok ? ' fort' : ''}`, nom, () => ranger(ok));
      b.setAttribute('aria-keyshortcuts', ok ? '2' : '1');
      const n = el('span', 'fc-compte', String(ids.length));
      n.setAttribute('aria-hidden', 'true');
      b.append(n);
      c.append(pile, b);
      return c;
    };
    const place = el('div', 'fc-place'), reste = Math.min(6, seance.file.length - 1);
    for (let i = reste; i > 0; i--) { const f = el('i', i % 2 ? '' : 'pair'); f.style.setProperty('--i', i); place.append(f); }
    const objet = el('div', 'fc-carte'), pivot = el('div', 'fc-pivot'), recto = button('fc-recto', '', tourner), verso = el('div', 'fc-verso');
    recto.setAttribute('aria-keyshortcuts', 'Space');
    const question = el('span', 'fc-question'), rang = `${seance.revoir.length + seance.su.length + 1} sur ${seance.total}`;
    if (card.kind === 'trou') papTexte(question, card.front, card.holes, { cache: true, muet: true }); else question.textContent = card.front;
    recto.dataset.t = taille(card.front);
    recto.append(el('span', 'fc-rang-carte', rang), question);
    const reponse = el('p', 'fc-reponse');
    verso.dataset.t = taille(cartesTexte(card));
    verso.tabIndex = -1;
    const tourne = papIcone('fc-tourne', 'tourner', 'Revoir la question', tourner);
    verso.append(...(card.kind === 'qa' ? [el('p', 'fc-rappel', card.front)] : []), reponse, tourne);
    pivot.append(recto, verso);
    objet.append(pivot);
    place.append(objet);
    const ecrire = neuf => papTexte(reponse, cartesTexte(card), card.holes, { cache, vus, neuf });
    ecrire();
    papGlisser(reponse, {
      lire: () => ({ texte: cartesTexte(card), traits: card.holes, stylo, cache }),
      montrer: i => { vus.add(i); ecrire(); verso.focus({ preventScroll: true }); },
      poser: (traits, b) => {
        const refus = card.kind === 'trou' && !traits.length ? 'Cette carte a besoin d’au moins un mot surligné : c’est lui qu’il faut retrouver.'
          : traits.length > CARTES.holes ? `${CARTES.holes} passages surlignés au plus par carte.` : '';
        say(refus);
        if (!refus && JSON.stringify(traits) !== JSON.stringify(card.holes)) cartesSurligner(sb, card, traits, say);
        ecrire(b);
      },
    });

    const outils = el('div', 'fc-outils'), voir = button('pap-btn fort fc-voir', 'Retourner', tourner);
    const oeil = button('pap-btn fc-oeil', '', () => { cache = !cache; vus = new Set(); ecrire(); peindreOeil(); });
    const peindreOeil = () => { oeil.textContent = cache ? 'Tout montrer' : 'Cacher le surligné'; oeil.setAttribute('aria-pressed', cache); };
    peindreOeil();
    const source = cartesSourceLink(card, say);
    source?.classList.add('pap-lien');
    outils.append(voir, oeil, ...(source ? [source] : []));
    const trousse = papTrousse({ stylo, change: k => { stylo = k; if (cache) oeil.click(); } });

    function tourner() { if (part) return; dos = !dos; vus = new Set(); ecrire(); montrer(); (dos ? verso : recto).focus({ preventScroll: true }); }
    function montrer() { scene.toggleAttribute('data-dos', dos); recto.inert = dos; verso.inert = !dos; }
    // La carte part vraiment sur sa pile, puis la suivante apparaît. La réponse est enregistrée sans attendre : elle compte
    // aussi pour la répétition espacée (FSRS accepte une révision en avance).
    function ranger(ok) {
      if (part || !dos) return;
      part = true;
      const ou = ok ? seance.su : seance.revoir, pile = scene.querySelector(ok ? '.fc-cote.su .fc-pile' : '.fc-cote.revoir .fc-pile');
      const suite = () => { if (gone || seance.file[0] !== card.id) return; seance.file.shift(); ou.push(card.id); face(); draw(); view.querySelector('.fc-recto,.fc-fin .pap-btn')?.focus({ preventScroll: true }); };
      repondre(card, ok ? RATING.good : RATING.again);
      const d = objet.getBoundingClientRect(), a = pile.getBoundingClientRect();
      if (papCalme() || !d.width) return suite();
      const vers = a.width
        ? { transform: `translate(${a.left + a.width / 2 - d.left - d.width / 2}px,${a.top + a.height / 2 - d.top - d.height / 2}px) rotate(${(papHasard(ou.length, ok ? 5 : 9) - .5) * 14}deg) scale(${a.width / d.width})` }
        : { transform: `translate(${ok ? 90 : -90}%,20%) rotate(${ok ? 8 : -8}deg) scale(.6)`, opacity: 0 };
      objet.style.zIndex = 5;
      const vol = objet.animate([{ transform: 'none' }, vers], { duration: 420, easing: 'cubic-bezier(.4,.1,.2,1)', fill: 'forwards' });
      vol.finished.then(suite, suite);
    }
    scene.append(cote('revoir', 'À revoir', seance.revoir, 9, false), place, cote('su', 'Je savais', seance.su, 5, true), outils);
    view.replaceChildren(tete(seance.deck, paquets, button('pap-btn', 'Gérer', () => setMode('gerer'))), scene, trousse.node);
    montrer();
    view.actions = { tourner, ranger };
  }

  async function repondre(card, rating) {
    await card.envoi; // un surlignage en cours change la version de la carte
    const result = await cartesAnswer(sb, card, rating);
    if (gone) return;
    if (result === 'error') say("Une réponse n'a pas été enregistrée. Vérifie ta connexion.");
    if (result === 'stale') { say('Cette carte avait changé ailleurs (autre onglet ou modification) : elle est rechargée.'); load(); }
  }

  // Fin : les cartes ratées restent sous les yeux, avec leurs traits.
  function drawFin() {
    const n = seance.revoir.length, s = seance.su.length + seance.avant, fin = el('div', 'fc-fin'), table = el('div', 'fc-table');
    const ratees = el('div', 'fc-ratees');
    for (const id of seance.revoir.slice(0, 4)) {
      const c = carte(id), f = el('div', 'fc-fiche'), r = el('p', 'fc-ratee-r');
      papTexte(r, cartesTexte(c), c.holes);
      f.append(...(c.kind === 'qa' ? [el('p', 'fc-nom', c.front)] : []), r);
      ratees.append(f);
    }
    if (n) table.append(ratees);
    if (seance.su.length) {
      const g = el('div', 'fc-gagnees'), p = el('div', 'fc-pile');
      p.setAttribute('aria-hidden', 'true');
      p.append(...seance.su.slice(-12).map((id, i) => mini(id, i, 5)));
      g.append(p, el('b', '', `${plural(s, 'carte')} sue${s > 1 ? 's' : ''}`));
      table.append(g);
    }
    const rang = el('div', 'fc-rang');
    if (n) rang.append(button('pap-btn fort', n > 1 ? `Revoir les ${n}` : 'La revoir', () => { commencer(seance.deck, seance.revoir); draw(); view.querySelector('.fc-recto')?.focus({ preventScroll: true }); }));
    rang.append(button(`pap-btn${n ? '' : ' fort'}`, 'Tout refaire', () => { commencer(seance.deck); draw(); }));
    // En Gratuit, la suite du cours passe par Pro : proposée ici, quand les cartes d'essai viennent d'être vues.
    if (window.folvaVerrouille?.('revisions')) rang.append(button('pap-btn', 'Avoir toutes mes cartes', () => window.renzviVerrou?.('L’IA sur tout ton cours')));
    fin.append(el('p', 'fc-gros', n ? `Encore ${n} à revoir` : seance.total ? 'Tout est su' : 'Ce paquet est vide'), table, rang);
    view.replaceChildren(tete(seance.deck, paquets, button('pap-btn', 'Gérer', () => setMode('gerer'))), fin);
  }

  function drawList() {
    const list = el('ul', 'fc-lignes');
    list.ariaLabel = 'Cartes du paquet';
    const shown = duDeck(deck), source = !quitter && cours.find(c => c.text_chars && (shown.some(k => k.course_id === c.id) || nomPaquet(c) === deck));
    if (!shown.length) return paquets();
    for (const card of shown) {
      const li = el('li'), t = el('p', 'fc-ligne-r');
      papTexte(t, cartesTexte(card), card.holes);
      const texte = el('div', 'fc-ligne');
      texte.append(...(card.kind === 'qa' ? [el('p', 'fc-nom', card.front)] : []), t);
      const edit = button('pap-lien', 'Modifier', () => { editing = card; setMode('edit'); });
      edit.ariaLabel = `Modifier la carte ${card.front.slice(0, 40)}`;
      const remove = button('pap-lien', 'Supprimer', () => removeCard(card, remove));
      remove.ariaLabel = `Supprimer la carte ${card.front.slice(0, 40)}`;
      li.append(texte, edit, remove);
      list.append(li);
    }
    view.replaceChildren(tete(deck, () => setMode(seance?.deck === deck ? 'seance' : 'paquets'), ...(source ? [button('pap-btn fort', 'Ajouter des cartes', () => choisir(source))] : [])), list);
  }

  // Deux appuis pour supprimer : le premier demande confirmation pendant quelques secondes.
  async function removeCard(card, btn) {
    if (armed !== card.id) {
      armed = card.id;
      btn.textContent = btn.ariaLabel = 'Confirmer la suppression';
      setTimeout(() => { if (armed === card.id) { armed = null; btn.textContent = 'Supprimer'; btn.ariaLabel = `Supprimer la carte ${card.front.slice(0, 40)}`; } }, 4000);
      return;
    }
    armed = null;
    btn.disabled = true;
    const { error } = await sb.from('study_cards').delete().eq('id', card.id);
    if (gone) return;
    if (error) { btn.disabled = false; say("La suppression n'a pas abouti. Vérifie ta connexion."); return; }
    cartesChanged();
    say('Carte supprimée.');
  }

  function drawForm() {
    const fermer = () => { editing = null; setMode('gerer'); };
    const { form, focus } = cartesForm({
      sb, card: editing, decks: decks(),
      close: (saved, row) => {
        if (saved && row?.deck !== deck) save({ deck: deck = row.deck });
        fermer();
        say('Carte enregistrée.');
      },
    });
    form.prepend(el('p', 'fc-aide fc-aide-haut', 'Si tu changes cette carte, ses anciennes réponses ne comptent plus.'));
    view.replaceChildren(tete('Modifier la carte', fermer), form);
    focus();
  }

  // Espace retourne la carte, 1 et 2 la rangent, quand le widget a le focus et qu'on n'écrit pas.
  const onKey = e => {
    if (mode !== 'seance' || state !== 'ready' || !seance?.file.length || e.target.closest('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ' && !e.target.closest('button,a,[role=button]')) { e.preventDefault(); view.actions.tourner(); }
    else if (dos && (e.key === '1' || e.key === '2')) { e.preventDefault(); view.actions.ranger(e.key === '2'); }
  };
  // Une réponse ou un trait venus d'un autre widget mettent à jour la carte d'ici, sans tout recharger.
  const onAnswer = e => { const c = cards.find(x => x.id === e.detail.id && x.version === e.detail.version); if (c) { Object.assign(c, e.detail.fields); resume(); } };
  const onTraits = e => { const c = carte(e.detail.id); if (c) Object.assign(c, e.detail.fields); };
  box.addEventListener('keydown', onKey);
  document.addEventListener('renzvi:cartes', load);
  document.addEventListener('renzvi:reponse', onAnswer);
  document.addEventListener('renzvi:traits', onTraits);
  load();
  return () => {
    gone = true;
    box.removeEventListener('keydown', onKey);
    document.removeEventListener('renzvi:cartes', load);
    document.removeEventListener('renzvi:reponse', onAnswer);
    document.removeEventListener('renzvi:traits', onTraits);
  };
}
