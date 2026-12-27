// Agenda : un calendrier personnel. Données dans widget_state, ligne « agenda » : { events, modeles, sources, importes }.
// Heures « murales » de l'appareil (voir quotidien/core.js). Pas de rappel ni de notification (rien ne tourne quand
// l'appli est fermée, donc on n'en promet pas).
// Import en lecture seule par lien .ics (Apple, emploi du temps, autre) : la fonction serveur « agenda » lit le
// lien ; ses rendez-vous vont dans « importes » (champ src), remplacés à chaque mise à jour, jamais modifiés ici.
// Outlook (dash/outlook.js) et Google Agenda (dash/google-agenda.js) se connectent : une source d'url « outlook: » ou « google: »,
// lue chez Microsoft ou Google par le navigateur. Les liens .ics Google ajoutés avant continuent de marcher.
// Gratuit : rendez-vous ponctuels, vues jour et semaine, modification. Pro : répétitions et modèles.
// Utilise Q, qFiche, qConfirmer, qChamp, qInput, qSelect, qPro, qVerrou, qProChip, qEcouter (quotidien/core.js) et el, button (dashboard.html).

const AGENDA_MAX = 400, AGENDA_MAX_MODELES = 12;
// Une ligne de widget est limitée à 64 Ko : 3 agendas, 400 rendez-vous importés, de J-3 à J+45.
const AGENDA_MAX_SOURCES = 3, AGENDA_MAX_IMPORTES = 400, AGENDA_IMPORT_AVANT = 3, AGENDA_IMPORT_APRES = 45, AGENDA_IMPORT_PERIODE = 6 * 3600e3;

