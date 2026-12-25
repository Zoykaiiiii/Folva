// Carte Agenda : la journée dessinée (planche « Agenda · ta journée dessinée » validée par Damien le 24 déc. 2026).
// Le soleil (la lune le soir) avance sur un arc de 7 h à 23 h ; chaque rendez-vous du jour est posé à son heure avec son dessin.
// Les couleurs viennent du thème (variables --ta-* de themes.css) : aucun ciel imposé par-dessus le fond choisi.
// folvaCiel.nom(titre) → nom du dessin, .dessin(nom, x, y, d, options) → SVG, .carte(etat, w, h) → éléments de la carte.
window.folvaCiel = (() => {
  // nom : [couleur, dessin en 24 × 24, dessin en pixels 13 × 13]
  const DESSINS = {
    livre: ['#6AA8FF', '<path d="M12 7C10 5.300 7 4.600 3.500 4.800v12.700c3.500-.2 6.500.4 8.500 2.100 2-1.700 5-2.300 8.500-2.100V4.800C17 4.600 14 5.300 12 7z" fill="var(--k)"/><path d="M12 7.500v11" fill="none" stroke="var(--ta-chip)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '............./............./xxxxx...xxxxx/xxxxxx.xxxxxx/xxxxxx.xxxxxx/xxxxxx.xxxxxx/xxxxxx.xxxxxx/xxxxxx.xxxxxx/xxxxxx.xxxxxx/xxxxxx.xxxxxx/.....x.x...../............./.............'],
    dent: ['#6FD3C3', '<path d="M12 5.500C10.500 4.500 9 4 7.500 4 5 4 3.800 6 4 8.500c.2 2.500 1.200 3.500 1.600 6 .3 2.300.6 5.500 2.200 5.500 1.900 0 1.500-5 4.200-5s2.300 5 4.200 5c1.600 0 1.900-3.200 2.200-5.500.4-2.500 1.400-3.500 1.600-6C20.200 6 19 4 16.500 4 15 4 13.500 4.500 12 5.500z" fill="var(--k)"/><path d="M7 7.500c-.4.5-.5 1.200-.3 2" fill="none" stroke="var(--ta-chip)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '............./..xxx...xxx../.xxxxx.xxxxx./.x.xxxxxxxxx./.x.xxxxxxxxx./.xxxxxxxxxxx./..xxxxxxxxx../..xxxxxxxxx../..xxxx.xxxx../..xxx...xxx../..xxx...xxx../...x.....x.../.............'],
    coupes: ['#F5BE4F', '<g transform="rotate(12 8.800 12) translate(-1.500 1)"><path d="M6.200 3h5.200l-.5 7.500a2.100 2.100 0 0 1-4.200 0z" fill="var(--k)"/><rect x="8.2" y="12" width="1.2" height="6" rx="0.5" fill="var(--k)"/><rect x="6.3" y="17.8" width="5" height="1.5" rx="0.7" fill="var(--k)"/></g><g transform="translate(24 0) scale(-1 1) rotate(12 8.800 12) translate(-1.500 1)"><path d="M6.200 3h5.200l-.5 7.500a2.100 2.100 0 0 1-4.200 0z" fill="var(--k)"/><rect x="8.2" y="12" width="1.2" height="6" rx="0.5" fill="var(--k)"/><rect x="6.3" y="17.8" width="5" height="1.5" rx="0.7" fill="var(--k)"/></g>',
      '......x....../...x.....x.../......x....../..xxx...xxx../..x.x...x.x../..xxx...xxx../..xxx...xxx../..xxx...xxx../...x.....x.../...x.....x.../...x.....x.../..xxx...xxx../.............'],
    haltere: ['#FF8A66', '<rect x="2.3" y="9" width="2.6" height="6" rx="1" fill="var(--k)"/><rect x="5.5" y="6" width="3.2" height="12" rx="1.2" fill="var(--k)"/><rect x="8.5" y="10.8" width="7" height="2.4" rx="0" fill="var(--k)"/><rect x="15.3" y="6" width="3.2" height="12" rx="1.2" fill="var(--k)"/><rect x="19.1" y="9" width="2.6" height="6" rx="1" fill="var(--k)"/>',
      '............./............./..xx.....xx../..xx.....xx../x.xx.....xx.x/x.xx.....xx.x/x.xxxxxxxxx.x/x.xx.....xx.x/x.xx.....xx.x/..xx.....xx../..xx.....xx../............./.............'],
    couverts: ['#F59A62', '<path d="M7.500 3.500v17M4.800 3.500v4a2.700 2.700 0 0 0 5.400 0v-4" fill="none" stroke="var(--k)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.500 3c-2.600 1.500-3.500 5.500-3.200 10h2.200v7a1 1 0 0 0 2 0V3.500c0-.4-.5-.7-1-.5z" fill="var(--k)"/>',
      '............./.x.x.x...xx../.x.x.x..xxx../.x.x.x..xxx../.x.x.x..xxx../.xxxxx..xxx../..xxx...xxx../...x.....xx../...x......x../...x......x../...x......x../...x......x../.............'],
    tasse: ['#D39A6A', '<path d="M4 8.500h13V14a5.500 5.500 0 0 1-5.500 5.500h-2A5.500 5.500 0 0 1 4 14z" fill="var(--k)"/><path d="M17 10.500h1.300a2.300 2.300 0 0 1 0 4.600H17" fill="none" stroke="var(--k)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.300 3.500v2M12.500 3.500v2" fill="none" stroke="var(--k)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
      '...x..x....../....x..x...../...x..x....../............./.xxxxxxxxx.../.xxxxxxxxxxx./.xxxxxxxxx..x/.xxxxxxxxx..x/.xxxxxxxxxxx./..xxxxxxx..../..xxxxxxx..../............./.xxxxxxxxx...'],
    avion: ['#7DBBFF', '<path d="M20.800 3.200c-1.200-1.200-3-.8-4.200.4L13.500 6.700 5 4.500 3.300 6.200l6.700 4-3.300 3.300-2.600-.4L2.800 14.400l3.900 2.500 2.500 3.900 1.300-1.300-.4-2.600 3.300-3.300 4 6.700 1.700-1.700-2.200-8.500 3.100-3.100c1.300-1.200 1.900-2.700.8-3.800z" fill="var(--k)"/>',
      '......x....../.....xxx...../.....xxx...../.....xxx...../....xxxxx..../..xxxxxxxxx../xxxxxxxxxxxxx/xxx..xxx..xxx/.....xxx...../.....xxx...../....xxxxx..../...xxx.xxx.../.............'],
    bulles: ['#63C795', '<path d="M5 4h9.500A2.500 2.500 0 0 1 17 6.500v4a2.500 2.500 0 0 1-2.500 2.500H9l-3.500 3V13H5a2.500 2.500 0 0 1-2.500-2.500v-4A2.500 2.500 0 0 1 5 4z" fill="var(--k)"/><path d="M18.800 8.500h.2A2.500 2.500 0 0 1 21.500 11v4a2.500 2.500 0 0 1-2.500 2.500h-.3v3l-3.500-3H12a2.500 2.500 0 0 1-2.200-1.300l.7-1.200h4.300a4 4 0 0 0 4-4z" fill="var(--k)"/>',
      '............./xxxxxxxxx..../xxxxxxxxx..../xxxxxxxxx.xxx/xxxxxxxxx.xxx/xxxxxxxxx.xxx/.xx.......xxx/.x..xxxxxxxxx/....xxxxxxxxx/..........xx./...........x./............./.............'],
    telephone: ['#5CCB8F', '<path d="M7 10.500c1.400 2.800 3.700 5 6.500 6.500l2.100-2.100c.3-.3.7-.4 1-.2 1.100.4 2.300.6 3.500.6.6 0 1 .4 1 1v3.400c0 .6-.4 1-1 1C11 20.700 3.300 13 3.300 4c0-.6.4-1 1-1h3.400c.6 0 1 .4 1 1 0 1.200.2 2.400.6 3.500.1.4 0 .7-.2 1z" fill="var(--k)"/>',
      '............./.xxx........./.xxxx......../.xxxx......../.xxx........./.xxx........./..xxx......../..xxxx....x../...xxxx..xxx./....xxxxxxxx./.....xxxxxx../.......xxx.../.............'],
    gateau: ['#F58BB0', '<path d="M5.500 11h13a2 2 0 0 1 2 2v6.500h-17V13a2 2 0 0 1 2-2z" fill="var(--k)"/><rect x="11.1" y="6.5" width="1.8" height="5" rx="0.5" fill="var(--k)"/><path d="M12 2.300c1.200 1.300 1.600 2 1.600 2.700a1.600 1.600 0 0 1-3.200 0c0-.7.4-1.400 1.600-2.700z" fill="var(--k)"/><path d="M3.800 15.300c1.400 1.400 2.700 1.400 4.100 0s2.700-1.400 4.100 0 2.700 1.400 4.100 0 2.700-1.400 4.100 0" fill="none" stroke="var(--ta-chip)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '......x....../......x....../............./......x....../......x....../..xxxxxxxxx../..xxxxxxxxx../..x.x.x.x.x../............./.xxxxxxxxxxx./.xxxxxxxxxxx./.xxxxxxxxxxx./.............'],
    ciseaux: ['#E9B04A', '<path d="M8.300 15.500 17.500 4M15.700 15.500 6.500 4" fill="none" stroke="var(--k)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.800" cy="17.800" r="2.500" fill="none" stroke="var(--k)" stroke-width="2"/><circle cx="17.200" cy="17.800" r="2.500" fill="none" stroke="var(--k)" stroke-width="2"/>',
      '............./..x.......x../..xx.....xx../...xx...xx.../....xx.xx..../.....xxx...../......x....../....xx.xx..../.xxx.....xxx./x..x.....x..x/x..x.....x..x/.xx.......xx./.............'],
    mallette: ['#C79E72', '<path d="M5 7.500h14A2.500 2.500 0 0 1 21.500 10v7.500A2.500 2.500 0 0 1 19 20H5a2.500 2.500 0 0 1-2.500-2.500V10A2.500 2.500 0 0 1 5 7.500z" fill="var(--k)"/><path d="M9 7V5.500A1.500 1.500 0 0 1 10.500 4h3A1.500 1.500 0 0 1 15 5.500V7" fill="none" stroke="var(--k)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 12.800h7M14 12.800h7M10.800 11.800h2.400v2.200h-2.400z" fill="none" stroke="var(--ta-chip)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '............./....xxxxx..../....x...x..../.xxxxxxxxxxx./.xxxxxxxxxxx./.xxxxxxxxxxx./.xxxxxxxxxxx./............./.xxxxx.xxxxx./.xxxxx.xxxxx./.xxxxxxxxxxx./.xxxxxxxxxxx./.............'],
    cartable: ['#FF7E6B', '<path d="M7 7.500h10a3 3 0 0 1 3 3V19a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19v-8.500a3 3 0 0 1 3-3z" fill="var(--k)"/><path d="M9 7V5.800A2.300 2.300 0 0 1 11.300 3.500h1.400A2.300 2.300 0 0 1 15 5.800V7" fill="none" stroke="var(--k)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.500 20v-5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v5M9 10.800h6" fill="none" stroke="var(--ta-chip)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '....xxxxx..../....x...x..../..xxxxxxxxx../.xxxxxxxxxxx./.xxx.....xxx./.xxxxxxxxxxx./.xxxxxxxxxxx./.xx.......xx./.xx.xxxxx.xx./.xx.xxxxx.xx./.xx.xxxxx.xx./.xx.xxxxx.xx./.............'],
    coeur: ['#F26D7D', '<path d="M12 20.300C6 16.200 3 13 3 9.200A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 9 2.200c0 3.800-3 7-9 11.100z" fill="var(--k)"/><path d="M5.500 11.800h3l1.500-2.500 2.200 4.700 1.400-2.200h4.900" fill="none" stroke="var(--ta-chip)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '............./..xxx...xxx../.xxxxx.xxxxx./.xxxxxxxxxxx./.xxxxx.xxxxx./.xxxx...xxxx./.xxxxx.xxxxx./..xxxxxxxxx../...xxxxxxx.../....xxxxx..../.....xxx...../......x....../.............'],
    repere: ['#A9B0BC', '<path d="M12 2.800a6.800 6.800 0 0 1 6.800 6.800c0 4.700-4.300 8.700-6.800 11.600-2.500-2.900-6.800-6.900-6.800-11.600A6.800 6.800 0 0 1 12 2.800z" fill="var(--k)"/><circle cx="12" cy="9.600" r="2.500" fill="var(--ta-chip)"/>',
      '............./....xxxxx..../...xxxxxxx.../..xxx...xxx../..xxx...xxx../..xxx...xxx../..xxxxxxxxx../...xxxxxxx.../....xxxxx..../.....xxx...../.....xxx...../......x....../.............'],
  };
  // Le dessin est choisi avec les mots du titre, sans IA. Le premier groupe trouvé gagne ; rien de reconnu : le repère neutre.
  const MOTS = [
    ['dent', 'dent|dents|dentiste|orthodon\\w*|detartrage|dentist'],
    ['gateau', 'anniv\\w*|birthday|bday'],
    ['coupes', 'fete|fetes|reveillon|noel|nouvel an|soiree|apero\\w*|mariage|bar|boite|party|wedding|christmas|concert|festival'],
    ['coeur', 'medecin|docteur|dr|hopital|clinique|kine\\w*|osteo\\w*|psy\\w*|vaccin\\w*|ordonnance|irm|radio|prise de sang|ophtalmo\\w*|dermato\\w*|gyneco\\w*|pediatre|doctor|hospital|therap\\w*'],
    ['ciseaux', 'coiffeu\\w*|coiffure|coupe|barbier|barber|haircut|ongles|manucure'],
    ['haltere', 'sport|yoga|pilates|gym|muscu\\w*|salle|fitness|crossfit|course a pied|running|footing|jogging|foot|football|futsal|basket|tennis|padel|natation|piscine|boxe|judo|danse|escalade|velo|match|entrainement|training|workout|swim\\w*'],
    ['telephone', 'appel|appels|appeler|rappeler|telephon\\w*|coup de fil|call|phone'],
    ['bulles', 'reunion|reunions|visio|zoom|teams|point|brief\\w*|entretien|meeting|standup|interview'],
    ['cartable', 'ecole|creche|garderie|nounou|maternelle|enfants?|parents|sortie scolaire|pickup'],
    ['livre', 'cours|revision\\w*|reviser|examens?|exams?|partiels?|controle|ds|td|tp|cm|bts|bac|oral|concours|soutenance|expose|devoirs?|memoire|fac|lycee|bibliotheque|bu|droit|maths?|mathematiques|physique|chimie|svt|biologie|histoire|geo\\w*|philo\\w*|economie|eco|compta\\w*|anglais|espagnol|allemand|francais|informatique|class|lecture|study|homework|library'],
    ['avion', 'train|tgv|avion|vol|gare|aeroport|voyage|vacances|week-?end|depart|hotel|airbnb|flight|trip|travel|airport|holiday'],
    ['tasse', 'cafe|coffee|gouter|tea'],
    ['couverts', 'dejeuner|dej|diner|brunch|resto|restaurant|repas|pizz\\w*|sushi|burger|petit-?dej\\w*|lunch|dinner|breakfast'],
    ['mallette', 'travail|boulot|taf|bureau|client\\w*|devis|stage|shift|service|projet|livraison|banque|notaire|work|office|deadline'],
  ].map(([nom, mots]) => [nom, new RegExp(`(?:^|[^a-z0-9])(?:${mots})(?![a-z0-9])`)]);
  const nom = titre => { const t = String(titre ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return MOTS.find(([, re]) => re.test(t))?.[0] ?? 'repere'; };

  const pixel = () => document.documentElement.dataset.modele === 'pixel';
  const DEBUT = 7, FIN = 23, NUIT = 20;
  const nuit = h => h >= NUIT || h < 6;
  const n1 = v => v.toFixed(1);

  // Un dessin dans son rond (un carré en Pixel), centré en x, y ; d = diamètre.
  function dessin(k, x, y, d, { passe, suivant, nu } = {}) {
    const [couleur, trace, cases] = DESSINS[k], voile = passe ? ' opacity=".45"' : '';
    if (pixel()) {
      const u = Math.max(1, Math.floor((d - (nu ? 0 : 3)) / 13 * 2) / 2), X = Math.round(x - u * 6.5), Y = Math.round(y - u * 6.5);
      const chemin = cases.split('/').flatMap((l, b) => [...l].flatMap((c, a) => c === 'x' ? [`M${X + a * u} ${Y + b * u}h${u}v${u}h${-u}z`] : [])).join('');
      return `<g class="ta-d" style="--c:${couleur}">${nu ? '' : `<rect x="${Math.round(x - d / 2)}" y="${Math.round(y - d / 2)}" width="${d}" height="${d}" fill="var(--ta-chip)" stroke="${suivant ? 'var(--ta)' : '#1a1a1a'}" stroke-width="${suivant ? 2 : 1}"/>`}<path shape-rendering="crispEdges" fill="var(--k)"${voile} d="${chemin}"/></g>`;
    }
    const g = nu ? d : d * .66;
    return `<g class="ta-d" style="--c:${couleur}">${nu ? '' : `<circle cx="${n1(x)}" cy="${n1(y)}" r="${d / 2}" fill="var(--ta-chip)"${suivant ? ' class="ta-suivant" stroke-width="2"' : ''}/>`}<g${voile} transform="translate(${n1(x - g / 2)} ${n1(y - g / 2)}) scale(${(g / 24).toFixed(4)})">${trace}</g></g>`;
  }

  const LUNE = ['.xxx..', 'xxx...', 'xx....', 'xx....', 'xxx..x', '.xxxx.'], SOLEIL = ['.xxxx.', 'xxxxxx', 'xxxxxx', 'xxxxxx', 'xxxxxx', '.xxxx.'];
  function astre(x, y, h, r) {
    const n = nuit(h), c = n ? 'var(--ta-lune)' : 'var(--ta-soleil)';
    if (pixel()) {
      const u = Math.max(3, Math.round(r / 3)), X = Math.round(x) - 3 * u, Y = Math.round(y) - 3 * u;
      return `<path shape-rendering="crispEdges" fill="${c}" d="${(n ? LUNE : SOLEIL).flatMap((l, j) => [...l].flatMap((v, i) => v === 'x' ? [`M${X + i * u} ${Y + j * u}h${u}v${u}h${-u}z`] : [])).join('')}"/>`;
    }
    // Pas d'animation en boucle ici : sur une carte en verre, la page se redessinait sans arrêt (tests deux fois plus lents).
    const halo = [[2.6, .1], [1.9, .14], [1.4, .2]].map(([k, o]) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * k)}" fill="${c}" opacity="${o}"/>`).join('');
    return `${halo}${n ? `<path d="M${n1(x + r * .35)} ${n1(y - r)}a${r} ${r} 0 1 0 ${n1(r * .65)} ${n1(r * 1.35)}a${n1(r * .85)} ${n1(r * .85)} 0 0 1 ${n1(-r * .65)} ${n1(-r * 1.35)}z" fill="${c}"/>` : `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${c}"/>`}`;
  }

  // Une piste : point(u) pour u de 0 à 1. Pointillés jusqu'au bout, trait plein jusqu'à maintenant.
  function piste(point, part, h) {
    const plein = nuit(h) ? 'var(--ta-lune)' : 'var(--ta-soleil)', N = 160;
    if (pixel()) {
      const vus = new Set(), fait = [], reste = [];
      for (let i = 0; i <= 400; i++) {
        const [x, y] = point(i / 400).map(v => Math.round(v / 6) * 6);
        if (vus.has(`${x},${y}`)) continue;
        vus.add(`${x},${y}`);
        (i / 400 <= part && part > 0 ? fait : reste).push(`M${x - 2} ${y - 2}h4v4h-4z`);
      }
      return `<path shape-rendering="crispEdges" fill="var(--ta-arc)" d="${reste.join('')}"/><path shape-rendering="crispEdges" fill="${plein}" d="${fait.join('')}"/>`;
    }
    const trait = fin => { const n = Math.max(1, Math.round(N * fin)); return Array.from({ length: n + 1 }, (_, i) => point(fin * i / n).map(n1).join(' ')).join('L'); };
    return `<path d="M${trait(1)}" fill="none" stroke="var(--ta-arc)" stroke-width="2.5" stroke-linecap="round" stroke-dasharray=".1 7"/>${part > 0 ? `<path d="M${trait(part)}" fill="none" stroke="${plein}" stroke-width="3" stroke-linecap="round"/>` : ''}`;
  }
  const part = h => Math.min(1, Math.max(0, (h - DEBUT) / (FIN - DEBUT)));

  // Trop de rendez-vous : le prochain et les plus proches. Trop serrés : écartés juste assez pour rester lisibles.
  function poser(auj, h, suivant, max, ecart) {
    const garde = [...auj].sort((a, b) => (b === suivant) - (a === suivant) || a.passe - b.passe || Math.abs(a.t - h) - Math.abs(b.t - h)).slice(0, max).sort((a, b) => a.t - b.t);
    const u = garde.map(e => part(e.t));
    for (let i = 1; i < u.length; i++) u[i] = Math.max(u[i], u[i - 1] + ecart);
    for (let i = u.length - 1, haut = 1; i >= 0; i--) { u[i] = Math.min(u[i], haut); haut = u[i] - ecart; }
    return garde.map((e, i) => ({ e, u: Math.max(0, u[i]) }));
  }

  const heure = t => `${Math.floor(t)}${globalThis.folvaLocale?.startsWith('en') ? ':' : ' h '}${String(Math.round(t % 1 * 60)).padStart(2, '0')}`;
  const dans = (h, t) => { const m = Math.max(1, Math.round((t - h) * 60)); return m < 60 ? `dans ${m} min` : `dans ${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };
  // Ce que dit la carte : le prochain du jour, sinon une journée entière, sinon la suite.
  function dire({ h, auj, journee, suite }) {
    const e = auj.find(x => !x.passe && x.t > h) , c = auj.find(x => !x.passe && x.t <= h);
    // Un rendez-vous en cours passe devant, sauf si le suivant commence dans moins d'une demi-heure.
    if (c && !(e && e.t - h < .5)) return { e: c, titre: c.titre, sous: c.fin < 24 ? `En cours · fin ${heure(c.fin)}` : 'En cours', bref: 'En cours' };
    if (e) return { e, titre: e.titre, sous: `${dans(h, e.t)} · ${heure(e.t)}`, bref: dans(h, e.t) };
    if (journee) return { titre: journee, sous: 'Toute la journée', bref: 'Toute la journée', nom: nom(journee) };
    const calme = auj.length || h >= 18 ? 'Bonne soirée' : 'Journée libre';
    return { titre: calme, sous: suite ? `${suite.quand} · ${suite.titre}` : 'Rien de prévu', suite };
  }

  const bloc = (cls, texte, style) => Object.assign(document.createElement('div'), { className: cls, textContent: texte ?? '', ...(style && { style }) });
  const toile = (w, h, contenu) => {
    const s = document.createElement('div');
    s.className = 'ta-toile';
    s.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${contenu}</svg>`;
    return s;
  };
  const LETTRES = globalThis.folvaLocale?.startsWith('en') ? 'MTWTFSS' : 'LMMJVSD';

  // Petite : le prochain rendez-vous en grand, la journée qui tourne autour.
  function petite(s, w, h) {
    const d = dire(s), r = Math.min(w, h) * .274, cx = w / 2, cy = h / 2 - h * .083, p = part(s.h);
    const cercle = u => { const a = Math.PI * (.75 + 1.5 * u); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }, [x, y] = cercle(p);
    const k = d.e ? nom(d.e.titre) : d.nom ?? (d.suite && nom(d.suite.titre));
    return { lumiere: [x / w, y / h], noeuds: [
      toile(w, h, piste(cercle, p, s.h) + (k ? dessin(k, cx, cy, Math.round(r * 1.35)) : astre(cx, cy, s.h, r * .3)) + (k ? astre(x, y, s.h, 6.5) : '')),
      bloc('ta-gros', d.suite ? d.suite.titre : d.titre, `left:8px;right:8px;top:${Math.round(cy + r + 2)}px`),
      bloc('ta-fin', d.suite ? d.suite.quand : d.bref ?? d.sous, `left:8px;right:8px;top:${Math.round(cy + r + 22)}px`),
    ] };
  }

  // Moyenne : l'arc du jour et la semaine en points. Haute (téléphone) : plus grand, et la semaine montre ses dessins.
  function arche(s, w, h) {
    const haute = h >= 250, d = dire(s), cx = w / 2, base = h - (haute ? 124 : 38), rx = w / 2 - (haute ? 39 : 41), ry = base - (haute ? 54 : 29), p = part(s.h);
    const arc = u => [cx - rx * Math.cos(Math.PI * u), base - ry * Math.sin(Math.PI * u)], [x, y] = arc(p);
    const max = haute ? 5 : 4, poses = poser(s.auj, s.h, d.e, max, haute ? .125 : .095), plus = s.auj.length - poses.length;
    const icones = poses.map(({ e, u }) => dessin(nom(e.titre), ...arc(u), (e === d.e ? 34 : 28) + (haute ? 9 : 0), { passe: e.passe, suivant: e === d.e })).join('');
    const pas = haute ? Math.min(46, (w - 40) / 7) : 22, xj = i => cx + (i - 3) * pas, ys = h - (haute ? 56 : 24);
    const semaine = s.jours.map((j, i) => {
      const n = j.rdv.length, r = n ? Math.min(4.5, 2 + n * .8) : haute ? 2.5 : 1.3, c = j.auj ? 'var(--ta)' : n ? 'currentColor' : 'var(--ta-arc)';
      if (haute && n) return dessin(nom((j.rdv.find(e => !e.passe) ?? j.rdv[0]).titre), xj(i), ys, 32, { passe: j.rdv.every(e => e.passe) });
      return pixel() ? `<rect x="${Math.round(xj(i) - r)}" y="${Math.round(ys - r)}" width="${Math.round(r * 2)}" height="${Math.round(r * 2)}" fill="${c}"/>` : `<circle cx="${n1(xj(i))}" cy="${ys}" r="${n1(r)}" fill="${c}"/>`;
    }).join('');
    const marge = Math.round(w / 2 - rx + (haute ? 40 : 38)), milieu = base - (haute ? 64 : 47);
    return { lumiere: [x / w, y / h], noeuds: [
      toile(w, h, piste(arc, p, s.h) + astre(x, y, s.h, haute ? 11 : 8) + icones + semaine),
      bloc('ta-nom', 'Agenda'), ...(plus > 0 ? [bloc('ta-encore', `+${plus}`)] : []),
      bloc(`ta-gros${d.titre.length > 15 ? ' ta-long' : ''}`, d.titre, `left:${marge}px;right:${marge}px;top:${milieu}px`),
      bloc('ta-fin', d.sous, `left:${marge}px;right:${marge}px;top:${milieu + (haute ? 36 : 26)}px`),
      ...s.jours.map((j, i) => bloc(`ta-jour${j.auj ? ' ta-ce-jour' : ''}`, haute ? `${LETTRES[i]} ${Number(j.jour.slice(8))}` : LETTRES[i], `left:${n1(xj(i) - pas / 2)}px;width:${n1(pas)}px;bottom:${haute ? 18 : 6}px`)),
    ] };
  }

  function carte(s, w, h) {
    const petit = w < 250, { lumiere, noeuds } = (petit ? petite : arche)(s, w, h);
    const n = bloc(`t-agenda ta-ciel${petit ? ' ta-petite' : h >= 250 ? ' ta-haute' : ''}`);
    n.style.setProperty('--lx', `${n1(lumiere[0] * 100)}%`);
    n.style.setProperty('--ly', `${n1(lumiere[1] * 100)}%`);
    n.append(...noeuds);
    return n;
  }
  return { nom, dessin, carte };
})();
