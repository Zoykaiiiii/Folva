// Bannière : une image plein cadre et quelques mots, pour décorer son tableau (Damien, 1er janv. 2027 : « juste bannière », chacun garde son fond).
// On en pose autant qu'on veut (MULTI_WIDGETS) ; la forme vient de la taille de la carte, comme pour tous les widgets.
// Enregistré dans widget_state : { image, mots?, lettre?, cadre? }. mots absent = la phrase de l'image ; '' = sans mots.
// Photo à soi : bucket privé « bannieres », un fichier par exemplaire, redessinée donc sans position GPS.
// Images : dessinées par code (maquette/bannieres), sans photo ni droits à citer. Utilise el, button, reduirePhoto, MAX_SOURCE_BYTES, lus à l'appel.
const BANNIERE = (() => {
  const MOTS_MAX = 120, COTE = 1600, POIDS = 900 * 1024;
  const IMAGES = [
    ['riviera-1', 'Coucher de soleil', 'Ailleurs, bientôt'], ['nuages-1', 'Nuages roses', 'Matin tranquille'], ['minuit-1', 'Ville la nuit', 'Encore une heure'],
    ['cosmos-1', 'Planète rose', 'Voir plus loin'], ['serre-1', 'Fleur et feuilles', 'Pousser doucement'], ['mono-1', 'Lignes', 'Une chose à la fois'],
    ['riviera-2', 'Voilier', 'Prendre le large'], ['nuages-2', 'Ciel clair', 'Respire'], ['minuit-2', 'Pleine lune', 'Mode nuit'],
    ['cosmos-2', 'Planète bleue', 'Faire de la place'], ['serre-2', 'Fleur', 'En pleine saison'], ['mono-2', 'Sphère', ''],
    // Papiers : la citation fait la bannière. Encre posée à même le papier, texte au milieu (Damien, 1er janv. 2027).
    ['papier-creme', 'Papier crème', 'L’argent est un outil. Le but, c’est la liberté.', '#1d1b18'], ['papier-noir', 'Papier noir', 'Avance en silence.', '#efece5'],
    ['papier-sauge', 'Papier sauge', 'Doucement, mais tous les jours.', '#20281f'], ['papier-bleu', 'Papier bleu', 'Moins de bruit, plus d’air.', '#1b2530'],
  ].map(([id, nom, mots, encre]) => ({ id, nom, mots, encre, src: `assets/banniere-${id}.jpg` }));
  const LETTRES = [
    ['serif', 'Élégante', '400 1em/1.05 "Instrument Serif",serif'], ['gras', 'Forte', '700 .86em/1.08 "Bricolage Grotesque",sans-serif'], ['affiche', 'Affiche', '700 .66em/1.15 Unbounded,sans-serif'],
    ['livre', 'Livre', '400 .84em/1.24 "Source Serif 4",Georgia,serif'], ['main', 'À la main', '400 .98em/1.05 "Gochi Hand",cursive'], ['pixel', 'Pixel', '500 .86em/1.1 "Pixelify Sans",sans-serif'],
  ].map(([id, nom, police]) => ({ id, nom, police }));
  const parId = (l, id) => l.find(x => x.id === id);
  // Relit ce qui est enregistré ; rang : chaque nouvel exemplaire commence avec une autre image.
  function lire(d, rang = 0) {
    const perso = d?.image === 'perso', image = perso ? 'perso' : (parId(IMAGES, d?.image) ?? IMAGES[rang % IMAGES.length]).id;
    return { image, ...(typeof d?.mots === 'string' && { mots: d.mots.slice(0, MOTS_MAX) }), lettre: (parId(LETTRES, d?.lettre) ?? parId(LETTRES, parId(IMAGES, image)?.encre ? 'livre' : 'serif')).id, cadre: Number.isInteger(d?.cadre) && d.cadre >= 0 && d.cadre <= 100 ? d.cadre : 50 };
  }
  return { MOTS_MAX, COTE, POIDS, IMAGES, LETTRES, parId, lire };
})();
if (typeof module !== 'undefined') module.exports = { BANNIERE };

