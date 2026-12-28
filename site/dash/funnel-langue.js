// Langue du funnel : français ou vrai anglais, au choix en bas à gauche. Le tableau suit (dash/anglais.js).
// funnel.js et offres.js écrivent en français ; en anglais, chaque texte affiché est remplacé ici. Un nouveau texte s'ajoute aussi à cette liste.
(() => {
  const CLE = 'renzvi:language'; // le même choix que la connexion et dash/language.js
  const EN = {
    'Bienvenue sur Folva': 'Welcome to Folva', 'Bienvenue': 'Welcome', 'Bienvenue,': 'Welcome,', 'sur Folva.': 'to Folva.',
    'Quelques questions, et on prépare un tableau qui te ressemble. Moins d’une minute.': 'A few questions, and we’ll set up a board that fits you. Less than a minute.',
    'Commencer': 'Get started', 'Passer, je découvre seul': 'Skip, I’ll look around myself', 'Passer': 'Skip', 'Continuer': 'Continue',
    'Question précédente': 'Previous question', 'Avancement': 'Progress', 'Dernière question': 'Last question',
    // Rôle
    'Tu es plutôt…': 'You are…', 'Ça décide des questions suivantes.': 'This decides the next questions.',
    'Étudiant': 'A student', 'Lycée, fac, prépa': 'High school, college', 'Créatif': 'A creative', 'Design, vidéo, musique': 'Design, video, music',
    'Entrepreneur': 'An entrepreneur', 'Projet, freelance': 'Startup, freelance', 'Salarié': 'An employee', 'Bureau ou télétravail': 'Office or remote',
    'Autre chose': 'Something else', 'Un peu de tout': 'A bit of everything',
    // Objectifs
    'Tu aimerais gagner quoi avec Folva ?': 'What do you want from Folva?', 'Plusieurs choix possibles.': 'Pick as many as you like.',
    'Réussir mes exams': 'Ace my exams', 'Réviser sans stress': 'Study without stress', 'Me concentrer': 'Focus', 'Moins de téléphone': 'Less phone time',
    'M’organiser': 'Get organized', 'Tâches, cours, dates': 'Tasks, classes, dates', 'Souffler': 'Unwind', 'Pauses, musique': 'Breaks, music',
    'Trouver l’inspiration': 'Find inspiration', 'Images, idées': 'Images, ideas', 'Finir mes projets': 'Finish my projects', 'Avancer pas à pas': 'One step at a time',
    'Sessions de focus': 'Focus sessions', 'Prioriser': 'Prioritize', 'Ce qui compte d’abord': 'What matters first', 'Avancer mon projet': 'Move my project forward',
    'Échéances, notes': 'Deadlines, notes', 'Tenir mes habitudes': 'Keep my habits', 'Un rythme régulier': 'A steady rhythm', 'Tâches, rendez-vous': 'Tasks, meetings',
    'Équilibre perso': 'Work-life balance', 'Couper le soir': 'Switch off at night', 'Pauses, respiration': 'Breaks, breathing', 'Tâches, notes': 'Tasks, notes',
    // Widgets et contenu de départ
    'Tes widgets ?': 'Your widgets?', 'Coche ce que tu veux. Tu pourras changer.': 'Pick what you like. You can change it later.', 'Coche un widget,': 'Pick a widget,', 'il se pose ici.': 'it lands here.',
    'Passer, choisis pour moi': 'Skip, choose for me', 'Autre': 'Other',
    'Importer un cours': 'Import a class', 'Créer mes cartes': 'Make my flashcards', '25 min de focus': '25 min of focus', 'Exams': 'Exams', 'À demander au prof': 'To ask the teacher', 'Ce que je n’ai pas compris': 'What I didn’t get',
    'Noter mes cours': 'Write down my classes', 'Ranger ma semaine': 'Plan my week', 'Idées': 'Ideas', 'Ce que je dois rendre': 'What I need to hand in', 'Ce que je dois demander': 'What I need to ask',
    'Écrire mon idée': 'Write down my idea', 'Première étape': 'First step', 'Idée': 'Idea', 'À qui ça parle': 'Who it’s for', 'La première version': 'The first version',
    'Mes 3 priorités': 'My 3 priorities', 'Prochaine réunion': 'Next meeting', 'Projet': 'Project', 'Points à aborder': 'Points to cover', 'Ce que j’attends des autres': 'What I need from others',
    // Examen
    'Ton prochain exam, c’est quand ?': 'When’s your next exam?', 'On lance le compte à rebours pour toi.': 'We’ll start the countdown for you.',
    'Partiel de droit civil': 'Biology midterm', 'Nom de l’exam': 'Exam name', 'Date de l’exam': 'Exam date', 'Pas d’exam prévu': 'No exam coming up', 'Mon exam': 'My exam',
    // Style et fond
    'Ton style ?': 'Your style?', 'Tu pourras changer quand tu veux.': 'You can change it anytime.', 'Ton fond ?': 'Your background?', 'Fonds': 'Backgrounds',
    'Lagune': 'Lagoon', 'Aube': 'Dawn', 'Jardin': 'Garden', 'Braise': 'Ember', 'Lavande': 'Lavender', 'Fumée': 'Smoke', 'Blanc': 'White', 'Noir': 'Black',
    'Ta photo': 'Your photo', 'Ajouter ta photo': 'Add your photo', 'Envoi…': 'Uploading…',
    'L\'envoi n\'a pas abouti. Réessaie.': 'The upload didn’t go through. Try again.', 'L\'envoi n\'a pas abouti. Vérifie ta connexion et réessaie.': 'The upload didn’t go through. Check your connection and try again.',
    'Cette image est trop lourde (30 Mo maximum).': 'This image is too large (30 MB maximum).', 'Cette image est trop lourde.': 'This image is too large.',
    'Cette image n\'a pas pu être lue. Essaie une photo JPEG ou PNG.': 'We couldn’t read this image. Try a JPEG or PNG photo.',
    // Source et fin
    'Comment tu as connu Folva ?': 'How did you hear about Folva?', 'Un ami': 'A friend', 'Voir mon Folva': 'See my Folva',
    'Ton Folva est prêt': 'Your Folva is ready', 'Voilà ton tableau.': 'Here’s your board.', 'Ce qu’on a préparé': 'What we set up',
    'Celui que tu as pris. Tout se déplace et se change.': 'The one you picked. You can move and change everything.',
    'Préparé avec tes réponses. Tout se déplace et se change.': 'Built from your answers. You can move and change everything.',
    'Ouvrir mon Folva': 'Open my Folva', 'Ton tableau arrive.': 'Your board is on its way.',
    'réussir mes exams': 'ace my exams', 'me concentrer': 'focus', 'm’organiser': 'get organized', 'avancer mes projets': 'move my projects forward', 'tenir mes habitudes': 'keep my habits',
    'garder l’équilibre': 'keep my balance', 'trouver l’inspiration': 'find inspiration', 'souffler': 'unwind', 'la page Chill': 'the Chill page',
    // Noms des widgets
    'Aujourd’hui': 'Today', 'Bonjour': 'Hello', 'Compte à rebours': 'Countdown', 'Minuteur focus': 'Focus timer', 'Marée de focus': 'Focus tide', 'Cours': 'Classes',
    'Tâches': 'Tasks', 'Heure': 'Clock',
    // Offres : mêmes mots que /en/tarifs (prototype/components/landing/Offres.tsx)
    'Tu pars avec quelle offre ?': 'Which plan are you starting with?', 'Ton tableau est prêt dans les trois cas.': 'Your board is ready with all three.',
    'Ton tableau est prêt dans les trois cas. Pro et Worker ouvrent bientôt.': 'Your board is ready with all three. Pro and Worker open soon.',
    'Paiement': 'Billing', 'Annuel': 'Annual', '−20 %': '−20%', 'Mensuel': 'Monthly', 'Gratuit': 'Free', 'Recommandé': 'Recommended', 'Ton offre': 'Your plan',
    '/ mois': '/ month', 'pour toujours': 'forever', 'TTC, chaque mois': 'Tax included, every month',
    'Pour prendre le pli.': 'To get into the habit.', '9 widgets de base': '9 core widgets', '1 chapitre de cours, 10 pages au plus': '1 class chapter, up to 10 pages',
    '3 cartes écrites par l’IA': '3 flashcards written by AI', '1 mode, 1 page de widgets': '1 mode, 1 widget page',
    'Dépose ton cours, révise ce soir.': 'Drop in your class, study tonight.', 'L’IA fait tes cartes, quiz et résumés': 'AI makes your flashcards, quizzes and summaries',
    'Les 38 widgets, Chill compris': 'All 38 widgets, Chill included', 'Ton objectif de l’année, pixel par pixel': 'Your yearly goal, pixel by pixel',
    '5 chapitres, 6 modes, 4 pages par mode': '5 chapters, 6 modes, 4 pages per mode', '9,99 € / mois à partir du 1er mars 2027.': '€9.99 / month from March 1, 2027.',
    'Zvi s’occupe de ton tableau.': 'Zvi takes care of your board.', 'Demande à Zvi, il agit pour toi': 'Ask Zvi, he does it for you', 'Autant de cours que tu veux': 'As many classes as you want',
    '4 fois plus d’IA que Pro': '4 times more AI than Pro', 'Chapitres jusqu’à 300 pages': 'Chapters up to 300 pages', 'Avant le 1er mars 2027 : ton prix à vie.': 'Before March 1, 2027: your price for life.',
    'Branché à tes applis': 'Connected to your apps', 'Google Agenda': 'Google Calendar', 'Continuer en gratuit': 'Continue for free', 'Bientôt disponible': 'Coming soon',
    'Prix TTC. Rien n’est débité aujourd’hui.': 'Prices include tax. Nothing is charged today.', 'Conditions de vente': 'Terms of sale',
    'Pro et Worker : abonnement renouvelé chaque mois ou chaque année, jusqu’à ce que tu résilies. Paiement par Whop.': 'Pro and Worker: subscription renewed every month or every year until you cancel. Payment by Whop.',
    'Ouverture du paiement…': 'Opening checkout…', 'Paiement indisponible. Réessaie dans un instant.': 'Checkout is unavailable. Try again shortly.',
    'Ton paiement arrive.': 'Your payment is on its way.', 'Ton offre est active et ton tableau est prêt.': 'Your plan is active and your board is ready.',
    'On attend la confirmation de Whop. Ça prend quelques secondes.': 'We’re waiting for Whop to confirm. It takes a few seconds.', 'Entrer sans attendre': 'Go in without waiting',
  };
  // Textes qui contiennent un nom, un nombre ou un prix.
  const REGLES = [
    [/^Question (\d+) · parce que tu veux réussir tes exams$/, 'Question $1 · because you want to ace your exams'],
    [/^Avec ton style (.*)\. Tu pourras le changer\.$/, 'To go with $1. You can change it later.'],
    [/^Bonjour (.+)$/, 'Hi $1'], [/^Bonjour\.$/, 'Hello.'], [/^(\d+) j$/, '$1 d'], [/^Tu as (Pro|Worker)\.$/, 'You have $1.'],
    [/^(\d+)(?:,(\d\d))? € TTC, une fois par an$/, (_, e, c) => `€${e}${c ? `.${c}` : ''} tax included, once a year`],
    [/^(?:Prendre (Pro|Worker))?(?: · )?(?:(\d+)(?:,(\d\d))? €)?(?: \/ (an|mois))?$/, (_, offre, e, c, par) =>
      [offre && `Get ${offre}`, e && `€${e}${c ? `.${c}` : ''}${par ? ` / ${par === 'an' ? 'year' : 'month'}` : ''}`].filter(Boolean).join(' · ')],
  ];
  function traduire(texte) {
    const net = texte.replace(/\s+/g, ' ').trim();
    if (!net) return texte;
    let en = Object.hasOwn(EN, net) ? EN[net] : null;
    if (en === null) { const regle = REGLES.find(([r]) => r.test(net)); if (regle) en = net.replace(...regle); }
    return en === null ? texte : texte.replace(/^(\s*)[^]*?(\s*)$/, (_, a, b) => a + en + b);
  }
  // « Compte à rebours (Partiel), Notes » : chaque widget, sans toucher au nom de l'exam.
  const liste = texte => texte.split(', ').map(x => x.replace(/^[^(]+?(?= \(|$)/, traduire)).join(', ');

  // La langue du tableau, décidée par dash/anglais.js.
  const choixDepart = () => folvaLocale === 'fr-FR' ? 'fr' : 'en';

  // root : le funnel ; redessiner() réaffiche l'étape en cours. Rend { choix, t } : le sélecteur à poser et la traduction d'un texte gardé en base.
  window.folvaFunnelLangue = (root, redessiner) => {
    let langue = choixDepart();
    window.folvaLangueChangee = () => langue !== choixDepart();
    const passer = noeud => {
      if (noeud.nodeType === Node.TEXT_NODE) {
        const en = noeud.parentElement?.matches('.fn-ajouts span') ? liste(noeud.data) : traduire(noeud.data);
        if (en !== noeud.data) noeud.data = en;
        return;
      }
      if (noeud.nodeType !== Node.ELEMENT_NODE || noeud === choix || noeud.matches('.fv-tableau')) return; // les vraies cartes : traduites par dash/anglais.js
      for (const a of ['aria-label', 'placeholder']) if (noeud.hasAttribute(a)) noeud.setAttribute(a, traduire(noeud.getAttribute(a)));
      for (const enfant of [...noeud.childNodes]) passer(enfant);
    };
    const guetteur = new MutationObserver(l => { for (const m of l) if ((m.target.closest ? m.target : m.target.parentElement)?.closest('.fv-tableau')) continue; else if (m.type === 'childList') m.addedNodes.forEach(passer); else passer(m.target); });
    const choix = document.createElement('div');
    choix.className = 'fn-langue';
    choix.setAttribute('role', 'group');
    choix.setAttribute('aria-label', 'Language / Langue');
    const boutons = [['en', 'English'], ['fr', 'Français']].map(([id, nom]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.lang = id;
      b.textContent = nom;
      b.onclick = () => {
        if (langue === id) return;
        langue = id;
        try { localStorage.setItem(CLE, id); } catch {}
        appliquer();
        redessiner();
        b.focus({ preventScroll: true });
      };
      choix.append(b);
      return [id, b];
    });
    function appliquer() {
      guetteur.disconnect();
      root.lang = langue;
      root.setAttribute('aria-label', langue === 'en' ? 'Welcome to Folva' : 'Bienvenue sur Folva');
      root.setAttribute('translate', 'no');
      if (langue === 'en') guetteur.observe(root, { childList: true, characterData: true, subtree: true });
      for (const [id, b] of boutons) b.setAttribute('aria-pressed', String(id === langue));
    }
    appliquer();
    return { choix, t: texte => langue === 'en' ? traduire(texte) : texte };
  };
})();
