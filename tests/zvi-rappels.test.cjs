// Les messages spontanés de Zvi (site/dash/zvi-rappels.js). Lancement : node tests/zvi-rappels.test.cjs
const assert = require('node:assert/strict');
global.Q = require('../site/quotidien/core.js');
if (global.Q.Q) global.Q = global.Q.Q;
const { rappelZvi } = require('../site/dash/zvi-rappels.js');
const jour = '2026-12-21', base = { jour, minutes: 600 };
const T = (text, due, done = false) => ({ text, due, done });
const dit = o => rappelZvi({ ...base, ...o });

assert.equal(dit({}), null, 'rien à dire : il se tait');
assert.equal(dit({ taches: [T('  '), null, {}] }), null, 'données abîmées ignorées');
assert.equal(dit({ taches: [T('Lire'), T('Écrire'), T('Fait', null, true)] }).texte, 'Il te reste 2 tâches. On commence par « Lire » ?');
assert.equal(dit({ taches: [T('Demain', '2026-12-22')] }), null, 'une tâche de demain ne compte pas');
assert.equal(dit({ taches: [T('Lire', null, true)] }).cle, 'tout-fait');
const retard = dit({ taches: [T('Lire'), T('Dossier', '2026-12-19')] });
assert.equal(retard.texte, 'Tu as une tâche en retard. On commence par « Dossier » ?');
assert.equal(retard.focus, true);
assert.match(dit({ taches: [T('x'.repeat(200))] }).texte, /« x{43}… »/);
const examen = dit({ compte: [{ title: 'Partiel de droit', date: '2027-01-02' }] });
assert.equal(examen.texte, '« Partiel de droit », c’est dans 12 jours. On révise un peu ?');
assert.equal(dit({ compte: [{ title: 'Vacances', date: '2027-01-02' }] }), null, 'des vacances dans 12 jours : pas de rappel');
assert.match(dit({ compte: [{ title: 'Partiel', date: jour }] }).texte, /aujourd’hui\.$/);
assert.equal(dit({ compte: [{ title: 'Partiel', date: '2026-12-20' }] }), null, 'une date passée se tait');
const ev = { id: 'e', t: 'Cours de droit', d: jour, f: jour, h1: '10:30', h2: '12:00' };
assert.equal(dit({ agenda: [ev] }).texte, '« Cours de droit » commence à 10 h 30.');
assert.equal(dit({ agenda: [ev], minutes: 640 }), null, 'déjà commencé');
// Limites : trois par jour, trois heures d'écart, pas deux fois le même sujet, la fin de session passe avant l'écart.
const taches = [T('Lire')];
assert.equal(dit({ taches, vus: [{ cle: 'a', t: 421 }] }), null, 'moins de trois heures après');
assert.ok(dit({ taches, vus: [{ cle: 'a', t: 420 }] }));
assert.equal(dit({ taches, vus: [{ cle: 'reste', t: 100 }] }), null, 'déjà dit');
assert.equal(dit({ taches, vus: [1, 2, 3].map(t => ({ cle: `${t}`, t })) }), null, 'trois par jour');
assert.equal(dit({ taches, fini: 25, vus: [{ cle: 'a', t: 590 }] }).texte, '25 minutes de faites. Une pause de 5 minutes ?');
assert.equal(dit({ taches, agenda: [ev], vus: [{ cle: 'a', t: 590 }] }).texte, '« Cours de droit » commence à 10 h 30.', 'un événement n’attend pas trois heures');
assert.equal(dit({ taches, agenda: [ev], vus: [{ cle: 'agenda:10:30', t: 590 }] }), null);
// Révisions et notes.
const C = (deck, due, vu) => ({ deck, due, vu });
assert.equal(dit({ cartes: [C('Droit', jour, '2026-12-20'), C('Droit', '2026-12-19', '2026-12-18'), C('Droit', '2026-12-25', '2026-12-20')] }).texte, '2 cartes à revoir aujourd’hui. On s’y met ?');
assert.equal(dit({ cartes: [C('Droit', jour, '2026-12-20'), C('Bio', '2026-12-16', '2026-12-15')] }).texte, '« Bio », pas touché depuis 6 jours. On revoit 1 carte ?');
assert.equal(dit({ cartes: [C('Bio', '2027-01-20', '2026-12-01'), null, C('Bio', null, null)] }), null, 'oubliée mais rien à revoir');
assert.equal(dit({ cartes: [C('Droit', jour, '2026-12-20')], taches: [T('Dossier', '2026-12-19')] }).cle, 'retard', 'le retard passe avant');
assert.equal(dit({ cartes: [C('Droit', jour, '2026-12-20')], taches }).cle, 'revisions', 'les révisions passent avant le reste');
assert.equal(dit({ cartes: [C('Droit', jour, '2026-12-20')], taches: [T('Lire', null, true)], vus: [{ cle: 'revisions', t: 100 }] }), null, 'pas « plus rien à faire » avec des cartes à revoir');
const N = modif => ({ notes: [{ text: '\n Plan du mémoire\n— partie 1', modif }] });
assert.equal(dit(N('2026-12-18')).texte, 'Ta note « Plan du mémoire » attend depuis 3 jours. On la reprend ?');
for (const d of [jour, '2026-12-17', '2026-12-06', null]) assert.equal(dit(N(d)), null, `note du ${d}`);
// Objectif de l'année laissé de côté (OBJECTIF.relance) : le plus ancien d'abord, avant les tâches du jour, après le retard.
const B = (id, depuis) => ({ id, depuis, texte: `Relance ${id}`, libelle: 'C’est fait' }), objectifs = [B('objectif', 8), B('objectif--2', 20)];
assert.deepEqual((({ cle, texte, objectif }) => [cle, texte, objectif.id])(dit({ objectifs, taches })), ['objectif:objectif--2', 'Relance objectif--2', 'objectif--2']);
assert.equal(dit({ objectifs, taches: [T('Dossier', '2026-12-19')] }).cle, 'retard');
assert.equal(dit({ objectifs: [B('objectif', 8)], taches, vus: [{ cle: 'objectif:objectif', t: 100 }] }).cle, 'reste', 'pas deux fois le même jour');
assert.equal(dit({ objectifs, vus: [{ cle: 'a', t: 590 }] }), null, 'il attend trois heures comme les autres');
// Phrases d'accueil et phrases pour rien (site/dash/zvi-phrases.js).
const { phraseZvi, PHRASES_ZVI } = require('../site/dash/zvi-phrases.js');
const toutes = Object.values(PHRASES_ZVI).flatMap(f => Object.values(f).flat());
assert.equal(toutes.length, 100);
assert.equal(new Set(toutes).size, 100, 'aucune phrase en double');
const parle = (date, mem = {}, o = {}) => phraseZvi({ rappel: null, forme: 'chat', date: new Date(date), mem, hasard: () => 0, ...o });
const P = PHRASES_ZVI.chat;
// Lundi 21 déc. 2026, puis le samedi 26.
for (const [h, moment] of [['05:00', 'matin'], ['12:00', 'midi'], ['18:00', 'soir'], ['23:00', 'nuit'], ['02:00', 'nuit']]) assert.equal(parle(`2026-12-21T${h}`).texte, P[moment][0], h);
assert.equal(parle('2026-12-26T10:00').texte, P.weekend[0]);
assert.equal(parle('2026-12-21T10:00', {}, { forme: 'constructor' }).texte, PHRASES_ZVI.original.matin[0]);
assert.equal(parle('2026-12-21T10:00', { dernier: '2026-12-15' }).texte, P.retour[0]);
assert.equal(parle('2026-12-21T10:00', { dernier: '2026-12-20' }).texte, P.matin[0]);
{ // Une journée : accueil, répit, rappel utile, puis une seule phrase pour rien, trois heures après.
  const mem = {}, r = { cle: 'reste', texte: 'x' };
  assert.equal(parle('2026-12-21T01:00', mem).cle, 'accueil');
  assert.equal(parle('2026-12-21T09:00', mem, { rappel: r }).cle, 'accueil', 'le matin garde son bonjour après une nuit');
  assert.equal(parle('2026-12-21T09:10', mem, { rappel: r }), null, 'il ne coupe pas son bonjour');
  assert.equal(parle('2026-12-21T09:15', mem, { rappel: r }), r);
  const vus = [{ cle: 'reste', t: 555 }];
  assert.equal(parle('2026-12-21T12:10', mem, { vus }), null);
  assert.equal(parle('2026-12-21T12:15', mem, { vus }).texte, P.rien[0]);
  assert.equal(parle('2026-12-21T20:00', mem, { vus }), null, 'une seule par jour');
  assert.notEqual(parle('2026-12-22T09:00', mem).texte, P.matin[0], 'pas deux fois la même');
}
{ // Tout a été dit : l'accueil le plus ancien revient, la phrase pour rien se tait.
  const mem = { dernier: '2026-12-20', dites: Object.fromEntries([...P.matin, ...P.rien].map((p, i) => [p, `2026-12-${i === 2 ? '11' : '18'}`])) };
  assert.equal(parle('2026-12-21T09:00', mem).texte, P.matin[2]);
  assert.equal(parle('2026-12-21T13:00', mem), null);
}
const urgent = { cle: 'agenda:10:30', texte: 'x' };
assert.equal(parle('2026-12-21T10:00', {}, { rappel: urgent }), urgent, 'un événement passe avant le bonjour');
console.log('zvi-rappels OK');
