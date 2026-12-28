// Cours : la fiche de révision et les cartes d'une page (maquette validée par Damien le 27 déc. 2026).
// La fiche vient de l'IA : une idée, les mots à savoir, le chiffre, le piège, chacun retrouvé dans le cours par le serveur.
// Elle est gardée (ia_travaux) : la rouvrir ne coûte rien. « Me tester » cache les mots surlignés, un appui les montre.
// Utilise el, button, plural (dashboard.html), ia.js, papeterie.js, cartes.js, revisionsQueue (revisions.js).
// ctx : { sb, pane, pied, tell, passage(), figure(p), surligner(p, passages), aller(onglet) }.

const pageTaille = (t, a, b) => t.length <= a ? 1 : t.length <= b ? 2 : 3;
const pageBrut = n => Object.assign(n, { translate: false });
// Le prix, à côté du bouton. Si la page est trop longue pour l'IA, le bouton s'arrête et on dit quoi faire.
async function pagePrix(sb, type, texte, bouton, prix) {
  const { grille } = await iaInfos(sb).catch(() => ({}));
  const c = iaCout(grille, type, texte.length);
  if (!c) return;
  bouton.disabled = c.trop;
  prix.textContent = c.trop ? 'Page trop longue pour l’IA. Coupe-la avec « Modifier les pages ».' : plural(c.credits, 'crédit');
}

