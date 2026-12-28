// Cours : ajouter une page à un chapitre, ou un nouveau chapitre, en plein écran (maquette validée par Damien le 27 déc. 2026).
// Étapes : d'où vient la page (photos, fichier, texte, Google Drive), les photos, « Relis vite », puis le chapitre où la ranger.
// Les photos sont lues par l'IA, une par une, un crédit chacune. Rien n'est enregistré avant la dernière étape : une photo déjà
// lue n'est jamais payée deux fois. Le texte lu vient de l'IA et des gens : toujours posé avec textContent.
// Utilise el, button, plural (dashboard.html), cahier.js (api), fichiers.js, ia.js, papeterie.js.
const AJOUT = { photos: 10, cote: 1600 };

// Une photo, réduite et tournée dans le bon sens, prête à montrer, à lire et à garder.
async function ajoutPhoto(fichier) {
  let b;
  try { b = await createImageBitmap(fichier); } catch { throw cahierUserError(renzviT('photoIllisible', fichier.name)); }
  const k = Math.min(1, AJOUT.cote / Math.max(b.width, b.height)), width = Math.round(b.width * k), height = Math.round(b.height * k);
  const canvas = Object.assign(document.createElement('canvas'), { width, height }), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height); ctx.drawImage(b, 0, 0, width, height);
  b.close();
  return { fichier, canvas, src: canvas.toDataURL('image/jpeg', .8), width, height };
}
// Le schéma d'une page, découpé dans la photo. cadre : [haut, gauche, bas, droite] en millièmes, avec un peu d'air autour.
function ajoutSchema({ canvas, width, height }, [haut, gauche, bas, droite]) {
  const x = Math.max(0, gauche - 15) / 1000 * width, y = Math.max(0, haut - 15) / 1000 * height;
  const w = Math.round(Math.min(1000, droite + 15) / 1000 * width - x), h = Math.round(Math.min(1000, bas + 15) / 1000 * height - y);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  c.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);
  return { src: c.toDataURL('image/jpeg', .85), width: w, height: h };
}

