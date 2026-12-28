// L'étagère de Cours, d'après la maquette validée par Damien le 23 déc. 2026 : un cahier par matière (depuis le 27 déc.), un
// intercalaire par chapitre (par page s'il n'y en a qu'un ; plein s'il est derrière toi), un ruban sur celui qu'on lit, et en
// bas l'endroit où la lecture s'est arrêtée. Un cahier s'ouvre sur sa matière : ses chapitres et leurs pages.
// Rien d'inventé : cartes à revoir, chapitres et extrait viennent des données. Textes posés avec textContent.
// Utilise el, button, plural (dashboard.html), cahierFold, cahierSubjectName (cahier.js), papDessin, papTexte (papeterie.js).

// Le passage à relire : la phrase où la lecture s'est arrêtée, coupée au mot vers 190 caractères, avec ses surlignages.
function etagereExtrait(page, pos, marques = []) {
  const debut = page.slice(0, pos);
  let a = Math.max(...['. ', '! ', '? ', '.\n', '\n'].map(s => { const i = debut.lastIndexOf(s); return i < 0 ? 0 : i + s.length; }), pos - 300, 0);
  while (/\s/.test(page[a] ?? '')) a++;
  let b = page.length;
  if (b - a > 190) {
    const large = page.slice(a, a + 190), phrase = large.search(/[.!?…](?=\s[^.!?…]*$)/);
    b = a + (phrase > 80 ? phrase + 1 : large.replace(/\s+\S*$/, '').length);
  }
  const traits = marques.map(m => [Math.max(m.pos, a) - a, Math.min(m.pos + m.length, b) - a, m.color]).filter(([x, y]) => x < y).sort((x, y) => x[0] - y[0]);
  // Deux surlignages qui se chevauchent : le premier suffit pour un extrait.
  return { texte: page.slice(a, b).trimEnd(), traits: traits.filter(([x], i) => !i || x >= traits[i - 1][1]) };
}

// Le cahier où se range un chapitre : sa matière. Un chapitre sans matière a son propre cahier.
const cahierLivre = c => !c ? null : c.subject === CAHIER_UNCLASSIFIED ? `cours:${c.id}` : c.subject;
// Un chapitre est derrière toi quand sa lecture a atteint sa dernière page.
const etagereLu = (c, lu) => !!lu && c.chapters.at(-1).id === lu.chapter;

