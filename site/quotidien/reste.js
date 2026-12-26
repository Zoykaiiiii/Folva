// Reste à vivre : le budget du mois, posé une fois, moins les dépenses en euros du mois. Les dépenses sont celles de Mes dépenses
// (table « depenses ») ; le budget est gardé dans sa ligne widget_state : { budgets, budget: centimes }. Rien d'autre n'est stocké.
// Dire une dépense ouvre quotidien/voix.js. La carte dessinée (dash/themes.js) lit body.releve.
// Utilise Q, qDire (core.js), chillScript (chill/chill.js), el, button (dashboard.html).
function resteWidget({ body, meta, data, sb, peer, savePeer, apercu }) {
  let lignes = [], mois = '', etat = 'charge', tour = 0;
  const ligneDe = r => ({ id: r.id, cents: r.montant_centimes, devise: r.devise, jour: r.jour, cat: r.categorie, txt: r.libelle ?? '' });
  const ouvrir = etape => { if (!apercu) qDire({ sb, peer, savePeer, etape }); };
  body.dire = () => ouvrir('ecoute'); // aussi appelés par la carte dessinée
  body.budget = () => ouvrir('budget');
  const total = el('p', 'q-total'), sous = el('p', 'q-aide'), dessin = el('div', 'q-descente'), etatBox = el('div', 'q-etat');
  const actions = el('div', 'q-actions q-reste-actions'), dire = button('primary', 'Dire une dépense', body.dire), budget = button('ghost', '', body.budget);
  const titre = el('h3', 'q-h3', 'Les dernières dépenses'), liste = el('ul', 'q-list q-depenses');
  dessin.setAttribute('aria-hidden', 'true');
  actions.append(dire, budget);
  body.append(total, sous, dessin, etatBox, actions, titre, liste);

  async function charger() {
    const t = ++tour;
    if (!mois) { etat = 'charge'; dessiner(); }
    const debut = `${Q.aujourdhui().slice(0, 7)}-01`;
    if (apercu) { lignes = (data?.exemple ?? []).map(ligneDe).filter(l => l.jour >= debut); mois = debut; etat = 'ok'; return dessiner(); }
    const { data: rows, error } = await sb.from('depenses').select('id,montant_centimes,devise,jour,categorie,libelle,created_at')
      .gte('jour', debut).lte('jour', Q.plus(Q.plusMois(debut, 1), -1)).order('jour', { ascending: false }).order('created_at', { ascending: false }).limit(2000);
    if (t !== tour) return;
    if (error) etat = 'erreur'; else { lignes = rows.map(ligneDe); mois = debut; etat = 'ok'; }
    dessiner();
  }

  function dessiner() {
    const jour = Q.aujourdhui();
    if (etat === 'ok' && !apercu && mois !== `${jour.slice(0, 7)}-01`) return void charger(); // le mois a changé, la page est restée ouverte
    const b = apercu ? data?.budget : peer('depenses')?.budget, ok = etat === 'ok';
    body.releve = ok ? { mois, jour, budget: b, lignes } : null;
    etatBox.replaceChildren();
    total.hidden = sous.hidden = dessin.hidden = !ok || !b;
    actions.hidden = !ok;
    titre.hidden = liste.hidden = !ok || !lignes.length;
    meta.textContent = '';
    if (!ok) {
      if (etat === 'charge') etatBox.append(el('p', 'q-aide system-message', 'Chargement…'));
      else { const e = el('div', 'empty q-empty'); e.append(el('p', 'msg', 'Tes dépenses n’ont pas pu se charger. Vérifie ta connexion.'), button('ghost system-message', 'Réessayer', charger)); etatBox.append(e); }
      return;
    }
    budget.textContent = b ? 'Changer le budget' : 'Poser mon budget';
    liste.replaceChildren(...lignes.slice(0, 8).map(l => {
      const li = el('li', 'q-item'), r = el('div', 'q-item-btn'), quoi = el('span', 'q-what'), nom = el('span', 'q-titre', l.txt || l.cat);
      if (l.txt) nom.translate = false;
      quoi.append(nom, el('span', 'q-sous', `${l.txt ? `${l.cat} · ` : ''}${Q.jourLabel(l.jour, jour)}`));
      r.append(quoi, el('span', 'q-num', Q.argent(l.cents, l.devise)));
      li.append(r);
      return li;
    }));
    if (!b) return void etatBox.append(el('p', 'q-aide', 'Pose ton budget du mois une fois : tu verras ce qu’il te reste, et combien par jour.'));
    const eur = lignes.filter(l => l.devise === Q.DEVISE), depense = eur.reduce((s, l) => s + l.cents, 0), r = Q.reste(b, depense, jour);
    meta.textContent = r.reste < 0 ? 'budget dépassé' : `${Q.argent(r.reste)} restants`;
    total.textContent = r.reste < 0 ? `−${Q.argent(-r.reste)}` : Q.argent(r.reste);
    total.classList.toggle('q-late', r.reste < 0);
    sous.textContent = r.reste < 0 ? `Budget dépassé. ${Q.argent(depense)} dépensés sur ${Q.argent(b)}.` : `${Q.argent(r.parJour).replace(/[.,]00(?!\d)/, '')} par jour jusqu’au ${Q.fmt(Q.plus(jour, r.jours - 1), { day: 'numeric', month: 'long' })}. ${Q.argent(depense)} dépensés sur ${Q.argent(b)}.`;
    // La descente du mois, en grand : une marche par jour, le rythme idéal en pointillé.
    const N = Number(jour.slice(8)) + r.jours - 1, X = i => 4 + i / N * 592, Y = c => 150 - Math.max(0, c / b) * 140;
    let c = b, d = `M4 ${Y(b)}`;
    for (let i = 1; i <= Number(jour.slice(8)); i++) { const k = `${jour.slice(0, 8)}${String(i).padStart(2, '0')}`; c -= eur.filter(l => l.jour === k).reduce((s, l) => s + l.cents, 0); d += `L${X(i)} ${Y(c)}`; }
    dessin.innerHTML = `<svg viewBox="0 0 600 160" preserveAspectRatio="none"><path class="ideal" d="M4 10L596 150"/><path class="trace" d="${d}"/><path class="ici" d="M${X(Number(jour.slice(8)))} ${Y(c)}h.01"/></svg>`;
  }

  charger();
  if (apercu) return null;
  chillScript('quotidien/voix.js').catch(() => {}); // prêt avant l'appui : le micro doit s'ouvrir dans le geste
  document.addEventListener('renzvi:depenses', charger);
  const relire = e => { if (e.detail?.widget === 'depenses') dessiner(); }; // le budget vient de changer, ici ou dans Mes dépenses
  document.addEventListener('renzvi:donnees', relire);
  // Au retour sur la page : le jour a pu changer, donc le « par jour » aussi.
  const retour = () => { if (!document.hidden) dessiner(); };
  document.addEventListener('visibilitychange', retour);
  return () => { tour++; document.removeEventListener('renzvi:depenses', charger); document.removeEventListener('renzvi:donnees', relire); document.removeEventListener('visibilitychange', retour); };
}
