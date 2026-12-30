// Vitrine : une personne connectée voit « Accéder à mon espace », jamais « Créer mon espace », dès l'arrivée et sur chaque page.
// NODE_PATH=~/pw/node_modules node --test tests/session-vitrine.check.cjs (landing sur le port 3210)
const { test } = require('node:test'), assert = require('node:assert/strict'), { chromium } = require('playwright');
const url = process.env.LANDING_URL ?? 'http://localhost:3210';

for (const connecte of [true, false]) test(connecte ? 'connecté' : 'visiteur', async () => {
  const navigateur = await chromium.launch(), contexte = await navigateur.newContext({ viewport: { width: 1360, height: 900 } });
  try {
    await contexte.route(/supabase\.co|whop\.com/, r => r.abort());
    await contexte.addInitScript(connecte => {
      if (connecte) localStorage.setItem('sb-xjkmztfsyyccveaeyzov-auth-token', JSON.stringify({ access_token: 'test', refresh_token: 'test' }));
      addEventListener('DOMContentLoaded', () => { window.tot = document.documentElement.hasAttribute('data-session'); });
    }, connecte);
    await Promise.all(['/en', '/fr', '/en/tarifs', '/fr/tarifs', '/en/bientot', '/en/student-dashboard', '/fr/tableau-de-bord-etudiant'].map(async chemin => {
      const page = await contexte.newPage(), erreurs = [];
      page.on('console', m => { if (/hydrat|did not match|#418|#423/i.test(m.text())) erreurs.push(m.text()); });
      page.on('pageerror', e => { if (/hydrat|#418|#423/i.test(e.message)) erreurs.push(e.message); });
      await page.goto(url + chemin, { waitUntil: 'domcontentloaded' });
      const lire = () => page.evaluate(() => {
        const n = motif => [...document.querySelectorAll('a,button')].filter(a => motif.test(a.textContent.trim()) && a.checkVisibility()).length;
        return { creer: n(/^(create my space|créer mon espace)/i), acceder: n(/^(go to my space|accéder à mon espace)/i), entrer: n(/^(log in|connexion)$/i) };
      });
      const juste = (vu, quand) => connecte
        ? assert.ok(!vu.creer && !vu.entrer && vu.acceder, `${chemin} ${quand} : ${JSON.stringify(vu)}`)
        : assert.ok(vu.creer && vu.entrer && !vu.acceder, `${chemin} ${quand} : ${JSON.stringify(vu)}`);
      if (connecte) assert.equal(await page.evaluate(() => window.tot), true, `${chemin} : su dès le début`);
      await page.waitForTimeout(1500);
      juste(await lire(), 'à l’arrivée');
      if (chemin === '/en') {
        await page.locator('footer a[href="/en/tarifs"]').click();
        await page.waitForURL('**/en/tarifs');
        await page.waitForTimeout(800);
        juste(await lire(), 'puis Tarifs');
      }
      assert.deepEqual(erreurs, [], chemin);
    }));
  } finally { await navigateur.close(); }
});
