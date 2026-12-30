// Dire ses dépenses, en plein écran (canvas « Finance par la voix » validé par Damien le 26 déc. 2026) : la vague de pixels suit la voix,
// les mots s'écrivent en grand, puis les pixels se rassemblent autour de la dépense enregistrée et de ce qu'il reste du budget.
// La voix devient du texte dans le navigateur (Web Speech API, comme dash/dictee.js) : aucun service payant. Le micro ne s'ouvre
// qu'après un appui. Sans reconnaissance vocale (Firefox, navigateurs d'Instagram et TikTok), on écrit la même phrase.
// depensesVoix({ sb, peer, savePeer, etape }) : etape « budget » pour poser le budget du mois, sinon l'écoute commence tout de suite.
// Utilise Q, DEPENSES_CATS (core.js), el, button (dashboard.html).

// La vague : une case par pixel de la toile. `lire()` rend { etape, voix (0 à 1), niveau du budget, carte (élément à entourer) }.
// Elle part de `depuis` (le bouton touché) et gagne l'écran pixel par pixel ; `sortir(fin)` la fait rentrer au même endroit.
function voixVague(cv, lire, depuis, plein) {
  const P = ['#071a3a', '#0c2f66', '#13509f', '#2280d3', '#56b0ea', '#a9dbf3', '#f7b83d'].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))); // Lagune
  const boite = cv.parentElement, g = cv.getContext('2d'), calme = matchMedia('(prefers-reduced-motion: reduce)');
  const hasard = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  let S = 24, X = 0, Y = 0, l = 0, h = 0, img, etat, ph = 3, en = 0, wB = lire().etape === 'budget' ? 1 : 0, wC = 0, niv = .5, image = 0, avant = 0;
  let cx = 0, cy = 0, cw = 0, ch = 0; // la carte, au centre des pixels
  let part = calme.matches ? 1 : 0, sens = 1, fin = null; const course = p => (1 - (1 - p) ** 2) * 1.5; // part de l'écran déjà prise par les pixels
  const dessiner = (t, dt) => {
    if (!X) return;
    if (calme.matches) part = 1;
    else if (dt) {
      const avantPart = part;
      part = Math.max(0, Math.min(1, part + sens * dt / (sens > 0 ? .75 : .4)));
      if (part === 1 && avantPart < 1) plein();
      if (!part && fin) return fin();
    }
    const ox = depuis?.x ?? l / 2, oy = depuis?.y ?? h / 2, loin = Math.hypot(Math.max(ox, l - ox), Math.max(oy, h - oy)), rayon = sens > 0 ? course(part) : part * 1.3;
    const e = lire(), k = dt ? 1 - Math.exp(-dt / .35) : 1, vite = dt ? 1 - Math.exp(-dt / .12) : 1;
    const voix = e.etape === 'ecoute' ? .16 + .08 * Math.sin(t * 2) + e.voix * .8 : 0;
    en += (voix - en) * vite; wB += ((e.etape === 'budget') - wB) * k; wC += (!!e.carte - wC) * k; niv += (e.niveau - niv) * k; ph += dt * (1 + en * 2.4);
    if (e.carte) { cx = e.carte.offsetLeft + e.carte.offsetWidth / 2; cy = e.carte.offsetTop + e.carte.offsetHeight / 2; cw = e.carte.offsetWidth / 2; ch = e.carte.offsetHeight / 2; }
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
      const px = (x + .5) * S, py = (y + .5) * S, dx = px - l / 2, dy = py - h * .44;
      const ombre = 1 - .72 * Math.exp(-((dx / Math.min(l * .62, 620)) ** 4 + (dy / (h * .24)) ** 4)); // sombre derrière les mots
      const v = Math.sin(x * .17 + ph * .42 + Math.sin(y * .14 - ph * .3) * 1.7) + Math.sin(y * .15 - ph * .35 + Math.sin(x * .11 + ph * .24) * 1.9) + (hasard(x, y) - .5) * .3;
      let f = (v + 2) / 4 * ombre * 6.9 - .3 + en * 2.2 * (ombre - .28);
      const crete = h * (1 - .1 - niv * .32) + Math.sin(x * .35 + ph * .9) * S * 1.1 + Math.sin(x * .13 - ph * .6) * S * 1.4;
      if (py < crete) f *= 1 - wB; else f += wB * (.6 + 1.6 * Math.exp(-(py - crete) / 40));
      const d = Math.hypot(Math.max(0, Math.abs(px - cx) - cw), Math.max(0, Math.abs(py - cy) - ch));
      f = f * (1 - wC) + wC * (Math.exp(-d / 58) * 5.4 * (.55 + .45 * hasard(x + 7, y)) + (v + 2) / 4 * .9);
      const pris = part === 1 ? 1 : rayon - Math.hypot(px - ox, py - oy) / loin - hasard(x + 3, y + 11) * .22; // bord irrégulier, clair au passage
      if (pris < .28) f += (5.2 - f) * (1 - Math.max(0, pris) / .28);
      f = Math.min(6, Math.max(0, f));
      const b = Math.floor(f), u = Math.max(0, (f - b) * 2 - 1), a = P[b], c = P[Math.min(6, b + 1)], i = (y * X + x) * 4;
      for (let n = 0; n < 3; n++) { etat[i + n] += (a[n] + (c[n] - a[n]) * u - etat[i + n]) * vite; img.data[i + n] = etat[i + n]; }
      img.data[i + 3] = pris > 0 ? 255 : 0;
    }
    g.putImageData(img, 0, 0);
  };
  const mesurer = () => {
    const L = boite.clientWidth, H = boite.clientHeight;
    if (!L || !H) return;
    l = L; h = H; S = L < 600 ? 15 : 24; X = Math.ceil(l / S); Y = Math.ceil(h / S);
    cv.width = X; cv.height = Y; cv.style.width = `${X * S}px`; cv.style.height = `${Y * S}px`;
    img = g.createImageData(X, Y); img.data.fill(255); etat = new Float32Array(X * Y * 4); dessiner(1, 0);
  };
  const boucle = ms => { image = requestAnimationFrame(boucle); const t = ms / 1000; dessiner(t, Math.min(.05, avant ? t - avant : .016)); avant = t; };
  const lancer = () => { cancelAnimationFrame(image); if (calme.matches) dessiner(1, 0); else image = requestAnimationFrame(boucle); };
  const ro = new ResizeObserver(mesurer);
  ro.observe(boite); mesurer(); lancer();
  calme.addEventListener('change', lancer);
  return { sortir: f => { part = Math.min(1, course(part) / 1.3); fin = f; sens = -1; }, redessiner: () => { if (calme.matches) dessiner(1, 0); }, arret: () => { cancelAnimationFrame(image); ro.disconnect(); calme.removeEventListener('change', lancer); } };
}

