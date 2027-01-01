// Serveur de démonstration : sert site/ et simule Supabase en mémoire. Aucun compte réel, aucune requête vers la vraie base.
// Sert aux captures, à l'inspecteur du skill design (qui ouvre une simple adresse) et à tests/parcours.check.cjs.
// Le dashboard servi est celui de site/, à deux détails près, ajoutés à la volée et jamais écrits sur le disque :
//   - SUPABASE_URL pointe sur ce serveur ;
//   - une fausse session est posée avant le chargement, pour le profil choisi dans l'adresse.
// Lancement : node tests/demo.cjs [port]   puis http://127.0.0.1:<port>/dashboard.html?profil=plein
// ?pages=1 : disposition en pages (celle de tout le monde) ; sans lui, l'ancienne grille, pour laquelle les tests existants sont écrits.
// Profils : plein (modes Study et Chill remplis), simple (une seule page), vide (compte existant, page vide),
// nouveau (premier lancement), vues (présentations, avec ?vues=1), fiches (pages Notion dans Notes, à plusieurs tailles). ?bac=<nom> isole un jeu de données (un par test) ; sans lui, le profil est partagé.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', 'site');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const REAL_URL = "const SUPABASE_URL = 'https://xjkmztfsyyccveaeyzov.supabase.co';";