function agendaWidget({ body, meta, data, save, peer, apercu }) {
  let events = [], modeles = [], sources = [], importes = [];
  const lire = d => {
    sources = (Array.isArray(d?.sources) ? d.sources : []).filter(x => x && typeof x.id === 'string' && typeof x.url === 'string')
      .map(x => ({ ...x, nom: String(x.nom ?? '').slice(0, 40) || 'Agenda importé' })).slice(0, AGENDA_MAX_SOURCES);
    const ids = new Set(sources.map(x => x.id));
    importes = (Array.isArray(d?.importes) ? d.importes : []).map(Q.nettoyerEvenement).filter(e => e && ids.has(e.src)).slice(0, AGENDA_MAX_IMPORTES);
    events = (Array.isArray(d?.events) ? d.events : []).map(Q.nettoyerEvenement).filter(Boolean).slice(0, AGENDA_MAX);
    modeles = (Array.isArray(d?.modeles) ? d.modeles : []).filter(m => m && typeof m.id === 'string' && typeof m.t === 'string').slice(0, AGENDA_MAX_MODELES);
  };
  lire(data);
  const persist = () => save({ events, modeles, sources, importes });
  const tous = () => [...events, ...importes];
  const nomSource = id => sources.find(x => x.id === id)?.nom ?? 'Agenda importé';
  let vue = 'semaine', ref = Q.aujourdhui();

  // ---------- Compact : les prochains rendez-vous ----------
  const petit = el('div', 'q-small');
  const ajouter = button('ghost q-add', 'Nouveau rendez-vous', () => fiche(null));
  const liste = el('ul', 'q-list');
  const vide = el('div', 'empty q-empty');
  vide.append(el('p', '', 'Aucun rendez-vous dans les deux semaines.'));
  const semaine = el('div', 'agenda-reperes');
  const integ = el('div', 'q-integ');
  petit.append(semaine, ajouter, vide, liste, integ);

  // ---------- Agrandi : jour ou semaine ----------
  const grand = el('div', 'q-big');
  const importBox = el('section', 'q-modeles q-imports');
  const barre = el('div', 'q-bar');
  const choix = el('div', 'choices');
  choix.setAttribute('role', 'group');
  choix.ariaLabel = 'Affichage';
  const bJour = button('', 'Jour', () => { vue = 'jour'; dessiner(); });
  const bSemaine = button('', 'Semaine', () => { vue = 'semaine'; dessiner(); });
  choix.append(bJour, bSemaine);
  const nav = el('div', 'q-nav');
  const prec = button('ghost q-icon', '‹', () => { ref = Q.plus(ref, vue === 'jour' ? -1 : -7); dessiner(); });
  const suiv = button('ghost q-icon', '›', () => { ref = Q.plus(ref, vue === 'jour' ? 1 : 7); dessiner(); });
  const auj = button('ghost', "Aujourd'hui", () => { ref = Q.aujourdhui(); dessiner(); });
  nav.append(prec, auj, suiv);
  const titre = el('h3', 'q-periode');
  titre.setAttribute('aria-live', 'polite');
  const nouveau = button('primary', 'Nouveau rendez-vous', () => fiche(null, vue === 'jour' ? ref : null));
  barre.append(titre, nav, choix, nouveau);
  const grille = el('div', 'q-semaine');
  const modelesBox = el('section', 'q-modeles');
  grand.append(barre, grille, modelesBox, importBox);
  body.append(petit, grand);

  function ligne(o, jour, avecJour) {
    const li = el('li', 'q-item');
    const b = button('q-item-btn', '', () => o.e.src ? ficheImport(o) : fiche(o));
    const quand = el('span', 'q-when', Q.horaire(o, jour));
    const quoi = el('span', 'q-what');
    quoi.append(el('span', 'q-titre', o.e.t));
    const sous = [avecJour ? Q.jourLabel(jour) : '', o.e.lieu ?? '', o.e.r ? Q.FREQS[o.e.r.freq] : '', o.e.src ? nomSource(o.e.src) : ''].filter(Boolean).join(' · ');
    if (sous) quoi.append(el('span', 'q-sous', sous));
    b.append(quand, quoi);
    b.ariaLabel = `${o.e.t}, ${Q.jourLabel(jour)}, ${Q.horaire(o, jour)}${o.e.lieu ? `, ${o.e.lieu}` : ''}. ${o.e.src ? 'Détails' : 'Modifier'}`;
    li.append(b);
    return li;
  }

  function dessiner() {
    const today = Q.aujourdhui();
    // Compact : 14 jours, au plus 6 lignes ; un rendez-vous de plusieurs jours n'apparaît qu'une fois, à son premier jour visible.
    const occ = Q.occurrences(tous(), today, Q.plus(today, 13));
    const now = Q.maintenant();
    const restants = occ.filter(o => !(o.fin === today && !o.e.all && o.debut === today && Q.minutes(o.e.h2) <= now && o.e.h2 !== o.e.h1));
    // Lu par la carte des styles récents (dash/themes.js, FACES.agenda), redessinée quand les repères changent.
    // Du lundi au dimanche ; un dimanche où plus rien n'est prévu, déjà la semaine suivante.
    const lundi = Q.jourSemaine(today) === 6 && !restants.some(o => o.debut <= today) ? Q.plus(today, 1) : Q.lundi(today);
    const occS = Q.occurrences(tous(), lundi, Q.plus(lundi, 6));
    semaine.jours = Array.from({ length: 7 }, (_, i) => {
      const jour = Q.plus(lundi, i);
      return { jour, auj: jour === today, rdv: occS.filter(o => o.debut <= jour && o.fin >= jour).map(o => ({
        titre: o.e.t, passe: o.fin < today || o.fin === today && !o.e.all && Q.minutes(o.e.h2) <= now && o.e.h2 !== o.e.h1,
        quand: o.e.all ? 'Journée' : Q.horaire(o, jour).split(' – ')[0].replace("Jusqu'à", 'Fin').replace('Toute la journée', 'Journée'),
      })) };
    });
    // La journée dessinée (dash/agenda-ciel.js) : les rendez-vous à heure fixe du jour, une journée entière, et la suite.
    const suite = restants.find(o => o.debut > today);
    const label = j => Q.ecart(today, j) > 1 && Q.ecart(today, j) < 7 ? Q.majuscule(Q.fmt(j, { weekday: 'short', day: 'numeric' })) : Q.jourLabel(j, today);
    semaine.ciel = {
      h: now / 60,
      auj: occ.filter(o => !o.e.all && o.debut <= today && o.fin >= today).map(o => {
        const t = o.debut < today ? 0 : Q.minutes(o.e.h1) / 60, fin = o.fin > today ? 24 : Math.max(Q.minutes(o.e.h2) / 60, t + .25);
        return { titre: o.e.t, t, fin, passe: fin <= now / 60 };
      }).sort((a, b) => a.t - b.t),
      journee: restants.find(o => o.e.all && o.debut <= today)?.e.t,
      suite: suite && { titre: suite.e.t, quand: label(suite.debut) },
    };
    semaine.replaceChildren(...Array.from({ length: 7 }, (_, i) => {
      const jour = Q.plus(today, i);
      const date = el('time');
      date.dateTime = jour;
      date.title = Q.dateLongue(jour);
      if (!i) date.setAttribute('aria-current', 'date');
      date.toggleAttribute('data-event', occ.some(o => o.debut <= jour && o.fin >= jour));
      date.append(el('span', '', Q.fmt(jour, { weekday: 'short' })), el('b', '', String(Number(jour.slice(8)))));
      return date;
    }));
    meta.textContent = restants.length ? `${restants.length} à venir` : '';
    vide.hidden = restants.length > 0;
    liste.hidden = !restants.length;
    let dernierJour = null;
    liste.replaceChildren(...restants.slice(0, 6).flatMap(o => {
      const jour = o.debut < today ? today : o.debut;
      const out = [];
      if (jour !== dernierJour) { out.push(el('li', 'q-jour', Q.jourLabel(jour, today))); dernierJour = jour; }
      out.push(ligne(o, jour, false));
      return out;
    }));
    if (restants.length > 6) liste.append(el('li', 'q-plus', `Et ${restants.length - 6} autres : agrandis l'agenda pour tout voir.`));

    // Agrandi
    bJour.setAttribute('aria-pressed', vue === 'jour');
    bSemaine.setAttribute('aria-pressed', vue === 'semaine');
    const debut = vue === 'jour' ? ref : Q.lundi(ref), fin = vue === 'jour' ? ref : Q.plus(debut, 6);
    titre.textContent = vue === 'jour' ? Q.dateLongue(ref)
      : folvaLocale !== 'fr-FR' ? `Semaine du ${Q.fmt(debut, { month: 'short', day: 'numeric' })} au ${Q.fmt(fin, { month: 'short', day: 'numeric', year: 'numeric' })}`
      : debut.slice(0, 7) === fin.slice(0, 7) ? `Semaine du ${Number(debut.slice(8))} au ${Q.fmt(fin, { day: 'numeric', month: 'long', year: 'numeric' })}`
      : `Semaine du ${Q.fmt(debut, { day: 'numeric', month: 'long' })} au ${Q.fmt(fin, { day: 'numeric', month: 'long', year: 'numeric' })}`;
    prec.ariaLabel = vue === 'jour' ? 'Jour précédent' : 'Semaine précédente';
    suiv.ariaLabel = vue === 'jour' ? 'Jour suivant' : 'Semaine suivante';
    const occP = Q.occurrences(tous(), debut, fin);
    grille.dataset.vue = vue;
    const jours = [];
    for (let k = debut; k <= fin; k = Q.plus(k, 1)) {
      const col = el('section', `q-col${k === today ? ' today' : ''}${Q.jourSemaine(k) > 4 ? ' we' : ''}`);
      const h = el('h4', 'q-col-head');
      h.append(el('span', 'q-dow', Q.majuscule(Q.fmt(k, { weekday: vue === 'jour' ? 'long' : 'short' }))), el('span', 'q-dnum', String(Number(k.slice(8)))));
      const ul = el('ul', 'q-list');
      const ici = occP.filter(o => o.debut <= k && o.fin >= k);
      for (const o of ici) ul.append(ligne(o, k, false));
      const plus = button('q-col-add', '', () => fiche(null, k));
      plus.ariaLabel = `Ajouter un rendez-vous le ${Q.dateLongue(k)}`;
      plus.textContent = ici.length ? '+' : 'Libre';
      col.append(h, ul, plus);
      jours.push(col);
    }
    grille.replaceChildren(...jours);
    // Modèles (Pro) : visibles même après un retour en Gratuit, rien n'est effacé.
    modelesBox.hidden = !modeles.length;
    if (modeles.length) {
      const ul = el('ul', 'q-tags');
      for (const m of modeles) {
        const li = el('li', 'q-tag');
        const x = button('x', '×', async () => {
          if (!await qConfirmer('Supprimer le modèle', `« ${m.t} » ne sera plus proposé. Les rendez-vous déjà créés ne changent pas.`)) return;
          modeles = modeles.filter(y => y !== m); persist(); dessiner();
        });
        x.ariaLabel = `Supprimer le modèle ${m.t}`;
        li.append(el('span', '', m.t), x);
        ul.append(li);
      }
      modelesBox.replaceChildren(el('h3', 'q-h3', 'Mes modèles'), ul);
    }
    dessinerImports();
  }

  // ---------- Agendas importés (liens .ics, lecture seule) ----------
  // Le service d'un lien, pour son logo : Google, Outlook, sinon un agenda générique.
  const COMPTES = {
    'outlook:': { cle: 'outlook', service: 'outlook', nom: 'Outlook', api: window.renzviOutlook, relier: () => window.folvaInteg.relierOutlook(),
      retirer: () => window.renzviOutlook.appel({ action: 'retirer', droit: 'agenda' }) }, // Mail reste relié
    'google:': { cle: 'google', service: 'agenda', nom: 'Google Agenda', api: window.renzviGoogleAgenda, relier: () => window.folvaInteg.relierGoogleAgenda(),
      retirer: () => window.renzviGoogleAgenda.appel({ action: 'disconnect' }) },
  };
  const serviceDe = url => COMPTES[url] ? COMPTES[url].service : /google\.com/i.test(url) ? 'agenda' : /(outlook|office365?|live)\.com/i.test(url) ? 'outlook' : 'ics';
  function dessinerPastille() {
    integ.hidden = !sources.length || apercu;
    if (integ.hidden) return integ.replaceChildren();
    const I = window.folvaInteg;
    const service = serviceDe(sources[0].url);
    const titre = `${sources[0].nom}${sources.length > 1 ? ` + ${sources.length - 1}` : ''}`;
    const enErreur = sources.find(x => x.err);
    // Compte relié : l'accès a expiré ou a été retiré chez Microsoft ou Google, il faut se reconnecter (pas un problème de lien).
    const compte = COMPTES[enErreur?.url];
    if (compte) {
      const expire = /expiré/.test(enErreur.err);
      return integ.replaceChildren(I.pastille({ service: compte.service, etat: 'erreur', sous: expire ? 'Accès expiré' : 'Indisponible',
        retryLabel: expire ? 'Reconnecter' : 'Réessayer', onRetry: expire ? () => relierCompte(enErreur.url) : () => actualiser(enErreur.id) }));
    }
    if (enErreur) return integ.replaceChildren(I.pastille({ service, etat: 'erreur', sous: `${enErreur.nom} : lien illisible`, onRetry: () => actualiser(enErreur.id) }));
    const maj = Math.max(0, ...sources.map(x => x.maj ?? 0));
    integ.replaceChildren(I.pastille({
      service, etat: maj ? 'ok' : 'synchro', titre, sous: `À jour · ${I.depuis(maj)}`,
      onSync: () => sources.forEach(x => actualiser(x.id)),
      choix: [['Actualiser', () => sources.forEach(x => actualiser(x.id))], ['Importer un autre agenda', ficheImporter]],
    }));
  }
  function dessinerImports() {
    dessinerPastille();
    const enfants = [el('h3', 'q-h3', 'Agendas importés')];
    if (sources.length) {
      const ul = el('ul', 'q-list');
      for (const x of sources) {
        const li = el('li', 'q-item q-import');
        li.append(window.folvaInteg.logo(serviceDe(x.url)));
        const info = el('span', 'q-what');
        const etat = x.err ?? (x.maj ? `Mis à jour le ${new Date(x.maj).toLocaleString(folvaLocale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : 'Mise à jour…');
        info.append(el('span', 'q-titre', x.nom), el('span', 'q-sous', etat));
        const maj = button('ghost', 'Actualiser', () => actualiser(x.id, maj));
        maj.ariaLabel = `Actualiser ${x.nom}`;
        const retirer = button('ghost', 'Retirer', async () => {
          if (!await qConfirmer('Retirer l’agenda', `« ${x.nom} » et ses rendez-vous importés disparaissent de Folva. L’agenda d’origine n’est pas touché.`, 'Retirer')) return;
          COMPTES[x.url]?.retirer().catch(() => {});
          sources = sources.filter(y => y.id !== x.id); importes = importes.filter(e => e.src !== x.id); persist(); dessiner();
        });
        retirer.ariaLabel = `Retirer ${x.nom}`;
        li.append(info, maj, retirer);
        if (x.err) li.classList.add('q-import-err');
        ul.append(li);
      }
      enfants.push(ul);
    } else enfants.push(el('p', 'q-aide', 'Outlook, Google Agenda ou l’emploi du temps de ton école : tes rendez-vous s’affichent ici.'));
    const ajout = button('ghost', 'Importer un agenda', ficheImporter);
    ajout.append(window.folvaInteg.etiquetteWorker());
    ajout.disabled = sources.length >= AGENDA_MAX_SOURCES;
    enfants.push(ajout);
    if (ajout.disabled) enfants.push(el('p', 'q-aide', `${AGENDA_MAX_SOURCES} agendas importés au maximum.`));
    importBox.replaceChildren(...enfants);
  }

  async function telechargerSource(url) {
    const erreur = message => ({ message });
    const { data } = await sb.auth.getSession().catch(() => ({ data: null }));
    if (!data?.session) return erreur('Connecte-toi pour importer un agenda.');
    const today = Q.aujourdhui();
    const compte = COMPTES[url];
    if (compte) {
      try {
        const j = await compte.api.rendezVous(Q.plus(today, -AGENDA_IMPORT_AVANT), Q.plus(today, AGENDA_IMPORT_APRES), Intl.DateTimeFormat().resolvedOptions().timeZone);
        if (j.status === 'ok') return j;
        return erreur(j.status === 'reconnect' || j.status === 'missing' ? `Accès ${compte.nom} expiré : reconnecte ${compte.nom}.` : `${compte.nom} indisponible pour le moment.`);
      } catch { return erreur(`${compte.nom} indisponible pour le moment. Réessaie plus tard.`); }
    }
    try {
      const r = await fetch(`${SUPABASE_URL}/functions/v1/agenda`, {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, de: Q.plus(today, -AGENDA_IMPORT_AVANT), a: Q.plus(today, AGENDA_IMPORT_APRES), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
        cache: 'no-store',
        signal: AbortSignal.timeout(30000),
      });
      const j = await r.json().catch(() => ({}));
      if (j.status === 'ok' && Array.isArray(j.rdv)) return j;
      return erreur({
        lien: 'Ce lien n’est pas valide : il doit commencer par https:// ou webcal://.',
        injoignable: 'Impossible de lire ce lien. Vérifie qu’il est complet et toujours partagé.',
        format: 'Ce lien ne mène pas à un agenda (.ics).',
      }[j.status] ?? 'Import indisponible pour le moment. Réessaie plus tard.');
    } catch { return erreur('Import indisponible pour le moment. Réessaie plus tard.'); }
  }
  // Remplace les rendez-vous importés d'une source par ceux reçus.
  function appliquer(x, j) {
    x.maj = Date.now();
    delete x.err;
    const neufs = j.rdv.map((r, i) => Q.nettoyerEvenement({ ...r, id: `${x.id}:${i}`, src: x.id })).filter(Boolean);
    importes = [...importes.filter(e => e.src !== x.id), ...neufs].slice(0, AGENDA_MAX_IMPORTES);
  }
  async function actualiser(id, bouton) {
    const avant = sources.find(x => x.id === id);
    if (!avant) return;
    if (bouton) bouton.disabled = true;
    const j = await telechargerSource(avant.url);
    const x = sources.find(y => y.id === id); // la liste a pu être relue entre-temps
    if (!x) return;
    if (j.rdv) appliquer(x, j); else { x.err = j.message; x.maj = x.maj ?? Date.now(); }
    persist();
    dessiner();
  }

  function relierCompte(url) { if (!apercu) COMPTES[url].relier(); }
  function ajouterCompte(url) {
    const deja = sources.find(x => x.url === url);
    if (deja) return void actualiser(deja.id); // reconnecté : l'erreur s'efface
    if (sources.length >= AGENDA_MAX_SOURCES) return;
    const x = { id: crypto.randomUUID(), url, nom: COMPTES[url].nom };
    sources = [...sources, x];
    persist();
    dessiner();
    actualiser(x.id);
  }

  // D'abord d'où vient l'agenda : Google et Outlook se connectent, les autres passent par un lien.
  function ficheImporter() {
    if (apercu || sources.length >= AGENDA_MAX_SOURCES || window.renzviVerrouWorker?.('Importer un agenda')) return;
    const box = el('div', 'integ-options');
    const choix = (service, titre, sous, action) => {
      const b = button('integ-option integ-source', '', () => { dlg.close(); action(); });
      const textes = el('span', 'integ-option-text');
      textes.append(el('span', 'integ-option-nom', titre), el('span', 'integ-option-sous', sous));
      b.append(window.folvaInteg.logo(service), textes);
      box.append(b);
    };
    for (const url of ['google:', 'outlook:']) if (!sources.some(x => x.url === url)) choix(COMPTES[url].service, COMPTES[url].nom, 'Connecte ton compte, sans lien à copier', () => relierCompte(url));
    box.append(button('ghost', 'Autre lien : école, Apple, Outlook de fac', () => { dlg.close(); ficheSource(); }));
    const dlg = qFiche('Importer un agenda', box);
  }
  function ficheSource() {
    const form = el('form', 'q-form');
    form.noValidate = true;
    const url = qInput('url', { required: true, maxLength: 2000, placeholder: 'https://…  ou  webcal://…' });
    const nom = qInput('text', { maxLength: 40, placeholder: 'Facultatif : Cours, Travail…' });
    const aide = el('ul', 'q-aide q-import-aide');
    for (const ligneAide of [
      'Outlook : Paramètres › Calendrier › Calendriers partagés › Publier un calendrier › lien ICS.',
      'Apple : partage l’agenda en public, puis copie le lien webcal://.',
      'École (ADE, Hyperplanning, Canvas, Blackboard…) : le lien d’export iCal de ton emploi du temps.',
    ]) aide.append(el('li', '', ligneAide));
    const prive = el('p', 'q-aide', 'Lecture seule : Folva n’écrit rien dans l’agenda d’origine. Ce lien donne accès à ton agenda, il reste privé dans ton compte.');
    const erreur = el('p', 'note');
    erreur.hidden = true;
    erreur.setAttribute('role', 'alert');
    const envoyer = Object.assign(el('button', 'primary', 'Importer'), { type: 'submit' });
    const actions = el('div', 'q-actions');
    actions.append(button('ghost', 'Annuler', () => dlg.close()), envoyer);
    form.append(qChamp('Lien de l’agenda', url), qChamp('Nom', nom), aide, prive, erreur, actions);
    form.onsubmit = async ev => {
      ev.preventDefault();
      erreur.hidden = true;
      if (!url.value.trim()) { erreur.textContent = 'Colle le lien de ton agenda.'; erreur.hidden = false; url.focus(); return; }
      envoyer.disabled = true;
      envoyer.textContent = 'Import…';
      const j = await telechargerSource(url.value.trim());
      envoyer.disabled = false;
      envoyer.textContent = 'Importer';
      if (!j.rdv) { erreur.textContent = j.message; erreur.hidden = false; return; }
      if (sources.length >= AGENDA_MAX_SOURCES) return dlg.close();
      const x = { id: crypto.randomUUID(), url: url.value.trim(), nom: nom.value.trim() || j.nom || 'Agenda importé' };
      sources = [...sources, x];
      appliquer(x, j);
      persist();
      dessiner();
      dlg.close();
    };
    const dlg = qFiche('Importer par lien', form);
  }

  function ficheImport(o) {
    if (apercu) return;
    const box = el('div', 'q-form');
    box.append(el('p', 'q-h3', o.e.t), el('p', '', `${Q.dateLongue(o.debut)} · ${Q.horaire(o, o.debut)}`));
    if (o.e.lieu) box.append(el('p', '', o.e.lieu));
    box.append(el('p', 'q-aide', `Importé de « ${nomSource(o.e.src)} ». Pour le changer, modifie-le dans l’agenda d’origine : Folva le reprend à la prochaine mise à jour.`));
    const actions = el('div', 'q-actions');
    actions.append(button('ghost', 'Fermer', () => dlg.close()));
    box.append(actions);
    const dlg = qFiche('Rendez-vous importé', box);
  }

  // ---------- La fiche d'un rendez-vous ----------
  // o : une occurrence existante (modifier) ou null (créer). jour : date proposée pour un nouveau.
  function fiche(o, jour) {
    if (apercu) return;
    const serie = o?.e.r ? o.e : null;
    const base = o ? { ...o.e, d: o.debut, f: o.fin } : { t: '', d: jour ?? Q.aujourdhui(), f: jour ?? Q.aujourdhui(), all: false, h1: prochaineHeure(), h2: null };
    if (!o) base.h2 = ajouterMinutes(base.h1, 60);
    const form = el('form', 'q-form');
    form.noValidate = true;
    const t = qInput('text', { value: base.t, maxLength: 80, required: true, placeholder: 'Dentiste, réunion, anniversaire…' });
    const all = qInput('checkbox', { checked: !!base.all });
    const d = qInput('date', { value: base.d, required: true, min: '2000-01-01', max: '2100-12-31' });
    const h1 = qInput('time', { value: base.h1 ?? '09:00', step: 300 });
    const f = qInput('date', { value: base.f, min: '2000-01-01', max: '2100-12-31' });
    const h2 = qInput('time', { value: base.h2 ?? base.h1 ?? '10:00', step: 300 });
    const lieu = qInput('text', { value: base.lieu ?? '', maxLength: 80, placeholder: 'Facultatif' });
    const notes = Object.assign(el('textarea', 'q-textarea'), { value: base.notes ?? '', maxLength: 500, rows: 3, placeholder: 'Facultatif' });
    const rep = qSelect([['', 'Ne se répète pas'], ...Object.entries(Q.FREQS)], base.r?.freq ?? '');
    const repFin = qInput('date', { value: base.r?.fin ?? '', min: base.d, max: '2100-12-31' });
    const info = el('p', 'q-aide q-info system-message');
    info.setAttribute('aria-live', 'polite');
    const erreur = el('p', 'note');
    erreur.hidden = true;
    erreur.setAttribute('role', 'alert');

    const allLabel = el('label', 'q-check');
    allLabel.append(all, el('span', '', 'Toute la journée'));
    const ligneDebut = el('div', 'q-row2'), ligneFin = el('div', 'q-row2');
    ligneDebut.append(qChamp('Début', d), qChamp('Heure', h1));
    ligneFin.append(qChamp('Fin', f), qChamp('Heure', h2));
    const repBox = el('div', 'q-row2');
    const repChamp = qChamp('Répétition', rep);
    if (!qPro()) repChamp.querySelector('.q-label').append(' ', qProChip());
    const repFinChamp = qChamp('Jusqu’au (facultatif)', repFin);
    repBox.append(repChamp, repFinChamp);

    // Modèles (Pro) : partir d'un modèle quand on crée.
    let modeleSel = null;
    if (!o && modeles.length) {
      modeleSel = qSelect([['', 'Aucun'], ...modeles.map(m => [m.id, m.t])], '');
      const ch = qChamp('Partir d’un modèle', modeleSel);
      if (!qPro()) ch.querySelector('.q-label').append(' ', qProChip());
      modeleSel.onchange = () => {
        const m = modeles.find(x => x.id === modeleSel.value);
        if (!m) return;
        if (qVerrou('Les modèles de rendez-vous')) { modeleSel.value = ''; return; }
        t.value = m.t; all.checked = !!m.all; lieu.value = m.lieu ?? ''; notes.value = m.notes ?? '';
        if (!m.all) { h1.value = m.h1; h2.value = m.h2; }
        f.value = Q.plus(d.value, m.jours ?? 0);
        if (m.r) rep.value = m.r.freq;
        maj();
      };
      form.append(ch);
    }

    // Portée, pour un rendez-vous qui se répète : dite avant d'enregistrer ou de supprimer, jamais devinée.
    let portee = null;
    const porteeBox = el('fieldset', 'q-portee');
    if (serie) {
      porteeBox.append(el('legend', 'q-label', 'Ce rendez-vous se répète. Appliquer à :'));
      for (const [v, txt] of [['un', 'Ce rendez-vous seulement'], ['suite', 'Celui-ci et les suivants'], ['serie', 'Toute la série']]) {
        const r = qInput('radio', { name: 'portee', value: v, checked: v === 'un' });
        const lab = el('label', 'q-check');
        lab.append(r, el('span', '', txt));
        porteeBox.append(lab);
      }
      portee = () => porteeBox.querySelector('input:checked').value;
    }

    const actions = el('div', 'q-actions');
    if (o) actions.append(button('ghost q-left q-danger-text', 'Supprimer', () => supprimer()));
    if (o || modeles.length < AGENDA_MAX_MODELES) {
      const garder = button('ghost', 'Garder comme modèle', () => {
        if (qVerrou('Les modèles de rendez-vous')) return;
        const e = lireForm();
        if (!e) return;
        if (modeles.length >= AGENDA_MAX_MODELES) return montrer(`${AGENDA_MAX_MODELES} modèles au plus. Supprimes-en un dans la vue agrandie.`);
        modeles = [...modeles, { id: crypto.randomUUID(), t: e.t, all: e.all, h1: e.h1, h2: e.h2, jours: Q.ecart(e.d, e.f), lieu: e.lieu, notes: e.notes, r: e.r ? { freq: e.r.freq } : undefined }];
        persist();
        dessiner();
        info.textContent = `Modèle « ${e.t} » gardé.`;
      });
      if (!qPro()) garder.append(' ', qProChip());
      actions.append(garder);
    }
    actions.append(button('ghost', 'Annuler', () => dlg.close()), Object.assign(el('button', 'primary', o ? 'Enregistrer' : 'Ajouter'), { type: 'submit' }));

    form.append(qChamp('Titre', t), allLabel, ligneDebut, ligneFin, info, qChamp('Lieu', lieu), qChamp('Notes', notes), repBox);
    if (serie) form.append(porteeBox);
    form.append(erreur, actions);

    function maj() {
      ligneDebut.classList.toggle('q-sans-heure', all.checked);
      ligneFin.classList.toggle('q-sans-heure', all.checked);
      h1.disabled = h2.disabled = all.checked;
      repFinChamp.hidden = !rep.value;
      repFin.min = d.value;
      if (f.value < d.value) f.value = d.value;
      const e = Q.nettoyerEvenement({ id: 'x', t: 'x', d: d.value, f: f.value, all: all.checked, h1: h1.value, h2: h2.value });
      info.textContent = !e || all.checked ? '' : e.f !== f.value ? `Finit le lendemain, à ${h2.value.replace(':', ' h ')}.` : '';
    }
    let ancienDebut = d.value;
    d.onchange = () => {
      // Déplacer le début déplace la fin d'autant : la durée est gardée.
      if (Q.valide(d.value) && Q.valide(ancienDebut) && Q.valide(f.value)) f.value = Q.plus(d.value, Q.ecart(ancienDebut, f.value));
      ancienDebut = d.value;
      maj();
    };
    // Déplacer l'heure de début déplace la fin d'autant (la durée est gardée), comme pour la date.
    let ancienneHeure = h1.value;
    h1.onchange = () => {
      if (Q.heureValide(h1.value) && Q.heureValide(ancienneHeure) && Q.heureValide(h2.value) && d.value === f.value) {
        const duree = (Q.minutes(h2.value) - Q.minutes(ancienneHeure) + 1440) % 1440 || 60;
        const fin = Q.minutes(h1.value) + duree;
        h2.value = `${String(Math.floor(fin / 60) % 24).padStart(2, '0')}:${String(fin % 60).padStart(2, '0')}`;
      }
      ancienneHeure = h1.value;
      maj();
    };
    for (const x of [all, f, h2]) x.onchange = maj;
    rep.onchange = () => {
      if (rep.value && qVerrou('Les rendez-vous qui se répètent')) rep.value = '';
      maj();
    };
    maj();

    const montrer = txt => { erreur.textContent = txt; erreur.hidden = false; };
    function lireForm() {
      erreur.hidden = true;
      if (!t.value.trim()) { t.focus(); return montrer('Donne un titre au rendez-vous.'), null; }
      if (!Q.valide(d.value)) { d.focus(); return montrer('Choisis une date de début valide.'), null; }
      if (!Q.valide(f.value) || f.value < d.value) { f.focus(); return montrer('La fin doit être le même jour que le début, ou après.'), null; }
      if (!all.checked && (!Q.heureValide(h1.value) || !Q.heureValide(h2.value))) { h1.focus(); return montrer('Indique l’heure de début et de fin.'), null; }
      if (Q.ecart(d.value, f.value) > 60) { f.focus(); return montrer('Un rendez-vous dure 60 jours au plus.'), null; }
      if (rep.value && repFin.value && (!Q.valide(repFin.value) || repFin.value < d.value)) { repFin.focus(); return montrer('La fin de la répétition doit venir après le début.'), null; }
      const e = Q.nettoyerEvenement({
        id: 'x', t: t.value, d: d.value, f: f.value, all: all.checked, h1: h1.value, h2: h2.value, lieu: lieu.value, notes: notes.value,
        r: rep.value ? { freq: rep.value, fin: repFin.value || undefined } : undefined,
      });
      if (!all.checked && e.f === e.d && Q.minutes(e.h2) < Q.minutes(e.h1)) { h2.focus(); return montrer('L’heure de fin vient avant le début.'), null; }
      return e;
    }

    form.onsubmit = ev => {
      ev.preventDefault();
      const e = lireForm();
      if (!e) return;
      const sans = x => { const { id, ...rest } = x; return rest; };
      if (!o) {
        if (events.length >= AGENDA_MAX) return montrer(`Ton agenda est plein (${AGENDA_MAX} rendez-vous). Supprimes-en d'anciens pour continuer.`);
        events = [...events, { ...e, id: crypto.randomUUID() }];
      } else if (!serie || portee() === 'serie') {
        // Toute la série : un changement de date décale la série d'autant.
        const decal = serie ? Q.ecart(o.debut, e.d) : 0;
        const neuf = serie ? { ...sans(e), id: serie.id, d: Q.plus(serie.d, decal), f: Q.plus(serie.d, decal + Q.ecart(e.d, e.f)), ex: (serie.ex ?? []).map(x => Q.plus(x, decal)) } : { ...sans(e), id: o.e.id, ...(o.e.de ? { de: o.e.de } : {}) };
        if (serie && !e.r) delete neuf.ex; // la série ne se répète plus : il reste le premier rendez-vous
        events = events.map(x => x.id === o.e.id ? Q.nettoyerEvenement(neuf) : x);
      } else if (portee() === 'un') {
        // Celui-ci seulement : la série saute ce jour, une copie modifiée prend sa place.
        const { r, ...seul } = e;
        events = events.map(x => x.id === serie.id ? { ...x, ex: [...(x.ex ?? []), o.debut] } : x);
        events = [...events, Q.nettoyerEvenement({ ...seul, id: crypto.randomUUID(), de: serie.id })];
      } else {
        const { avant, apres } = Q.couperSerie(serie, o.debut, crypto.randomUUID());
        const suite = Q.nettoyerEvenement({ ...sans(e), id: apres.id, ex: apres.ex.map(x => Q.plus(x, Q.ecart(o.debut, e.d))) });
        events = [...events.filter(x => x.id !== serie.id), ...(avant ? [avant] : []), suite];
      }
      persist();
      dessiner();
      dlg.close();
    };

    async function supprimer() {
      const p = serie ? portee() : null;
      const quoi = !serie ? `« ${o.e.t} » du ${Q.dateLongue(o.debut)}` : p === 'un' ? `le rendez-vous du ${Q.dateLongue(o.debut)}` : p === 'suite' ? `ce rendez-vous et tous les suivants` : `toute la série « ${o.e.t} »`;
      if (!await qConfirmer('Supprimer', `Supprimer ${quoi} ? Rien d'autre n'est touché.`)) return;
      if (!serie || p === 'serie') events = events.filter(x => x.id !== o.e.id);
      else if (p === 'un') events = events.map(x => x.id === serie.id ? { ...x, ex: [...(x.ex ?? []), o.debut] } : x);
      else {
        const { avant } = Q.couperSerie(serie, o.debut, 'x');
        events = events.filter(x => x.id !== serie.id).concat(avant ? [avant] : []);
      }
      persist();
      dessiner();
      if (dlg.open) dlg.close();
    }
    const dlg = qFiche(o ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous', form);
  }

  const prochaineHeure = () => { const m = Math.min(23 * 60, Math.ceil((Q.maintenant() + 1) / 60) * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:00`; };
  // Après minuit, la fin passe au lendemain (23:00 + 1 h = 00:00, que nettoyerEvenement place le jour suivant).
  const ajouterMinutes = (h, n) => { const m = (Q.minutes(h) + n) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

  dessiner();
  if (apercu) return null;
  // Ouvrir un rendez-vous depuis Aujourd'hui.
  const ouvrir = e => {
    const [id, jour] = String(e.detail?.cle ?? '').split('@');
    const o = Q.occurrences(tous(), jour, jour).find(x => x.e.id === id);
    if (!o) return;
    ref = jour; vue = 'jour'; dessiner();
    if (o.e.src) ficheImport(o); else fiche(o);
    e.detail.ok = true;
  };
  document.addEventListener('renzvi:agenda', ouvrir);
  // Mise à jour des agendas importés à l'ouverture, au plus toutes les 6 heures (compte relié : toutes les 15 minutes).
  // Retour de Microsoft (outlook-retour.html) ou de Google (google-retour.html), à terminer plus bas. En attendant, ce compte n'est pas
  // relu : la réponse « accès expiré » de l'ancienne connexion pourrait arriver après la nouvelle.
  const rOutlook = !apercu && window.renzviOutlook?.retour('agenda');
  const rGoogle = !apercu && window.renzviGoogleAgenda?.retour('agenda');
  const enRetour = new Set([rOutlook?.code && 'outlook:', rGoogle?.code && 'google:']);
  const aJour = () => { for (const x of sources) if (!enRetour.has(x.url) && (!x.maj || Date.now() - x.maj > (COMPTES[x.url] ? 15 * 60e3 : AGENDA_IMPORT_PERIODE))) actualiser(x.id); };
  aJour();
  // Compte relié ou retiré ailleurs (Mail, Personnaliser → Intégrations).
  const suivreComptes = () => {
    if (apercu) return;
    for (const [url, { cle }] of Object.entries(COMPTES)) {
      const v = sessionStorage.getItem(`flowzvi:${cle}-agenda`);
      if (!v) continue;
      sessionStorage.removeItem(`flowzvi:${cle}-agenda`);
      if (v === 'oui') { ajouterCompte(url); continue; }
      const x = sources.find(y => y.url === url);
      if (!x) continue;
      sources = sources.filter(y => y !== x); importes = importes.filter(e => e.src !== x.id); persist(); dessiner();
    }
  };
  const SIGNAUX = Object.values(COMPTES).map(c => `folva:${c.cle}-agenda`);
  for (const s of SIGNAUX) addEventListener(s, suivreComptes);
  suivreComptes();

  // On termine la connexion, puis le compte devient une source.
  if (rOutlook?.bloque) window.folvaInteg.ecoleBloque('agenda');
  if (rOutlook?.code) window.renzviOutlook.appel({ action: 'finish', code: rOutlook.code, state: rOutlook.state })
    .then(j => j.status === 'ready' && j.agenda ? ajouterCompte('outlook:') : window.folvaInteg.ecoleBloque('agenda'))
    .catch(() => qConfirmer('Outlook', 'La connexion à Outlook n’a pas abouti. Réessaie.', 'OK'))
    .finally(() => enRetour.delete('outlook:'));
  if (rGoogle?.code) window.renzviGoogleAgenda.appel({ action: 'finish', code: rGoogle.code, state: rGoogle.state })
    .then(j => { if (j.status !== 'ready') throw new Error(j.status); ajouterCompte('google:'); })
    .catch(() => qConfirmer('Google Agenda', 'La connexion à Google Agenda n’a pas abouti. Réessaie.', 'OK'))
    .finally(() => enRetour.delete('google:'));
  // Le jour change pendant que l'écran reste ouvert : les « Aujourd'hui » et « Demain » se mettent à jour.
  const minute = setInterval(() => { dessiner(); if (document.visibilityState === 'visible') aJour(); }, 60000);
  const stop = qEcouter('agenda', 'agenda', () => { lire(peer('agenda')); dessiner(); });
  return () => { clearInterval(minute); stop(); document.removeEventListener('renzvi:agenda', ouvrir); for (const s of SIGNAUX) removeEventListener(s, suivreComptes); };
}
