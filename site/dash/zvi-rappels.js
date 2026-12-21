// Ce que Zvi dit tout seul, posé sur le tableau. Phrases écrites d'avance et remplies avec les données déjà chargées :
// aucun appel à l'IA, aucun coût. Fonction pure, testée dans tests/zvi-rappels.test.cjs.
// Trois messages par jour, une heure entre deux (sauf la fin d'une session), jamais deux fois le même sujet le même jour.
const RAPPELS_ZVI = { parJour: 3, ecart: 60, examen: 14, proche: 3 };

// vus : [{ cle, t }] du jour, t en minutes depuis minuit. fini : minutes de la session qui vient de se terminer.
// Renvoie { cle, texte, pose, focus } (focus : proposer 25 minutes) ou null.
function rappelZvi({ jour, minutes, taches = [], compte = [], agenda = [], fini = 0, vus = [] }) {
  if (vus.length >= RAPPELS_ZVI.parJour) return null;
  const court = t => { const s = t.trim().replace(/\s+/g, ' '); return s.length > 44 ? s.slice(0, 43).trimEnd() + '…' : s; };
  const nouveau = r => !vus.some(v => v.cle === r.cle);
  if (fini) return [{ cle: 'fini', pose: 'replied', texte: `${fini} minutes de faites. Une pause de 5 minutes ?` }].find(nouveau) ?? null;
  if (vus.some(v => minutes - v.t < RAPPELS_ZVI.ecart)) return null;

  const valables = taches.filter(t => typeof t?.text === 'string' && t.text.trim());
  const ouvertes = valables.filter(t => !t.done);
  const retards = ouvertes.filter(t => Q.valide(t.due) && t.due < jour).sort((a, b) => a.due.localeCompare(b.due));
  const possibles = [];
  const prochain = Q.occurrences(agenda, jour, jour)
    .filter(o => !o.e.all && o.debut === jour && Q.heureValide(o.e.h1))
    .map(o => ({ titre: o.e.t, h: o.e.h1, dans: Q.minutes(o.e.h1) - minutes }))
    .filter(o => o.dans > 0 && o.dans <= 60).sort((a, b) => a.dans - b.dans)[0];
  if (prochain) possibles.push({ cle: `agenda:${prochain.h}`, pose: 'limit', texte: `« ${court(prochain.titre)} » commence à ${prochain.h.replace(':', ' h ')}.` });
  if (retards.length) possibles.push({ cle: 'retard', pose: 'limit', focus: true,
    texte: `${retards.length > 1 ? `Tu as ${retards.length} tâches en retard` : 'Tu as une tâche en retard'}. On commence par « ${court(retards[0].text)} » ?` });
  const echeance = compte.filter(e => typeof e?.title === 'string' && e.title.trim() && Q.valide(e.date))
    .map(e => ({ titre: e.title, dans: Q.ecart(jour, e.date), examen: /\b(partiel|examen|exam|contr[oô]le|concours|oral|bac|brevet|soutenance)s?\b/i.test(e.title) }))
    .filter(e => e.dans >= 0 && e.dans <= (e.examen ? RAPPELS_ZVI.examen : RAPPELS_ZVI.proche)).sort((a, b) => a.dans - b.dans)[0];
  if (echeance) possibles.push({ cle: 'echeance', pose: echeance.dans <= RAPPELS_ZVI.proche ? 'limit' : 'idle', focus: echeance.examen && echeance.dans > 0,
    texte: `« ${court(echeance.titre)} », c’est ${echeance.dans === 0 ? 'aujourd’hui' : echeance.dans === 1 ? 'demain' : `dans ${echeance.dans} jours`}.${echeance.examen && echeance.dans > 0 ? ' On révise un peu ?' : ''}` });
  // Une tâche prévue plus tard n'est pas « à faire » aujourd'hui.
  const reste = ouvertes.filter(t => !Q.valide(t.due) || t.due <= jour);
  if (reste.length) possibles.push({ cle: 'reste', pose: 'idle', focus: true,
    texte: `${reste.length > 1 ? `Il te reste ${reste.length} tâches` : 'Il te reste une tâche'}. On commence par « ${court(reste[0].text)} » ?` });
  else if (valables.some(t => t.done)) possibles.push({ cle: 'tout-fait', pose: 'replied', texte: 'Plus rien à faire aujourd’hui. Profite.' });
  return possibles.find(nouveau) ?? null;
}
if (typeof module !== 'undefined') module.exports = { rappelZvi };
