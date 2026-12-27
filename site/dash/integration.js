// Intégrations : un seul dessin partout (planche « Folva — design des intégrations », 20 déc. 2026).
// La pastille (5 états), la fenêtre de connexion en deux temps et le centre « Intégrations » de Personnaliser.
// Couleurs prises dans les variables du widget (--ink, --slate, --field…) : elle suit chaque thème.
window.folvaInteg = (() => {
  const NOTION = 'M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z';
  const SPOTIFY = 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z';
  const IMG = { drive: 'study/google-drive.png', agenda: 'landing/logos/google-agenda.png', gmail: 'landing/logos/gmail.png', outlook: 'landing/logos/outlook.svg' };
  const NOMS = { notion: 'Notion', drive: 'Google Drive', agenda: 'Google Agenda', gmail: 'Gmail', outlook: 'Outlook', spotify: 'Spotify', ics: 'Agenda', folva: 'Folva' };
  const NS = 'http://www.w3.org/2000/svg';

  function svg(d, { fill = 'currentColor', stroke, vb = '0 0 24 24', cls } = {}) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', vb);
    s.setAttribute('aria-hidden', 'true');
    if (cls) s.setAttribute('class', cls);
    for (const one of [].concat(d)) {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', one);
      if (stroke) { p.setAttribute('fill', 'none'); p.setAttribute('stroke', stroke); } else p.setAttribute('fill', fill);
      s.append(p);
    }
    return s;
  }
  const ICONES = {
    fleche: () => svg('M5 12h14M13 6l6 6-6 6', { stroke: 'currentColor' }),
    synchro: cls => svg(['M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3', 'M5 4v4h4M19 20v-4h-4'], { stroke: 'currentColor', cls }),
    rond: () => svg('M12 3a9 9 0 1 0 9 9', { stroke: 'currentColor', cls: 'integ-spin' }),
    oui: () => svg('M5 12l4 4 10-10', { stroke: 'currentColor' }),
    non: () => svg('M6 6l12 12M18 6L6 18', { stroke: 'currentColor' }),
    calendrier: () => svg(['M4 6h16v14H4z', 'M4 10h16M8 3v4M16 3v4'], { stroke: 'currentColor' }),
  };
  function points() {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    for (const cx of [5, 12, 19]) {
      const c = document.createElementNS(NS, 'circle');
      Object.entries({ cx, cy: 12, r: 1.8, fill: 'currentColor' }).forEach(([k, v]) => c.setAttribute(k, v));
      s.append(c);
    }
    return s;
  }

  // Le logo d'un service dans son petit carré blanc.
  function logo(service, grand = false) {
    const tuile = el('span', `integ-tile${grand ? ' grand' : ''}`);
    if (service === 'notion') tuile.append(svg(NOTION, { fill: '#111' }));
    else if (service === 'spotify') { const s = svg(SPOTIFY, { fill: '#1ED760' }); s.insertAdjacentHTML('afterbegin', '<circle cx="12" cy="12" r="11.5" fill="#000"/>'); tuile.append(s); }
    else if (service === 'folva') { tuile.classList.add('folva'); tuile.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor"><rect x="6" y="12" width="88" height="19" rx="9.5"/><rect x="6" y="40.5" width="60.5" height="19" rx="9.5"/><rect x="6" y="69" width="33" height="19" rx="9.5"/></g></svg>'; }
    else if (IMG[service]) tuile.append(Object.assign(document.createElement('img'), { src: IMG[service], alt: '', width: 18, height: 18, decoding: 'async' }));
    else tuile.append(ICONES.calendrier());
    return tuile;
  }

  // « il y a 3 min » à partir d'un horodatage.
  function depuis(t) {
    if (!t) return '';
    const min = Math.round((Date.now() - t) / 60000);
    if (min < 1) return 'à l’instant';
    if (min < 60) return `il y a ${min} min`;
    const h = Math.round(min / 60);
    if (h < 24) return `il y a ${h} h`;
    return new Date(t).toLocaleDateString(folvaLocale, { day: 'numeric', month: 'short' });
  }

  // Petit menu « ⋯ » : se ferme au clic à côté, sur Échap ou après un choix.
  function menu(service, choix) {
    const wrap = el('span', 'integ-menu');
    const ouvrir = button('integ-ib', '', () => basculer());
    ouvrir.ariaLabel = `Options ${NOMS[service] ?? service}`;
    ouvrir.setAttribute('aria-haspopup', 'menu');
    ouvrir.setAttribute('aria-expanded', 'false');
    ouvrir.append(points());
    const liste = el('div', 'integ-pop glass');
    liste.setAttribute('role', 'menu');
    liste.hidden = true;
    for (const [label, action, danger] of choix) {
      const b = button(`integ-item${danger ? ' danger' : ''}`, label, () => { fermer(); action(); });
      b.setAttribute('role', 'menuitem');
      liste.append(b);
    }
    const dehors = e => { if (!wrap.contains(e.target)) fermer(); };
    const echap = e => { if (e.key === 'Escape') { fermer(); ouvrir.focus(); } };
    function fermer() {
      liste.hidden = true;
      ouvrir.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', dehors, true);
      document.removeEventListener('keydown', echap, true);
    }
    function basculer() {
      if (!liste.hidden) return fermer();
      liste.hidden = false;
      ouvrir.setAttribute('aria-expanded', 'true');
      document.addEventListener('pointerdown', dehors, true);
      document.addEventListener('keydown', echap, true);
      liste.querySelector('button')?.focus();
    }
    wrap.append(ouvrir, liste);
    return wrap;
  }

  // « Worker », affiché par le CSS seulement si le plan ne permet pas de relier (html[data-integrations=non]).
  const etiquetteWorker = () => el('span', 'integ-worker', 'Worker');

  // La pastille. etat : off | action | connexion | ok | synchro | erreur.
  function pastille({ service, etat, titre, sous, onClick, onSync, onRetry, retryLabel = 'Réessayer', choix }) {
    const nom = NOMS[service] ?? service;
    if (etat === 'off' || etat === 'action') {
      const b = button(`integ-pill${etat === 'off' ? ' integ-off' : ''}`, '', onClick);
      b.append(logo(service), el('span', 'integ-label', titre ?? `Relier ${nom}`));
      if (etat === 'off') b.append(etiquetteWorker(), ICONES.fleche());
      return b;
    }
    const p = el('div', `integ-pill integ-${etat}`);
    if (etat === 'connexion') {
      const t = el('span', 'integ-tile');
      t.append(ICONES.rond());
      p.append(t, el('span', 'integ-label', titre ?? `Connexion à ${nom}…`));
      return p;
    }
    if (etat === 'erreur') {
      p.append(logo(service), el('span', 'integ-dot'), el('span', 'integ-label', sous ?? `${nom} ne répond pas`));
      if (onRetry) p.append(button('integ-retry', retryLabel, onRetry));
      return p;
    }
    const texte = el('span', 'integ-text');
    const ligne = el('span', 'integ-sous');
    ligne.append(el('span', 'integ-dot'), document.createTextNode(etat === 'synchro' ? 'Synchronisation…' : (sous ?? 'À jour')));
    texte.append(el('span', 'integ-titre', titre ?? nom), ligne);
    p.append(logo(service), texte);
    if (onSync) {
      const s = button('integ-ib', '', onSync);
      s.ariaLabel = 'Synchroniser';
      s.disabled = etat === 'synchro';
      s.append(ICONES.synchro(etat === 'synchro' ? 'integ-spin' : ''));
      p.append(s);
    }
    if (choix?.length) p.append(menu(service, choix));
    return p;
  }

  // Étape 1 : ce que le service partage, puis on part chez lui.
  function fenetre({ service, titre, sous, peut = [], jamais = [], option, bouton, onContinue, bis, message }) {
    const box = el('div', 'integ-sheet');
    const duo = el('div', 'integ-duo');
    duo.append(logo('folva', true), el('span', 'integ-trait'), logo(service, true));
    const tete = el('div', 'integ-sheet-head');
    tete.append(el('h3', '', titre), el('p', '', sous));
    const liste = el('ul', 'integ-perms');
    for (const t of peut) { const li = el('li'); li.append(ICONES.oui(), el('span', '', t)); liste.append(li); }
    for (const t of jamais) { const li = el('li', 'non'); li.append(ICONES.non(), el('span', '', t)); liste.append(li); }
    const go = button('primary integ-go', bouton, async () => {
      go.disabled = true;
      go.textContent = `Connexion à ${NOMS[service]}…`;
      try { await onContinue(option ? { [option.nom]: coche.checked } : undefined); } catch { go.disabled = false; go.textContent = bouton; erreur.textContent = `${NOMS[service]} est indisponible pour le moment. Réessaie dans un instant.`; erreur.hidden = false; }
    });
    const erreur = el('p', 'integ-err-msg');
    erreur.setAttribute('role', 'alert');
    erreur.hidden = !message;
    if (message) erreur.textContent = message;
    const coche = Object.assign(el('input', ''), { type: 'checkbox' });
    const choix = el('label', 'integ-option');
    if (option) {
      const textes = el('span', 'integ-option-text');
      textes.append(el('span', 'integ-option-nom', option.titre), el('span', 'integ-option-sous', option.sous));
      choix.append(textes, coche);
    }
    box.append(duo, tete, ...(liste.childElementCount ? [liste] : []), ...(option ? [choix] : []), go,
      ...(bis ? [button('ghost integ-go', bis[0], () => { d.close(); bis[1](); })] : []), erreur);
    if (!bis) box.append(el('p', 'integ-note', 'Tu peux délier à tout moment.'));
    const d = qFiche(titre, box);
    d.classList.add('integ-fiche');
    go.focus();
    return d;
  }

  // Étape 2 : choisir parmi des options (bases Notion…), en cartes.
  function choisir({ service, titre, sous, options, vide, bouton, onChoix }) {
    const form = el('form', 'integ-sheet integ-choix');
    const tete = el('div', 'integ-choix-head');
    const textes = el('div');
    textes.append(el('h3', '', titre), el('p', '', sous));
    tete.append(logo(service, true), textes);
    form.append(tete);
    const nom = `integ-${Math.random().toString(36).slice(2, 7)}`;
    const premiere = options.find(o => o.ok);
    if (options.length) {
      const liste = el('div', 'integ-options');
      for (const o of options) {
        const lab = el('label', `integ-option${o.ok ? '' : ' off'}`);
        const r = Object.assign(document.createElement('input'), { type: 'radio', name: nom, value: o.id, disabled: !o.ok, checked: o === premiere });
        const t = el('span', 'integ-option-text');
        t.append(el('span', 'integ-option-nom', o.nom), el('span', 'integ-option-sous', o.sous ?? ''));
        lab.append(r, t);
        liste.append(lab);
      }
      form.append(liste);
    } else form.append(el('p', 'integ-vide', vide));
    const actions = el('div', 'integ-actions');
    const ok = Object.assign(el('button', 'primary integ-go', bouton), { type: 'submit', disabled: !premiere });
    actions.append(ok, button('ghost', 'Plus tard', () => d.close()));
    form.append(actions);
    form.onsubmit = async e => {
      e.preventDefault();
      const id = form.querySelector('input:checked')?.value;
      if (!id) return;
      ok.disabled = true;
      if (await onChoix(id) !== false) d.close(); else ok.disabled = false;
    };
    const d = qFiche(titre, form);
    d.classList.add('integ-fiche');
    return d;
  }

  // Fenêtre d'accord avant d'aller chez Notion : la même depuis Tâches et depuis Personnaliser.
  function relierNotion(pour = 'taches') {
    if (window.renzviVerrouWorker?.('Relier Notion')) return;
    const notes = pour === 'notes';
    fenetre({
      service: 'notion', titre: 'Relier Notion à Folva', sous: notes ? 'Tes pages Notion s’affichent dans Notes, comme dans Notion.' : 'Tes tâches restent les mêmes des deux côtés.',
      peut: notes ? ['Afficher et modifier les pages que tu choisis', 'Coche ces pages chez Notion à l’étape suivante'] : ['Lire et modifier la base que tu choisis', 'Ajouter les tâches créées dans Folva'],
      jamais: notes ? ['Jamais les pages que tu ne partages pas', 'Jamais tes images : elles s’affichent seulement'] : ['Jamais tes autres pages Notion'],
      bouton: 'Continuer vers Notion', onContinue: () => window.renzviNotion.relier(pour),
    });
  }

  // Connexion Microsoft : pas de lien à copier, et l'agenda se met à jour tout seul. Le retour est repris par le widget Agenda.
  function relierOutlook() {
    if (window.renzviVerrouWorker?.('Connecter Outlook')) return;
    fenetre({
      service: 'outlook', titre: 'Connecter Outlook à Folva', sous: 'Tes rendez-vous Outlook s’affichent dans ton Agenda.',
      peut: ['Lire les rendez-vous de ton calendrier Outlook'], jamais: ['Jamais tes mails', 'Jamais de modification de ton calendrier'],
      bouton: 'Continuer vers Microsoft', onContinue: () => window.renzviOutlook.relier('agenda', { agenda: true, mails: false }),
    });
  }

  // Connexion Google, en lecture seule. Le retour est repris par le widget Agenda.
  function relierGoogleAgenda() {
    if (window.renzviVerrouWorker?.('Relier Google Agenda')) return;
    fenetre({
      service: 'agenda', titre: 'Connecter Google Agenda à Folva', sous: 'Tes rendez-vous Google s’affichent dans ton Agenda.',
      peut: ['Lire les rendez-vous des agendas que tu affiches chez Google'], jamais: ['Jamais tes mails', 'Jamais de modification de ton calendrier'],
      bouton: 'Continuer vers Google', onContinue: () => window.renzviGoogleAgenda.relier('agenda'),
    });
  }

  // Activer Mail : Outlook seulement. L'agenda s'ajoute au même accord, si la personne le coche.
  function relierMail({ expire, message } = {}) {
    if (window.renzviVerrouWorker?.('Connecter Outlook')) return;
    fenetre({
      service: 'outlook', message, titre: expire ? 'Reconnecte Outlook' : 'Connecter Outlook à Folva',
      sous: expire ? `Microsoft a coupé l’accès de ${expire}.` : 'Tes mails Outlook s’ouvrent dans Folva.',
      ...(!expire && { peut: ['Lire tes mails', 'Envoyer ceux que tu valides'], jamais: ['Jamais supprimer un mail'] }),
      ...(!expire && { option: { nom: 'agenda', titre: 'Relier aussi mon agenda', sous: 'Tes rendez-vous Outlook dans Agenda' } }),
      bouton: 'Continuer vers Microsoft', onContinue: choix => window.renzviOutlook.relier('mail', { agenda: !!choix?.agenda, mails: true }),
    });
  }
  // Compte d'école ou d'entreprise : seul son administrateur peut accepter Folva.
  function ecoleBloque(pour) {
    fenetre({
      service: 'outlook', titre: 'Ton école bloque la connexion', sous: 'Son administrateur doit d’abord autoriser Folva.',
      bouton: 'Utiliser un Outlook personnel', onContinue: () => window.renzviOutlook.relier(pour, { agenda: pour === 'agenda', mails: pour === 'mail' }),
      bis: ['Ajouter mon agenda par lien', () => { if (!qOuvrir('agenda')) qAjouterWidget('agenda'); }],
    });
  }

  // Le centre « Intégrations » de Personnaliser : une carte par service, état honnête.
  function centre(slot, { userId, labo, fermer }) {
    let notion = null;
    try { notion = JSON.parse(localStorage.getItem(`flowzvi:notion:${userId}`)); } catch {}
    const driveOk = ['client-id', 'api-key', 'project-number'].every(k => document.querySelector(`meta[name="flowzvi-drive-${k}"]`)?.content);
    const ouvrir = id => () => { fermer?.(); if (!qOuvrir(id)) qAjouterWidget(id); };
    // Relier part directement vers Notion. Le widget Tâches est ajouté s'il manque : c'est lui qui reçoit le retour de Notion.
    const relier = () => { fermer?.(); if (!qOuvrir('taches')) qAjouterWidget('taches'); relierNotion(); };
    const worker = document.documentElement.dataset.integrations !== 'non';
    const cartes = [
      { s: 'outlook', texte: 'Colle le lien de ton calendrier, il s’affiche dans Agenda.', badge: labo ? ['Par lien .ics'] : ['Bientôt'], action: labo ? ['Coller un lien', ouvrir('agenda')] : null },
      { s: 'notion', texte: 'Tes tâches et ta note synchronisées dans les deux sens.', badge: notion ? ['Relié', 'ok'] : ['Non relié'], pied: notion ? `Base « ${notion.nom} »` : '', action: notion ? ['Gérer', ouvrir('taches')] : ['Relier', relier, true] },
      { s: 'agenda', texte: 'Tes cours et rendez-vous dans Agenda et Aujourd’hui.', badge: ['Bientôt'], action: null },
      { s: 'drive', texte: 'Importer un PDF dans tes cours.', badge: driveOk ? ['Prêt', 'ok'] : ['Bientôt'], action: driveOk ? ['Ouvrir mes cours', ouvrir('cahier')] : null },
      { s: 'spotify', texte: 'Ta playlist de focus dans le widget Playlist.', badge: ['Par lien'], action: ['Ouvrir la Playlist', ouvrir('playlist')] },
    ];
    // Hors Worker, on ne relie plus rien. Un Notion déjà relié reste gérable ; la Playlist n'est qu'un lien, elle suit son widget.
    if (!worker) for (const c of cartes) {
      if (c.s === 'spotify' || (c.s === 'notion' && notion) || (c.s === 'drive' && !driveOk)) continue;
      Object.assign(c, { badge: ['Worker'], action: ['Voir Worker', () => window.renzviVerrouWorker(`Relier ${NOMS[c.s]}`)] });
    }
    const grille = el('div', 'integ-grid');
    const dessinerCarte = c => {
      const carte = el('article', 'integ-card');
      const haut = el('div', 'integ-card-top');
      haut.append(logo(c.s, true), el('span', `integ-badge ${c.badge[1] ?? ''}`, c.badge[0]));
      const corps = el('div', 'integ-card-body');
      corps.append(el('h4', '', NOMS[c.s]), el('p', '', c.texte));
      carte.append(haut, corps);
      if (c.pied || c.action) {
        const pied = el('div', 'integ-card-foot');
        pied.append(el('span', '', c.pied ?? ''));
        if (c.action) pied.append(button(c.action[2] ? 'primary integ-small' : 'ghost integ-small', c.action[0], c.action[1]));
        carte.append(pied);
      }
      return carte;
    };
    grille.append(...cartes.map(dessinerCarte));
    slot.replaceChildren(grille);
    // Outlook : un compte, deux usages. Le serveur dit ce qui est relié (en erreur, la carte garde le lien .ics).
    const dessinerOutlook = () => window.renzviOutlook?.appel({ action: 'restore' }).then(j => {
      const usages = [['Mail', 'mails', !!j.mails], ['Agenda', 'agenda', !!j.agenda]], relie = j.status === 'ready' && usages.some(u => u[2]), expire = j.status === 'reconnect';
      const refaire = () => { fermer?.(); relierMail({ expire: expire && j.email }); };
      const delier = async () => {
        if (!await qConfirmer('Délier Outlook', 'Tes mails et tes rendez-vous Outlook disparaissent de Folva. Rien n’est effacé dans Outlook.', 'Délier')) return;
        try { await window.renzviOutlook.appel({ action: 'disconnect' }); window.renzviOutlook.agenda(false); } catch {}
        dessinerOutlook();
      };
      const carte = dessinerCarte({ s: 'outlook', texte: 'Un seul compte pour tes mails et tes rendez-vous.', badge: relie ? ['Relié', 'ok'] : [expire ? 'Accès expiré' : 'Non relié'], pied: j.email ?? '',
        action: relie ? ['Délier', delier] : [expire ? 'Reconnecter' : 'Connecter', refaire, true] });
      if (relie) {
        const ligne = el('div', 'integ-usages');
        for (const [nom, droit, actif] of usages) {
          const lab = el('label', 'integ-option'), c = Object.assign(el('input', ''), { type: 'checkbox', checked: actif });
          c.onchange = async () => {
            c.disabled = true;
            try {
              if (!c.checked) await window.renzviOutlook.retirer(droit);
              else { fermer?.(); return await window.renzviOutlook.relier(droit === 'mails' ? 'mail' : 'agenda', { agenda: droit === 'agenda', mails: droit === 'mails' }); }
            } catch {}
            dessinerOutlook();
          };
          lab.append(el('span', 'integ-option-nom', nom), c);
          ligne.append(lab);
        }
        carte.append(ligne);
      }
      grille.firstElementChild.replaceWith(carte);
    }).catch(() => {});
    // Google Agenda : le serveur dit s'il est relié (en erreur, la carte reste sur « Bientôt »). Le widget Agenda reçoit le retour de Google.
    let place = grille.children[cartes.findIndex(c => c.s === 'agenda')];
    const dessinerGoogle = () => window.renzviGoogleAgenda?.appel({ action: 'restore' }).then(j => {
      const relie = j.status === 'ready', expire = j.status === 'reconnect';
      const refaire = () => { ouvrir('agenda')(); relierGoogleAgenda(); };
      const delier = async () => {
        if (!await qConfirmer('Délier Google Agenda', 'Tes rendez-vous Google disparaissent de Folva. Rien n’est effacé dans Google Agenda.', 'Délier')) return;
        try { await window.renzviGoogleAgenda.appel({ action: 'disconnect' }); window.renzviGoogleAgenda.agenda(false); } catch {}
        dessinerGoogle();
      };
      const carte = dessinerCarte({ s: 'agenda', texte: 'Tes cours et rendez-vous dans Agenda et Aujourd’hui.', badge: relie ? ['Relié', 'ok'] : [expire ? 'Accès expiré' : 'Non relié'], pied: j.email ?? '',
        action: relie ? ['Délier', delier] : [expire ? 'Reconnecter' : 'Connecter', refaire, true] });
      place.replaceWith(carte);
      place = carte;
    }).catch(() => {});
    if (worker) { dessinerOutlook(); dessinerGoogle(); }
  }

  return { logo, pastille, fenetre, choisir, centre, depuis, relierNotion, relierOutlook, relierGoogleAgenda, relierMail, ecoleBloque, etiquetteWorker, NOMS };
})();
