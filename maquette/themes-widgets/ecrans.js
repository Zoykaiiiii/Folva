// Écrans complets du futur Folva : barre de gauche + widgets des canvas validés (study.html, chill.js).
const THEMES = [['pixel', 'Pixel', PIXEL, PIXEL_C], ['glow', 'Glow', GLOW, GLOW_C], ['mini', 'Minimal Dark', MINI, MINI_C]];
const rend = (lib, id, sm) => { const e = lib[id]; return Array.isArray(e) ? W(`${id} ${e[0]}`, e[1]()) : W(`${id}${sm.includes(id) ? ' s' : ''}`, e()); };
const grille = (lib, ordre, sm, cls = '') => `<div class="grid ${cls}">${ordre.map(id => rend(lib, id, sm)).join('')}</div>`;
Object.assign(ICO, { grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>', book: '<path d="M4 19V5a2 2 0 012-2h13v16H6a2 2 0 00-2 2"/>', sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>' });
const rail = `<nav class="rail"><div class="logo"><b style="width:26px"></b><b style="width:18px"></b><b style="width:10px"></b></div>
<i>${ico('grid')}</i><i>${ico('book')}</i><span class="plus">+</span><i>${ico('sliders')}</i><span class="av">L</span></nav>`;
const tete = (titre, mode) => `<div class="tete"><h1>${titre}</h1></div>`;
const ecran = (t, mode) => {
  const [k, , lib, libc] = t;
  const fond = mode === 'study' ? 'lagune-5' : 'aube-6';
  const g = mode === 'study' ? grille(lib, ORDRE, SM) : grille(libc, ORDRE_C, SM_C, 'c');
  return `<div class="ecran t-${k}" style="background-image:url(${IMG(fond)})">${rail}<div class="zone">${tete(mode === 'study' ? 'Study' : 'Chill', mode)}${g}</div><div class="points"><b></b></div></div>`;
};
const LARGES = ['bonjour', 'vol', 'focus', 'taches', 'habitudes', 'raccourcis'];
const tel = t => {
  const [k, , lib] = t, ids = ['bonjour', 'minuteur', 'compte', 'focus', 'revisions', 'flash', 'taches'];
  return `<div class="tel t-${k}" style="background-image:url(${IMG('lagune-5')})"><div class="tete"><h1>Study</h1></div><div class="grid">${ids.map(id => rend(lib, id, SM).replace('class="w ', `class="w ${LARGES.includes(id) ? 'large ' : ''}`)).join('')}</div></div>`;
};
const choix = () => `<div class="ecran" style="background-image:url(${IMG('lagune-5')})"><div class="choix"><h2>Choisis ton style</h2><p>Tu pourras en changer quand tu veux, dans Personnaliser.</p><div class="cartes">${THEMES.map((t, i) => `<div class="carte${i === 2 ? ' on' : ''} t-${t[0]}"><div class="mini" style="background:url(${IMG('lagune-5')}) center/cover"><div>${grille(t[2], ORDRE, SM)}</div></div><h3>${t[1]}<small>${['Cases et ambre', 'Une couleur par widget', 'Noir mat, sobre'][i]}</small></h3></div>`).join('')}</div><span class="go">Continuer</span></div></div>`;
const bloc = (titre, sous, html) => `<section><p class="cap">${titre} <span>· ${sous}</span></p>${html}</section>`;
document.getElementById('out').innerHTML = [
  ...THEMES.map(t => bloc(`Study · ${t[1]}`, 'écran complet, 1440 × 900', ecran(t, 'study'))),
  ...THEMES.map(t => bloc(`Chill · ${t[1]}`, 'écran complet, 1440 × 900', ecran(t, 'chill'))),
  bloc('Premier lancement', 'le choix du thème, Minimal Dark proposé par défaut', choix()),
  bloc('Téléphone', 'Study dans les 3 thèmes', `<div class="duo">${THEMES.map(tel).join('')}</div>`),
].join('');
