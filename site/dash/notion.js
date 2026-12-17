// Notion : relie le widget Tâches principal à une base Notion, synchronisée dans les deux sens par la fonction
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
    const j = await r.json().catch(() => ({}));
    if (!j.status || j.status === 'error') throw new Error('Notion indisponible');
    return j;
  }
  async function relier() {
    const j = await appel({ action: 'start' });
    const state = new URL(j.url).searchParams.get('state');
    sessionStorage.setItem('flowzvi:notion-oauth', JSON.stringify({ state, returnTo: location.pathname + location.search }));
    location.assign(j.url);
  }
  // Le code rapporté par notion-retour.html, une seule fois.
  function retour() {
    try {
      const r = JSON.parse(sessionStorage.getItem('flowzvi:notion-return'));
      sessionStorage.removeItem('flowzvi:notion-return');
      return r;
    } catch { return null; }
  }
  return { appel, relier, retour };
})();
