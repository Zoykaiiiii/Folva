// Notion : relie le widget Tâches principal à une base Notion, et le widget Notes à une page, synchronisés dans les deux sens par la fonction
// serveur « notion » (supabase/functions/notion). Retour de la connexion : notion-retour.html.
window.renzviNotion = (() => {
  async function appel(body) {
    const { data } = await sb.auth.getSession();
    if (!data?.session) throw new Error('Session Folva indisponible');
    const r = await fetch(`${SUPABASE_URL}/functions/v1/notion`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json', 'X-Requested-With': 'XmlHttpRequest' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(90_000),
    });
    // 401 : la session Folva a expiré (pas Notion).
    if (r.status === 401) throw new Error('session');
    const j = await r.json().catch(() => ({}));
    if (!j.status || j.status === 'error') throw new Error('Notion indisponible');
    return j;
  }
  // pour : le widget qui reprend la connexion au retour ('taches' ou 'notes').
  async function relier(pour = 'taches') {
    const j = await appel({ action: 'start' });
    const state = new URL(j.url).searchParams.get('state');
    sessionStorage.setItem('flowzvi:notion-oauth', JSON.stringify({ state, pour, returnTo: location.pathname + location.search }));
    location.assign(j.url);
  }
  // Le code rapporté par notion-retour.html, une seule fois, au widget qui l'a demandé.
  function retour(pour = 'taches') {
    try {
      const r = JSON.parse(sessionStorage.getItem('flowzvi:notion-return'));
      if (!r || (r.pour ?? 'taches') !== pour) return null;
      sessionStorage.removeItem('flowzvi:notion-return');
      return r;
    } catch { return null; }
  }
  return { appel, relier, retour };
})();