const day = n => new Date(Date.now() + n * 864e5).toLocaleDateString('sv');
// Des contenus plausibles d'étudiante, datés par rapport à aujourd'hui.
const contenu = () => ({
  minuteur: { length: 25, day: day(0), minutes: 50, log: { [day(0)]: 50, [day(-1)]: 100, [day(-2)]: 75, [day(-4)]: 25 } },
  taches: { items: [{ id: 'a', text: 'Relire le chapitre 4 de droit des contrats', done: false }, { id: 'b', text: 'Envoyer le dossier de stage', done: true }, { id: 'c', text: 'Préparer les fiches de procédure civile', done: false }, { id: 'd', text: 'Appeler la scolarité', done: false }] },
  notes: { text: 'Idées pour le mémoire\n— plan en trois parties\n— rappeler Sam pour les sources' },
  habitudes: { items: [{ id: 'h', name: 'Lire vingt minutes', days: [day(0), day(-1), day(-2)] }, { id: 'i', name: 'Marcher', days: [day(-1)] }] },
  compte: { items: [{ id: 'c1', title: 'Partiel de droit civil', date: day(12) }, { id: 'c2', title: 'Vacances de Noël', date: day(38) }] },
  raccourcis: { items: [{ id: 'l1', label: 'Cours en ligne', url: 'https://moodle.exemple.fr/mon-cours' }, { id: 'l2', label: 'Bibliothèque universitaire', url: 'https://bibliotheque.exemple.fr' }] },
  lecture: { book: { title: 'Le Comte de Monte-Cristo', author: 'Alexandre Dumas', pages: 1200, page: 320 }, quotes: [{ id: 'q', text: 'Attendre et espérer.', book: 'Le Comte de Monte-Cristo' }], finished: [] },
});
// Un faux Notion pour voir de vraies fiches ici. Les tests simulent le leur : sans page « demo-… », la fonction répond comme avant.
let numero = 0;
const ligne = (t, x, plus) => ({ id: `demo-b${++numero}`, t, r: x ? [{ x }] : [], m: 1, ...plus });
const FICHES = Object.fromEntries([
  { id: 'demo-droit', nom: 'Droit civil : le contrat', icone: { e: '⚖️' }, couverture: '/assets/peint-braise.jpg', blocs: [
    ligne('callout', 'Partiel le 12 janvier, amphi B.', { e: '📌' }), ligne('heading_2', 'À savoir par cœur'),
    ligne('paragraph', 'Un contrat se forme quand deux volontés se rencontrent : une offre, puis son acceptation.'),
    ligne('to_do', 'Relire les vices du consentement', { c: true }), ligne('to_do', 'Faire le cas pratique n° 3', { c: false }), ligne('to_do', 'Apprendre l’article 1128', { c: false }),
    ligne('heading_2', 'Les trois conditions'), ligne('bulleted_list_item', 'Le consentement des parties'), ligne('bulleted_list_item', 'Leur capacité de contracter'), ligne('bulleted_list_item', 'Un contenu licite et certain')] },
  { id: 'demo-lectures', nom: 'Mes lectures de l’année', icone: { e: '📚' }, blocs: [
    ligne('paragraph', 'Un livre par mois, sans se presser.'), ligne('to_do', 'Le Comte de Monte-Cristo', { c: false }), ligne('to_do', 'L’Étranger', { c: true }), ligne('to_do', 'La Peste', { c: false })] },
  { id: 'demo-memoire', nom: 'Mémoire : plan détaillé', blocs: [
    ligne('heading_2', 'Première partie'), ligne('paragraph', 'La naissance de la règle, de 1804 à nos jours.'), ligne('heading_2', 'Deuxième partie'), ligne('paragraph', 'Ce que les juges en ont fait.'), ligne('heading_2', 'Sources'), ligne('bulleted_list_item', 'Rappeler Sam pour les archives')] },
].map(f => [f.id, { url: 'https://www.notion.so', couverture: null, icone: null, ...f }]));
const STUDY = ['cahier', 'revisions', 'cartes', 'vol', 'minuteur', 'taches', 'semaine', 'notes', 'compte'];
const CHILL = ['respiration', 'ambiance', 'lecture', 'playlist', 'pause', 'inspiration'];
// Le produit actuel : un thème dessiné, sombre, sur un fond peint. Jamais l'ancien style ni une photo (Damien).
const STYLE = { look: { modele: 'glass', theme: 'dark' } };
const PROFILS = {
  plein: () => ({
    ...contenu(),
    ecran: {
      ...STYLE, wallpaper: 'lagune', done: true, accent: 'vert', sizes: {},
      pages: [{ id: 'study', name: 'Study', wall: 'lagune' }, { id: 'chill', name: 'Chill', wall: 'aube' }],
      widgets: [...STUDY, ...CHILL],
      where: Object.fromEntries([...STUDY.map(id => [id, 'study']), ...CHILL.map(id => [id, 'chill'])]),
    },
  }),
  simple: () => ({ ...contenu(), ecran: { ...STYLE, wallpaper: 'lagune', done: true, widgets: ['taches', 'minuteur', 'notes', 'heure', 'habitudes', 'compte'] } }),
  vide: () => ({ ...contenu(), ecran: { ...STYLE, wallpaper: 'lagune', done: true, widgets: [] } }),
  // Présentations (labo ?vues=1) : les cinq widgets témoins sur Study, une page Chill restée en grille.
  vues: () => ({
    ...contenu(),
    playlist: { provider: 'spotify', kind: 'playlist', id: '37i9dQZF1DXcBWIGoYBM5M', title: 'Lecture calme' },
    ecran: {
      ...STYLE, wallpaper: 'lagune', done: true, accent: 'vert', sizes: { cahier: 'l', heure: 's' },
      pages: [{ id: 'study', name: 'Study', wall: 'lagune' }, { id: 'chill', name: 'Chill', wall: 'aube' }],
      widgets: ['heure', 'taches', 'minuteur', 'playlist', 'cahier', 'respiration', 'notes'],
      where: { heure: 'study', taches: 'study', minuteur: 'study', playlist: 'study', cahier: 'study', respiration: 'chill', notes: 'chill' },
    },
  }),
  nouveau: () => ({}),
  fiches: () => {
    const notes = (...ids) => ({ text: 'Code wifi : 4G7\nRappeler Sam', pages: ids.map(p => ({ p, nom: FICHES[p].nom })) });
    // [colonne, rangée, largeur, hauteur] sur la grille 12 × 12 de la page. La dernière carte n'a pas de fiche : elle montre Ma note.
    const places = { notes: [0, 0, 2, 3], 'notes--2': [2, 0, 4, 3], 'notes--3': [6, 0, 6, 7], 'notes--4': [0, 3, 3, 5], 'notes--5': [3, 3, 3, 5], 'notes--6': [0, 8, 3, 4], minuteur: [3, 8, 3, 4], compte: [6, 7, 6, 5] };
    const ids = Object.keys(places);
    return {
      ...contenu(), notes: notes('demo-droit'), 'notes--2': notes('demo-memoire', 'demo-lectures'), 'notes--3': notes('demo-lectures', 'demo-droit'), 'notes--4': notes('demo-lectures'), 'notes--5': notes('demo-memoire'), 'notes--6': notes(),
      ecran: {
        done: true, bonjour: false, look: { modele: 'glass', theme: 'dark' }, pages: [{ id: 'study', name: 'Study', wall: 'lagune' }], widgets: ids, where: Object.fromEntries(ids.map(id => [id, 'study'])),
        vues: { v: 1, page: {}, places: { pages: { study: { n: 1, g: 2, k: 'dessin2', d: Object.fromEntries(ids.map(id => [id, Object.fromEntries(['c', 'r', 'w', 'h'].map((k, i) => [k, places[id][i]]).concat([['p', 0]]))])) } } } },
      },
    };
  },
};