function cahierAjout({ pane, pied, api, sb, quitter }) {
  let dest = null, preset = {}, etape = null, suite = [], photos = [], rang = 0, lu = null, choix = null, travail = null, armeJusqua = 0, picker = null;
  const tactile = matchMedia('(pointer:coarse)');
  const brut = n => Object.assign(n, { translate: false });
  const statut = el('p', 'ajout-statut');
  statut.setAttribute('role', 'status');
  const dire = (texte, mal = false) => { statut.textContent = texte; statut.classList.toggle('mal', mal); };
  const titre = t => el('h2', 'page-titre', t);
  const fort = (t, fn) => button('pap-btn fort page-go', t, fn);
  const dans = () => {
    const p = el('p', 'page-sous');
    if (!dest) p.textContent = 'Tu choisis le chapitre juste après.';
    else p.append(el('span', '', 'Dans '), brut(el('b', '', [dest.course?.subject ?? dest.subject, dest.course?.title ?? dest.title].filter(x => x && x !== CAHIER_UNCLASSIFIED).join(', '))));
    return p;
  };
  function poser(contenu, bas = []) {
    dire('');
    pane.replaceChildren(...contenu, statut);
    pied.replaceChildren(...bas);
    pane.scrollTop = 0;
  }
  const ECRANS = { nom: ecranNom, source: ecranSource, texte: ecranTexte, photos: ecranPhotos, verif: ecranVerif, ranger: ecranRanger };
  function aller(e, retour = true) {
    if (retour && etape) suite.push(etape);
    etape = e;
    ECRANS[e]();
  }

  // Un travail à la fois : les boutons attendent, une erreur est dite sur place, l'étape reste ouverte.
  async function faire(fn, message = '') {
    if (travail) return;
    const moi = travail = new AbortController(), arret = button('pap-lien', 'Annuler', () => moi.abort());
    const bloques = [...pane.querySelectorAll('button,input,textarea'), ...pied.querySelectorAll('button')].filter(b => !b.disabled);
    for (const b of bloques) b.disabled = true;
    pied.append(arret);
    dire(message);
    try { await fn(moi.signal, () => arret.remove()); }
    catch (err) {
      if (travail !== moi) return;
      if (moi.signal.aborted || err?.name === 'AbortError') dire('Annulé. Rien n’a été enregistré.');
      else { if (!err?.user && !err?.drive) console.error(err); dire(err?.drive ? renzviT(...err.drive) : err?.user ? err.message : renzviT('fichierIllisible'), true); }
    } finally {
      if (travail === moi) { travail = null; arret.remove(); for (const b of bloques) b.disabled = false; }
    }
  }

  // --- Le nom d'un nouveau chapitre ----------------------------------------------------------------------------------
  function champ(nom, valeur, max) {
    return Object.assign(el('input', 'ajout-champ'), { type: 'text', ariaLabel: nom, placeholder: nom, value: valeur ?? '', maxLength: max, autocomplete: 'off' });
  }
  function ecranNom() {
    const f = el('form', 'ajout-nom'), nom = champ('Nom du chapitre', dest.title, CAHIER.title);
    f.append(nom);
    f.onsubmit = e => {
      e.preventDefault();
      const title = nom.value.trim();
      if (!title) { dire('Donne un nom à ton chapitre.', true); return nom.focus(); }
      // La place est vérifiée ici : personne ne fait lire ses photos pour apprendre ensuite que le chapitre ne rentre pas.
      faire(async () => { await api.place(); dest.title = title; aller('source'); });
    };
    const p = el('p', 'page-sous');
    if (dest.subject !== CAHIER_UNCLASSIFIED) p.append(el('span', '', 'Dans '), brut(el('b', '', dest.subject)));
    poser([titre('Nouveau chapitre'), p, f], [fort('Continuer', () => f.requestSubmit())]);
    nom.focus({ preventScroll: true });
  }

  // --- D'où vient la page --------------------------------------------------------------------------------------------
  function fichiers(accept, plusieurs, capture) {
    const f = Object.assign(document.createElement('input'), { type: 'file', hidden: true, accept, multiple: plusieurs });
    if (capture) f.setAttribute('capture', 'environment');
    f.onchange = () => { const l = [...f.files]; f.value = ''; recevoir(l); };
    return f;
  }
  function recevoir(liste) {
    if (!liste.length) return;
    if (liste.every(f => fichierType(f) === 'photo')) return ajouterPhotos(liste);
    faire(async (signal, figer) => { lu = await api.lire({ fichiers: liste }, dire, signal); await suivant(figer); }, 'Lecture du fichier…');
  }
  function ecranSource() {
    const images = 'image/jpeg,image/png,image/webp,image/heic', photo = fichiers(images, !tactile.matches, tactile.matches), galerie = fichiers(images, true), doc = fichiers(FICHIERS.accept, true);
    const p = el('div', 'ajout-photo'), mots = el('div', 'ajout-mots'), prendre = fort(tactile.matches ? 'Prendre une photo' : 'Choisir des photos', () => photo.click()), exemple = el('div', 'ajout-exemple');
    prendre.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z"/></svg>');
    exemple.setAttribute('aria-hidden', 'true');
    const langue = folvaLocale === 'fr-FR' ? 'fr' : 'en';
    exemple.append(...[1, 2].map(n => Object.assign(el('img'), { src: `study/cahier-photo-${langue}-${n}.jpg`, alt: '', width: 540, height: 800 })));
    mots.append(el('p', '', 'Prends ton cahier en photo, Folva le lit.'), prendre);
    p.append(mots, exemple);
    const rang = el('div', 'ajout-rang'), drive = button('pap-btn ajout-drive', '', choisirDrive);
    drive.append(window.folvaInteg?.logo('drive') ?? cahierDriveIcon(), el('span', '', 'Google Drive'), ...(window.folvaInteg ? [window.folvaInteg.etiquetteWorker()] : []));
    rang.append(...(tactile.matches ? [button('pap-btn', 'Choisir dans mes photos', () => galerie.click())] : []), button('pap-btn ajout-doc', 'Choisir un fichier', () => doc.click()), button('pap-btn', 'Coller un texte', () => aller('texte')), drive, el('span', 'ajout-aide', tactile.matches ? 'PDF, Word, PowerPoint ou Excel' : 'PDF, Word, PowerPoint, Excel, ou dépose tout ici'), photo, galerie, doc);
    poser([titre(dest ? 'Ajoute une page' : 'Ajoute ton cours'), dans(), p, rang]);
    void preparerDrive();
  }
  pane.addEventListener('dragover', e => { if (etape === 'source' || etape === 'photos') e.preventDefault(); });
  pane.addEventListener('drop', e => { if (etape !== 'source' && etape !== 'photos') return; e.preventDefault(); if (!travail) recevoir([...e.dataTransfer.files]); });

  const reglages = () => Object.fromEntries(['client-id', 'api-key', 'project-number'].map(k => [k, document.querySelector(`meta[name="flowzvi-drive-${k}"]`)?.content]));
  // Prêt avant l'appui : sinon le navigateur bloque la fenêtre de Google.
  async function preparerDrive() {
    if (picker || !Object.values(reglages()).every(Boolean)) return;
    try { const m = await import('./drive-picker.js'); await m.preparePicker(); picker = m; } catch {}
  }
  function choisirDrive() {
    if (window.renzviVerrouWorker?.('Google Drive')) return;
    const r = reglages();
    if (!Object.values(r).every(Boolean)) return dire(renzviT('driveNotConfigured'), true);
    if (!picker) return faire(async () => {
      await preparerDrive();
      if (!picker) throw cahierUserError(renzviT('driveUnavailable'));
      dire('Google Drive est prêt. Appuie encore sur son bouton.');
    });
    faire(async (signal, figer) => {
      const f = await picker.pickPdf({ clientId: r['client-id'], apiKey: r['api-key'], projectNumber: r['project-number'], locale: document.documentElement.lang.split('-')[0] }, signal, { suspend() {}, resume() {} }, CAHIER.pdfBytes);
      if (!f) return dire('');
      dire(renzviT('driveDownloading'));
      lu = await api.lire({ drive: f }, dire, signal);
      await suivant(figer);
    }, renzviT('driveOpening'));
  }

  // --- Un texte collé ------------------------------------------------------------------------------------------------
  function ecranTexte() {
    const t = Object.assign(el('textarea', 'ajout-texte'), { ariaLabel: renzviT('courseText'), placeholder: 'Colle ton texte ici', maxLength: CAHIER.textBytes / 2, value: preset.text ?? '' });
    poser([titre('Colle ton texte'), dans(), t], [fort('Continuer', () => faire(async (signal, figer) => { lu = await api.lire({ texte: t.value }, dire, signal);
      // Une première ligne courte, sans point, est le titre de la page.
      const [une, ...suite] = t.value.trim().split('\n');
      if (suite.length && une.length <= 80 && !/[.!?;:,]\s*$/.test(une)) lu.titre ||= une.replace(/^#+\s*/, '').trim();
      await suivant(figer); }))]);
    t.focus({ preventScroll: true });
  }

  // --- Les photos ----------------------------------------------------------------------------------------------------
  function ajouterPhotos(liste) {
    faire(async signal => {
      if (photos.length + liste.length > FICHIERS.photos) throw cahierUserError(renzviT('tropDePhotos', FICHIERS.photos));
      const neuves = [];
      for (const f of liste) { neuves.push(await ajoutPhoto(f)); signal.throwIfAborted(); }
      photos.push(...neuves);
      if (etape === 'photos') ecranPhotos(); else aller('photos');
    }, 'Je prépare tes photos…');
  }
  function ecranPhotos() {
    const grille = el('div', 'ajout-photos'), plus = fichiers('image/jpeg,image/png,image/webp,image/heic', true);
    photos.forEach((p, i) => {
      const f = el('figure', ''), retirer = button('pap-lien', 'Retirer', () => { photos.splice(i, 1); photos.length ? ecranPhotos() : reculer(); }), bas = el('figcaption');
      retirer.ariaLabel = `Retirer la page ${i + 1}`;
      bas.append(el('span', '', `Page ${i + 1}`), retirer);
      f.append(Object.assign(el('img'), { src: p.src, alt: '' }), bas);
      grille.append(f);
    });
    const encore = button('ajout-encore', 'Ajouter une page', () => plus.click());
    encore.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>');
    grille.append(encore, plus);
    const prix = el('span', 'page-prix'), lire = fort('Lire mes photos', lirePhotos), garder = button('pap-lien ajout-garder', 'Garder les photos sans les lire', garderPhotos);
    const trop = photos.length > AJOUT.photos;
    lire.disabled = trop;
    poser([titre(photos.length > 1 ? `Tes ${photos.length} photos` : 'Ta photo'), grille], [lire, prix, garder]);
    if (trop) prix.textContent = `L’IA lit ${AJOUT.photos} photos à la fois.`;
    else {
      const n = photos.filter(p => !p.lu).length;
      prix.textContent = 'Tu relis avant d’enregistrer.';
      if (n) iaInfos(sb).then(({ grille: g }) => { const c = iaCout(g, 'photo', 1); if (c) prix.textContent = `${plural(c.credits * n, 'crédit')}. Tu relis avant d’enregistrer.`; }, () => {});
    }
  }
  function lirePhotos() {
    if (window.renzviVerrou?.('L’IA')) return;
    faire(async signal => {
      for (const [i, p] of photos.entries()) {
        if (p.lu) continue;
        dire(photos.length > 1 ? `Lecture de la photo ${i + 1} sur ${photos.length}…` : 'Lecture de ta photo…');
        p.travail ??= crypto.randomUUID();
        const r = await iaDemander(sb, { travail: p.travail, type: 'photo', texte: 'photo', image: p.src }, signal);
        signal.throwIfAborted();
        // Coupure : la même demande repartira, déjà payée. Refus : une nouvelle demande, puisque l'ancienne est rendue.
        if (!r.ok) { if (r.raison !== 'reseau') p.travail = null; throw cahierUserError(photos.length > 1 ? `Photo ${i + 1} : ${r.message}` : r.message); }
        const corps = r.resultat.texte.replace(/^#+[ \t]*([^\n]*)\n*/, (m, t) => { p.titre = t.trim(); return ''; }).replace(/^#+[ \t]+/gm, '');
        Object.assign(p, { lu: true, titre: p.titre || r.resultat.titre || '', texte: corps, doutes: r.resultat.doutes ?? [], schemas: (r.resultat.schemas ?? []).map(s => ajoutSchema(p, s.cadre)) });
      }
      rang = 0;
      aller('verif');
    });
  }
  // Sans l'IA : les photos restent des images, sans texte à surligner.
  function garderPhotos() {
    faire(async (signal, figer) => {
      if (dest?.course) lu = { pages: photos.map(() => ''), images: photos.map((p, page) => ({ page, offset: 0, src: p.src, width: p.width, height: p.height })), entrees: photos.map((p, page) => ({ title: `Page ${page + 1}`, page, offset: 0 })), titre: '' };
      else lu = await api.lire({ fichiers: photos.map(p => p.fichier) }, dire, signal);
      await suivant(figer);
    });
  }

  // --- Relire ce que l'IA a lu ---------------------------------------------------------------------------------------
  function ecranVerif() {
    const p = photos[rang], boite = el('div', 'ajout-verif'), droite = el('div', 'ajout-lu'), nom = champ('Titre de la page', p.titre, CAHIER.chapterTitle);
    nom.classList.add('ajout-titre');
    nom.oninput = () => { p.titre = nom.value; };
    const texte = brut(el('div', 'ajout-corps', p.texte)), doute = el('div', 'ajout-doute');
    try { texte.contentEditable = 'plaintext-only'; } catch { texte.contentEditable = 'true'; }
    texte.setAttribute('role', 'textbox');
    texte.setAttribute('aria-multiline', 'true');
    texte.ariaLabel = 'Texte lu sur la photo';
    texte.oninput = () => { p.texte = texte.innerText; };
    // Le mot dont l'IA doute est marqué dans le texte ; on choisit le bon, puis le suivant arrive.
    function douter() {
      const d = p.doutes[0];
      doute.hidden = !d;
      if (!d) return;
      const mot = new RegExp(`(?<![\\p{L}\\p{N}])${d.lu.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').exec(p.texte);
      if (!mot) { p.doutes.shift(); return douter(); }
      const marque = el('mark', 'ajout-mot', d.lu);
      texte.replaceChildren(p.texte.slice(0, mot.index), marque, p.texte.slice(mot.index + d.lu.length));
      doute.replaceChildren(el('span', '', 'Un mot mal lu ? Choisis le bon.'), ...d.propositions.map((x, i) => brut(button(`pap-btn${i ? '' : ' fort'}`, x, () => {
        const ou = texte.contains(marque) ? marque : null;
        if (ou) { ou.replaceWith(x); texte.normalize(); p.texte = texte.innerText; }
        p.doutes.shift();
        douter();
      }))));
    }
    const dernier = rang === photos.length - 1;
    const go = fort(!dernier ? 'Continuer' : dest?.course ? photos.length > 1 ? 'Ajouter les pages' : 'Ajouter la page' : dest ? 'Créer le chapitre' : 'Continuer', () => {
      p.texte = texte.innerText;
      if (!dernier) { rang++; return ecranVerif(); }
      faire(async (signal, figer) => { assembler(); await suivant(figer); });
    });
    const vue = el('div', 'ajout-vue');
    vue.append(Object.assign(el('img'), { src: p.src, alt: 'Ta photo' }));
    droite.append(titre('Relis vite'), nom, texte, doute);
    boite.append(vue, droite);
    poser([boite], [go, ...(photos.length > 1 ? [el('span', 'page-prix', `Page ${rang + 1} sur ${photos.length}`)] : [])]);
    douter();
  }
  // Les photos relues deviennent des pages : une photo, une page, avec son schéma au début du texte.
  function assembler() {
    const pages = [], images = [], entrees = [];
    photos.forEach((p, page) => {
      const nom = p.titre.trim() || `Page ${page + 1}`, tete = `# ${nom}\n\n`;
      pages.push(cahierClean(tete + p.texte.trim()));
      entrees.push({ title: nom, page, offset: 0 });
      images.push(...p.schemas.map(s => ({ ...s, page, offset: Math.min(tete.length, pages[page].length - 1) })));
    });
    lu = { pages, images, entrees, titre: photos.length === 1 ? entrees[0].title : '' };
  }

  // --- Où la ranger --------------------------------------------------------------------------------------------------
  async function suivant(figer) {
    if (!dest) return aller('ranger');
    figer(); // l'envoi est court : l'interrompre laisserait un chapitre à moitié enregistré
    dire(renzviT('importSaving'));
    if (dest.course) await api.ajouterPages(dest.course, lu);
    else await api.creerChapitre(dest, lu);
    vider();
  }
  function ecranRanger() {
    const cours = api.courses(), matieres = [...new Set(cours.map(c => c.subject))];
    choix ??= { subject: preset.subject && !matieres.includes(preset.subject) ? null : preset.subject ?? api.course()?.subject ?? matieres.at(-1) ?? null, libre: preset.subject ?? '', id: null, title: preset.title ?? lu.titre };
    const pastilles = el('div', 'ajout-matieres'), liste = el('div', 'ajout-chapitres'), go = fort('', () => {
      const c = cours.find(x => x.id === choix.id);
      if (!c && !choix.title.trim()) { dire('Donne un nom à ton chapitre.', true); return liste.querySelector('input')?.focus(); }
      dest = c ? { course: c } : { subject: choix.subject ?? (choix.libre.trim() || CAHIER_UNCLASSIFIED), title: choix.title.trim() };
      faire(async (signal, figer) => { try { await suivant(figer); } catch (e) { dest = null; throw e; } });
    });
    const nommer = () => { const c = cours.find(x => x.id === choix.id); go.replaceChildren(...(c ? [el('span', '', 'Ranger dans '), brut(el('span', '', c.title))] : ['Créer le chapitre'])); };
    function dessiner() {
      pastilles.replaceChildren(...matieres.map(m => { const b = brut(button(`pap-btn${m === choix.subject ? ' fort' : ''}`, cahierSubjectName(m), () => { choix.subject = m; choix.id = null; dessiner(); })); b.setAttribute('aria-pressed', m === choix.subject); return b; }));
      if (matieres.length) { const b = button(`pap-btn${choix.subject === null ? ' fort' : ''}`, 'Autre matière', () => { choix.subject = null; choix.id = null; dessiner(); pastilles.querySelector('input').focus(); }); b.setAttribute('aria-pressed', choix.subject === null); pastilles.append(b); }
      if (choix.subject === null) { const m = champ('Matière', choix.libre, CAHIER.subject); m.oninput = () => { choix.libre = m.value; }; pastilles.append(m); }
      const options = cours.filter(c => c.subject === choix.subject).map(c => { const b = brut(button('ajout-chapitre', c.title, () => { choix.id = c.id; dessiner(); })); b.setAttribute('aria-pressed', c.id === choix.id); return b; });
      if (choix.id) options.push(button('ajout-chapitre', 'Nouveau chapitre', () => { choix.id = null; dessiner(); liste.querySelector('input').focus(); }));
      else { const n = champ('Nom du chapitre', choix.title, CAHIER.title); n.classList.add('ajout-chapitre'); n.oninput = () => { choix.title = n.value; }; options.push(n); }
      liste.replaceChildren(...options);
      nommer();
    }
    dessiner();
    poser([titre('Dans quel chapitre ?'), pastilles, liste], [go]);
  }

  // --- Retour, sortie ------------------------------------------------------------------------------------------------
  function vider() { lu?.pdf?.task.destroy().catch(() => {}); travail?.abort(); travail = null; dest = lu = choix = etape = null; suite = []; photos = []; rang = 0; preset = {}; }
  // Rend true quand il reste une étape avant celle-ci.
  function reculer() {
    if (travail) return true;
    if (etape === 'verif' && rang > 0) { rang--; ecranVerif(); return true; }
    const avant = suite.pop();
    if (!avant) return false;
    etape = avant;
    ECRANS[avant]();
    return true;
  }
  return {
    actif: () => !!etape,
    ouvrir(p = {}) {
      vider();
      preset = p;
      dest = p.course ? { course: p.course } : p.nouveau ? { subject: p.nouveau, title: '' } : null;
      aller(p.nouveau ? 'nom' : p.text || p.choix === 'texte' ? 'texte' : 'source');
      if (p.choix === 'pdf') pane.querySelector('.ajout-doc').click();
      if (p.choix === 'drive') pane.querySelector('.ajout-drive').focus({ preventScroll: true });
    },
    retour() { if (!reculer() && this.peutQuitter()) { vider(); quitter(); } },
    // Des photos lues ont été payées : on ne les perd pas sur un appui de travers.
    peutQuitter() {
      if (!photos.some(p => p.lu) || performance.now() < armeJusqua) return true;
      armeJusqua = performance.now() + 4000;
      dire('Tes photos déjà lues seront perdues. Appuie encore pour quitter.', true);
      return false;
    },
    vider,
  };
}
