// Les petites phrases de Zvi : l'accueil du jour et la phrase « pour rien ». Écrites d'avance, validées par Damien le 22 déc. 2026,
// aucun appel à l'IA. 25 par personnage. Fonction pure, testée dans tests/zvi-rappels.test.cjs.
const PHRASES_ZVI = {
  original: {
    matin: ["Déjà debout ? Respect.", "Nouveau jour, tableau tout frais.", "Bonjour. J’ai gardé la place.", "On commence petit ?", "Le café d’abord, les idées après."],
    midi: ["Re. On en était où ?", "L’après-midi commence. Une chose à la fois.", "Il reste plein de journée."],
    soir: ["Une idée tardive ?", "Le soir, les idées sont plus bizarres. Donc meilleures.", "On note un truc avant d’oublier ?", "Dernière ligne droite, ou premier élan ?", "Le calme du soir. J’aime bien."],
    nuit: ["Il est tard. Demain existe aussi.", "Toi non plus, tu ne dors pas ?", "Une idée de minuit ? Note-la, elle sera drôle demain.", "Je baisse la voix, il est tard."],
    weekend: ["C’est le week-end. Rien d’obligatoire.", "Un week-end sur le tableau ? Je prends.", "On fait semblant de bosser ?"],
    retour: ["Ah, te revoilà !", "Rien n’a bougé. Enfin, moi un peu."],
    rien: ["Mon carré jaune ? Une antenne. Je crois.", "J’ai compté mes pixels. Il en manque un.", "Je me demande ce qu’il y a derrière l’écran."],
  },
  chat: {
    matin: ["Je dormais. Mais vas-y.", "Le matin. Quelle drôle d’idée.", "Bonjour. Pas trop fort.", "J’ai ouvert un œil. C’est déjà beaucoup.", "On commence ? Toi d’abord."],
    midi: ["C’est l’heure de la sieste. La mienne, pas la tienne.", "Tu travailles, je supervise.", "Continue. Je regarde."],
    soir: ["Ah. Enfin une heure correcte.", "Le soir, je suis presque de bonne humeur.", "Une idée tardive ? Je t’écoute d’une oreille.", "Tu bosses, je ronronne. Équipe parfaite.", "Encore là ? Moi aussi. Coïncidence."],
    nuit: ["La nuit, c’est mon heure. Pas la tienne.", "Va dormir. Je garde le tableau.", "Il est tard. Même moi, je bâille.", "Chut. J’écoute un bruit."],
    weekend: ["Week-end. Je ne bouge pas.", "Un jour sans rien faire. Comme les autres, pour moi.", "Tu peux aussi t’allonger, tu sais."],
    retour: ["Ah, c’est toi. Je n’attendais pas. Pas du tout.", "Te revoilà. J’ai pris ta place, désolé."],
    rien: ["J’ai fixé le mur 20 minutes. Productif.", "J’ai failli pousser une tâche du bord du tableau.", "J’ai vu ta souris bouger. Je dis rien."],
  },
  chien: {
    matin: ["T’es là ! T’es là ! On fait quoi ?", "Bonjour bonjour bonjour !", "C’est le matin ! Mon moment préféré !", "J’ai trop bien dormi. Et toi ?", "Nouvelle journée ! On la renifle ?"],
    midi: ["L’après-midi ! Mon moment préféré !", "On continue ? Moi je continue !", "Une petite balade, et on repart ?"],
    soir: ["Le soir ! Mon moment préféré !", "Une idée tardive ? Lance, je la rapporte !", "T’es encore là ? Trop bien !", "On finit un truc ensemble ?", "Tu veux me raconter ta journée ? Je suis tout oreilles."],
    nuit: ["Il fait nuit. Je monte la garde.", "On va au panier ?", "Tu dors pas ? Alors moi non plus. Enfin… presque.", "Demain on recommence ? Promis ?"],
    weekend: ["C’est le week-end ! On va dehors ?", "Pas de laisse aujourd’hui.", "Samedi, dimanche, tout me va si t’es là."],
    retour: ["TE REVOILÀ ! TE REVOILÀ !", "Le retour ! J’ai rien cassé !"],
    rien: ["J’ai couru après ma queue. Match nul.", "J’ai enterré une idée quelque part. Je sais plus où.", "T’as dit « balade » ? Non ? OK."],
  },
  dauphin: {
    matin: ["L’eau est bonne ce matin.", "On plonge ?", "Premier saut de la journée !", "Doucement, on se met à l’eau.", "Le matin, tout est plat. J’adore."],
    midi: ["On garde le rythme de nage.", "Pense à remonter respirer.", "Une vague après l’autre."],
    soir: ["On plonge dans quoi ce soir ?", "Une idée tardive ? Les meilleures viennent du fond.", "Coucher de soleil. On nage encore un peu ?", "Marée basse. On range tranquille ?", "Un dernier saut ?"],
    nuit: ["Je dors d’un seul côté du cerveau. Vraiment.", "La mer est calme. Toi aussi ?", "Il est tard. Laisse-toi flotter.", "Les étoiles se reflètent. Viens voir."],
    weekend: ["Week-end. On fait la planche ?", "Aujourd’hui, on nage sans but.", "Pas de courant, pas de presse."],
    retour: ["Te revoilà à la surface !", "Plouf. Content de te revoir."],
    rien: ["J’ai fait un salto. Tu regardais ?", "J’ai demandé à un poisson. Il ne sait pas non plus.", "Clic clic clic. Pardon, je pensais tout haut."],
  },
};
const PHRASES_REGLES = { repit: 15, ecart: 180, repete: 14, absence: 4 }; // minutes, minutes, jours, jours

