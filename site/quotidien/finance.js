// Quatre widgets Finance (canvas validé par Damien le 30 déc. 2026) : Dire une dépense, Jour par jour, Cagnotte, On se doit.
// Les deux premiers lisent les dépenses du mois (table « depenses »), sans rien stocker à eux. Les deux autres se rangent dans la ligne
// widget_state « depenses », à côté du budget : { budgets, budget, cagnotte, dettes }. Aucune migration, et chacun garde les clés des autres.
// Folva ne déplace jamais d'argent : ces widgets sont des notes. Les cartes dessinées (dash/themes.js) lisent body.releve.
// Utilise Q, qDire, qFiche, qChamp, qInput, qSelect, qConfirmer, qEcouter (core.js), chillScript (chill/chill.js), el, button (dashboard.html).

// « le 25 » en français ; en anglais la date entière, un numéro seul ne se lit pas.
const finLe = k => (folvaLocale === 'fr-FR' ? `le ${Number(k.slice(8))}` : `on ${Q.dateCourte(k)}`);
const finSomme = (cents, devise = Q.DEVISE) => Q.argent(cents, devise).replace(/[.,]00(?!\d)/, '');

// Les dépenses du mois en cours, relues quand elles changent, quand le mois change et au retour sur la page.
function finMois({ body, data, sb, peer, apercu }, dessiner) {
  let etat = 'charge', lignes = [], mois = '', tour = 0;
  const ligneDe = r => ({ id: r.id, cents: r.montant_centimes, devise: r.devise, jour: r.jour, cat: r.categorie, txt: r.libelle ?? '' });
  const etatBox = el('div', 'q-etat');
  function montrer() {
    const jour = Q.aujourdhui();
    if (etat === 'ok' && !apercu && mois !== `${jour.slice(0, 7)}-01`) return void charger();
    body.releve = etat === 'ok' ? { mois, jour, budget: apercu ? data?.budget : peer('depenses')?.budget, lignes } : null;
    etatBox.replaceChildren();
    if (etat === 'charge') etatBox.append(el('p', 'q-aide system-message', 'Chargement…'));
    if (etat === 'erreur') { const e = el('div', 'empty q-empty'); e.append(el('p', 'msg', 'Tes dépenses n’ont pas pu se charger. Vérifie ta connexion.'), button('ghost system-message', 'Réessayer', charger)); etatBox.append(e); }
    dessiner(body.releve);
  }
  async function charger() {
    const t = ++tour, debut = `${Q.aujourdhui().slice(0, 7)}-01`;
    if (apercu) { lignes = (data?.exemple ?? []).map(ligneDe).filter(l => l.jour >= debut); mois = debut; etat = 'ok'; return montrer(); }
    if (!mois) { etat = 'charge'; montrer(); }
    const { data: rows, error } = await sb.from('depenses').select('id,montant_centimes,devise,jour,categorie,libelle,created_at')
      .gte('jour', debut).lte('jour', Q.plus(Q.plusMois(debut, 1), -1)).order('jour', { ascending: false }).order('created_at', { ascending: false }).limit(2000);
    if (t !== tour) return;
    if (error) etat = 'erreur'; else { lignes = rows.map(ligneDe); mois = debut; etat = 'ok'; }
    montrer();
  }
  const demarrer = () => {
    charger();
    if (apercu) return null;
    const relire = e => { if (e.detail?.widget === 'depenses') montrer(); }, retour = () => { if (!document.hidden) montrer(); };
    document.addEventListener('renzvi:depenses', charger);
    document.addEventListener('renzvi:donnees', relire);
    document.addEventListener('visibilitychange', retour);
    return () => { tour++; document.removeEventListener('renzvi:depenses', charger); document.removeEventListener('renzvi:donnees', relire); document.removeEventListener('visibilitychange', retour); };
  };
  return { etatBox, demarrer };
}
const finLigne = (l, jour) => {
  const li = el('li', 'q-item'), r = el('div', 'q-item-btn'), quoi = el('span', 'q-what'), nom = el('span', 'q-titre', l.txt || l.cat);
  if (l.txt) nom.translate = false;
  quoi.append(nom, el('span', 'q-sous', `${l.txt ? `${l.cat} · ` : ''}${Q.jourLabel(l.jour, jour)}`));
  r.append(quoi, el('span', 'q-num', Q.argent(l.cents, l.devise)));
  li.append(r);
  return li;
};