// Posée avant tout autre script : la session que supabase-js relit dans le navigateur. Le profil voyage dans le jeton.
const SESSION = `<script>(()=>{const q=new URLSearchParams(location.search),net=v=>(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const sub='demo-'+(net(q.get('profil'))||'plein')+(net(q.get('bac'))?'-'+net(q.get('bac')):'');
const b=o=>btoa(JSON.stringify(o)).replace(/=+$/,'').replace(/\\+/g,'-').replace(/\\//g,'_');
const user={id:sub,aud:'authenticated',role:'authenticated',email:'lea@exemple.fr',app_metadata:q.has('videoXL')?{fonds_video_xl:true}:{},user_metadata:{full_name:'Léa Martin'},created_at:'2026-11-03T00:00:00Z'};
const session=JSON.stringify({access_token:b({alg:'HS256'})+'.'+b({sub,exp:4102444800,role:'authenticated'})+'.sig',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:4102444800,user});
// Les tests sont écrits pour le tableau en français ; ?langue=auto suit la langue du navigateur.
if(!q.has('langue')&&!localStorage.getItem('renzvi:language'))localStorage.setItem('renzvi:language','fr');
for(const k of ['sb-127-auth-token','sb-localhost-auth-token'])localStorage.setItem(k,session);
// Les tests de comptes existants simulent un refus antérieur. La démo interactive et ?cookies=1 gardent la première visite.
if(${require.main !== module}&&!q.has('cookies')&&!localStorage.getItem('flowzvi:cookies'))localStorage.setItem('flowzvi:cookies',JSON.stringify({necessary:true,playlistCovers:false}));
// Les anciens tests sont écrits pour la grille : elle reste la disposition de la démo, sauf avec ?pages=1 (la disposition de tout le monde).
if(q.has('pages'))localStorage.removeItem('renzvi:vue-defaut');else localStorage.setItem('renzvi:vue-defaut','grille');})()</script>`;