function banniereWidget({ body, data, save, user, sb, face, open, apercu, instance = 'banniere' }) {
  const B = BANNIERE, chemin = `${user?.id}/${instance}.jpg`, bucket = () => sb.storage.from('bannieres');
  let o = B.lire(data, (Number(instance.split('--')[1]) || 1) - 1), photo = null, parti = false;
  const mots = () => o.mots ?? folvaT(B.parId(B.IMAGES, o.image)?.mots ?? '');
  const garder = plus => { o = { ...o, ...plus }; save(o); dessiner(); };

  // La même bannière sert sur la carte et dans l'aperçu de la vue ouverte.
  const toile = () => {
    const box = el('div', 'ban-toile'), img = Object.assign(el('img'), { alt: '', draggable: false }), texte = el('p', 'ban-mots'), dit = el('span');
    texte.append(dit);
    box.append(img, texte);
    return { box, maj() {
      const src = o.image === 'perso' ? photo : B.parId(B.IMAGES, o.image).src;
      if (src) { if (img.getAttribute('src') !== src) img.src = src; } else img.removeAttribute('src');
      img.style.objectPosition = `${o.cadre}% ${o.cadre}%`;
      dit.textContent = mots();
      texte.hidden = !mots();
      // Une longue citation s'écrit plus petit ; sur papier, l'encre remplace le blanc.
      const encre = B.parId(B.IMAGES, o.image)?.encre;
      box.classList.toggle('papier', !!encre);
      texte.style.color = encre ?? '';
      texte.style.setProperty('--t', Math.min(1, Math.sqrt(22 / (mots().length || 1))).toFixed(2));
      dit.style.font = B.parId(B.LETTRES, o.lettre).police;
      box.classList.toggle('sans-mots', !mots());
    } };
  };
  const carte = toile(), visage = el('div', 't-face ban-face');
  visage.append(carte.box);
  face(visage);
  if (apercu) { carte.maj(); return; }

  const vue = toile(), cadreVue = el('div', 'ban-vue'), reglages = el('div', 'ban-reglages');
  cadreVue.append(vue.box);
  const groupe = (nom, ...n) => { const g = el('div', 'ban-groupe'), t = el('p', 'ban-titre', nom); t.id = `ban-${instance}-${nom.length}${nom[0]}`; g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', t.id); g.append(t, ...n); return g; };
  const choix = (classe, liste, prendre, remplir) => {
    const box = el('div', classe), boutons = liste.map(x => { const b = button('', '', () => prendre(x)); b.ariaLabel = x.nom; remplir(b, x); box.append(b); return [b, x]; });
    return { box, maj: id => { for (const [b, x] of boutons) b.setAttribute('aria-pressed', x.id === id); } };
  };
  const images = choix('ban-images', B.IMAGES, x => garder({ image: x.id, ...(!!x.encre !== !!B.parId(B.IMAGES, o.image)?.encre && { lettre: x.encre ? 'livre' : 'serif' }) }), (b, x) => b.append(Object.assign(el('img'), { src: x.src, alt: '', loading: 'lazy', draggable: false })));
  const lettres = choix('ban-lettres', B.LETTRES, x => garder({ lettre: x.id }), (b, x) => { const a = el('span', '', 'Aa'); a.style.font = x.police; b.append(a); });

  const fichier = Object.assign(el('input'), { type: 'file', accept: 'image/*', hidden: true }), note = el('p', 'note');
  note.hidden = true;
  note.setAttribute('role', 'status');
  const dire = t => { note.textContent = t; note.hidden = !t; };
  const mienne = button('ghost ban-photo', 'Mettre ma photo', () => { dire(''); fichier.click(); });
  const retirer = button('link ban-retirer', 'Supprimer ma photo', async () => {
    retirer.disabled = true;
    const { error } = await bucket().remove([chemin]);
    retirer.disabled = false;
    if (error) return dire('Ta photo n’a pas pu être supprimée. Réessaie.');
    if (parti) return;
    poserPhoto(null);
    garder({ image: B.lire(null).image, lettre: 'serif' });
    mienne.focus();
  });
  function poserPhoto(blob) { if (photo) URL.revokeObjectURL(photo); photo = blob && URL.createObjectURL(blob); }
  fichier.onchange = async () => {
    const f = fichier.files[0];
    fichier.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) return dire('Choisis un fichier image (JPEG, PNG…).');
    if (f.size > MAX_SOURCE_BYTES) return dire('Cette image est trop lourde (30 Mo maximum).');
    mienne.disabled = true;
    mienne.textContent = 'Envoi…';
    try {
      const blob = await reduirePhoto(f, B.COTE, B.POIDS);
      if (!blob) throw new Error('image trop lourde');
      const { error } = await bucket().upload(chemin, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '0' });
      if (error) dire("L'envoi n'a pas abouti. Vérifie ta connexion et réessaie.");
      // Sur sa propre photo, pas de phrase toute faite : les mots déjà écrits restent.
      else if (!parti) { dire(''); poserPhoto(blob); garder({ image: 'perso', cadre: 50 }); }
    } catch { dire("Cette image n'a pas pu être lue. Essaie une photo JPEG ou PNG."); }
    mienne.disabled = false;
    dessiner();
  };

  const champ = Object.assign(el('textarea'), { rows: 3, maxLength: B.MOTS_MAX, placeholder: 'Sans mots, juste l’image', autocomplete: 'off' });
  champ.oninput = () => garder({ mots: champ.value });
  const etiquette = el('label', 'ban-groupe');
  etiquette.append(el('span', 'ban-titre', 'Tes mots'), champ);
  const cadrage = Object.assign(el('input'), { type: 'range', min: 0, max: 100, step: 1 });
  cadrage.oninput = () => garder({ cadre: Number(cadrage.value) });
  const cadrageBox = el('label', 'ban-groupe');
  cadrageBox.append(el('span', 'ban-titre', 'Cadrage'), cadrage);
  reglages.append(groupe('Image', images.box, mienne, retirer, fichier, note), etiquette, groupe('Lettres', lettres.box), cadrageBox);
  body.append(cadreVue, reglages);

  function dessiner() {
    carte.maj();
    vue.maj();
    images.maj(o.image);
    lettres.maj(o.lettre);
    if (champ !== document.activeElement) champ.value = mots();
    cadrage.value = o.cadre;
    if (!mienne.disabled) mienne.textContent = o.image === 'perso' ? 'Changer ma photo' : 'Mettre ma photo';
    retirer.hidden = o.image !== 'perso';
  }
  // L'aperçu garde les proportions de la carte posée : ce qu'on cadre est ce qu'on verra.
  const taille = new ResizeObserver(([{ contentRect: r }]) => { if (r.width && r.height) cadreVue.style.setProperty('--forme', (r.width / r.height).toFixed(3)); });
  taille.observe(visage);
  dessiner();
  if (o.image === 'perso') bucket().download(chemin).then(({ data: blob, error }) => {
    if (parti || photo) return;
    if (error || !blob) return dire('Ta photo n’a pas pu se charger.');
    poserPhoto(blob);
    dessiner();
  });
  return () => { parti = true; taille.disconnect(); poserPhoto(null); };
}