// ---------- Dire une dépense : le micro ouvre directement l'écran plein cadre (quotidien/voix.js) ----------
function voixWidget(ctx) {
  const { body, meta, sb, peer, savePeer, apercu } = ctx;
  body.dire = () => { if (!apercu) qDire({ sb, peer, savePeer, etape: 'ecoute' }); }; // aussi appelé par la carte dessinée
  if (!apercu) chillScript('quotidien/voix.js').catch(() => {}); // prêt avant l'appui : la transition part aussitôt
  const dire = button('primary q-dire-btn', 'Dire une dépense', body.dire), aide = el('p', 'q-aide', 'Par exemple : « Starbucks 8 euros, Uber 14 ».');
  const titre = el('h3', 'q-h3', 'Les dernières dépenses'), liste = el('ul', 'q-list q-depenses');
  const m = finMois(ctx, r => {
    const l = r?.lignes ?? [];
    meta.textContent = l.length ? `${l[0].txt || l[0].cat}, ${finSomme(l[0].cents, l[0].devise)}` : '';
    titre.hidden = liste.hidden = !l.length;
    liste.replaceChildren(...l.slice(0, 12).map(x => finLigne(x, r.jour)));
  });
  body.append(dire, aide, m.etatBox, titre, liste);
  if (!apercu) chillScript('quotidien/voix.js').catch(() => {}); // prêt avant l'appui : le micro doit s'ouvrir dans le geste
  return m.demarrer();
}

// ---------- Jour par jour : le mois en calendrier, plus foncé quand tu as dépensé plus ----------
function joursWidget(ctx) {
  const { body, meta } = ctx;
  let choisi = null;
  const cal = el('div', 'q-jours'), detail = el('section', 'q-jour-detail'), chiffres = el('p', 'q-texte');
  const m = finMois(ctx, r => {
    cal.hidden = detail.hidden = chiffres.hidden = !r;
    meta.textContent = '';
    if (!r) return;
    const eur = r.lignes.filter(l => l.devise === Q.DEVISE), N = Number(Q.plus(Q.plusMois(r.mois, 1), -1).slice(8)), fin = Number(r.jour.slice(8));
    const total = Array(N).fill(0);
    for (const l of eur) total[Number(l.jour.slice(8)) - 1] += l.cents;
    const max = Math.max(...total), zeros = total.slice(0, fin).filter(c => !c).length;
    if (!choisi?.startsWith(r.mois.slice(0, 7))) choisi = max ? `${r.mois.slice(0, 8)}${String(total.indexOf(max) + 1).padStart(2, '0')}` : r.jour;
    meta.textContent = max ? `${finSomme(max)} ${finLe(Q.plus(r.mois, total.indexOf(max)))}` : '';
    chiffres.textContent = max ? `Ton plus gros jour : ${finSomme(max)}, le ${Q.fmt(Q.plus(r.mois, total.indexOf(max)), { day: 'numeric', month: 'long' })}. Jours sans dépense : ${zeros}.` : 'Rien dépensé ce mois-ci.';
    cal.replaceChildren(...Array.from({ length: 7 }, (_, i) => el('span', 'q-jours-nom', Q.fmt(Q.plus('2024-01-01', i), { weekday: 'narrow' }))), ...total.map((c, i) => {
      const k = Q.plus(r.mois, i), b = button('q-jours-case', String(i + 1), () => { choisi = k; montrerJour(r); });
      b.style.setProperty('--part', max ? Math.sqrt(c / max).toFixed(2) : 0);
      if (!i) b.style.gridColumnStart = Q.jourSemaine(r.mois) + 1;
      if (k === r.jour) b.setAttribute('aria-current', 'date');
      b.dataset.jour = k;
      b.disabled = k > r.jour && !c;
      b.ariaLabel = `${Q.fmt(k, { day: 'numeric', month: 'long' })}, ${finSomme(c)}`;
      return b;
    }));
    montrerJour(r);
  });
  function montrerJour(r) {
    for (const b of cal.querySelectorAll('[data-jour]')) b.setAttribute('aria-pressed', String(b.dataset.jour === choisi));
    const l = r.lignes.filter(x => x.jour === choisi), ul = el('ul', 'q-list');
    ul.append(...l.map(x => finLigne(x, r.jour)));
    detail.replaceChildren(el('h3', 'q-h3', Q.majuscule(Q.fmt(choisi, { weekday: 'long', day: 'numeric', month: 'long' }))), l.length ? ul : el('p', 'q-aide', 'Aucune dépense ce jour-là.'));
  }
  body.append(m.etatBox, chiffres, cal, detail);
  return m.demarrer();
}

