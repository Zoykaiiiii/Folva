// Pour les tests seulement : le tableau sans les dessins des thèmes, c'est-à-dire le contenu brut des cartes (celui qu'on voit en les ouvrant),
// plus simple à piloter. Ce style « nu » n'existe pas dans le produit : jamais de capture ni de maquette d'ici, prendre tests/demo.cjs.
const fs = require('node:fs');
const demo = require('./demo.cjs');
const ECHANGES = [['modele: [], //', "modele: [['nu', 'Nu']], //"], ["LOOK_DEFAULT = { modele: 'glass'", "LOOK_DEFAULT = { modele: 'nu'"]];
const brut = html => ECHANGES.reduce((h, [avant, apres]) => {
  if (!h.includes(avant)) throw new Error(`« ${avant} » introuvable dans dashboard.html : tests/brut.cjs doit être mis à jour`);
  return h.replace(avant, apres);
}, html);
// Le contenu d'un fichier du site, tableau mis à nu, pour les tests qui ont leur propre serveur.
const servir = fichier => fichier.endsWith('dashboard.html') ? brut(fs.readFileSync(fichier, 'utf8')) : fs.readFileSync(fichier);
module.exports = { ...demo, servir, start: (port, options) => demo.start(port, { ...options, brut }) };
