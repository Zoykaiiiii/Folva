// Mesure d'audience sans cookie, seulement sur le vrai site. Refus possible depuis legal.html, pour les deux :
// - les pages vues (Vercel Web Analytics) ;
// - le parcours : la page fait (window.folvaEtapes ??= []).push('etape') ; résultats dans lockin.html, table dans supabase/migrations/20261230120000_parcours.sql.
(() => {
  const key = 'flowzvi:mesure', VISITE = 'flowzvi:visite';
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
    parcours();
  }

  // Un numéro au hasard par onglet, jamais relié au compte : il disparaît avec l'onglet.
  function parcours() {
    const BASE = 'https://xjkmztfsyyccveaeyzov.supabase.co', CLE = 'sb_publishable_-RJvqWleUNCM9vu5TumV6w_r2SUd8mQ';
    const lire = () => JSON.parse(sessionStorage.getItem(VISITE)) ?? { id: crypto.randomUUID(), vues: {} };
    const garder = visite => sessionStorage.setItem(VISITE, JSON.stringify(visite));
    // vues : 0 = pas encore confirmée. Quitter la page peut couper l'envoi : la page suivante le refait, la base ne compte qu'une fois.
    const envoyer = (id, etape) => fetch(`${BASE}/rest/v1/rpc/parcours_noter`, {
      method: 'POST', keepalive: true, credentials: 'omit', headers: { apikey: CLE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_visite: id, p_etape: etape }),
    }).then(r => {
      if (!r.ok || refus) return;
      const visite = lire();
      if (visite.id === id) { visite.vues[etape] = 1; garder(visite); }
    }).catch(() => {});
    function noter(etape) {
      if (refus) return;
      try {
        const visite = lire();
        // Une session déjà ouverte n'est pas une connexion réussie pendant cette visite.
        if (etape in visite.vues || (etape === 'compte' && !('connexion' in visite.vues))) return;
        visite.vues[etape] = 0;
        garder(visite);
        envoyer(visite.id, etape);
      } catch {} // stockage bloqué : la visite n'est pas comptée
    }
    const connecte = () => { try { return !!localStorage.getItem('sb-xjkmztfsyyccveaeyzov-auth-token'); } catch { return false; } };

    if (!refus) try {
      const { id, vues } = lire();
      for (const etape in vues) if (!vues[etape]) envoyer(id, etape);
    } catch {}
    const page = location.pathname.replace(/^\/(fr|en)(?=\/|$)/, '').replace(/\.html$/, '') || '/';
    if (!connecte()) {
      if (page === '/login') {
        noter('connexion');
        // Première ouverture depuis l'icône : sur iPhone, seule preuve que l'installation a abouti.
        const app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
        if (app && !refus) try { if (!localStorage.getItem('flowzvi:app-ouverte')) { localStorage.setItem('flowzvi:app-ouverte', '1'); noter('app-ouverte'); } } catch {}
      }
      else if (!['/legal', '/paiement', '/espace', '/dashboard', '/lockin'].includes(page)) noter('visite');
    }
    document.addEventListener('click', event => {
      const bouton = event.target.closest?.('a[href^="/login.html"]:not(.fz-login, [data-connexion]), form[action="/login.html"] button');
      if (bouton && !connecte()) noter('bouton');
    }, true);
    const avant = window.folvaEtapes ?? [];
    window.folvaEtapes = { push: noter };
    avant.forEach(noter);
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
    if (refus) try { sessionStorage.removeItem(VISITE); } catch {}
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