// Lock In : des chiffres inventés mais qui tombent juste (prix réels, total = somme des jours = Pro + Worker).
function LOCKIN(jours) {
  const il = n => new Date(Date.now() - n * 86400_000).toISOString(), k = jours / 30, v = n => Math.round(n * k);
  let pro = 0, worker = 0, ventes = 0;
  const suite = Array.from({ length: jours }, (_, i) => {
    const age = jours - 1 - i, a = [2, 0, 1, 3, 1, 0, 2, 4, 1, 2, 0, 3, 1][age % 13], b = [0, 1, 0, 1, 0, 0, 2, 0, 1, 0][age % 10];
    pro += a * 799; worker += b * 1499; ventes += a + b;
    return { jour: il(age).slice(0, 10), montant: a * 799 + b * 1499 };
  });
  const brut = pro + worker, raison = (montant, offre, r, age, prochain) => ({ montant, devise: 'eur', offre, jour: il(age), raison: r, prochain: prochain ? il(-prochain) : null });
  return {
    etapes: Object.fromEntries(Object.entries({ visite: 1412, bouton: 431, connexion: 398, compte: 204, bienvenue: 190, role: 181, buts: 172, style: 118, fond: 112, widgets: 104, source: 99, fin: 97, tableau: 121, offres: 236, choix: 74, paiement: 61, paye: 49, 'app-vue': 212, 'app-oui': 88, 'app-non': 93, 'app-arret': 21, 'fin-app-vue': 64, 'fin-app-oui': 27, 'fin-app-non': 31, 'fin-app-arret': 6, 'app-installee': 34, 'app-ouverte': 58 }).map(([e, n]) => [e, v(n)])),
    comptes: { total: 318, nouveaux: v(188) }, ia: { demandes: v(642), centimes: v(418) },
    paiements: { brut, net: Math.round(brut * .92), ventes, rembourse: 799, pro, worker, autres: {}, jours: suite, coupe: false, litiges: 1, attente: { nombre: 2, montant: 2298 },
      rates: { nombre: 3, montant: 3097, liste: [raison(1499, 'Worker', 'insufficient_funds', 1, 2), raison(799, 'Pro', 'expired_card', 3, 1), raison(799, 'Pro', 'authentication_required', 6)] } },
    abonnements: { total: 53, pro: 38, worker: 15, annuels: 6, mensuel: 48127, partent: 4, retard: 2, avenir: { nombre: 43, montant: 41357 }, autres: 0, coupe: false },
    versements: { liste: [['processing', 18420, 1, -2], ['failed', 18420, 4], ['completed', 15260, 11], ['completed', 9730, 18], ['completed', 4190, 25]].map(([statut, montant, age, arrivee]) => ({ montant, devise: 'eur', statut, jour: il(age), arrivee: arrivee ? il(arrivee) : null, raison: statut === 'failed' ? 'beneficiary_name_mismatch' : null })) },
    solde: { devises: [{ devise: 'eur', disponible: 12640, attente: 8395, reserve: 0 }] },
  };
}

