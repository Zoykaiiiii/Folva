// Une coupure réseau pendant une demande à l'IA : la même demande repart, donc rien n'est débité deux fois.
// Lancement : node --test tests/ia-coupure.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm');
const code = require('node:fs').readFileSync(`${__dirname}/../site/study/ia.js`, 'utf8');
const lancer = async (suite, signal) => {
  const envois = [];
  const page = vm.createContext({ SUPABASE_URL: '', SUPABASE_KEY: '', folvaLocale: 'fr-FR', plural: (n, m) => `${n} ${m}`, setTimeout: f => setTimeout(f, 0),
    fetch: async (_, o) => { envois.push(JSON.parse(o.body).travail); const r = suite[Math.min(envois.length, suite.length) - 1]; if (!r) throw new TypeError('coupé'); return { status: 200, json: async () => r }; } });
  vm.runInContext(code, page);
  const sb = { auth: { getSession: async () => ({ data: { session: { access_token: 'j', user: { id: 'u' } } } }) } };
  return { r: await page.iaDemander(sb, { travail: 't1', type: 'cartes', texte: 'x' }, signal), envois };
};
const encours = { ok: false, raison: 'deja_en_cours' }, fait = { ok: true, deja: true, resultat: { cartes: [] } };
test('coupure puis reprise : même travail, résultat gardé', async () => {
  const { r, envois } = await lancer([null, encours, fait]);
  assert.equal(r.ok, true); assert.deepEqual(envois, ['t1', 't1', 't1']);
});
test('toujours hors ligne : quelques essais, puis un message qui ne promet rien', async () => {
  const { r, envois } = await lancer([null]);
  assert.equal(r.raison, 'reseau'); assert.equal(envois.length, 4); assert.doesNotMatch(r.message, /débité/);
});
test('refus ou annulation : une seule demande', async () => {
  assert.equal((await lancer([encours])).envois.length, 1);
  assert.equal((await lancer([null], { aborted: true })).envois.length, 1);
});
test('essais du jour épuisés : message clair', async () => {
  const { r } = await lancer([{ ok: false, raison: 'solde_insuffisant', credits: 1, solde: 0, recharge_le: null }]);
  assert.match(r.message, /Reviens demain/);
});