function cahierFiche({ sb, pane, pied, tell, passage, figure, surligner, aller }) {
  const connues = new Map(); // clé → fiche déjà faite, ou null
  let enCours = null, neuve = null;
  const cleDe = p => `${p.c.id}:${p.ch.page}.${p.ch.offset}+${p.texte.length}:fiche`.slice(0, 200);
  async function trouver(p) {
    const cle = cleDe(p);
    if (!connues.has(cle)) connues.set(cle, (await iaPrecedent(sb, 'fiche', cle))?.resultat ?? null);
    return connues.get(cle);
  }

  // Lance la fiche depuis le cours : Zvi surligne l'important sous les yeux, puis la fiche s'ouvre.
  async function faire(bouton, prix) {
    if (enCours || window.renzviVerrou?.('L’IA')) return;
    const p = await passage().catch(() => null);
    if (!p) return tell("Ce cours n'a pas pu s'ouvrir. Vérifie ta connexion.", true);
    const cle = cleDe(p);
    enCours = cle;
    bouton.disabled = true;
    bouton.textContent = 'Zvi lit ta page…';
    prix.textContent = '';
    const r = await iaDemander(sb, { travail: crypto.randomUUID(), type: 'fiche', texte: p.texte, cle });
    enCours = null;
    if (!r.ok) {
      if (bouton.isConnected) { bouton.disabled = false; bouton.textContent = 'Faire ma fiche'; }
      return tell(r.message, true);
    }
    connues.set(cle, r.resultat);
    if (!p.ici()) return tell('Ta fiche est prête.');
    if (bouton.isConnected && p.ici('cours')) bouton.textContent = 'Zvi surligne l’important';
    await surligner(p, r.resultat.passages ?? []);
    if (!p.ici()) return;
    neuve = cle;
    if (!p.ici('cours') && !p.ici('fiche')) return tell('Ta fiche est prête.');
    aller('fiche');
  }
  function boutonFaire() {
    const prix = el('span', 'page-prix'), b = button('pap-btn fort page-go', 'Faire ma fiche', () => faire(b, prix));
    if (enCours) { b.disabled = true; b.textContent = 'Zvi lit ta page…'; }
    return [b, prix];
  }
  // Sous le cours : « Faire ma fiche », tant qu'elle n'existe pas.
  async function sousLeCours() {
    pied.replaceChildren();
    const p = await passage().catch(() => null);
    if (!p?.texte.trim() || !p.ici()) return;
    const f = await trouver(p).catch(() => null);
    if (f || !p.ici() || pane.isConnected && !pane.hidden) return;
    const bas = boutonFaire();
    pied.replaceChildren(...bas);
    if (!enCours) void pagePrix(sb, 'fiche', p.texte, ...bas);
  }

  const phrase = (cls, { texte, mots = [] }, couleur, tete) => {
    const n = pageBrut(el('p', cls)), corps = el('span'), traits = [];
    for (const m of mots) { const a = texte.indexOf(m); if (a >= 0 && !traits.some(([x, y]) => a < y && x < a + m.length)) traits.push([a, a + m.length, couleur]); }
    papTexte(corps, texte, traits.sort((x, y) => x[0] - y[0]));
    if (tete) n.append(Object.assign(el('b', '', tete), { translate: true }), ' ');
    n.append(corps);
    return n;
  };
  const mot = (t, couleur) => { const n = el('span'); papTexte(n, t, [[0, t.length, couleur]]); return n; };
  function dessin(f) {
    const fiche = el('article', 'fiche'), corps = el('div', 'fiche-corps'), texte = el('div', 'fiche-texte');
    if (f.idee) fiche.append(phrase(`fiche-idee taille-${pageTaille(f.idee.texte, 70, 130)}`, f.idee, 'vert'));
    if (f.definitions?.length) {
      const dl = pageBrut(el('dl', 'fiche-mots'));
      for (const d of f.definitions) { const l = el('div'), dt = el('dt'); dt.append(mot(d.mot, 'jaune')); l.append(dt, el('dd', '', d.sens)); dl.append(l); }
      texte.append(dl);
    }
    if (f.chiffre) { const p = pageBrut(el('p', 'fiche-chiffre')), n = el('b'); n.append(mot(f.chiffre.valeur, 'rose')); p.append(n, el('span', '', f.chiffre.texte)); texte.append(p); }
    if (f.piege) texte.append(phrase('fiche-piege', f.piege, 'bleu', 'Le piège.'));
    corps.append(texte);
    fiche.append(corps);
    fiche.querySelectorAll('.pap-trait').forEach((m, i) => m.style.setProperty('--d', `${i * 130}ms`));
    return fiche;
  }
  const cacher = (m, on) => {
    m.classList.toggle('pap-cache', on);
    if (on) { m.setAttribute('role', 'button'); m.setAttribute('aria-label', 'Montrer le mot caché'); m.tabIndex = 0; }
    else for (const a of ['role', 'aria-label', 'tabindex']) m.removeAttribute(a);
  };
  async function dessiner() {
    pane.replaceChildren();
    pied.replaceChildren();
    let p, f;
    try { p = await passage(); f = p && await trouver(p); }
    catch { if (!p || p.ici()) pane.replaceChildren(el('p', 'page-sous', 'Ta fiche n’a pas pu se charger.'), button('pap-btn', 'Réessayer', dessiner)); return; }
    if (!p?.ici('fiche')) return;
    if (!f) {
      const vide = !p.texte.trim();
      pane.replaceChildren(el('h2', 'page-titre', 'Ta fiche'), el('p', 'page-sous', vide ? 'Cette page est une image, sans texte à résumer.' : 'Zvi garde ce qui tombe au contrôle : l’idée, les mots à savoir, le chiffre et le piège.'));
      if (vide) return;
      const bas = boutonFaire();
      pied.replaceChildren(...bas);
      if (!enCours) void pagePrix(sb, 'fiche', p.texte, ...bas);
      return;
    }
    const fiche = dessin(f);
    // Le schéma d'un PDF demande de relire la page : il arrive après le texte.
    figure(p).then(image => { if (image) fiche.lastChild.append(Object.assign(el('img', 'fiche-schema'), { src: image.src, alt: 'Schéma du cours', width: image.width, height: image.height })); }, () => {});
    if (neuve === cleDe(p)) fiche.classList.add('neuve');
    neuve = null;
    let test = false;
    const tester = button('pap-btn fort page-go', 'Me tester', () => {
      test = !test;
      fiche.classList.remove('neuve');
      tester.textContent = test ? 'Tout montrer' : 'Me tester';
      for (const m of fiche.querySelectorAll('.pap-trait')) cacher(m, test);
    });
    const montrer = e => { const m = e.target.closest('.pap-cache'); if (m) { e.preventDefault(); cacher(m, false); } };
    fiche.addEventListener('click', montrer);
    fiche.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') montrer(e); });
    pane.replaceChildren(fiche);
    pied.replaceChildren(tester, button('pap-btn', 'Imprimer', () => {
      document.documentElement.classList.add('fiche-imprime');
      addEventListener('afterprint', () => document.documentElement.classList.remove('fiche-imprime'), { once: true });
      print();
    }));
  }
  return { dessiner, sousLeCours };
}

