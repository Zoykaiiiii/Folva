// Les traits de surligneur (site/study/papeterie.js), sans navigateur : node tests/papeterie.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '../site/study/papeterie.js'), 'utf8');
const { papTrait, papSuivre, papMots } = new Function(`${code}; return { papTrait, papSuivre, papMots };`)();
const t = 'Dans le noyau, enroulé en chromosomes.';
const mot = m => [t.indexOf(m), t.indexOf(m) + m.length];
const N = mot('noyau'), E = mot('enroulé'), C = mot('chromosomes');
let l = papTrait(t, [], ...N, 'jaune');
assert.deepEqual(l, [[...N, 'jaune']]);
l = papTrait(t, l, ...C, 'rose');
assert.equal(l.length, 2);
// Repasser une autre couleur sur une partie coupe le trait ; la gomme retire tout ce qu'elle touche.
assert.deepEqual(papTrait(t, [[0, t.length, 'jaune']], ...N, 'bleu').map(x => t.slice(x[0], x[1])), ['Dans le', 'noyau', ', enroulé en chromosomes.']);
assert.deepEqual(papTrait(t, l, ...N, null), [[...C, 'rose']]);
// Deux traits voisins de même couleur se rejoignent ; une ancienne carte sans couleur est jaune.
assert.deepEqual(papTrait(t, [[...mot('Dans')]], ...mot('le'), 'jaune'), [[0, 7, 'jaune']]);
// Les traits suivent le texte corrigé.
const u = t.replace('Dans', 'Bien dans');
assert.equal(papSuivre(l, t, u).map(x => u.slice(x[0], x[1])).join('|'), 'noyau|chromosomes');
const v = t.replace('noyau', 'cytoplasme');
assert.equal(papSuivre([[...E, 'vert']], t, v).map(x => v.slice(x[0], x[1])).join(), 'enroulé');
assert.deepEqual(papSuivre([[...N, 'jaune']], t, t.replace(' noyau', '')), []);
// Mots entiers, sans la ponctuation.
assert.deepEqual(papMots(t, N[0] + 2, N[1] + 1), N);
assert.equal(papMots(t, N[1], N[1] + 2), null);
console.log('ok papeterie');