// ---------- Cagnotte : un but, ce qui est mis de côté, et la date où on y arrive ----------
function finCagnotte(c) {
  if (!c || typeof c.nom !== 'string' || !c.nom.trim() || !Q.montantValide(c.but)) return null;
  return { nom: c.nom.trim().slice(0, 30), but: c.but, mis: Number.isInteger(c.mis) && c.mis > 0 ? Math.min(c.mis, Q.MAX_CENTIMES) : 0, semaine: Q.montantValide(c.semaine) ? c.semaine : 0 };
}
// Le jour où le but est atteint à ce rythme ; rien sans rythme, une fois atteint, ou au-delà de vingt ans.
function finArrivee(c, jour) {
  const semaines = c.semaine && c.mis < c.but ? Math.ceil((c.but - c.mis) / c.semaine) : 0;
  return semaines && semaines <= 1040 ? Q.plus(jour, semaines * 7) : null;
}
function cagnotteWidget({ body, meta, data, peer, savePeer, apercu }) {
  const lire = () => finCagnotte(apercu ? data : peer('depenses')?.cagnotte);
  const garder = c => { const { cagnotte, ...reste } = peer('depenses') ?? {}; savePeer('depenses', c ? { ...reste, cagnotte: c } : reste); }; // l'écoute en bas redessine
  body.creer = () => { if (!apercu) fiche(lire()); }; // aussi appelé par la carte dessinée

  function dessiner() {
    const c = lire(), jour = Q.aujourdhui();
    body.releve = { c, date: c && finArrivee(c, jour), jour };
    meta.textContent = c ? `${finSomme(c.mis)} sur ${finSomme(c.but)}` : '';
    if (!c) {
      const v = el('div', 'empty q-empty');
      v.append(el('p', '', 'Un voyage, un vélo, un cadeau : pose un but, puis note ce que tu mets de côté.'), button('primary', 'Créer ma cagnotte', body.creer));
      return void body.replaceChildren(v);
    }
    const nom = el('h3', 'q-h3', c.nom), jauge = el('div', 'q-jauge'), plein = el('i'), actions = el('div', 'q-actions q-actions-left'), date = finArrivee(c, jour);
    nom.translate = false;
    plein.style.width = `${Math.min(100, c.mis / c.but * 100)}%`;
    jauge.append(plein); jauge.setAttribute('aria-hidden', 'true');
    actions.append(button('primary', 'Ajouter de l’argent', () => bouger(1)), ...(c.mis ? [button('ghost', 'Retirer', () => bouger(-1))] : []), button('ghost', 'Modifier', body.creer));
    body.replaceChildren(nom, el('p', 'q-total', finSomme(c.mis)), el('p', 'q-aide', `sur ${finSomme(c.but)}`), jauge,
      el('p', 'q-texte', c.mis >= c.but ? 'But atteint.' : date ? `Le ${Q.fmt(date, { day: 'numeric', month: 'long', year: 'numeric' })}, à ${finSomme(c.semaine)} par semaine.` : c.semaine ? 'À ce rythme, il faudra plus de vingt ans.' : 'Ajoute un rythme par semaine pour voir ta date d’arrivée.'),
      actions, el('p', 'q-aide', 'Folva ne déplace pas ton argent : tu notes ici ce que tu mets de côté toi-même.'));
  }
  function bouger(sens) {
    const c = lire(), f = el('form', 'q-form'), m = qInput('text', { inputMode: 'decimal', maxLength: 12, value: sens > 0 && c.semaine ? Q.saisie(c.semaine) : '', placeholder: Q.saisie(2000) }), err = el('p', 'note'), actions = el('div', 'q-actions');
    err.hidden = true; err.setAttribute('role', 'alert');
    actions.append(button('ghost', 'Annuler', () => d.close()), Object.assign(el('button', 'primary', sens > 0 ? 'Ajouter' : 'Retirer'), { type: 'submit' }));
    f.append(qChamp('Montant en euros', m), err, actions);
    f.onsubmit = e => {
      e.preventDefault();
      const v = Q.centimes(m.value), ici = lire();
      const refus = t => { err.hidden = false; err.textContent = t; m.focus(); };
      if (v === null) return refus('Montant : un nombre positif, deux décimales au plus.');
      if (!ici) return d.close(); // supprimée ailleurs entre-temps
      if (sens < 0 && v > ici.mis) return refus(`Il y a ${finSomme(ici.mis)} dans ta cagnotte.`);
      if (ici.mis + sens * v > Q.MAX_CENTIMES) return refus('Ce montant est trop grand.');
      garder({ ...ici, mis: ici.mis + sens * v });
      d.close();
    };
    const d = qFiche(sens > 0 ? 'Ajouter de l’argent' : 'Retirer de l’argent', f);
  }
  function fiche(c) {
    const f = el('form', 'q-form'), nom = qInput('text', { value: c?.nom ?? '', maxLength: 30, placeholder: 'Lisbonne, vélo, cadeau…' });
    const montant = (v, ex) => qInput('text', { inputMode: 'decimal', maxLength: 12, value: v ? Q.saisie(v) : '', placeholder: Q.saisie(ex) });
    const but = montant(c?.but, 50000), mis = montant(c?.mis, 0), semaine = montant(c?.semaine, 4000), err = el('p', 'note'), actions = el('div', 'q-actions'), r = el('div', 'q-row2');
    err.hidden = true; err.setAttribute('role', 'alert');
    r.append(qChamp('But en euros', but), qChamp('Déjà mis de côté', mis));
    if (c) actions.append(button('ghost q-left q-danger-text', 'Supprimer', async () => { if (!await qConfirmer('Supprimer la cagnotte', `Effacer « ${c.nom} » et ce que tu y as noté ?`)) return; garder(null); d.close(); }));
    actions.append(button('ghost', 'Annuler', () => d.close()), Object.assign(el('button', 'primary', c ? 'Enregistrer' : 'Créer'), { type: 'submit' }));
    f.append(qChamp('Nom', nom), r, qChamp('Par semaine', semaine, 'Facultatif. Sert à calculer la date d’arrivée.'), err, actions);
    f.onsubmit = e => {
      e.preventDefault();
      const refus = (champ, t) => { err.hidden = false; err.textContent = t; champ.focus(); };
      // Un champ facultatif vide, ou zéro, vaut zéro ; un texte illisible est refusé.
      const libre = champ => (/^\s*(0+([.,]0{1,2})?)?\s*$/.test(champ.value) ? 0 : Q.centimes(champ.value));
      if (!nom.value.trim()) return refus(nom, 'Donne un nom à ta cagnotte.');
      const b = Q.centimes(but.value), d0 = libre(mis), s = libre(semaine);
      if (b === null) return refus(but, 'But : un nombre positif, deux décimales au plus.');
      if (d0 === null) return refus(mis, 'Déjà mis de côté : un nombre, deux décimales au plus.');
      if (s === null) return refus(semaine, 'Par semaine : un nombre, deux décimales au plus.');
      garder({ nom: nom.value.trim(), but: b, mis: d0, semaine: s });
      d.close();
    };
    const d = qFiche(c ? 'Modifier ma cagnotte' : 'Créer ma cagnotte', f);
  }

  dessiner();
  return apercu ? null : qEcouter('depenses', null, dessiner);
}

