// Widget « Dictée » : appuie sur le micro (VoicePill, React Bits, construit par prototype/scripts/build-dictee.mjs),
// parle, ton texte s'écrit dans la note. La voix devient du texte grâce à la reconnaissance vocale du navigateur
// (Web Speech API, en français) : aucun service payant, aucune clé. Sur Chrome et Edge, l'audio est envoyé aux serveurs
// de Google ou Microsoft pour être transcrit ; Firefox et certains navigateurs intégrés n'ont pas cette fonction.
// Pendant la dictée, le texte provisoire s'affiche à part ; il rejoint la note à la fin. Glisser vers la gauche annule :
// rien n'est ajouté. La note est enregistrée comme le widget Notes (widget_state, 15 000 caractères au plus).
// Utilise el, button, plural, MAX_NOTES_LENGTH (dashboard.html) et chillScript (chill.js).
window.dicteeWidget = function dicteeWidget({ body, data, save }) {
  for (const href of ['dash/voice-pill.css', 'dash/dictee.css']) {
    if (document.querySelector(`link[href="${href}"]`)) continue;
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let text = typeof data?.text === 'string' ? data.text.slice(0, MAX_NOTES_LENGTH) : '';
  let gone = false, pill = null, session = null, props = null, restoring = false, listening = false;

  const area = Object.assign(el('textarea', 'notes dictee-text'), { maxLength: MAX_NOTES_LENGTH, value: text, placeholder: 'Appuie sur le micro et parle : ton texte s’écrit ici.' });
  area.ariaLabel = 'Texte dicté';
  area.oninput = () => { text = area.value; save({ text }); };
  const live = el('p', 'dictee-live');
  live.setAttribute('aria-live', 'polite');
  const row = el('div', 'dictee-row');
  const host = el('span', 'dictee-pill');
  const status = el('p', 'dictee-status');
  status.setAttribute('role', 'status');
  row.append(host); // la capsule s'ouvre vers la gauche pendant l'écoute : rien d'autre sur cette ligne
  const privacy = el('p', 'dictee-privacy', SR ? 'La transcription est faite par ton navigateur (sur Chrome et Edge, par les serveurs de Google ou Microsoft).' : '');
  body.append(area, live, row, status, privacy);
  const say = (msg, bad = false) => { status.textContent = msg; status.classList.toggle('bad', bad); };

  const ERREURS = {
    'not-allowed': 'Le micro est refusé : autorise-le dans les réglages du navigateur pour ce site.',
    'service-not-allowed': 'Le micro est refusé : autorise-le dans les réglages du navigateur pour ce site.',
    'audio-capture': 'Aucun micro trouvé sur cet appareil.',
    'network': 'La dictée a besoin d’internet : vérifie ta connexion.',
    'no-speech': 'Je n’ai rien entendu. Rapproche-toi du micro et réessaie.',
  };

  // Le texte d'une dictée rejoint la note, à la fin, séparé par une espace.
  function commit(words) {
    words = words.replace(/\s+/g, ' ').trim();
    if (!words) return;
    const before = text.replace(/\s+$/, '');
    const next = (before ? `${before} ${words}` : words.charAt(0).toUpperCase() + words.slice(1)).slice(0, MAX_NOTES_LENGTH);
    const added = next.length - (before ? before.length + 1 : 0);
    text = area.value = next;
    save({ text });
    area.scrollTop = area.scrollHeight;
    if (added < words.length) say('La note est pleine : la fin de la dictée n’a pas pu être ajoutée.', true);
    else say(`${plural(words.split(' ').length, 'mot')} ajouté${words.split(' ').length > 1 ? 's' : ''}.`);
  }
  // Arrêter le bouton depuis le widget (la reconnaissance s'est arrêtée seule, ou une erreur) : le composant n'expose
  // pas de commande ; le désactiver l'arrête proprement (raison « disabled »), et on le réactive une fois l'arrêt reçu.
  function stopPill() {
    if (!pill || !props || restoring || !listening) return; // déjà arrêté par la personne : rien à faire
    restoring = true;
    pill.update({ ...props, disabled: true });
  }

  // Erreurs qui arrêtent la dictée ; les autres (silence, coupure du navigateur) relancent l'écoute sans rien dire.
  const FATALES = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported']);
  // Android renvoie souvent la phrase entière à chaque résultat en mode continu (mots en double) : là, une phrase par écoute,
  // relancée aussitôt.
  const CONTINU = !/Android/i.test(navigator.userAgent);
  function start() {
    const s = { text: '', heard: '', cancelled: false, stopping: false, fatal: false, ended: false, added: false, timer: 0, rec: new SR() };
    session = s;
    Object.assign(s.rec, { lang: folvaLocale, continuous: CONTINU, interimResults: true, maxAlternatives: 1 });
    // Le texte de l'écoute en cours est reconstruit à chaque fois depuis tous les résultats : rien n'est compté deux fois.
    s.rec.onresult = e => {
      const all = Array.from(e.results);
      s.text = all.filter(r => r.isFinal).map(r => r[0].transcript).join(' ');
      s.heard = all.map(r => r[0].transcript).join(' ');
      if (session === s) live.textContent = s.heard.replace(/\s+/g, ' ').trim();
    };
    s.rec.onerror = e => {
      if (e.error === 'aborted' || !FATALES.has(e.error)) return;
      s.fatal = true;
      say(ERREURS[e.error] ?? 'La dictée s’est arrêtée sur une erreur. Réessaie.', true);
    };
    // Chaque fin d'écoute ajoute les mots validés par le navigateur.
    // Si la personne n'a pas arrêté, l'écoute repart : une pause ne coupe plus la dictée.
    s.rec.onend = () => {
      if (s.ended) return;
      if (!s.cancelled && s.text.trim()) { commit(s.text); s.added = true; }
      s.text = s.heard = '';
      if (session === s && !s.stopping && !s.fatal && !s.cancelled) {
        try { s.rec.start(); live.textContent = ''; return; } catch {}
      }
      finish(s);
    };
    try { s.rec.start(); say('J’écoute… Appuie de nouveau pour terminer, glisse vers la gauche pour annuler.'); }
    catch { session = null; say('La dictée n’a pas pu démarrer. Réessaie.', true); stopPill(); }
  }
  function finish(s) {
    if (s.ended) return;
    s.ended = true;
    clearTimeout(s.timer);
    if (session === s) {
      session = null;
      live.textContent = '';
      stopPill(); // l'écoute s'est arrêtée sur une erreur : le bouton suit
    }
  }
  function stop(reason) {
    if (reason === 'disabled' && restoring) { restoring = false; setTimeout(() => { if (!gone) pill.update({ ...props }); }); }
    const s = session;
    if (!s) return;
    if (reason === 'cancel' || reason === 'unmount') {
      s.cancelled = true;
      finish(s);
      s.rec.abort();
      if (reason === 'cancel') say(s.added ? 'Dictée annulée : la dernière phrase n’a pas été ajoutée.' : 'Dictée annulée : rien n’a été ajouté.');
    } else {
      s.stopping = true;
      say('Transcription…');
      s.rec.stop(); // les derniers mots arrivent, puis onend les ajoute
      // Certains navigateurs n'envoient jamais la fin : au bout de 2 s, on garde tout ce qui a été entendu, provisoire compris.
      s.timer = setTimeout(() => { if (s.ended) return; commit(s.heard || s.text); s.text = s.heard = ''; finish(s); s.rec.abort(); }, 2000);
    }
  }

  // Les couleurs du bouton suivent le thème : un rond plein, comme les boutons principaux.
  const css = getComputedStyle(document.documentElement);
  const ink = css.getPropertyValue('--ink').trim() || '#17191c', paper = css.getPropertyValue('--paper').trim() || '#fff';
  props = {
    accentColor: paper, iconColor: paper, background: ink, size: 44, shape: 'pill', mode: 'auto', reactive: 'simulated',
    ariaLabel: 'Dicter', disabled: !SR,
    onStart: () => { listening = true; start(); },
    onStop: ({ reason }) => { listening = false; stop(reason); },
  };
  if (!SR) say('La dictée n’est pas disponible dans ce navigateur. Essaie Chrome, Edge ou Safari.', true);
  chillScript('dash/voice-pill.js').then(() => {
    if (gone) return;
    pill = window.renzviVoicePill(host, props);
  }).catch(() => { if (!gone) say('Le micro n’a pas pu se charger. Vérifie ta connexion et recharge la page.', true); });

  return () => {
    gone = true;
    stop('unmount');
    pill?.unmount();
  };
};
