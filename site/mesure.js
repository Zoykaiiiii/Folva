// Mesure d'audience sans cookie (Vercel Web Analytics), seulement sur le vrai site. Refus possible depuis legal.html.
(() => {
  const key = 'flowzvi:mesure';
  let refus = false;
  try { refus = localStorage.getItem(key) === 'non'; } catch {}

  if (location.hostname === 'folva.app') {
    let dernier;
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    window.va('beforeSend', event => {
      // Tout ce qui suit ? ou # est retiré : code de parrainage, email, jeton de connexion.
      const url = event.url.split(/[?#]/)[0];
      if (refus || (event.type === 'pageview' && url === dernier)) return null;
      if (event.type === 'pageview') dernier = url;
      return { ...event, url };
    });
    if (!refus) {
      const script = document.createElement('script');
      script.src = '/_vercel/insights/script.js';
      script.defer = true;
      document.head.append(script);
    }
  }

  function afficher() {
    for (const bouton of document.querySelectorAll('[data-mesure]')) {
      bouton.textContent = refus ? 'Accepter à nouveau la mesure d\'audience' : 'Refuser la mesure d\'audience';
    }
  }
  document.addEventListener('click', event => {
    if (!event.target.closest?.('[data-mesure]')) return;
    refus = !refus;
    try { refus ? localStorage.setItem(key, 'non') : localStorage.removeItem(key); } catch {}
    afficher();
  });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    refus = event.newValue === 'non';
    afficher();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', afficher);
  else afficher();
})();