// ---------- On se doit : qui te doit, à qui tu dois ----------
// Une note : { id, nom, cents } ; positif, la personne te doit ; négatif, tu lui dois.
const DETTES_MAX = 60;
const finDettes = l => (Array.isArray(l) ? l : []).filter(d => d && typeof d.id === 'string' && typeof d.nom === 'string' && d.nom.trim() && Q.montantValide(Math.abs(d.cents)))
  .map(d => ({ id: d.id, nom: d.nom.trim().slice(0, 30), cents: d.cents })).slice(0, DETTES_MAX);
// Une ligne par personne, les plus gros montants d'abord ; quelqu'un à qui on doit autant qu'il nous doit disparaît du bilan.
function finBilan(dettes) {
  const gens = new Map();
  for (const d of dettes) { const k = d.nom.toLowerCase(), g = gens.get(k) ?? { nom: d.nom, cents: 0 }; g.cents += d.cents; gens.set(k, g); }
  const l = [...gens.values()].filter(g => g.cents).sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents));
  return { l, net: l.reduce((s, g) => s + g.cents, 0) };
}
function dettesWidget({ body, meta, data, peer, savePeer, apercu }) {
  const lire = () => finDettes(apercu ? data?.dettes : peer('depenses')?.dettes);
  const garder = l => { savePeer('depenses', { ...(peer('depenses') ?? {}), dettes: l }); }; // l'écoute en bas redessine
  body.ajouter = () => { if (!apercu) fiche(null); }; // aussi appelé par la carte dessinée
  const signe = c => `${c < 0 ? '−' : '+'}${finSomme(Math.abs(c))}`;

  function dessiner() {
    const l = lire(), b = finBilan(l);
    body.releve = b;
    meta.textContent = l.length ? signe(b.net) : '';
    const ajouter = button('primary q-dire-btn', 'Ajouter', body.ajouter);
    if (!l.length) {
      const v = el('div', 'empty q-empty');
      v.append(el('p', '', 'Une addition partagée, un billet avancé : note qui doit quoi, puis règle en un clic.'), ajouter);
      return void body.replaceChildren(v);
    }
    const ul = el('ul', 'q-list');
    ul.append(...l.map(d => {
      const li = el('li', 'q-item q-dette'), b2 = button('q-item-btn', '', () => fiche(d)), quoi = el('span', 'q-what'), nom = el('span', 'q-titre', d.nom), regle = button('ghost q-small-btn', 'Réglé', () => garder(lire().filter(x => x.id !== d.id)));
      nom.translate = false;
      quoi.append(nom, el('span', 'q-sous', d.cents > 0 ? 'te doit' : 'tu lui dois'));
      b2.append(quoi, el('span', 'q-num', finSomme(Math.abs(d.cents))));
      b2.ariaLabel = `${d.nom}, ${d.cents > 0 ? 'te doit' : 'tu lui dois'} ${finSomme(Math.abs(d.cents))}. Modifier`;
      regle.ariaLabel = `Réglé : ${d.nom}, ${finSomme(Math.abs(d.cents))}`;
      li.append(b2, regle);
      return li;
    }));
    body.replaceChildren(el('p', 'q-total', b.net ? signe(b.net) : 'Quitte'), el('p', 'q-aide', b.net > 0 ? 'pour toi, une fois tout réglé' : b.net < 0 ? 'à rendre, une fois tout réglé' : 'Vous êtes à égalité.'), ajouter, ul);
  }
  function fiche(dette) {
    if (!dette && lire().length >= DETTES_MAX) return qConfirmer('Liste pleine', `Tu as déjà ${DETTES_MAX} notes. Règle-en une pour continuer.`, 'Compris');
    const f = el('form', 'q-form'), nom = qInput('text', { value: dette?.nom ?? '', maxLength: 30, placeholder: 'Prénom' });
    const sens = qSelect([['1', 'Me doit'], ['-1', 'Je lui dois']], dette?.cents < 0 ? '-1' : '1'), m = qInput('text', { inputMode: 'decimal', maxLength: 12, value: dette ? Q.saisie(Math.abs(dette.cents)) : '', placeholder: Q.saisie(2400) });
    const err = el('p', 'note'), actions = el('div', 'q-actions'), r = el('div', 'q-row2');
    err.hidden = true; err.setAttribute('role', 'alert');
    r.append(qChamp('Sens', sens), qChamp('Montant en euros', m));
    actions.append(button('ghost', 'Annuler', () => d.close()), Object.assign(el('button', 'primary', dette ? 'Enregistrer' : 'Ajouter'), { type: 'submit' }));
    f.append(qChamp('Personne', nom), r, err, actions);
    f.onsubmit = e => {
      e.preventDefault();
      const refus = (champ, t) => { err.hidden = false; err.textContent = t; champ.focus(); }, v = Q.centimes(m.value);
      if (!nom.value.trim()) return refus(nom, 'Écris un prénom.');
      if (v === null) return refus(m, 'Montant : un nombre positif, deux décimales au plus.');
      const neuve = { id: dette?.id ?? crypto.randomUUID(), nom: nom.value.trim(), cents: v * Number(sens.value) };
      garder(dette ? lire().map(x => (x.id === dette.id ? neuve : x)) : [neuve, ...lire()]);
      d.close();
    };
    const d = qFiche(dette ? 'Modifier' : 'Qui doit quoi ?', f);
  }

  dessiner();
  return apercu ? null : qEcouter('depenses', null, dessiner);
}

if (typeof module !== 'undefined') module.exports = { finArrivee, finBilan, finCagnotte, finDettes };