// Les cartes de la page, une par une. Les réponses comptent dans Révisions, comme dans Flashcards ; quand rien n'est à
// revoir, on s'entraîne et rien n'est envoyé.
function cahierPageCartes({ sb, pane, pied, tell, passage }) {
  let tour = 0;
  async function dessiner() {
    const moi = ++tour;
    pane.replaceChildren();
    pied.replaceChildren();
    let p, toutes;
    try { [p, toutes] = await Promise.all([passage(), cartesLoad(sb)]); }
    catch { if (moi === tour) pane.replaceChildren(el('p', 'page-sous', 'Tes cartes n’ont pas pu se charger.'), button('pap-btn', 'Réessayer', dessiner)); return; }
    if (moi !== tour || !p?.ici('cartes')) return;
    const miennes = toutes.filter(k => k.course_id === p.c.id && cahierChapterAt(p.c.chapters, k.src_page ?? 0, k.src_offset ?? 0) === p.i);
    if (!miennes.length) return aucune(p, toutes);
    seance(miennes, false);
  }
  function aucune(p, toutes) {
    const vide = !p.texte.trim();
    pane.replaceChildren(el('h2', 'page-titre', 'Tes cartes'), el('p', 'page-sous', vide ? 'Cette page est une image, sans texte pour faire des cartes.' : 'Zvi écrit les questions à partir de cette page. Tu y réponds ici ou dans Flashcards.'));
    if (vide) return;
    const prix = el('span', 'page-prix'), b = button('pap-btn fort page-go', 'Faire mes cartes', async () => {
      const { essai } = await iaInfos(sb).catch(() => ({}));
      if (!essai && window.renzviVerrou?.('L’IA')) return;
      b.disabled = true;
      b.textContent = 'Zvi écrit tes cartes…';
      const deck = p.c.title.slice(0, CARTES.deck), suite = p.c.chapters[p.i + 1];
      const r = await cartesParIA(sb, { c: p.c, deck, part: { ...p, cle: `${p.c.id}:${p.ch.page}.${p.ch.offset}:cartes${suite ? '' : '-fin'}` }, deja: toutes.filter(k => k.deck === deck) });
      if (r.data) cartesChanged();
      if (!p.ici('cartes')) return;
      if (!r.data) { b.disabled = false; b.textContent = 'Faire mes cartes'; return tell(r.message, true); }
      seance(r.data, false);
    });
    pied.replaceChildren(b, prix);
    void pagePrix(sb, 'cartes', p.texte, b, prix);
  }
  function seance(cartes, libre) {
    const moi = ++tour, file = libre ? [] : revisionsQueue(cartes).ids.map(id => cartes.find(k => k.id === id));
    if (!file.length) { libre = true; file.push(...cartes); }
    const total = file.length;
    let sues = 0, occupe = false;
    const montrer = () => {
      const k = file[0];
      if (!k) {
        pane.replaceChildren(el('h2', 'page-titre', 'C’est vu.'), el('p', 'page-sous', `${plural(total, 'carte')} ${total > 1 ? 'sues' : 'sue'} sur cette page.`));
        return pied.replaceChildren(button('pap-btn', 'Recommencer', () => seance(cartes, true)));
      }
      const trou = k.kind === 'trou', bloc = el('div', 'page-carte'), q = pageBrut(el('p', `page-question taille-${pageTaille(k.front, 60, 140)}`, k.front));
      if (trou) papTexte(q, k.front, cartesValidHoles(k.front, k.holes), { cache: true, muet: true });
      bloc.append(el('span', 'page-rang', `${sues + 1} sur ${total}`), q);
      pane.replaceChildren(bloc);
      const voir = button('pap-btn fort page-go', 'Voir la réponse', () => {
        if (trou) papTexte(q, k.front, cartesValidHoles(k.front, k.holes));
        else { const a = pageBrut(el('p', `page-reponse taille-${pageTaille(k.back, 45, 120)}`)); papTexte(a, k.back, [[0, k.back.length, 'jaune']]); bloc.append(a); a.scrollIntoView({ block: 'nearest' }); }
        const oui = button('pap-btn fort page-go', 'Je savais', () => repondre(true));
        pied.replaceChildren(button('pap-btn page-go', 'À revoir', () => repondre(false)), oui);
        oui.focus({ preventScroll: true });
      });
      pied.replaceChildren(voir);
      if (sues || total !== file.length) voir.focus({ preventScroll: true });
    };
    async function repondre(su) {
      if (occupe) return;
      const k = file[0];
      if (!libre && !k.vue) {
        occupe = true;
        const r = await cartesAnswer(sb, k, su ? RATING.good : RATING.again);
        occupe = false;
        if (moi !== tour) return;
        if (r === 'error') return tell('Ta réponse n’a pas été enregistrée. Vérifie ta connexion.', true);
        if (r === 'stale') return dessiner(); // la carte a changé ailleurs
        k.vue = true; // revue dans la même séance : on ne note qu'une fois
      }
      file.shift();
      if (su) sues++; else file.push(k);
      montrer();
    }
    montrer();
  }
  return { dessiner, arreter() { tour++; } };
}
