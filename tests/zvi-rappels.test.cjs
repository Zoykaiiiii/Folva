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
// Limites : trois par jour, une heure d'écart, pas deux fois le même sujet, la fin de session passe avant l'écart.
const taches = [T('Lire')];
assert.equal(dit({ taches, vus: [{ cle: 'a', t: 560 }] }), null, 'moins d’une heure après');
assert.ok(dit({ taches, vus: [{ cle: 'a', t: 540 }] }));
assert.equal(dit({ taches, vus: [{ cle: 'reste', t: 100 }] }), null, 'déjà dit');
assert.equal(dit({ taches, vus: [1, 2, 3].map(t => ({ cle: `${t}`, t })) }), null, 'trois par jour');
assert.equal(dit({ taches, fini: 25, vus: [{ cle: 'a', t: 590 }] }).texte, '25 minutes de faites. Une pause de 5 minutes ?');
console.log('zvi-rappels OK');