// Choisit ce que Zvi dit : le rappel utile, l'accueil, une phrase pour rien, ou null.
// rappel : ce que renvoie rappelZvi. vus : les rappels du jour (zvi-rappels.js).
// mem : { accueil, rien, dernier (jours), t (minutes depuis 1970), dites: { phrase: jour } }, complété sur place.
function phraseZvi({ rappel, forme, date, vus = [], mem, hasard = Math.random }) {
  const minute = Math.floor(date / 6e4), heure = date.getHours(), jour = date.toLocaleDateString('sv');
  // Avant 5 h, c'est encore la soirée de la veille : l'accueil du matin reste à dire au réveil.
  const journee = new Date(date - 5 * 36e5).toLocaleDateString('sv');
  const absence = Q.valide(mem.dernier) ? Q.ecart(mem.dernier, journee) : 0;
  const phrases = Object.hasOwn(PHRASES_ZVI, forme) ? PHRASES_ZVI[forme] : PHRASES_ZVI.original;
  const dites = mem.dites ??= {};
  const recente = p => Q.valide(dites[p]) && Q.ecart(dites[p], jour) < PHRASES_REGLES.repete;
  const dire = (cle, texte) => {
    mem[cle] = mem.dernier = journee;
    mem.t = minute;
    dites[texte] = jour;
    return { cle, pose: 'replied', texte };
  };
  const auSort = liste => liste[Math.floor(hasard() * liste.length)];
  if (rappel && (rappel.cle === 'fini' || rappel.cle.startsWith('agenda:'))) return rappel;
  if (mem.accueil !== journee) {
    const moment = heure < 5 || heure >= 23 ? 'nuit' : heure < 12 ? 'matin' : heure < 18 ? 'midi' : 'soir';
    const liste = absence >= PHRASES_REGLES.absence ? phrases.retour
      : moment !== 'nuit' && [0, 6].includes(date.getDay()) ? [...phrases.weekend, ...phrases[moment]] : phrases[moment];
    const neuves = liste.filter(p => !recente(p));
    // Toutes dites récemment : la plus ancienne revient, plutôt que pas de bonjour.
    return dire('accueil', neuves.length ? auSort(neuves) : [...liste].sort((a, b) => dites[a].localeCompare(dites[b]))[0]);
  }
  mem.dernier = journee;
  const calme = minute - (mem.t ?? 0);
  if (rappel) return calme >= PHRASES_REGLES.repit ? rappel : null;
  const minutes = heure * 60 + date.getMinutes();
  if (mem.rien === journee || calme < PHRASES_REGLES.ecart || vus.some(v => minutes - v.t < PHRASES_REGLES.ecart)) return null;
  const neuves = phrases.rien.filter(p => !recente(p));
  return neuves.length ? dire('rien', auSort(neuves)) : null;
}
if (typeof module !== 'undefined') module.exports = { phraseZvi, PHRASES_ZVI };
