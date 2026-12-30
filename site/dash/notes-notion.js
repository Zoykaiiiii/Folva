// Widget Notes : « Ma note » (texte gardé dans Folva) et des pages Notion affichées comme dans Notion.
// Vue agrandie : une colonne à gauche (Ma note, les pages Notion et leurs sous-pages, « Ajouter une page »).
// Fermé, le widget montre toujours une fiche Notion dès qu'il y en a une (la dernière ouverte), sinon Ma note.
// La page vient de la fonction serveur « notion » (action lire) ; chaque bloc de texte modifié repart seul (action bloc).
// Aucun texte de Notion ne passe par innerHTML : tout est construit avec textContent.
window.folvaNotes = (ctx, { MAX_NOTES_LENGTH, qEcouter, qConfirmer }) => {
  const { body, data, save, user, peer, apercu, instance = 'notes', lectureSeule = false } = ctx;
  const I = window.folvaInteg, N = window.renzviNotion;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const lu = () => peer?.('notes') ?? data;

  // Données : text (Ma note), pages [{ p, nom }], ouverte (id de page ou rien), apercu { nom, lignes } tant que la page n'est pas lue.
  // Ancien lien (une note = une page) : la page rejoint la liste, Ma note garde son texte.
  let d = lu() ?? {};
  let pages = Array.isArray(d.pages) ? d.pages.filter(p => p && typeof p.p === 'string') : d.notion?.p ? [{ p: d.notion.p, nom: d.notion.nom ?? 'Notion' }] : [];
  let ouverte = typeof d.ouverte === 'string' ? d.ouverte : null;
  let apercuPage = d.apercu ?? null;
  const notion = !apercu && !lectureSeule && !!N && !!I;

  const racine = el('div', 'nn');
  const col = el('nav', 'nn-col');
  col.ariaLabel = 'Mes notes';
  const main = el('div', 'nn-main');
  const notes = Object.assign(el('textarea', 'notes'), { placeholder: 'Une idée, une liste, un numéro…', maxLength: MAX_NOTES_LENGTH, value: typeof d.text === 'string' ? d.text : '', readOnly: lectureSeule });
  notes.setAttribute('aria-labelledby', `title-${instance}`);
  const vue = el('div', 'nn-page');
  main.append(notes, vue);
  racine.append(col, main);
  body.append(racine);

  const sauver = () => save({ ...lu(), text: notes.value, pages, ouverte: ouverte ?? undefined, apercu: ouverte ? apercuPage ?? undefined : undefined, notion: undefined });
  notes.oninput = sauver;

  // ——— État Notion ———
  let relie = null; // null : inconnu, false : pas relié, true : relié
  let page = null, chargement = false, probleme = null, lueA = 0, fini = false;
  const sous = new Map(); // id de page → ses sous-pages [{ p, nom }], connues après lecture
  const parent = new Map(); // sous-page → page parente
  const cle = id => `flowzvi:notes-page:${user?.id}:${id}`;
  const enCache = id => { try { return JSON.parse(localStorage.getItem(cle(id))); } catch { return null; } };
  const garder = p => { try { localStorage.setItem(cle(p.id), JSON.stringify(p)); } catch {} };

  // Session Folva fermée ailleurs (déconnexion sur un autre appareil) : recharger ne suffit pas, il faut se reconnecter.
  const panne = (e, action) => e?.message === 'session' || e?.message === 'Session Folva indisponible'
    ? { texte: 'Session expirée', bouton: 'Se reconnecter', action: () => sb.auth.signOut({ scope: 'local' }) }
    : { texte: 'Notion ne répond pas', bouton: 'Réessayer', action };
  // La fiche à montrer quand rien n'est ouvert : la dernière ouverte, sinon la dernière ajoutée.
  let fiche = null;
  const laFiche = () => (pages.some(p => p.p === fiche) || parent.has(fiche) ? fiche : pages.at(-1)?.p ?? null);
  const ferme = () => !box()?.classList.contains('zoomed');
  function ouvrir(id) {
    ouverte = id;
    if (id) fiche = id;
    page = id ? enCache(id) : null;
    apercuPage = page && resume(page);
    if (page) noter(page);
    probleme = null;
    lot.clear();
    sauver();
    dessiner();
    if (id) lire(id);
    if (!id) notes.focus({ preventScroll: true });
  }
  function noter(p) {
    sous.set(p.id, (p.blocs ?? []).filter(b => b.t === 'child_page').map(b => ({ p: b.id, nom: b.n })));
    for (const s of sous.get(p.id)) parent.set(s.p, p.id);
  }
  async function lire(id) {
    if (!notion || chargement) return;
    chargement = true; dessinerCol();
    try {
      const j = await N.appel({ action: 'lire', page: id });
      if (ouverte !== id) return;
      if (j.status === 'missing') { relie = false; probleme = { texte: 'Notion a été délié', bouton: 'Relier', action: () => I.relierNotion('notes') }; }
      else if (j.status === 'page') probleme = { texte: 'Cette page n’est plus partagée avec Folva', bouton: 'Retirer', action: () => retirer(id) };
      else if (j.status === 'longue') probleme = { texte: 'Page trop longue pour Folva', bouton: 'Ouvrir dans Notion', action: () => window.open(page?.url ?? 'https://www.notion.so', '_blank', 'noopener') };
      else if (vue.contains(document.activeElement) || attente.size) { relie = true; lueA = Date.now(); } // en train d'écrire : on ne remplace pas la page sous les doigts
      else {
        relie = true; probleme = null; page = j.page; lueA = Date.now();
        garder(page); noter(page);
        const t = pages.find(p => p.p === id); if (t) t.nom = page.nom;
        apercuPage = resume(page); sauver();
      }
    } catch (e) { if (ouverte === id) probleme = panne(e, () => lire(id)); }
    finally {
      chargement = false;
      if (ouverte && ouverte !== id) lire(ouverte); // une autre fiche a été ouverte pendant la lecture
      else if (ouverte && !vue.contains(document.activeElement) && !attente.size) { dessiner(); if (page) garder(page); } // avec la taille des images déjà connues
      else dessinerCol();
    }
  }
  // Gardé avec le widget : le titre et les premières lignes de texte (cases pas encore cochées comprises).
  function resume(p) {
    const lignes = [];
    const parcourir = l => { for (const b of l ?? []) { if (lignes.length >= 6) return; if (b.r && b.t !== 'code' && !(b.t === 'to_do' && b.c)) { const x = texte(b.r).trim(); if (x) lignes.push(x.slice(0, 140)); } } };
    parcourir(p.blocs);
    return { nom: p.nom, lignes };
  }
  const texte = r => (r ?? []).map(s => s.x).join('');

  // ——— Colonne ———
  // Petites icônes au trait : une feuille (Ma note), une page (sous-page).
  const icone = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.classList.add('nn-ic'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); return s; };
  const CRAYON = 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4', PAGE_IC = 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6';
  function bouton(cls, texte, onClick) { const b = el('button', cls, texte); b.type = 'button'; b.onclick = onClick; return b; }
  function dessinerCol() {
    const items = [];
    const maNote = bouton('nn-item', '', () => ouvrir(null));
    maNote.append(icone(CRAYON), el('span', 'nn-nom', 'Ma note'));
    if (!ouverte) maNote.setAttribute('aria-current', 'page');
    items.push(maNote);
    if (notion) {
      const sec = el('div', 'nn-sec');
      sec.append(I.logo('notion'), el('span', '', 'Notion'));
      items.push(sec);
      const ligne = (p, niveau) => {
        const rang = el('div', `nn-rang${niveau ? ' nn-sous' : ''}`);
        const b = bouton('nn-item', '', () => ouvrir(p.p));
        b.append(el('span', 'nn-nom', p.nom || 'Sans titre'));
        if (ouverte === p.p) b.setAttribute('aria-current', 'page');
        rang.append(b);
        if (!niveau) {
          const x = bouton('nn-retirer', '×', () => retirer(p.p));
          x.ariaLabel = `Retirer ${p.nom} de Notes`;
          rang.append(x);
        }
        items.push(rang);
        // Les sous-pages de la page ouverte (ou de la page qui contient la page ouverte).
        const ouvertePart = ouverte === p.p || parent.get(ouverte) === p.p || parent.get(parent.get(ouverte)) === p.p;
        if (ouvertePart && niveau < 2) for (const s of sous.get(p.p) ?? []) ligne(s, niveau + 1);
      };
      for (const p of pages) ligne(p, 0);
      // Sous-page ouverte dont on ne connaît plus la page parente (après un rechargement).
      if (ouverte && !pages.some(p => p.p === ouverte) && !parent.has(ouverte)) ligne({ p: ouverte, nom: page?.nom ?? 'Page Notion' }, 1);
      const bas = el('div', 'nn-bas');
      bas.append(bouton('nn-ajouter', '+ Ajouter une page', ajouter));
      if (relie === false && !pages.length) bas.replaceChildren(I.pastille({ service: 'notion', etat: 'off', titre: 'Relier Notion', onClick: () => I.relierNotion('notes') }));
      else if (probleme && !ouverte) {
        const pb = probleme;
        bas.append(I.pastille({ service: 'notion', etat: 'erreur', sous: pb.texte, onRetry: () => { probleme = null; dessinerCol(); pb.action(); }, retryLabel: pb.bouton }));
      }
      else if (ouverte) {
        const etat = el('div', 'nn-etat');
        etat.append(el('span', chargement ? 'nn-point nn-attente' : 'nn-point'), el('span', '', chargement ? 'Notion · mise à jour…' : `Notion · ${lueA ? `à jour ${I.depuis(lueA)}` : 'en cache'}`));
        bas.append(etat);
      }
      items.push(bas);
    }
    col.replaceChildren(...items);
  }
  async function ajouter() {
    let j;
    try { j = await N.appel({ action: 'pages' }); } catch (e) { probleme = panne(e, ajouter); return dessiner(); }
    if (j.status === 'missing') { relie = false; return I.relierNotion('notes'); }
    relie = true;
    const libres = (j.pages ?? []).filter(p => !pages.some(x => x.p === p.id));
    if (!libres.length) {
      if (await qConfirmer('Aucune autre page partagée', 'Pour ajouter une page, partage-la avec Folva chez Notion.', 'Partager')) I.relierNotion('notes');
      return;
    }
    I.choisir({
      service: 'notion', titre: 'Ajouter une page',
      sous: `${j.workspace ? `${j.workspace} · ` : ''}${libres.length} page${libres.length > 1 ? 's' : ''} partagée${libres.length > 1 ? 's' : ''}`,
      options: libres.map(p => ({ id: p.id, nom: p.nom, ok: true, sous: 'Affichée comme dans Notion, modifiable ici' })),
      bouton: 'Ajouter',
      onChoix(id) { pages = [...pages, { p: id, nom: libres.find(p => p.id === id)?.nom ?? 'Notion' }].slice(-30); ouvrir(id); },
    });
  }
  async function retirer(id) {
    const p = pages.find(x => x.p === id);
    if (p && !await qConfirmer('Retirer de Notes', `« ${p.nom} » reste dans Notion, elle ne s’affiche plus dans Folva.`, 'Retirer')) return;
    pages = pages.filter(x => x.p !== id);
    if (fiche === id || parent.get(fiche) === id) fiche = null;
    try { localStorage.removeItem(cle(id)); } catch {}
    if (ouverte === id || parent.get(ouverte) === id) ouvrir(null); else { sauver(); dessinerCol(); }
  }

  // ——— Page ———
  function segments(r, cible) {
    for (const s of r ?? []) {
      let n = document.createTextNode(s.x);
      for (const [k, tag] of [['c', 'code'], ['s', 's'], ['u', 'u'], ['i', 'em'], ['b', 'strong']]) if (s[k]) { const e = el(tag); e.append(n); n = e; }
      if (s.h) { const a = el('a'); a.href = s.h; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(n); n = a; }
      cible.append(n);
    }
    return cible;
  }
  // Le texte édité redevient des segments (gras, italique, barré, souligné, code, liens).
  function lireSegments(racineEd) {
    const out = [];
    const marche = (n, a) => {
      if (n.nodeType === 3) { if (n.data) out.push({ x: n.data, ...a }); return; }
      if (n.nodeType !== 1) return;
      const t = n.tagName;
      if (t === 'BR') { out.push({ x: '\n', ...a }); return; }
      const b = { ...a };
      if (t === 'B' || t === 'STRONG') b.b = 1;
      if (t === 'I' || t === 'EM') b.i = 1;
      if (t === 'S' || t === 'DEL' || t === 'STRIKE') b.s = 1;
      if (t === 'U') b.u = 1;
      if (t === 'CODE') b.c = 1;
      if (t === 'A' && /^https?:/.test(n.href)) b.h = n.href;
      if ((t === 'DIV' || t === 'P') && out.length && !out.at(-1).x.endsWith('\n')) out.push({ x: '\n' });
      n.childNodes.forEach(c => marche(c, b));
    };
    racineEd.childNodes.forEach(c => marche(c, {}));
    const fusion = [];
    for (const s of out) { const p = fusion.at(-1); if (p && ['b', 'i', 's', 'u', 'c', 'h'].every(k => p[k] === s[k])) p.x += s.x; else fusion.push({ ...s }); }
    if (fusion.length === 1 && fusion[0].x === '\n') return [];
    return fusion;
  }

  // ——— Images ———
  // Notion signe chaque adresse pour une heure et la change à chaque lecture. On garde donc l'élément déjà chargé tant que c'est le même fichier :
  // relire ou modifier la page ne retélécharge rien. Une adresse périmée (page gardée d'hier) n'est pas demandée : la place attend la relecture.
  // En grand, toutes partent en même temps et apparaissent ensemble ; après 4 s, chacune apparaît dès qu'elle est prête.
  const images = new Map(), tailles = new Map(), lot = new Set();
  let limite = 0;
  const fichier = u => { const v = new URL(u, location.href); return v.searchParams.has('X-Amz-Signature') ? v.origin + v.pathname : v.href; };
  function perime(u) {
    const q = new URL(u, location.href).searchParams, m = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(q.get('X-Amz-Date') ?? '');
    return !!m && Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) + (Number(q.get('X-Amz-Expires')) - 60) * 1000 < Date.now();
  }
  // Les couvertures Unsplash arrivent en taille d'origine : on demande une largeur d'écran.
  function leger(u) {
    const v = new URL(u, location.href);
    if (v.hostname === 'images.unsplash.com' && !(Number(v.searchParams.get('w')) <= 1600)) { v.searchParams.set('w', '1600'); v.searchParams.set('q', '80'); v.searchParams.set('auto', 'format'); }
    return v.href;
  }
  function devoiler() {
    if (lot.size && performance.now() < limite) return;
    for (const i of images.values()) if (i.classList.contains('nn-attend') && i.complete && i.naturalWidth) i.classList.replace('nn-attend', 'nn-vu');
    if (page && !lot.size) garder(page);
  }
  function presser(img) { // chargée tout de suite, avec les autres
    img.loading = 'eager';
    if (!img.hasAttribute('src') || img.complete || lot.has(img)) return;
    if (!lot.size) { limite = performance.now() + 4000; setTimeout(devoiler, 4000); }
    lot.add(img);
  }
  // b : ce qui garde la taille d'une lecture à l'autre (le bloc) ; rate : quoi montrer si l'image est illisible.
  function image(id, url, cls, alt, b, rate) {
    const cle = `${page.id}:${id}`, u = leger(url);
    let img = images.get(cle);
    if (img && (img.dataset.fichier !== fichier(u) || img.rate)) { lot.delete(img); img = null; }
    if (!img) {
      img = el('img', `${cls} nn-attend`.trim());
      img.dataset.fichier = fichier(u); img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      img.addEventListener('animationend', () => img.classList.remove('nn-vu')); // remise dans la page, elle ne réapparaît pas en fondu
      images.set(cle, img);
    }
    const [l, h] = tailles.get(cle) ?? [b?.l, b?.h];
    if (b && l && h) { img.width = b.l = l; img.height = b.h = h; }
    img.alt = alt;
    img.onload = () => {
      if (b) { img.width = b.l = img.naturalWidth; img.height = b.h = img.naturalHeight; tailles.set(cle, [b.l, b.h]); }
      const seule = !lot.delete(img);
      if (seule) img.classList.replace('nn-attend', 'nn-vu');
      devoiler();
    };
    img.onerror = () => {
      lot.delete(img);
      if (perime(img.src)) { img.removeAttribute('src'); if (ouverte) lire(ouverte); } // l'heure est passée : la relecture donne une adresse neuve
      else { img.rate = true; rate(img); }
      devoiler();
    };
    if (!img.hasAttribute('src') && !perime(u)) {
      img.loading = ferme() ? 'lazy' : 'eager';
      img.src = u;
      if (!ferme()) presser(img);
    }
    return img;
  }

  const attente = new Map(); // id de bloc → minuterie d'envoi
  function envoyer(b, ed) {
    clearTimeout(attente.get(b.id));
    attente.set(b.id, setTimeout(async () => {
      attente.delete(b.id);
      if (b.id.startsWith('tmp-')) return envoyer(b, ed); // attend son vrai id
      b.r = lireSegments(ed);
      try {
        const j = await N.appel({ action: 'bloc', id: b.id, type: b.t, r: b.r, ...(b.t === 'to_do' ? { coche: !!b.c } : {}) });
        if (j.status !== 'ok') throw new Error(j.status);
        garder(page); apercuPage = resume(page); sauver(); lueA = Date.now(); dessinerCol();
      } catch { probleme = { texte: 'Modification pas envoyée à Notion', bouton: 'Réessayer', action: () => envoyer(b, ed) }; dessinerProbleme(); }
    }, 900));
  }
  async function nouveauBloc(liste, b, parentId) {
    const neuf = { id: `tmp-${Math.random().toString(36).slice(2)}`, t: b.t === 'to_do' || b.t === 'bulleted_list_item' || b.t === 'numbered_list_item' ? b.t : 'paragraph', r: [], m: 1, ...(b.t === 'to_do' ? { c: false } : {}) };
    liste.splice(liste.indexOf(b) + 1, 0, neuf);
    dessinerPage(neuf.id);
    try {
      const j = await N.appel({ action: 'ajouter', parent: parentId, apres: b.id.startsWith('tmp-') ? null : b.id, type: neuf.t, r: [] });
      if (j.status !== 'ok' || !j.id) throw new Error();
      vue.querySelectorAll(`[data-bloc="${neuf.id}"]`).forEach(n => { n.dataset.bloc = j.id; });
      vue.querySelectorAll(`[data-b="${neuf.id}"]`).forEach(n => { n.dataset.b = j.id; });
      neuf.id = j.id;
      garder(page);
    } catch { probleme = { texte: 'Ligne pas ajoutée dans Notion', bouton: 'Recharger', action: () => lire(page.id) }; dessinerProbleme(); }
  }
  async function enlever(liste, b) {
    const k = liste.indexOf(b);
    liste.splice(k, 1);
    dessinerPage(liste[k - 1]?.id);
    if (b.id.startsWith('tmp-')) return;
    try { const j = await N.appel({ action: 'supprimer', id: b.id }); if (j.status !== 'ok') throw new Error(); garder(page); }
    catch { probleme = { texte: 'Ligne pas supprimée dans Notion', bouton: 'Recharger', action: () => lire(page.id) }; dessinerProbleme(); }
  }

  // Un texte modifiable : Entrée ajoute une ligne dessous, Retour arrière sur une ligne vide la supprime.
  function editable(b, liste, parentId, tag = 'div') {
    const ed = segments(b.r, el(tag, 'nn-t'));
    ed.dataset.bloc = b.id;
    if (b.m && relie !== false) {
      ed.contentEditable = 'true';
      ed.spellcheck = true;
      ed.oninput = () => envoyer(b, ed);
      ed.onkeydown = e => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); envoyer(b, ed); nouveauBloc(liste, b, parentId); }
        else if (e.key === 'Backspace' && !ed.textContent && !(b.k?.length)) { e.preventDefault(); clearTimeout(attente.get(b.id)); enlever(liste, b); }
      };
      ed.onpaste = e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); };
    }
    return ed;
  }
  function bloc(b, liste, parentId, num) {
    const enfants = () => { const k = el('div', 'nn-k'); rendre(b.k, k, b.id); return k; };
    switch (b.t) {
      case 'paragraph': { const n = editable(b, liste, parentId, 'p'); n.classList.add('nn-p'); return b.k?.length ? groupe(n, enfants()) : n; }
      case 'heading_1': case 'heading_2': case 'heading_3': {
        const h = editable(b, liste, parentId, ['h2', 'h3', 'h4'][+b.t.at(-1) - 1]);
        h.classList.add(`nn-h${b.t.at(-1)}`);
        return b.l === 'toggle' ? repli(h, b) : h;
      }
      case 'bulleted_list_item': case 'numbered_list_item': {
        const li = el('div', `nn-li${b.t[0] === 'n' ? ' nn-num' : ''}`);
        li.append(el('span', 'nn-puce', b.t[0] === 'n' ? `${num}.` : '•'), groupe(editable(b, liste, parentId), b.k?.length ? enfants() : null));
        return li;
      }
      case 'to_do': {
        const li = el('div', `nn-todo${b.c ? ' nn-fait' : ''}`);
        const c = el('input'); c.type = 'checkbox'; c.checked = !!b.c; c.ariaLabel = texte(b.r) || 'Case à cocher';
        c.disabled = relie === false;
        const ed = editable(b, liste, parentId);
        c.onchange = () => { b.c = c.checked; li.classList.toggle('nn-fait', b.c); envoyer(b, ed); };
        li.append(c, groupe(ed, b.k?.length ? enfants() : null));
        return li;
      }
      case 'toggle': return repli(editable(b, liste, parentId), b);
      case 'quote': { const q = el('blockquote', 'nn-quote'); q.append(editable(b, liste, parentId)); if (b.k?.length) q.append(enfants()); return q; }
      case 'callout': {
        const c = el('div', 'nn-callout');
        c.append(el('span', 'nn-emoji', b.e ?? '💡'), groupe(editable(b, liste, parentId), b.k?.length ? enfants() : null));
        return c;
      }
      case 'divider': return el('hr', 'nn-hr');
      case 'image': {
        if (!URL.canParse(b.u)) return autre(b);
        const f = el('figure', 'nn-image');
        f.append(image(b.id, b.u, '', texte(b.r), b, i => i.replaceWith(lienNotion('Image', 'Ouvrir dans Notion'))));
        if (b.r?.length) f.append(segments(b.r, el('figcaption')));
        return f;
      }
      case 'code': {
        if (b.l === 'mermaid') return lienNotion('Schéma', 'à voir dans Notion');
        const pre = el('pre', 'nn-code'); pre.append(el('code', '', texte(b.r))); return pre;
      }
      case 'table': {
        const box = el('div', 'nn-table'), t = el('table');
        for (const row of b.rows ?? []) { const tr = el('tr'); for (const cell of row) tr.append(segments(cell, el('td'))); t.append(tr); }
        box.append(t); return box;
      }
      case 'child_page': {
        const s = bouton('nn-souspage', '', () => { parent.set(b.id, page.id); ouvrir(b.id); });
        s.append(icone(PAGE_IC), el('span', '', b.n));
        return s;
      }
      case 'column_list': { const c = el('div', 'nn-cols'); for (const col of b.k ?? []) { const k = el('div', 'nn-colonne'); rendre(col.k, k, col.id); c.append(k); } return c; }
      case 'synced_block': case 'column': { const k = el('div'); rendre(b.k, k, b.id); return k; }
      case 'table_of_contents': {
        const nav = el('nav', 'nn-sommaire');
        nav.ariaLabel = 'Sommaire';
        for (const h of (page.blocs ?? []).filter(x => x.t?.startsWith('heading_'))) {
          const l = bouton(`nn-somm nn-somm${h.t.at(-1)}`, texte(h.r), () => vue.querySelector(`[data-b="${h.id}"]`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }));
          nav.append(l);
        }
        return nav;
      }
      case 'equation': return segments(b.r, el('p', 'nn-p nn-eq'));
      case 'bookmark': case 'embed': case 'link_preview': case 'video': case 'file': case 'pdf':
        if (b.u) { const a = el('a', 'nn-lien'); a.href = b.u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(el('span', '', ({ video: 'Vidéo', file: 'Fichier', pdf: 'PDF' })[b.t] ?? 'Lien'), el('span', 'nn-lien-u', `${new URL(b.u).hostname} ↗`)); return a; }
        return autre(b);
      default: return autre(b);
    }
  }
  const groupe = (a, b) => { const g = el('div', 'nn-g'); g.append(a); if (b) g.append(b); return g; };
  function repli(tete, b) {
    const det = el('details', 'nn-repli'), sum = el('summary');
    sum.append(tete);
    // Cliquer dans le texte écrit sans replier.
    tete.addEventListener('click', e => { if (tete.isContentEditable) e.preventDefault(); });
    det.append(sum);
    const k = el('div', 'nn-k'); rendre(b.k, k, b.id); det.append(k);
    return det;
  }
  function lienNotion(nom, detail) {
    const a = el('a', 'nn-lien'); a.href = page?.url ?? 'https://www.notion.so'; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.append(el('span', '', nom), el('span', 'nn-lien-u', `${detail} ↗`));
    return a;
  }
  const autre = b => lienNotion(({ child_database: b.n ?? 'Base Notion', audio: 'Audio', breadcrumb: 'Fil d’Ariane' })[b.t] ?? 'Bloc Notion', 'Ouvrir dans Notion');
  function rendre(liste, cible, parentId) {
    let num = 0;
    for (const b of liste ?? []) {
      num = b.t === 'numbered_list_item' ? num + 1 : 0;
      const n = bloc(b, liste, parentId, num);
      n.dataset.b = b.id;
      cible.append(n);
    }
  }
  function dessinerProbleme() {
    vue.querySelector(':scope > .nn-probleme')?.remove();
    if (!probleme) return;
    const p = I.pastille({ service: 'notion', etat: 'erreur', sous: probleme.texte, onRetry: () => { const a = probleme.action; probleme = null; dessinerProbleme(); a(); }, retryLabel: probleme.bouton });
    const box = el('div', 'nn-probleme'); box.append(p);
    vue.prepend(box);
  }
  function dessinerPage(focus) {
    const garde = vue.scrollTop;
    vue.replaceChildren();
    if (!page) { // pas encore lue sur cet appareil, ou Notion ne répond pas : ce que le widget a gardé
      const tete = el('div', 'nn-tete'), corps = el('div', 'nn-corps');
      tete.append(el('h2', 'nn-titre', apercuPage?.nom ?? [...pages, ...[...sous.values()].flat()].find(p => p.p === ouverte)?.nom ?? 'Page Notion'));
      corps.append(...(apercuPage?.lignes ?? []).map(l => el('p', 'nn-p', l)), el('p', 'nn-vide', chargement || !probleme ? 'Ouverture de la page…' : ''));
      vue.append(tete, corps);
      dessinerProbleme();
      return;
    }
    if (URL.canParse(page.couverture)) vue.append(image('couverture', page.couverture, 'nn-couv', '', null, i => i.remove()));
    const tete = el('div', `nn-tete${page.couverture ? ' nn-sur-couv' : ''}`);
    if (page.icone?.e) tete.append(el('span', 'nn-icone', page.icone.e));
    else if (URL.canParse(page.icone?.u)) tete.append(image('icone', page.icone.u, 'nn-icone', '', null, i => i.remove()));
    const titre = el('h2', 'nn-titre', page.nom);
    const lien = el('a', 'nn-ouvrir', 'Ouvrir dans Notion ↗'); lien.href = page.url ?? 'https://www.notion.so'; lien.target = '_blank'; lien.rel = 'noopener noreferrer';
    tete.append(titre, lien);
    vue.append(tete);
    const corps = el('div', 'nn-corps');
    rendre(page.blocs, corps, page.id);
    // Écrire sous la dernière ligne : une ligne neuve à la fin de la page.
    if (relie !== false) {
      const suite = bouton('nn-fin', '', () => { const l = page.blocs; const der = l.at(-1); if (der?.m && !texte(der.r) && !der.k?.length) return vue.querySelector(`.nn-t[data-bloc="${der.id}"]`)?.focus(); nouveauBloc(l, der ?? { id: 'tmp-', t: 'paragraph' }, page.id); });
      suite.ariaLabel = 'Écrire une nouvelle ligne à la fin';
      corps.append(suite);
    }
    vue.append(corps);
    dessinerProbleme();
    vue.scrollTop = garde;
    if (focus) {
      const ed = vue.querySelector(`.nn-t[data-bloc="${focus}"]`);
      if (ed) { ed.focus(); const s = getSelection(); s.selectAllChildren(ed); s.collapseToEnd(); }
    }
  }
  function dessiner() {
    racine.dataset.vue = ouverte ? 'page' : 'note';
    notes.hidden = !!ouverte;
    vue.hidden = !ouverte;
    if (ouverte) dessinerPage(); else vue.replaceChildren();
    if (notion) dessinerCol();
  }
  // Au repos, la page est un aperçu : un clic ouvre la vue agrandie.
  vue.addEventListener('click', e => { if (!box()?.classList.contains('zoomed') && !e.target.closest('a')) { e.preventDefault(); ctx.open?.(); } }, true);
  const box = () => body.closest('.widget');

  // ——— Cycle de vie ———
  if (notion) fiche = ouverte ??= laFiche();
  if (ouverte) page = enCache(ouverte);
  if (page) noter(page);
  dessiner();
  if (!notion) { // aperçu, lecture seule : seulement la note
    col.hidden = true;
  }
  let veille = null, obs = null;
  async function demarrer() {
    if (!notion) return;
    // Revenir sur l'onglet ou ouvrir la vue agrandie relit la page si elle date de plus d'une minute.
    const fraiche = () => { if (!fini && ouverte && document.visibilityState === 'visible' && Date.now() - lueA > 60000 && !vue.contains(document.activeElement) && !attente.size) lire(ouverte); };
    document.addEventListener('visibilitychange', fraiche);
    veille = () => document.removeEventListener('visibilitychange', fraiche);
    // En fermant depuis Ma note, la carte reprend sa fiche.
    if (box()) { obs = new MutationObserver(() => { if (!ferme()) vue.querySelectorAll('img.nn-attend').forEach(presser); if (!fini && !ouverte && pages.length && ferme()) ouvrir(laFiche()); else fraiche(); }); obs.observe(box(), { attributes: true, attributeFilter: ['class'] }); }
    const r = N.retour('notes');
    if (r?.code) {
      try {
        const j = await N.appel({ action: 'finish', code: r.code, state: r.state });
        if (j.status === 'ready') { relie = true; ctx.open?.(); return ajouter(); }
      } catch {}
      probleme = { texte: 'La connexion n’a pas abouti', bouton: 'Réessayer', action: () => I.relierNotion('notes') };
      if (!ouverte) await qConfirmer('Notion', 'La connexion n’a pas abouti. Réessaie depuis « Ajouter une page ».', 'OK');
      return dessiner();
    }
    if (ouverte) lire(ouverte);
    else if (!pages.length) N.appel({ action: 'etat' }).then(j => { relie = j.status === 'ready'; dessinerCol(); }, () => {});
    else relie = true;
  }
  // Le widget est peut-être encore hors de la page au premier rendu : on attend qu'il y soit pour observer la vue agrandie.
  queueMicrotask(demarrer);

  const stop = !apercu && peer ? qEcouter(instance, instance, () => {
    const n = lu() ?? {};
    if (document.activeElement !== notes) notes.value = n.text ?? '';
    const avant = ouverte;
    pages = Array.isArray(n.pages) ? n.pages : pages;
    ouverte = typeof n.ouverte === 'string' ? n.ouverte : notion && ferme() ? laFiche() : null;
    apercuPage = n.apercu ?? (ouverte === avant ? apercuPage : null);
    if (ouverte !== avant) { page = ouverte ? enCache(ouverte) : null; if (ouverte) lire(ouverte); }
    dessiner();
  }) : null;
  return () => { fini = true; stop?.(); veille?.(); obs?.disconnect(); attente.forEach(t => clearTimeout(t)); };
};