function depensesVoix({ sb, peer, savePeer, etape = 'ecoute', depuis }) {
  if (document.querySelector('dialog.qv')) return;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const ERREURS = {
    'not-allowed': 'Le micro est refusé : autorise-le dans les réglages du navigateur, ou écris ta dépense.',
    'service-not-allowed': 'Le micro est refusé : autorise-le dans les réglages du navigateur, ou écris ta dépense.',
    'audio-capture': 'Aucun micro trouvé sur cet appareil. Écris ta dépense.',
    'network': 'La voix a besoin d’internet. Écris ta dépense, ou réessaie.',
    'language-not-supported': 'Ton navigateur ne comprend pas cette langue à la voix. Écris ta dépense.',
  };
  const somme = (cents, devise = Q.DEVISE) => new Intl.NumberFormat(folvaLocale, { style: 'currency', currency: devise, minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
  const budget = () => peer('depenses')?.budget;
  const auj = Q.aujourdhui(), debut = `${auj.slice(0, 7)}-01`, fin = Q.plus(Q.plusMois(debut, 1), -1);

  const dlg = el('dialog', 'qv'), fond = el('div', 'qv-fond'), cv = el('canvas'), scene = el('div', 'qv-scene');
  const fermer = button('qv-fermer', '', () => quitter());
  fermer.ariaLabel = 'Fermer';
  fermer.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  fond.append(cv); fond.setAttribute('aria-hidden', 'true');
  dlg.append(fond, fermer, scene);
  dlg.ariaLabel = etape === 'budget' ? 'Ton budget du mois' : 'Dire une dépense';
  const vue = { etape, voix: 0, niveau: .5, carte: null };
  let ecoute = null, entendu = '', posees = [], vague;
  // Ce qui est déjà dépensé ce mois-ci, sans les dépenses posées ici.
  const deja = sb.from('depenses').select('id,montant_centimes,devise').gte('jour', debut).lte('jour', fin).limit(2000)
    .then(({ data, error }) => (error ? null : data.filter(r => r.devise === Q.DEVISE)), () => null);

  const mic = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
  const blanc = (t, fn, micro) => { const b = button('qv-blanc', t, fn); if (micro) b.insertAdjacentHTML('afterbegin', mic); return b; };
  const ecran = (nom, milieu, boutons, carte = null) => {
    vue.etape = nom; vue.carte = carte;
    const bas = el('div', 'qv-bas');
    bas.append(...boutons);
    dlg.dataset.etape = nom;
    scene.replaceChildren(...milieu, ...(boutons.length ? [bas] : []));
    vague?.redessiner();
  };
  const milieu = (...n) => { const s = el('section', 'qv-milieu'); s.append(...n); return s; };

  // ---------- Le budget du mois, posé une fois ----------
  function ecranBudget() {
    const champ = Object.assign(el('input', 'qv-geant'), { type: 'text', inputMode: 'decimal', maxLength: 10, autocomplete: 'off', value: Q.saisie(budget() ?? 50000).replace(/[.,]00$/, '') });
    champ.ariaLabel = 'Budget du mois en euros';
    const parJour = el('p', 'qv-sur'), err = el('p', 'qv-erreur');
    err.setAttribute('role', 'alert');
    const lire = () => { const v = Q.centimes(champ.value); champ.style.width = `${Math.max(2, champ.value.length + .3)}ch`; parJour.textContent = v ? `Soit ${somme(Math.round(v / Number(fin.slice(8)) / 100) * 100)} par jour.` : ' '; if (v) { vue.niveau = Math.min(1, v / 200000); err.textContent = ''; vague?.redessiner(); } return v; };
    const pas = (n, nom, signe) => { const b = button('qv-rond', signe, () => { champ.value = Q.saisie(Math.max(5000, Math.min(100000000, (Q.centimes(champ.value) ?? 0) + n))).replace(/[.,]00$/, ''); lire(); }); b.ariaLabel = nom; return b; };
    const garder = suite => { const v = lire(); if (!v) { err.textContent = 'Écris un montant, par exemple 800.'; return champ.focus(); } savePeer('depenses', { ...(peer('depenses') ?? {}), budget: v }); suite(); };
    champ.oninput = lire;
    champ.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); garder(quitter); } };
    const prix = el('div', 'qv-prix'), euro = el('span', '', '€'), rang = el('div', 'qv-rang');
    euro.setAttribute('aria-hidden', 'true');
    prix.append(champ, euro);
    rang.append(pas(-5000, 'Enlever 50 euros', '−'), prix, pas(5000, 'Ajouter 50 euros', '+'));
    ecran('budget', [milieu(el('h1', 'qv-sur', 'Ton budget du mois'), rang, parJour, err)],
      [blanc('Garder ce budget', () => garder(quitter)), button('qv-sombre', 'Dire une dépense', () => garder(ecouter))]);
    lire();
  }

  // ---------- L'écoute ----------
  function arreter() { const s = ecoute; ecoute = null; if (s) { clearTimeout(s.timer); clearInterval(s.pouls); s.rec.onresult = s.rec.onerror = s.rec.onend = null; s.rec.abort(); } }
  function ecouter() {
    arreter();
    if (!SR) return ecranEcrire('', 'La voix n’est pas disponible dans ce navigateur. Écris ta dépense, ou essaie Chrome, Edge ou Safari.');
    const titre = el('h1', 'qv-titre', 'Dis ta dépense'), exemple = el('p', 'qv-sur', '« Starbucks, café, 8 euros »'), mots = el('h1', 'qv-mots');
    mots.translate = false;
    const prive = el('p', 'qv-prive', 'Sur Chrome et Edge, Google ou Microsoft transcrit ta voix.'), boite = milieu(titre, exemple, prive);
    boite.setAttribute('aria-live', 'polite');
    const ecrire = blanc('Écrire', () => { arreter(); ecranEcrire(''); });
    ecran('ecoute', [boite], [ecrire]);
    entendu = '';
    const s = ecoute = { rec: new SR(), timer: 0, pouls: 0, avant: '', texte: '' };
    const finir = () => { if (ecoute !== s) return; arreter(); vue.voix = 0; if (entendu) comprendre(entendu); else ecranEcrire('', 'Je n’ai rien entendu. Réessaie, ou écris ta dépense.'); };
    const attendre = ms => { clearTimeout(s.timer); s.timer = setTimeout(finir, ms); };
    s.pouls = setInterval(() => { vue.voix *= .72; }, 100); // la vague retombe entre deux mots
    // Android répète la phrase entière en mode continu (voir dictee.js) : là, une phrase par écoute.
    Object.assign(s.rec, { lang: folvaVoix(), continuous: !/Android/i.test(navigator.userAgent), interimResults: true, maxAlternatives: 1 });
    s.rec.onspeechstart = () => { vue.voix = .6; };
    s.rec.onresult = e => {
      s.texte = Array.from(e.results).map(r => r[0].transcript).join(' ');
      const dit = `${s.avant} ${s.texte}`.replace(/\s+/g, ' ').trim().slice(0, 400);
      if (!dit) return;
      if (!entendu) { boite.replaceChildren(mots); ecrire.replaceWith(blanc('C’est tout', finir)); }
      vue.voix = 1; entendu = dit;
      mots.textContent = dit;
      mots.dataset.long = dit.length > 70 ? 2 : dit.length > 28 ? 1 : 0;
      attendre(Q.phrase(dit).length ? 1900 : 4000); // un montant est dit : une courte pause suffit pour finir
    };
    s.rec.onerror = e => { if (ERREURS[e.error] && ecoute === s) { arreter(); vue.voix = 0; ecranEcrire(entendu, ERREURS[e.error]); } };
    // Le navigateur coupe seul après un silence : on reprend, sauf si rien ne vient (le minuteur ferme).
    s.rec.onend = () => { if (ecoute !== s) return; s.avant = `${s.avant} ${s.texte}`; s.texte = ''; try { s.rec.start(); } catch { finir(); } };
    attendre(9000);
    try { s.rec.start(); } catch { arreter(); ecranEcrire('', 'Le micro n’a pas pu démarrer. Écris ta dépense, ou réessaie.'); }
  }

  // ---------- Écrire la même phrase ----------
  function ecranEcrire(texte, note = '') {
    const f = el('form', 'qv-milieu qv-ecrire'), err = el('p', 'qv-erreur', note), label = el('label', 'qv-sur', 'Écris ta dépense');
    const champ = Object.assign(el('textarea', 'qv-champ'), { id: 'qv-champ', rows: 1, maxLength: 200, value: texte, placeholder: 'uber 14', enterKeyHint: 'done' });
    const grandir = () => { champ.dataset.long = champ.value.length > 60 ? 2 : champ.value.length > 22 ? 1 : 0; champ.style.height = 'auto'; champ.style.height = `${champ.scrollHeight}px`; };
    champ.oninput = grandir;
    champ.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); f.requestSubmit(); } };
    label.htmlFor = 'qv-champ';
    err.setAttribute('role', 'status');
    f.onsubmit = e => { e.preventDefault(); if (!Q.phrase(champ.value).length) { err.textContent = 'Ajoute un montant, par exemple « uber 14 ».'; return champ.focus(); } comprendre(champ.value); };
    f.append(label, champ, err);
    const ok = blanc('Ajouter', () => f.requestSubmit());
    ecran('ecrire', [f], [ok, ...(SR ? [button('qv-sombre', 'Parler', ecouter)] : []), ...(posees.length ? [button('qv-sombre', 'Annuler la dépense', annuler)] : [])]);
    grandir(); champ.focus(); champ.setSelectionRange(champ.value.length, champ.value.length);
  }

  // ---------- Enregistrer : un identifiant choisi avant l'envoi, donc un nouvel essai ne crée pas de doublon ----------
  const signaler = () => document.dispatchEvent(new CustomEvent('renzvi:depenses', { detail: { from: 'voix' } }));
  const retirer = async ids => { const r = await Promise.all(ids.map(id => sb.from('depenses').delete().eq('id', id))); return !r.some(x => x.error); };
  function comprendre(texte) {
    entendu = texte;
    const l = Q.phrase(texte);
    if (!l.length) return ecranEcrire(texte, 'Je n’ai pas trouvé de montant. Ajoute-le, puis valide.');
    const lignes = l.map(x => ({ id: crypto.randomUUID(), montant_centimes: x.cents, devise: x.devise, jour: Q.aujourdhui(), categorie: x.cat, libelle: x.nom }));
    enregistrer(lignes);
  }
  async function enregistrer(lignes) {
    const carte = el('section', 'qv-carte'), sous = el('section', 'qv-reste'), un = lignes.length === 1;
    for (const x of lignes) {
      const r = el('div', 'qv-ligne'), quoi = el('div'), nom = el('h1', '', x.libelle || x.categorie);
      if (x.libelle) nom.translate = false;
      quoi.append(nom, el('p', '', un ? `${x.categorie}, aujourd’hui` : x.categorie));
      r.append(quoi, el('p', 'qv-montant', somme(x.montant_centimes, x.devise)));
      carte.append(r);
    }
    if (un) carte.classList.add('qv-une');
    sous.setAttribute('aria-live', 'polite');
    const gros = el('p', 'qv-gros', 'Enregistrement…'), petit = el('p', 'qv-petit');
    sous.append(gros, petit);
    const bloc = el('div', 'qv-fait');
    bloc.append(carte, sous);
    const boutons = [blanc('Encore une', () => { posees = []; ecouter(); }, true), button('qv-sombre', 'Annuler', annuler), button('qv-sombre', 'Corriger', () => ecranEcrire(entendu))];
    boutons.forEach(b => { b.disabled = true; });
    ecran('carte', [bloc], boutons, carte);
    const { error } = await sb.from('depenses').insert(lignes);
    // 23505 : déjà en base (le premier envoi était passé malgré la coupure).
    if (error && error.code !== '23505') {
      if (sorti) return showSavedQ('Dépense pas enregistrée : vérifie ta connexion.', true);
      gros.textContent = 'Pas enregistrée';
      petit.textContent = error.code === 'P0001' ? 'Tu as atteint 20 000 dépenses : supprimes-en d’anciennes pour continuer.' : 'Vérifie ta connexion, puis réessaie.';
      const bas = scene.querySelector('.qv-bas');
      return bas.replaceChildren(blanc('Réessayer', () => enregistrer(lignes)), button('qv-sombre', 'Corriger', () => ecranEcrire(entendu)));
    }
    // Une correction remplace : la nouvelle est en base avant d'enlever l'ancienne, rien ne peut se perdre.
    const vieilles = posees;
    posees = lignes.map(x => x.id);
    const propre = !vieilles.length || await retirer(vieilles);
    if (!propre) posees.push(...vieilles);
    signaler();
    const base = await deja;
    if (sorti) return;
    boutons.forEach(b => { b.disabled = false; });
    boutons[0].focus();
    // Le mois relu quand on enchaîne : `deja` date de l'ouverture, les suivantes s'y ajoutent.
    if (base) for (const x of lignes) if (x.devise === Q.DEVISE) base.push(x);
    if (base && vieilles.length && propre) for (const id of vieilles) { const i = base.findIndex(r => r.id === id); if (i >= 0) base.splice(i, 1); }
    const total = base?.reduce((s, r) => s + r.montant_centimes, 0), b = budget(), autre = lignes.find(x => x.devise !== Q.DEVISE);
    if (!propre) { gros.textContent = 'L’ancienne dépense est restée'; petit.textContent = 'Vérifie ta connexion, puis supprime-la dans Mes dépenses.'; }
    else if (autre) { gros.textContent = 'Enregistrée'; petit.textContent = 'En autre devise : elle ne compte pas dans ton budget en euros.'; }
    else if (total === undefined) gros.textContent = 'Enregistrée';
    else if (!b) { gros.textContent = `${somme(total)} dépensés ce mois-ci`; petit.textContent = 'Pose un budget dans Reste à vivre pour voir ce qu’il te reste.'; }
    else {
      const r = Q.reste(b, total, Q.aujourdhui());
      gros.textContent = r.reste < 0 ? `Budget dépassé de ${somme(-r.reste)}` : `Il te reste ${somme(r.reste)}`;
      petit.textContent = r.reste < 0 ? `${somme(total)} dépensés sur ${somme(b)}` : `${somme(r.parJour)} par jour jusqu’au ${Q.fmt(fin, { day: 'numeric', month: 'long' })}`;
    }
  }
  async function annuler() {
    const boutons = [...scene.querySelectorAll('.qv-bas button')];
    boutons.forEach(b => { b.disabled = true; });
    const ok = await retirer(posees);
    boutons.forEach(b => { b.disabled = false; });
    signaler();
    if (ok) { posees = []; showSavedQ('Dépense annulée.'); return quitter(); }
    const p = scene.querySelector('.qv-petit,.qv-erreur');
    if (p) p.textContent = 'Pas annulée : vérifie ta connexion, puis réessaie.';
  }

  // Quitter la page des yeux coupe le micro : il n'écoute jamais en arrière-plan.
  const cache = () => { if (document.hidden && ecoute) { arreter(); vue.voix = 0; ecranEcrire(entendu); } };
  document.addEventListener('visibilitychange', cache);
  dlg.addEventListener('keydown', e => e.stopPropagation()); // les raccourcis du tableau ne partent pas d'ici
  // Fermer : le micro se coupe tout de suite, puis les pixels rentrent dans le bouton. Le minuteur ferme même si l'onglet est caché.
  let sorti = false;
  function quitter() {
    if (sorti) return;
    sorti = true; arreter();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return dlg.close();
    dlg.classList.add('qv-passage', 'qv-sort');
    const s = setTimeout(() => dlg.close(), 700);
    vague.sortir(() => { clearTimeout(s); dlg.close(); });
  }
  dlg.oncancel = e => { e.preventDefault(); quitter(); };
  dlg.onclose = () => { sorti = true; arreter(); vague.arret(); document.removeEventListener('visibilitychange', cache); dlg.remove(); };
  document.body.append(dlg);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) dlg.classList.add('qv-passage', 'qv-entre');
  dlg.showModal();
  vague = voixVague(cv, () => vue, depuis, () => dlg.classList.remove('qv-passage'));
  if (etape === 'budget') ecranBudget(); else ecouter();
}
