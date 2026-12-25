// Langue de la landing : une adresse /fr ou /en vaut choix, retenu pour la connexion et le tableau (« renzvi:language »)
// et pour « / » et « /tarifs » (cookie lu par prototype/proxy.ts). Une autre langue choisie n'est pas effacée.
{
  const langue = document.documentElement.lang, connue = l => l === 'fr' || l === 'en';
  const retenir = l => { document.cookie = `folva-langue=${l}; path=/; max-age=31536000; samesite=lax`; };
  let choix = null;
  try { choix = localStorage.getItem('renzvi:language'); } catch {}
  if (connue(location.pathname.split('/')[1])) {
    retenir(langue);
    if (!choix || connue(choix)) try { localStorage.setItem('renzvi:language', langue); } catch {}
  } else if (connue(choix) && choix !== langue) {
    // Langue changée dans le tableau : on recharge une fois dans la bonne. Sans cookies, on reste ici plutôt que de tourner en rond.
    retenir(choix);
    if (document.cookie.includes(`folva-langue=${choix}`)) location.reload();
  }
}

// L’entrée dans l’app remplace la vitrine dans l’historique de cet onglet.
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const lien = e.target.closest?.('a[href]');
  if (!lien || lien.origin !== location.origin || (lien.pathname !== '/login.html' && !lien.hasAttribute('data-espace')) ||
      (lien.target && lien.target !== '_self') || lien.hasAttribute('download')) return;
  e.preventDefault();
  if (lien.hasAttribute('data-espace')) {
    try { localStorage.setItem('renzvi:espace', '1'); } catch {}
  }
  location.replace(lien.href);
}, true);