function start(port = 0, { mockGmail, gmailSession, brut } = {}) {
  const bacs = new Map(); // sub -> { rows, files, saves, panne }
  const bac = sub => {
    if (!bacs.has(sub)) {
      const profil = PROFILS[sub.split('-')[1]] ?? PROFILS.plein;
      const rows = profil();
      // tests/brut.cjs : sans thème, et avec les fonds pour lesquels ces tests ont été écrits.
      if (brut && rows.ecran?.look === STYLE.look) {
        const avant = { lagune: 'brume', aube: 'lac' };
        delete rows.ecran.look;
        rows.ecran.wallpaper = 'blanc';
        rows.ecran.pages = rows.ecran.pages?.map(p => ({ ...p, wall: avant[p.wall] ?? p.wall }));
      }
      bacs.set(sub, { rows, files: new Map(), saves: 0, panne: false,
        // Comptes d'exemple en Pro (tous les widgets, tous les modes) ; le Gratuit se demande avec abonnement = null.
        abonnement: profil === PROFILS.nouveau ? null : { plan: 'pro', statut: 'actif', fin: null } });
    }
    return bacs.get(sub);
  };
  const subOf = req => {
    try { return JSON.parse(Buffer.from((req.headers.authorization ?? '').split('.')[1] ?? '', 'base64url').toString()).sub ?? 'demo-plein'; } catch { return 'demo-plein'; }
  };
  const body = req => new Promise(resolve => { const parts = []; req.on('data', c => parts.push(c)); req.on('end', () => resolve(Buffer.concat(parts))); });
  const json = (res, status, data, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json', ...headers }); res.end(JSON.stringify(data)); };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const route = url.pathname;
    try {
      if (mockGmail && route.startsWith('/__gmail/')) {
        const { status = 200, json: response } = mockGmail(url, req.headers.authorization, req.method);
        return json(res, status, response);
      }
      if (gmailSession && req.method === 'POST' && route === '/functions/v1/gmail') {
        const data = await body(req);
        return json(res, 200, gmailSession(JSON.parse(data), req.headers));
      }
      if (route.startsWith('/rest/v1/')) {
        const table = route.slice(9);
        const b = bac(subOf(req));
        if (table === 'widget_state') {
          b.widgetVersions ??= {};
          const widget = url.searchParams.get('widget')?.slice(3);
          const version = w => b.widgetVersions[w] ?? '2026-11-03T00:00:00Z';
          if (req.method === 'GET') return json(res, 200, Object.entries(b.rows)
            .filter(([w]) => !widget || widget === w)
            .map(([widget, data]) => ({ widget, data, updated_at: version(widget) })));
          b.saves++;
          if (b.panne) return json(res, 500, { message: 'panne simulée' });
          const donnees = JSON.parse(await body(req));
          if (req.method === 'PATCH' && (!b.rows[widget] || url.searchParams.get('updated_at') !== `eq.${version(widget)}`)) {
            return json(res, 200, []);
          }
          const rows = req.method === 'PATCH' ? [{ widget, ...donnees }] : [].concat(donnees);
          for (const row of rows) {
            b.rows[row.widget] = row.data;
            if (row.updated_at) b.widgetVersions[row.widget] = row.updated_at;
          }
          return json(res, req.method === 'PATCH' ? 200 : 201, url.searchParams.has('select') ? rows.map(r => ({ widget: r.widget })) : []);
        }
        // Mes dépenses (supabase/migrations/20261116000100_quotidien.sql) : filtres gte/lte/eq/not.is.null, tri par jour,
        // identifiant unique et une seule dépense par échéance d'abonnement (comme l'index unique de la vraie table).
        if (table === 'depenses') {
          b.depenses ??= [];
          if (b.panneDepenses) return json(res, 500, { message: 'panne simulée' });
          const filtres = [...url.searchParams].filter(([k]) => !['select', 'order', 'limit', 'offset'].includes(k));
          const garde = r => filtres.every(([k, v]) => {
            const [op, ...rest] = v.split('.'), val = rest.join('.');
            if (op === 'gte') return r[k] >= val;
            if (op === 'lte') return r[k] <= val;
            if (op === 'eq') return String(r[k]) === val;
            if (op === 'not' && val === 'is.null') return r[k] != null;
            return true;
          });
          if (req.method === 'GET') return json(res, 200, b.depenses.filter(garde).sort((x, y) => y.jour.localeCompare(x.jour) || y.created_at.localeCompare(x.created_at)));
          if (req.method === 'POST') {
            for (const row of [].concat(JSON.parse(await body(req)))) {
              const r = { id: row.id ?? require('node:crypto').randomUUID(), devise: 'EUR', libelle: '', abonnement_id: null, echeance: null, created_at: new Date().toISOString(), ...row };
              if (b.depenses.some(x => x.id === r.id || (r.abonnement_id && x.abonnement_id === r.abonnement_id && x.echeance === r.echeance)))
                return json(res, 409, { code: '23505', message: 'duplicate key value violates unique constraint' });
              if (!(Number.isInteger(r.montant_centimes) && r.montant_centimes > 0)) return json(res, 400, { code: '23514', message: 'check' });
              b.depenses.push(r);
            }
            return json(res, 201, []);
          }
          if (req.method === 'PATCH') { const patch = JSON.parse(await body(req)); for (const r of b.depenses.filter(garde)) Object.assign(r, patch); return json(res, 204, []); }
          if (req.method === 'DELETE') { b.depenses = b.depenses.filter(r => !garde(r)); return json(res, 204, []); }
        }
        if (table === 'rpc/get_my_referral') return json(res, 200, [{ referral_code: 'K7M2PQ9D', referral_count: 0 }]);
        if (table === 'rpc/verrou_compte') {
          const { p_action, p_code, p_nouveau, p_auto } = JSON.parse(await body(req));
          let verrou = b.verrou;
          let ok = ['etat', 'recuperer'].includes(p_action);
          if (p_action === 'auto' && verrou) { verrou.auto = p_auto; ok = true; }
          if (['verifier', 'definir', 'desactiver'].includes(p_action)) {
            ok = verrou ? verrou.until <= Date.now() && p_code === verrou.code : p_action === 'definir';
            if (verrou && verrou.until <= Date.now()) {
              verrou.fails = ok ? 0 : verrou.fails + 1;
              verrou.until = verrou.fails >= 5 ? Date.now() + 30000 : 0;
            }
            if (ok && p_action === 'definir') b.verrou = verrou = { code: p_nouveau, revision: require('node:crypto').randomUUID(), auto: verrou?.auto ?? p_auto ?? 0, fails: 0, until: 0 };
            if (ok && p_action === 'desactiver') b.verrou = verrou = null;
          }
          return json(res, 200, { ok, revision: verrou?.revision ?? null, auto: verrou?.auto, fails: verrou?.fails ?? 0, until: verrou?.until ?? 0 });
        }
        // Plans et abonnement (supabase/migrations/20261115000000_abonnements.sql). Un test règle b.abonnement ;
        // la règle « en vigueur » est simplifiée ici : la vraie est testée par tests/rls.check.sql.
        if (table.startsWith('plans')) return json(res, 200, [{ id: 'gratuit', nom: 'Gratuit', prix_mensuel_ttc_centimes: 0 }, { id: 'pro', nom: 'Pro', prix_mensuel_ttc_centimes: 799 }, { id: 'worker', nom: 'Worker', prix_mensuel_ttc_centimes: 1499 }]);
        if (table === 'rpc/renzvi_plan') return json(res, 200, b.abonnement && b.abonnement.statut !== 'expire' && (!b.abonnement.fin || new Date(b.abonnement.fin) > new Date()) ? b.abonnement.plan : 'gratuit');
        // Crédits et essais : la vraie règle est testée par tests/limites.check.sql.
        if (table === 'rpc/ia_solde') return json(res, 200, b.iaSolde ?? { plan: b.abonnement?.plan ?? 'gratuit', solde: 200, essai_cartes: false, essais_zvi: 0 });
        if (table.startsWith('abonnements')) return json(res, 200, b.abonnement ? [b.abonnement] : []);
        // Les tables Study et IA sont vides ici : les widgets montrent leur état de départ.
        return json(res, req.method === 'POST' ? 201 : 200, [], { 'content-range': '*/0' });
      }
      if (route.startsWith('/storage/v1/object/')) {
        const b = bac(subOf(req));
        const key = decodeURIComponent(route.slice(19));
        if (req.method === 'GET') {
          const file = b.files.get(key);
          if (!file) return json(res, 404, { statusCode: '404', error: 'not_found', message: 'Object not found' });
          res.writeHead(200, { 'content-type': file.type });
          return res.end(file.data);
        }
        if (req.method === 'DELETE') { for (const p of JSON.parse(await body(req)).prefixes ?? []) b.files.delete(`${key}/${p}`); return json(res, 200, []); }
        // Comme le vrai Supabase : un envoi multipart (supabase-js avec un Blob) ne garde que le fichier et son type.
        const type = req.headers['content-type'] ?? 'application/octet-stream', raw = await body(req);
        const part = type.startsWith('multipart/form-data') ? [...(await new Response(raw, { headers: { 'content-type': type } }).formData()).values()].find(v => typeof v !== 'string') : null;
        b.files.set(key, part ? { type: part.type, data: Buffer.from(await part.arrayBuffer()) } : { type, data: raw });
        return json(res, 200, { Key: key });
      }
      if (route === '/auth/v1/logout') { res.writeHead(204); return res.end(); }
      if (route.startsWith('/auth/v1/')) return json(res, 200, { id: subOf(req), aud: 'authenticated', role: 'authenticated', email: 'lea@exemple.fr' });
      if (route === '/functions/v1/notion') {
        const q = JSON.parse(await body(req));
        if (FICHES[q.page]) return json(res, 200, { status: 'ok', page: FICHES[q.page] });
        if ((q.id ?? q.parent)?.startsWith('demo-')) return json(res, 200, { status: 'ok', id: `demo-b${++numero}` }); // écrire est accepté, rien n'est gardé
      }
      // Page privée Lock In : chiffres inventés. Un test règle b.lockin (null = accès refusé) ou b.motDePasse (5 erreurs = bloqué).
      if (route === '/functions/v1/lockin') {
        const b = bac(subOf(req)), { jours, motDePasse } = JSON.parse(await body(req));
        if (b.lockin !== null && b.motDePasse && motDePasse !== b.motDePasse) {
          if (motDePasse) b.essais = (b.essais ?? 0) + 1;
          return b.essais >= 5 ? json(res, 429, { erreur: 'bloque', secondes: 900 }) : json(res, 403, { erreur: 'mot_de_passe', ...(motDePasse && { reste: 5 - b.essais }) });
        }
        return b.lockin === null ? json(res, 403, { erreur: 'reserve' }) : json(res, 200, b.lockin ?? LOCKIN(jours));
      }
      if (route.startsWith('/functions/v1/')) return json(res, 200, { ok: false, raison: 'ia_desactivee' });

      const file = path.join(ROOT, decodeURIComponent(route === '/' ? '/index.html' : route));
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
      if (route === '/lockin.html') {
        res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-store' });
        return res.end(fs.readFileSync(file, 'utf8').replace(REAL_URL, 'const SUPABASE_URL = location.origin;').replace('<h1>Lock In</h1>', '<h1>Lock In <small>chiffres d’exemple</small></h1>').replace('<head>', `<head>${SESSION}`));
      }
      if (route === '/dashboard.html') {
        const html = fs.readFileSync(file, 'utf8');
        if (!html.includes(REAL_URL)) throw new Error('SUPABASE_URL introuvable dans dashboard.html : le serveur de démo doit être mis à jour');
        res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-store' });
        const dashboard = (brut ? brut(html) : html).replace(REAL_URL, 'const SUPABASE_URL = location.origin;').replace('<head>', `<head>${SESSION}`);
        // Vente ouverte seulement avec ?whop-test, quel que soit le réglage du site : les deux états restent testés.
        return res.end(dashboard.replace(/const WHOP_ON = (?:true|false);/, `const WHOP_ON = ${url.searchParams.has('whop-test')};`));
      }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => resolve({
    url: `http://127.0.0.1:${server.address().port}`,
    // Pour les tests : le jeu de données d'un profil (et de son bac), tel que le serveur l'a reçu.
    bac: (profil, nom = '') => bac(`demo-${profil}${nom ? `-${nom}` : ''}`),
    close: () => new Promise(done => server.close(done)),
  })));
}

module.exports = { start, PROFILS };
if (require.main === module) start(Number(process.argv[2]) || 4173).then(s => console.log(`Démo : ${s.url}/dashboard.html?profil=plein  (profils : ${Object.keys(PROFILS).join(', ')})`));
