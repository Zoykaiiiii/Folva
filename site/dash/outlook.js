// Outlook : connexion Microsoft par la fonction serveur « outlook » (supabase/functions/outlook). Le serveur garde le jeton
// de renouvellement ; ici, seulement un jeton d'accès court, en mémoire, pour appeler Microsoft Graph. Retour : outlook-retour.html.
window.renzviOutlook = (() => {
  let acces = null;
  async function appel(body) {
    const { data } = await sb.auth.getSession();
    if (!data?.session) throw new Error('Session Folva indisponible');
    const r = await fetch(`${SUPABASE_URL}/functions/v1/outlook`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json', 'X-Requested-With': 'XmlHttpRequest' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
    const j = await r.json().catch(() => ({}));
    if (!j.status || j.status === 'error') throw new Error('Outlook indisponible');
    if (j.status === 'ready') acces = j;
    if (j.status === 'missing' || j.status === 'reconnect') acces = null;
    return j;
  }
  // L'Agenda ajoute ou retire Outlook : tout de suite s'il est affiché, sinon à sa prochaine ouverture.
  function agenda(oui) {
    sessionStorage.setItem('flowzvi:outlook-agenda', oui ? 'oui' : 'non');
    dispatchEvent(new Event('folva:outlook-agenda'));
  }
  async function retirer(droit) {
    const j = await appel({ action: 'retirer', droit });
    acces = null;
    if (droit === 'agenda') agenda(false);
    return j;
  }
  // pour : le widget qui reprend la connexion au retour ('agenda' ou 'mail').
  async function relier(pour, { agenda = true, mails = false } = {}) {
    const j = await appel({ action: 'start', agenda, mails });
    const url = new URL(j.url);
    if (url.origin !== 'https://login.microsoftonline.com') throw new Error('Adresse Microsoft inattendue');
    sessionStorage.setItem('flowzvi:outlook-oauth', JSON.stringify({ state: url.searchParams.get('state'), pour, returnTo: location.pathname + location.search }));
    location.assign(url.href);
  }
  function retour(pour) {
    try {
      const r = JSON.parse(sessionStorage.getItem('flowzvi:outlook-return'));
      if (!r || r.pour !== pour) return null;
      sessionStorage.removeItem('flowzvi:outlook-return');
      return r;
    } catch { return null; }
  }
  // Un jeton valable encore au moins 1 min, sinon le serveur en renouvelle un.
  async function jeton() {
    if (acces && acces.expiresAt > Date.now() + 60_000) return acces;
    return await appel({ action: 'restore' });
  }
  async function graph(chemin, init = {}) {
    let a = await jeton();
    if (a.status !== 'ready') return { status: a.status };
    const go = t => fetch(chemin.startsWith('https://') ? chemin : `https://graph.microsoft.com/v1.0${chemin}`, {
      ...init, headers: { ...init.headers, Authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(20_000),
    });
    let r = await go(a.token);
    if (r.status === 401) { acces = null; a = await jeton(); if (a.status !== 'ready') return { status: a.status }; r = await go(a.token); }
    if (!r.ok) throw new Error(`Microsoft Graph ${r.status}`);
    return { status: 'ok', data: r.status === 204 ? null : await r.json(), acces: a };
  }
  // Les rendez-vous Outlook entre deux jours (inclus), à l'heure de l'appareil, au format du widget Agenda.
  async function rendezVous(de, a, tz) {
    const enJour = s => s.slice(0, 10), enHeure = s => s.slice(11, 16);
    const plus = (j, n) => new Date(Date.parse(`${j}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
    let url = `/me/calendarView?startDateTime=${de}T00:00:00&endDateTime=${plus(a, 1)}T00:00:00&$top=100&$orderby=start/dateTime`
      + '&$select=subject,start,end,isAllDay,isCancelled,location';
    const rdv = [];
    // Jusqu'à 4 pages de 100 : la ligne du widget ne garde de toute façon que 400 rendez-vous importés.
    for (let page = 0; url && page < 4; page++) {
      const r = await graph(url, { headers: { Prefer: `outlook.timezone="${tz}"` } });
      if (r.status !== 'ok') return r;
      for (const e of r.data.value ?? []) {
        if (e.isCancelled || !e.start?.dateTime || !e.end?.dateTime) continue;
        const d = enJour(e.start.dateTime), fin = enJour(e.end.dateTime);
        const lieu = e.location?.displayName || undefined;
        const t = (e.subject || 'Sans titre').trim();
        rdv.push(e.isAllDay ? { t, d, f: fin > d ? plus(fin, -1) : d, all: true, lieu }
          : { t, d, f: fin < d ? d : fin, all: false, h1: enHeure(e.start.dateTime), h2: enHeure(e.end.dateTime), lieu });
      }
      url = r.data['@odata.nextLink'];
    }
    return { status: 'ok', rdv };
  }
  return { agenda, retirer, appel, relier, retour, graph, rendezVous };
})();
