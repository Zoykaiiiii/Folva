// SEO : une seule adresse par page (canonical = sitemap = hreflang), liens internes dans la langue de la page.
// node tests/seo.check.cjs, landing lancée sur 3210 (ou LANDING=adresse).
const assert = require('node:assert/strict');
const SITE = process.env.LANDING || 'http://localhost:3210', FOLVA = 'https://folva.app';
const lire = async (chemin, init) => { const r = await fetch(SITE + chemin, init); assert.equal(r.status, 200, chemin); return r.text(); };
const canonique = html => new URL(html.match(/<link rel="canonical" href="([^"]+)"/)[1]).href;
const langues = html => Object.fromEntries([...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g)].map(m => [m[1], new URL(m[2]).href]));

(async () => {
  const adresses = [...(await lire('/sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).href);
  assert.equal(adresses.length, 8);
  assert.equal(new Set(adresses).size, 8, 'aucun doublon');
  const titres = await Promise.all(adresses.map(async url => {
    const chemin = url.slice(FOLVA.length), langue = chemin.startsWith('/fr') ? 'fr' : 'en', html = await lire(chemin);
    assert.equal(canonique(html), url, `${chemin} est sa propre canonical`);
    assert.match(html, new RegExp(`<html lang="${langue}"`));
    const alt = langues(html);
    assert.equal(alt[langue], url, `${chemin} : hreflang vers elle-même`);
    for (const autre of Object.values(alt)) assert.ok(adresses.includes(autre), `${chemin} : ${autre} est dans le sitemap`);
    assert.doesNotMatch(html, /href="\/(tarifs|bientot)"/, `${chemin} : liens avec la langue`);
    if (langue === 'fr') assert.doesNotMatch(html, /<a[^>]*href="\/"/, `${chemin} : accueil français`);
    assert.equal(html.match(/<h1[ >]/g).length, 1, `${chemin} : un seul h1`);
    return html.match(/<title>([^<]+)/)[1];
  }));
  assert.equal(new Set(titres).size, 8, 'titres tous différents');
  for (const chemin of ['/', '/fr']) {
    const html = await lire(chemin), donnees = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const marque = donnees.find(d => d['@type'] === 'Organization');
    assert.equal(marque.name, 'Folva', `${chemin} : la marque est déclarée`);
    for (const type of ['WebSite', 'SoftwareApplication']) assert.equal(donnees.find(d => d['@type'] === type).publisher['@id'], marque['@id'], `${chemin} : ${type} relié à la marque`);
    assert.equal((await fetch(marque.logo.replace(FOLVA, SITE))).status, 200, 'logo de la marque');
    assert.match(html, /<p class="fz-lead">Folva /, `${chemin} : Folva dans la première phrase`);
  }
  assert.equal(canonique(await lire('/en')), `${FOLVA}/`, '/en renvoie vers /');
  assert.equal(canonique(await lire('/', { headers: { cookie: 'folva-langue=fr' } })), `${FOLVA}/fr`, '/ en français renvoie vers /fr');
  // Google doit pouvoir lire le noindex de ces pages.
  assert.doesNotMatch(await lire('/robots.txt'), /login|dashboard/);
  for (const page of ['/login', '/dashboard.html']) assert.match(await lire(page), /name="robots" content="noindex"/);
  console.log('seo : canonical, sitemap, hreflang et liens OK');
})().catch(e => { console.error(e); process.exitCode = 1; });