function cahierEtagere({ course, courses, lecture, marques, loadText, importer, cartes, ouvrir, ouvrirLivre }) {
  const node = el('div', 'etagere');
  const cherche = Object.assign(el('input', 'etagere-cherche'), { type: 'search', placeholder: 'Chercher un chapitre', ariaLabel: 'Chercher un cours ou un chapitre', autocomplete: 'off', maxLength: 80 });
  const outils = el('div', 'etagere-outils');
  outils.append(cherche, button('pap-btn fort', 'Ajouter un cours', () => importer()));
  const rayon = el('div', 'etagere-rayon'), reprise = el('div', 'etagere-reprise');
  node.append(outils, rayon, reprise);
  let dues = new Map(), tour = 0;
  cherche.oninput = () => remplir();

  function livre([cle, liste], i) {
    const b = button('etagere-livre', '', () => ouvrirLivre(cle)), c = liste.find(x => x.id === course()?.id) ?? liste.at(-1);
    const lu = lecture(c), ici = c.id === course()?.id && !!lu, matiere = c.subject === CAHIER_UNCLASSIFIED ? '' : c.subject;
    b.dataset.couleur = i % 4;
    const n = liste.reduce((t, x) => t + (dues.get(x.id) ?? 0), 0);
    const mot = n ? `${plural(n, 'carte')} à revoir` : liste.length > 1 ? plural(liste.length, 'chapitre') : plural(c.chapters.length, 'page');
    b.ariaLabel = `Ouvrir ${matiere || c.title}, ${mot}`;
    const actuel = lu ? c.chapters.findIndex(ch => ch.id === lu.chapter) : -1;
    const lus = liste.length > 1 ? liste.map(x => etagereLu(x, lecture(x))) : c.chapters.map((_, k) => k < actuel);
    const onglets = el('span', 'etagere-onglets');
    // Au-delà de seize, un intercalaire en représente plusieurs.
    const montres = Math.min(16, lus.length);
    for (let k = 0; k < montres; k++) { const o = el('i'); if (lus.slice(Math.floor(k * lus.length / montres), Math.floor((k + 1) * lus.length / montres)).every(Boolean)) o.className = 'lu'; onglets.append(o); }
    const couv = el('span', 'etagere-couv');
    const nom = Object.assign(el('b', 'etagere-nom', matiere || c.title), { translate: false });
    // Un mot long (« Mathématiques ») rétrécit au lieu d'être coupé en deux.
    nom.style.setProperty('--mot', Math.max(.6, Math.min(1, 9.5 / Math.max(...nom.textContent.split(/\s+/).map(m => m.length)))));
    couv.append(nom, papDessin(`${matiere} ${liste[0].title}`.trim()));
    const sous = el('span', 'etagere-sous');
    sous.append(Object.assign(el('b', '', c.title), { translate: false }), el('span', '', mot));
    b.append(onglets, couv, ...(ici ? [el('i', 'etagere-ruban')] : []), sous);
    return b;
  }
  function remplir() {
    const tous = courses(), q = cahierFold(cherche.value.trim());
    node.classList.toggle('etagere-vide', !tous.length);
    if (!tous.length) return vide();
    if (q.length >= 2) {
      const trouves = tous.flatMap(c => {
        const partout = cahierFold(`${c.title} ${c.subject}`).includes(q);
        return c.chapters.flatMap((ch, i) => partout || cahierFold(ch.title).includes(q) ? [{ c, ch, i }] : []);
      }).slice(0, 60);
      const liste = el('div', 'etagere-trouves');
      liste.append(...(trouves.length ? trouves.map(({ c, ch, i }) => {
        const b = button('etagere-trouve', '', () => { cherche.value = ''; ouvrir(c.id, i); });
        b.append(...[el('b', '', ch.title), el('span', '', c.title)].map(x => Object.assign(x, { translate: false })));
        return b;
      }) : [el('p', 'etagere-rien', `Aucune page ne s’appelle « ${cherche.value.trim()} ».`)]));
      return rayon.replaceChildren(liste);
    }
    const livres = new Map();
    for (const c of tous) livres.set(cahierLivre(c), [...(livres.get(cahierLivre(c)) ?? []), c]);
    // Le cahier en cours d'abord ; les couleurs suivent l'ordre d'ajout, elles ne changent donc jamais de cahier.
    const ouvert = cahierLivre(course());
    rayon.replaceChildren(...[...livres].map((l, i) => [l, i]).sort((a, b) => (b[0][0] === ouvert) - (a[0][0] === ouvert) || b[1] - a[1]).map(([l, i]) => livre(l, i)));
  }
  function vide() {
    const cahier = el('div', 'etagere-blanc'), mots = el('div', 'etagere-debut'), rang = el('div', 'etagere-rang');
    cahier.setAttribute('aria-hidden', 'true');
    cahier.append(el('i'), el('i'));
    const drive = button('pap-btn ajout-drive', '', () => window.renzviVerrouWorker?.('Google Drive') || importer('drive'));
    drive.append(window.folvaInteg?.logo('drive') ?? cahierDriveIcon(), el('span', '', 'Google Drive'), ...(window.folvaInteg ? [window.folvaInteg.etiquetteWorker()] : []));
    rang.append(button('pap-btn fort', 'Choisir un fichier', () => importer('pdf')), button('pap-btn', 'Coller un texte', () => importer('texte')), drive);
    mots.append(el('p', '', 'Pose ton premier cours ici'), rang);
    rayon.replaceChildren(cahier, mots);
  }
  async function reprendre(moi) {
    const c = course(), lu = c && lecture(c), i = lu ? c.chapters.findIndex(ch => ch.id === lu.chapter) : -1;
    reprise.replaceChildren();
    if (i < 0 || !c.text_chars) return;
    const [texte, notes] = await Promise.all([loadText(c), marques(c)]).catch(() => []);
    if (moi !== tour || !texte) return;
    const ch = c.chapters[i], page = lu.p ?? ch.page;
    let pos = lu.o ?? ch.offset;
    // Au tout début du chapitre, on saute sa ligne de titre.
    const ligne = /^[^\n]*\n+/.exec((texte.pages[page] ?? '').slice(pos))?.[0];
    if (ligne && ligne.length < 130 && cahierFold(ligne.trim()).endsWith(cahierFold(ch.title))) pos += ligne.length;
    const { texte: extrait, traits } = etagereExtrait(texte.pages[page] ?? '', pos, notes.marks.filter(m => m.kind === 'passage' && m.surligne && m.page === page));
    if (!extrait) return;
    const mots = el('div', 'etagere-mots'), p = el('p', 'etagere-extrait');
    p.translate = false;
    papTexte(p, extrait, traits);
    mots.append(el('b', '', 'Ta lecture s’est arrêtée ici'), p);
    reprise.append(mots, button('pap-btn', 'Reprendre', () => ouvrir(c.id)));
  }
  return { node, dessiner() {
    const moi = ++tour;
    remplir();
    reprendre(moi);
    cartes().then(all => {
      if (moi !== tour) return;
      dues = new Map(courses().map(c => { const q = revisionsQueue(all.filter(x => x.course_id === c.id)); return [c.id, q.due + q.fresh]; }));
      remplir();
    }, () => {}); // sans les cartes, l'étagère montre le nombre de chapitres
  } };
}

