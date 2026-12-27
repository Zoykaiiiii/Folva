// Google Agenda : connexion Google en lecture seule (supabase/functions/google-agenda). Retour : google-retour.html.
// Le tronc commun avec Outlook est folvaConnexion (dash/outlook.js).
window.renzviGoogleAgenda = (() => {
  const lien = window.folvaConnexion({ cle: 'google', fonction: 'google-agenda', nom: 'Google Agenda', origine: 'https://accounts.google.com' });
  const API = 'https://www.googleapis.com/calendar/v3';
  const plus = (j, n) => new Date(Date.parse(`${j}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  // Une liste Google, page par page. Un agenda qui n'existe plus (404) est vide ; toute autre erreur arrête la mise à jour,
  // pour ne pas effacer des rendez-vous à cause d'une panne.
  async function lister(chemin, params, pages) {
    const items = [];
    let pageToken = '';
    for (let page = 0; page < pages; page++) {
      const { status, r } = await lien.requete(`${API}${chemin}?${new URLSearchParams({ ...params, ...(pageToken && { pageToken }) })}`);
      if (status !== 'ok') return { status };
      if (r.status === 404) break;
      if (!r.ok) throw new Error(`Google Agenda ${r.status}`);
      const d = await r.json();
      items.push(...d.items ?? []);
      if (!(pageToken = d.nextPageToken)) break;
    }
    return { status: 'ok', items };
  }
  // Les rendez-vous entre deux jours (inclus), à l'heure de l'appareil, au format du widget Agenda : ceux des agendas cochés chez Google.
  async function rendezVous(de, a, tz) {
    const agendas = await lister('/users/me/calendarList', { minAccessRole: 'reader', maxResults: 100, fields: 'nextPageToken,items(id,selected,primary)' }, 2);
    if (agendas.status !== 'ok') return agendas;
    const params = { singleEvents: true, orderBy: 'startTime', timeMin: new Date(`${de}T00:00:00`).toISOString(), timeMax: new Date(`${plus(a, 1)}T00:00:00`).toISOString(), timeZone: tz,
      maxResults: 250, fields: 'nextPageToken,items(status,eventType,iCalUID,summary,start,end,location,attendees(self,responseStatus))' };
    // shortcut: 15 agendas au plus, à monter si quelqu'un en coche davantage.
    const listes = await Promise.all(agendas.items.filter(x => x.selected || x.primary).slice(0, 15).map(x => lister(`/calendars/${encodeURIComponent(x.id)}/events`, params, 2)));
    const rate = listes.find(l => l.status !== 'ok');
    if (rate) return rate;
    const vus = new Set(), rdv = [];
    for (const e of listes.flatMap(l => l.items)) {
      const debut = e.start?.dateTime ?? e.start?.date, fin = e.end?.dateTime ?? e.end?.date;
      if (e.status === 'cancelled' || e.eventType === 'workingLocation' || !debut || !fin) continue;
      if (e.attendees?.some(p => p.self && p.responseStatus === 'declined')) continue;
      // Le même rendez-vous peut être dans deux agendas.
      const cle = `${e.iCalUID}|${debut}`;
      if (vus.has(cle)) continue;
      vus.add(cle);
      const t = (e.summary || 'Sans titre').trim(), lieu = e.location || undefined, d = debut.slice(0, 10), f = fin.slice(0, 10);
      rdv.push(e.start.date ? { t, d, f: f > d ? plus(f, -1) : d, all: true, lieu }
        : { t, d, f: f < d ? d : f, all: false, h1: debut.slice(11, 16), h2: fin.slice(11, 16), lieu });
    }
    // Les plus proches d'abord : le widget en garde 400.
    return { status: 'ok', rdv: rdv.sort((x, y) => `${x.d}${x.h1 ?? ''}`.localeCompare(`${y.d}${y.h1 ?? ''}`)) };
  }
  return { ...lien, rendezVous };
})();
