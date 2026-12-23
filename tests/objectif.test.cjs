// Les données de l'Objectif de l'année (site/dash/objectif.js), sans navigateur. Lancement : node tests/objectif.test.cjs
const assert = require('node:assert/strict');
global.window = {};
global.Q = require('../site/quotidien/core.js');
if (global.Q.Q) global.Q = global.Q.Q;
const { OBJECTIF: O } = require('../site/dash/objectif.js');
const D = '2026-12-23', plus = n => Q.plus(D, n);
const neuf = (cle, N, titre) => O.choisir({ cle, N, titre }, D, null, false);

// Choisir : l'année commence le jour même, rien n'est allumé.
const c = neuf('courses', 100);
assert.deepEqual(c, { v: 1, cle: 'courses', n: 0, debut: D, jours: [], peu: [], N: 100, avant: { le: D, o: null } });
assert.equal(O.titre(c), '100\u00a0courses');
assert.equal(O.titre(neuf('livres', 1)), '1\u00a0livre');
assert.equal(O.titre(neuf('euros', 1000)), '1\u202f000\u00a0€');
assert.equal(O.titre(neuf('autre', 40, '  Jours   sans sucre ')), 'Jours sans sucre');
assert.equal(O.titre(neuf('autre', 40, '   ')), 'Mon objectif', 'un titre vide a un nom');
assert.equal(neuf('autre', 40, 'x'.repeat(80)).titre.length, O.TITRE_MAX);
assert.equal(neuf('courses', 40, 'Ignoré').titre, undefined, 'seul « Autre » a un titre libre');

// Le bouton : 1 par 1, un montant rond pour l'argent.
assert.equal(O.pasDe(neuf('livres', 12)), 1);
assert.deepEqual([50, 100, 500, 1000, 3000, 10000, 999999].map(N => O.pasDe(neuf('euros', N))), [1, 2, 10, 20, 50, 200, 1000]);

// Avancer : la case du jour s'allume une seule fois, « Annuler » rend l'état d'avant.
const un = O.avancer(c, 1, D), deux = O.avancer(un, 1, D), demain = O.avancer(deux, 5, plus(1));
assert.deepEqual([un.n, un.jours, deux.n, deux.jours, demain.n, demain.jours], [1, [0], 2, [0], 7, [0, 1]]);
assert.ok(O.annulable(demain, plus(1)) && !O.annulable(demain, plus(2)), 'annuler : le jour même seulement');
assert.deepEqual([demain.avant.o.n, demain.avant.o.jours, demain.avant.o.avant], [2, [0], undefined], 'un seul cran gardé');
// Retirer n'allume rien et ne descend pas sous zéro.
assert.deepEqual((r => [r.n, r.jours])(O.avancer(un, -5, plus(3))), [0, [0]]);
// Atteint : jamais plus que le but ; repasser dessous l'efface.
const fini = O.avancer({ ...un, n: 98 }, 20, plus(9));
assert.deepEqual([fini.n, fini.fini], [100, plus(9)]);
assert.equal(O.avancer(fini, -1, plus(10)).fini, undefined);
// Hors de l'année (ou horloge en retard), on compte sans allumer de case.
for (const j of [plus(365), plus(-1)]) assert.deepEqual((r => [r.n, r.jours])(O.avancer(c, 1, j)), [1, []]);
assert.deepEqual(O.avancer(c, 1, plus(364)).jours, [364]);

// « J'ai lu » : s'allume et s'éteint, sans compter de livre ; un livre fini le même jour l'emporte.
const l = neuf('livres', 12), lu = O.lu(l, D);
assert.deepEqual([lu.n, lu.jours, lu.peu, O.lu(lu, D).peu], [0, [], [0], []]);
const livre = O.avancer(lu, 1, D);
assert.deepEqual([livre.n, livre.jours, livre.peu], [1, [0], []]);
assert.equal(O.lu(livre, D), livre);

// Changer : même type, l'avancée reste ; autre type, tout repart de zéro.
const corrige = O.choisir({ cle: 'courses', N: 50 }, plus(2), demain, true);
assert.deepEqual([corrige.N, corrige.n, corrige.debut, corrige.jours], [50, 7, D, [0, 1]]);
assert.deepEqual((r => [r.n, r.fini])(O.choisir({ cle: 'courses', N: 5 }, plus(2), demain, true)), [5, plus(2)], 'un but déjà dépassé est atteint');
assert.deepEqual((r => [r.n, r.debut, r.jours])(O.choisir({ cle: 'livres', N: 5 }, plus(2), demain, false)), [0, plus(2), []]);

// Relire : ce qui est enregistré revient pareil, une donnée abîmée ne casse rien.
assert.deepEqual(O.lire(JSON.parse(JSON.stringify(demain))), demain);
for (const d of [null, undefined, 3, 'x', [], {}, { v: 1 }, { cle: 'constructor', N: 3, debut: D }, { cle: 'livres', N: 0, debut: D }, { cle: 'livres', N: 1e9, debut: D }, { cle: 'livres', N: 3.5, debut: D }, { cle: 'livres', N: 3, debut: 'hier' }]) assert.equal(O.lire(d), null, JSON.stringify(d));
const abime = O.lire({ cle: 'livres', N: 12, n: -4, debut: D, jours: [1, 1, 'a', 999, -1, 2.5, null], peu: [1, 3], fini: 'x', avant: { le: D, o: { cle: 'livres' } } });
assert.deepEqual([abime.n, abime.jours, abime.peu, abime.fini, abime.avant], [0, [1], [3], undefined, { le: D, o: null }]);
assert.deepEqual((r => [r.n, r.fini])(O.lire({ cle: 'livres', N: 12, n: 40, debut: D })), [12, D]);

// Zvi : une relance après sept jours sans case allumée, jamais sur un objectif fini ou une année passée.
assert.equal(O.relance(un, plus(6)), null);
assert.deepEqual(O.relance(un, plus(7)), { depuis: 7, texte: 'On va courir, même dix minutes ?', libelle: 'C’est fait' });
assert.equal(O.relance(c, plus(6)), null, 'choisi il y a six jours : on le laisse tranquille');
assert.equal(O.relance(c, plus(8)).depuis, 8, 'jamais commencé');
assert.equal(O.relance(O.lu(l, plus(5)), plus(11)), null, 'une lecture notée compte');
assert.equal(O.relance(lu, plus(9)).libelle, 'J’ai lu');
assert.equal(O.relance(neuf('euros', 1000), plus(9)).texte, 'On met 20 € de côté ? Même petit, ça compte.');
assert.equal(O.relance(neuf('autre', 40, 'Zéro $& sucre'), plus(9)).texte, '« Zéro $& sucre », on avance un peu ?');
for (const d of [null, { v: 1 }, fini]) assert.equal(O.relance(d, plus(60)), null);
assert.equal(O.relance(un, plus(365)), null);
assert.equal(O.relance(un, plus(364)).depuis, 364);
console.log('objectif OK');
