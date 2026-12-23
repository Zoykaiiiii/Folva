// L'étagère de Cours, d'après la maquette validée par Damien le 23 déc. 2026 : un cahier par cours, un intercalaire par
// chapitre (plein s'il est derrière toi), un ruban sur le cours en cours, et en bas l'endroit où la lecture s'est arrêtée.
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

function cahierEtagere({ course, courses, lecture, marques, loadText, importer, cartes, ouvrir }) {
  const node = el('div', 'etagere');
  const cherche = Object.assign(el('input', 'etagere-cherche'), { type: 'search', placeholder: 'Chercher un chapitre', ariaLabel: 'Chercher un cours ou un chapitre', autocomplete: 'off', maxLength: 80 });
  const outils = el('div', 'etagere-outils');
  outils.append(cherche, button('pap-btn fort', 'Ajouter un cours', () => importer()));
  const rayon = el('div', 'etagere-rayon'), reprise = el('div', 'etagere-reprise');
  node.append(outils, rayon, reprise);
  let dues = new Map(), tour = 0;
  cherche.oninput = () => remplir();

  function livre(c, i) {
    const b = button('etagere-livre', '', () => ouvrir(c.id)), lu = lecture(c), ici = c.id === course()?.id && !!lu;
    b.dataset.couleur = i % 4;
    const n = dues.get(c.id) ?? 0, mot = n ? `${plural(n, 'carte')} à revoir` : plural(c.chapters.length, 'chapitre');
    b.ariaLabel = `Ouvrir ${c.title}, ${mot}`;
    const onglets = el('span', 'etagere-onglets'), actuel = lu ? c.chapters.findIndex(ch => ch.id === lu.chapter) : -1;
    // Au-delà de seize chapitres, un intercalaire en représente plusieurs.
    const montres = Math.min(16, c.chapters.length);
    for (let k = 0; k < montres; k++) { const o = el('i'); if ((k + 1) * c.chapters.length / montres <= actuel) o.className = 'lu'; onglets.append(o); }
    const matiere = c.subject === CAHIER_UNCLASSIFIED ? '' : cahierSubjectName(c.subject);
    const couv = el('span', 'etagere-couv');
    const nom = el('b', 'etagere-nom', matiere || c.title);
    // Un mot long (« Mathématiques ») rétrécit au lieu d'être coupé en deux.
    nom.style.setProperty('--mot', Math.max(.6, Math.min(1, 9.5 / Math.max(...nom.textContent.split(/\s+/).map(m => m.length)))));
    couv.append(nom, papDessin(`${matiere} ${c.title}`.trim()));
    const sous = el('span', 'etagere-sous');
    sous.append(el('b', '', c.title), el('span', '', mot));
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
        b.append(el('b', '', ch.title), el('span', '', c.title));
        return b;
      }) : [el('p', 'etagere-rien', `Aucun chapitre ne s’appelle « ${cherche.value.trim()} ».`)]));
      return rayon.replaceChildren(liste);
    }
    // Le cours en cours d'abord ; les couleurs suivent l'ordre d'ajout, elles ne changent donc jamais de cahier.
    const id = course()?.id;
    rayon.replaceChildren(...tous.map((c, i) => [c, i]).sort((a, b) => (b[0].id === id) - (a[0].id === id) || b[1] - a[1]).map(([c, i]) => livre(c, i)));
  }
  function vide() {
    const cahier = el('div', 'etagere-blanc'), mots = el('div', 'etagere-debut'), rang = el('div', 'etagere-rang');
    cahier.setAttribute('aria-hidden', 'true');
    cahier.append(el('i'), el('i'));
    const drive = button('pap-btn', 'Google Drive', () => window.renzviVerrouWorker?.('Google Drive') || importer('drive'));
    if (window.folvaInteg) drive.append(window.folvaInteg.etiquetteWorker());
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