// Une matière ouverte : chaque chapitre, ses pages, et le bouton pour en ajouter une. Sous le titre d'une page, le premier
// passage que la personne y a surligné, sinon les premiers mots du cours.
function cahierMatiere({ courses, marques, loadText, pane, ouvrir, ajouter, ranger }) {
  let tour = 0, vus = null;
  const brut = n => Object.assign(n, { translate: false });
  const court = t => { t = t.replace(/\s+/g, ' ').trim(); return t.length <= 46 ? t : `${t.slice(0, 44).replace(/\s+\S*$/, '')}…`; };
  function premiersMots(texte, c, i) {
    const parts = cahierSlices(texte.pages, c.chapters[i], c.chapters[i + 1]).slice(0, 2);
    const lignes = parts.map(s => texte.pages[s.page].slice(s.start, Math.min(s.end, s.start + 600))).join('\n').split('\n').map(l => l.replace(/^#+\s*/, '').trim()).filter(Boolean);
    if (lignes[0] && cahierFold(lignes[0]).endsWith(cahierFold(c.chapters[i].title))) lignes.shift();
    return court(lignes[0] ?? '');
  }
  async function remplir(c, extraits, moi) {
    const [texte, { marks }] = await Promise.all([loadText(c).catch(() => null), marques(c)]).catch(() => [null, { marks: [] }]);
    if (moi !== tour) return;
    extraits.forEach((n, i) => {
      const m = marks.filter(x => x.kind === 'passage' && x.surligne && cahierChapterAt(c.chapters, x.page, x.pos) === i).sort((a, b) => a.page - b.page || a.pos - b.pos)[0];
      const t = m ? court(m.quote) : texte ? premiersMots(texte, c, i) : '';
      papTexte(n, t, m ? [[0, t.length, m.color]] : []);
    });
  }
  return { dessiner(cle) {
    const moi = ++tour, liste = courses().filter(c => cahierLivre(c) === cle), seul = cle?.startsWith('cours:') && liste[0];
    vus?.disconnect();
    const tete = el('div', 'matiere-tete');
    tete.append(brut(el('h2', 'page-titre', seul ? seul.title : cle ?? '')), seul
      ? button('pap-btn', 'Choisir la matière', () => ranger(seul))
      : button('pap-btn', 'Nouveau chapitre', () => ajouter({ nouveau: cle })));
    // Les textes ne sont lus que pour les chapitres qu'on voit.
    const aRemplir = new Map(), io = vus = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); aRemplir.get(e.target)(); } }, { root: pane, rootMargin: '200px' });
    pane.replaceChildren(tete, ...liste.map(c => {
      const s = el('section', 'matiere-chapitre'), pages = el('div', 'matiere-pages'), extraits = [];
      c.chapters.forEach((ch, i) => {
        const b = button('matiere-page', '', () => ouvrir(c.id, i)), extrait = brut(el('span', 'matiere-extrait'));
        extraits.push(extrait);
        b.append(brut(el('b', '', ch.title)), extrait);
        pages.append(b);
      });
      const plus = button('matiere-plus', '', () => ajouter({ course: c }));
      plus.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></i>';
      plus.append(el('span', '', 'Ajouter une page'));
      plus.ariaLabel = `Ajouter une page à ${c.title}`;
      s.append(...(seul ? [] : [brut(el('h3', '', c.title))]), pages, plus);
      aRemplir.set(s, () => remplir(c, extraits, moi));
      io.observe(s);
      return s;
    }));
  } };
}
