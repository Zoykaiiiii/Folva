// Proposer l'app sur téléphone (Damien, 31 déc. 2026) : pop-up après « Créer mon espace » sur la landing, écran à la fin du funnel (dash/funnel.js).
// Jamais dans l'app installée. Maquette : maquette/installer-app/. Le guide détaillé du menu Compte reste site/install.js.
(() => {
  'use strict';
  const VU = 'flowzvi:installer-vu', INSTALLEE = 'flowzvi:installee', RECU = 'flowzvi:app-recu', ua = navigator.userAgent;
  const lire = cle => { try { return localStorage.getItem(cle); } catch { return null; } };
  const garder = (cle, v) => { try { localStorage.setItem(cle, v); } catch {} };
  const enApp = () => navigator.standalone === true || ['standalone', 'minimal-ui', 'fullscreen'].some(m => matchMedia(`(display-mode: ${m})`).matches);
  const noter = etape => (window.folvaEtapes ??= []).push(etape); // mesure.js

  // Sur iPhone, l'app a son propre stockage : langue, parrain et tableau étudiant arrivent par l'adresse de départ, une seule fois.
  const PASSE = { langue: ['renzvi:language', /^(fr|en)$/], ref: ['renzvi:ref', /^[0-9A-F]{8}$/], tableau: ['renzvi:tableau', /^etudiant:\w{1,20}$/] };
  if (enApp() && !lire(RECU)) {
    const p = new URLSearchParams(location.search);
    for (const nom in PASSE) {
      const [cle, forme] = PASSE[nom], v = p.get(nom);
      if (v && forme.test(v) && !lire(cle)) garder(cle, v);
    }
    garder(RECU, '1');
  }

  let invite = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; });
  addEventListener('appinstalled', () => { invite = null; garder(INSTALLEE, '1'); noter('app-installee'); });

  // Ce qu'on peut proposer ici : 'safari' ou 'chrome' (les gestes sur iPhone), 'natif' (Android), 'integre' (TikTok, Instagram), sinon null.
  function cas() {
    if (enApp()) return null;
    const iphone = /iPhone|iPod/.test(ua), android = /Android.*Mobile/.test(ua);
    if (!iphone && !android) return null;
    if (/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|; wv\)/i.test(ua)) return 'integre';
    if (android) return invite && !lire(INSTALLEE) ? 'natif' : null;
    if (/CriOS/.test(ua)) return 'chrome';
    return /Safari\//.test(ua) && !/FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo/.test(ua) ? 'safari' : null;
  }

  // La fenêtre d'Android. Rend true si la personne accepte.
  async function natif() {
    const e = invite;
    if (!e) return false;
    invite = null; // ne sert qu'une fois
    dispatchEvent(new Event('folva:invite-utilisee')); // install.js garde la même
    try { await e.prompt(); return (await e.userChoice).outcome === 'accepted'; } catch { return false; }
  }

  const FR = {
    titre: 'Folva est mieux en app', pourquoi: 'Pour une meilleure expérience, on te recommande fortement de la mettre sur ton téléphone.',
    installer: 'Installer Folva', ici: 'Continuer ici', image: 'Le tableau Folva en plein écran sur un téléphone', guide: 'Installe Folva', fermer: 'Fermer',
    points: 'Touche les trois points, en bas', partageBas: 'Touche <b>Partager</b>, en bas', partageHaut: 'Touche <b>Partager</b>, à côté de l’adresse',
    partager: '<b>Partager</b>, puis <b>Sur l’écran d’accueil</b>', accueil: 'Choisis <b>Sur l’écran d’accueil</b>',
    creer: '<b>Ajouter</b>, puis ouvre Folva et crée ton espace', revenir: '<b>Ajouter</b>, puis ouvre Folva et reconnecte-toi',
    fait: 'Folva est installée', cherche: 'Ouvre-la depuis son icône, sur ton écran d’accueil.',
  };
  const EN = {
    titre: 'Folva is better as an app', pourquoi: 'For a better experience, we strongly recommend adding it to your phone.',
    installer: 'Install Folva', ici: 'Continue here', image: 'The Folva board in full screen on a phone', guide: 'Install Folva', fermer: 'Close',
    points: 'Tap the three dots at the bottom', partageBas: 'Tap <b>Share</b> at the bottom', partageHaut: 'Tap <b>Share</b> next to the address',
    partager: '<b>Share</b>, then <b>Add to Home Screen</b>', accueil: 'Choose <b>Add to Home Screen</b>',
    creer: '<b>Add</b>, then open Folva and create your space', revenir: '<b>Add</b>, then open Folva and log back in',
    fait: 'Folva is installed', cherche: 'Open it from its icon on your home screen.',
  };
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    points: svg('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>'), partage: svg('<path d="M12 15V3.500M8 7l4-3.500L16 7M8 10.500H6v10h12v-10h-2"/>'),
    plus: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>'), ok: svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  };
  const LOGO = '<span class="ia-logo" aria-hidden="true"><svg viewBox="0 0 100 100"><rect x="6" y="12" width="88" height="19" rx="9.500"/><rect x="6" y="40.500" width="60.500" height="19" rx="9.500"/><rect x="6" y="69" width="33" height="19" rx="9.500"/></svg></span>';
  const image = langue => `/assets/installer-tableau-${langue === 'fr' ? 'fr' : 'en'}.jpg`;

  function fenetre(langue, nom, html) {
    const d = document.createElement('dialog');
    d.className = 'ia';
    d.lang = langue;
    d.setAttribute('translate', 'no');
    d.setAttribute('aria-label', nom);
    d.innerHTML = html;
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
    return d;
  }

  // Les gestes sur iPhone. fin : le compte existe déjà. ici : ce que fait « Continuer ici ».
  function gestes({ langue, fin = false, ici }) {
    const t = langue === 'fr' ? FR : EN, c = cas();
    // L'app installée partira avec la langue, le parrain et le tableau choisis (route prototype/app/installer.webmanifest).
    const passe = new URLSearchParams({ langue });
    if (!fin) for (const nom of ['ref', 'tableau']) { const v = lire(PASSE[nom][0]); if (v && PASSE[nom][1].test(v)) passe.set(nom, v); }
    document.querySelector('link[rel=manifest]')?.setAttribute('href', `/installer.webmanifest?${passe}`);
    // Depuis Safari 26, Partager est derrière les trois points.
    const debut = c === 'chrome' ? [['partage', t.partageHaut], ['plus', t.accueil]]
      : Number(/Version\/(\d+)/.exec(ua)?.[1]) >= 26 ? [['points', t.points], ['partage', t.partager]] : [['partage', t.partageBas], ['plus', t.accueil]];
    const d = fenetre(langue, t.guide, `<div class="ia-guide"><div class="ia-tete">${LOGO}<h2>${t.guide}</h2><button type="button" class="ia-x" aria-label="${t.fermer}">${I.x}</button></div>
      <ol>${[...debut, ['ok', fin ? t.revenir : t.creer]].map(([i, x]) => `<li><span>${I[i]}</span><p>${x}</p></li>`).join('')}</ol><button type="button" class="ia-lien">${t.ici}</button></div>`);
    d.querySelector('.ia-x').onclick = () => d.close();
    d.querySelector('.ia-lien').onclick = () => { d.close(); ici(); };
  }

  window.folvaInstaller = { cas, natif, gestes, noter, image };

  // ——— La landing : la pop-up après « Créer mon espace », une seule fois ———
  const proposable = () => { const c = cas(); return c && c !== 'integre' && !lire(VU) ? c : null; };
  function popup(suite) {
    const langue = document.documentElement.lang === 'fr' ? 'fr' : 'en', t = langue === 'fr' ? FR : EN;
    garder(VU, '1');
    noter('app-vue');
    const d = fenetre(langue, t.titre, `<div class="ia-image"><img src="${image(langue)}" alt="${t.image}" width="601" height="1300"></div>
      <div class="ia-corps"><h2>${t.titre}</h2><p>${t.pourquoi}</p><button type="button" class="ia-btn">${t.installer}</button><button type="button" class="ia-lien">${t.ici}</button></div>`);
    const arreter = () => { noter('app-arret'); suite(); };
    d.querySelector('.ia-lien').onclick = () => { noter('app-non'); suite(); };
    d.querySelector('.ia-btn').onclick = async e => {
      noter('app-oui');
      if (cas() !== 'natif') { d.close(); return gestes({ langue, ici: arreter }); }
      e.target.disabled = true;
      if (!await natif()) return arreter(); // refusé : on ne retient personne
      d.querySelector('h2').textContent = t.fait;
      d.querySelector('.ia-corps p').textContent = t.cherche;
      e.target.remove();
    };
  }
  // Sur window : avant dash/ouvrir-espace.js, qui laisse passer un clic déjà retenu. mesure.js compte quand même « bouton ».
  addEventListener('click', e => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const lien = e.target.closest?.('a[data-invite][href="/login.html"]');
    if (!lien || !proposable()) return;
    e.preventDefault();
    // Après le clic : la page étudiante y range le tableau choisi.
    setTimeout(() => popup(() => location.replace(lien.href)));
  }, true);
  addEventListener('load', () => { if (document.querySelector('a[data-invite]') && proposable()) new Image().src = image(document.documentElement.lang); });
})();
