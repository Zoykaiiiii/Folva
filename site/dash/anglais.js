// Le tableau en vrai anglais. Le code reste écrit en français : chaque texte est remplacé juste avant d'apparaître,
// avec les listes de dash/anglais-textes.js (chargées seulement en anglais). Un nouveau texte s'ajoute aussi à ces listes ;
// tests/tableau-anglais.check.cjs repère les oublis.
// - Ce que la personne écrit n'est jamais traduit : poser translate = false sur l'élément, ou l'ajouter à EXCLUS.
// - Le code qui relit la page (textContent, ariaLabel) reçoit toujours le français d'origine.
// - folvaLocale : pour les dates et les nombres. folvaT(texte) : pour un texte gardé en base ou cherché.
(() => {
  let choix = null;
  try { choix = localStorage.getItem('renzvi:language'); } catch {}
  // Anglais par défaut, français si la personne l'a choisi (Damien, 26 déc. 2026), comme la landing et la connexion.
  // Une autre langue choisie part de l'anglais, puis dash/language.js la traduit avec le navigateur.
  const langue = choix === 'fr' ? 'fr' : 'en';
  window.folvaLocale = langue === 'fr' ? 'fr-FR' : 'en-US-u-hc-h23';
  // La langue parlée au micro : celle de la page telle qu'on la lit, même traduite par le navigateur (Damien, 29 déc. 2026).
  window.folvaVoix = () => { const l = document.documentElement.lang.split('-')[0]; return { fr: 'fr-FR', en: 'en-US' }[l] ?? l; };
  window.folvaT = texte => texte;
  if (langue === 'fr') return;
  document.documentElement.lang = 'en';

  const ATTRIBUTS = ['aria-label', 'aria-description', 'aria-valuetext', 'placeholder', 'title', 'alt', 'label'];
  const EXCLUS = 'script,style,noscript,template,[translate=no]';
  const SAISIE = 'textarea,[contenteditable]:not([contenteditable=false])'; // leurs étiquettes, pas leur contenu
  const etats = new WeakMap(); // nœud → { clé d'attribut ou '' → [français, anglais] }
  const net = texte => texte.replace(/\s+/g, ' ').replace(/’/g, "'").trim();
  const cache = new Map();
  let exacts, bas, modeles, noms, contextes;

  const JOURS = { lun: 'Mon', mar: 'Tue', mer: 'Wed', jeu: 'Thu', ven: 'Fri', sam: 'Sat', dim: 'Sun' };
  const LONGS = { lundi: 'Monday', mardi: 'Tuesday', mercredi: 'Wednesday', jeudi: 'Thursday', vendredi: 'Friday', samedi: 'Saturday', dimanche: 'Sunday' };
  const MOIS = { janvier: 'January', février: 'February', mars: 'March', avril: 'April', mai: 'May', juin: 'June', juillet: 'July', août: 'August', septembre: 'September', octobre: 'October', novembre: 'November', décembre: 'December' };
  const COURTS = { 'janv.': 'Jan', 'févr.': 'Feb', 'avr.': 'Apr', 'juil.': 'Jul', 'sept.': 'Sep', 'oct.': 'Oct', 'nov.': 'Nov', 'déc.': 'Dec' };
  const M = [...Object.keys(MOIS), ...Object.keys(COURTS)].map(m => m.replace('.', '\\.')).join('|');
  const enMois = m => MOIS[m.toLowerCase()] ?? COURTS[m.toLowerCase()];
  // Les dates écrites par les morceaux React (calendrier, mail). Le reste passe par folvaLocale.
  const DATE = new RegExp(`^(?:(${Object.keys(LONGS).join('|')}),? )?(\\d{1,2})(?:er)? (${M})(?: (\\d{4}))?(?: à (\\d\\d:\\d\\d))?$`, 'i');
  const MOIS_SEUL = new RegExp(`^(${M})(?: (\\d{4}))?$`, 'i');
  function date(t) {
    let m = DATE.exec(t);
    if (m) return `${m[1] ? `${LONGS[m[1].toLowerCase()]}, ` : ''}${enMois(m[3])} ${m[2]}${m[4] ? `, ${m[4]}` : ''}${m[5] ? ` at ${m[5]}` : ''}`;
    if ((m = MOIS_SEUL.exec(t))) return `${enMois(m[1])}${m[2] ? ` ${m[2]}` : ''}`;
    if ((m = /^(lun|mar|mer|jeu|ven|sam|dim)\.$/.exec(t))) return JOURS[m[1]];
    return LONGS[t.toLowerCase()] ?? null;
  }

  // L'anglais prend la casse du français affiché : « TÂCHES » → « TASKS ».
  const casse = (en, t) => t.length > 1 && t === t.toUpperCase() && t !== t.toLowerCase() ? en.toUpperCase()
    : t[0] !== t[0].toLowerCase() ? en[0].toUpperCase() + en.slice(1) : t[0] !== t[0].toUpperCase() ? en[0].toLowerCase() + en.slice(1) : en;
  // Ce que la personne a écrit (tâches, cours, cartes, noms de modes…) ne se traduit jamais, même si ses mots sont ceux du site.
  // Tout ce qui vient de sa base ou y part est noté ici, avant d'être dessiné.
  const perso = new Set(), persoMaj = new Set(); // le thème Pixel écrit en majuscules
  const CODES = new Set(['id', 'widget', 'user_id', 'type', 'kind', 'provider', 'cle', 'categorie', 'rayon', 'cat', 'status', 'statut', 'plan']);
  window.folvaPerso = v => {
    if (typeof v === 'string') { if (v.length > 1 && v.length < 6000) for (const l of [v, ...v.split('\n')]) if (/\p{L}/u.test(l)) { perso.add(net(l)); persoMaj.add(net(l).toUpperCase()); } }
    // L'écran ne contient que des réglages (« heure », « pixel »…), sauf les noms donnés aux modes.
    else if (v?.widget === 'ecran') folvaPerso((v.data?.pages ?? []).map(p => p?.name));
    else if (v && typeof v === 'object') for (const [cle, x] of Object.entries(v)) if (!CODES.has(cle)) folvaPerso(x);
  };
  const appel = window.fetch;
  window.fetch = async function (...a) {
    const adresse = String(a[0]?.url ?? a[0]);
    if (adresse.includes('/rest/v1/') && typeof a[1]?.body === 'string') try { folvaPerso(JSON.parse(a[1].body)); } catch {}
    const rep = await appel.apply(this, a);
    // Les réponses de l'IA aussi : elle écrit déjà dans la langue de la personne ou du cours.
    if (/\/rest\/v1\/(?!plans)|\/functions\/v1\/ia/.test(adresse) && /json/.test(rep.headers.get('content-type') ?? '')) try { const d = await rep.clone().json(); folvaPerso(typeof d?.texte === 'string' ? d.texte : d); } catch {}
    return rep;
  };
  let etiquette = false; // une étiquette d'accessibilité est faite de morceaux ; une phrase ne se coupe pas aux virgules
  function chercher(t, fond = 0) {
    if (perso.has(t) || (t === t.toUpperCase() && persoMaj.has(t))) return null;
    if (t.endsWith(',')) { const en = chercher(t.slice(0, -1), fond); return en && `${en},`; }
    if (Object.hasOwn(exacts, t)) return exacts[t];
    const min = bas.get(t.toLowerCase());
    if (min !== undefined) return casse(min, t);
    const d = date(t);
    if (d !== null) return d;
    const n = /^([\d][\d\s.,]*?)(\s?)(\p{L}.*)$/u.exec(t), nom = n && noms.get(n[3].toLowerCase());
    if (nom) return `${n[1].trim().replace(/\s(?=\d{3})/g, ',')}${n[2] && ' '}${casse(nom[/^1$/.test(n[1].trim()) ? 0 : 1], n[3])}`;
    const seul = noms.get(t.toLowerCase());
    if (seul) return casse(seul[seul[2]], t);
    if (fond > 3) return null;
    for (const [regle, en] of modeles) {
      const m = regle.exec(t);
      if (!m) continue;
      const rang = [...en.fr.matchAll(/\{(\d+)\}/g)].map(x => x[1]);
      const valeur = i => m[rang.indexOf(i) + 1] ?? '';
      return en.en.replace(/\{(\d+)(s?)\}/g, (_, i, s) => s ? (/^1(?!\d)/.test(valeur(i)) ? '' : 's') : partie(valeur(i), fond + 1));
    }
    // Morceaux collés par le code : « Musique, mer. 30 déc., Toute la journée ».
    for (const [coupe, joint] of [[' · ', ' · '], [' : ', ': '], [' – ', ' – '], ...(etiquette || fond ? [['. ', '. '], [', ', ', ']] : [])]) if (t.includes(coupe)) {
      const bouts = t.split(coupe), en = bouts.map(b => partie(b, fond + 1));
      if (en.some((b, i) => b !== bouts[i])) return en.join(joint);
    }
    return null;
  }
  // « 1 000 € » → « €1,000 » ; « 17 h 30 » reste une durée, les heures passent par folvaLocale.
  const milliers = n => n.replace(/[\u00a0\u202f](?=\d{3})/g, ',');
  const nombres = t => t.replace(/(\d{1,3}(?:[\u00a0\u202f ]\d{3})*|\d+)(?:,(\d{1,2}))?\s?€/g, (_, n, c) => `€${n.replace(/\s/g, ',')}${c ? `.${c}` : ''}`)
    .replace(/\d{1,3}(?:[\u00a0\u202f]\d{3})+(?!\d)/g, milliers).replace(/(\d)[\u00a0\u202f]%/g, '$1%');
  const partie = (texte, fond = 0) => {
    const t = net(texte), en = t && chercher(t, fond), t0 = texte.trim(); // « 12 j » ne se coupe pas en fin de ligne, « 12 d » non plus
    return en ? texte.replace(/^(\s*)[^]*?(\s*)$/, (_, a, b) => a + (fond ? en : nombres(/[\u00a0\u202f]/.test(t0) ? en.replace(/(\d) (?=\S)/g, '$1\u00a0') : en)) + b) : fond || perso.has(t) ? texte : nombres(texte);
  };
  function traduire(texte, attribut = false) {
    if (!/[\p{L}€\u00a0\u202f]/u.test(texte)) return texte;
    etiquette = attribut;
    const cle = `${attribut ? '@' : ''}${texte}`;
    let en = cache.get(cle);
    if (en === undefined || perso.has(net(texte))) {
      if (cache.size > 4000) cache.clear();
      cache.set(cle, en = partie(texte));
    }
    return en;
  }

  function poser(noeud, cle) {
    const fr = cle ? noeud.getAttributeNode(cle).value : noeud.data;
    const etat = etats.get(noeud)?.[cle];
    if (etat && etat[1] === fr) return;
    const el = cle ? noeud : noeud.parentElement;
    const ici = contextes.find(([ou, textes]) => Object.hasOwn(textes, fr.trim()) && el?.closest(ou));
    // Le titre d'une carte vient du site, même quand une tâche porte le même nom.
    const en = ici ? ici[1][fr.trim()] : perso.has(net(fr)) && exacts[net(fr)] && el?.closest('.widget > .head, .cat-item, #catalog') ? exacts[net(fr)] : traduire(fr, !!cle);
    if (en === fr) return;
    if (!etats.has(noeud)) etats.set(noeud, {});
    etats.get(noeud)[cle] = [fr, en];
    // Une option sans value vaut son texte : sa valeur reste celle d'origine.
    if (!cle && el?.localName === 'option' && !el.hasAttribute('value')) el.setAttribute('value', fr);
    if (cle) noeud.setAttribute(cle, en);
    else noeud.data = en;
  }
  function parcourir(noeud) {
    if (noeud.nodeType === Node.TEXT_NODE) return poser(noeud, '');
    if (noeud.nodeType !== Node.ELEMENT_NODE || noeud.matches(EXCLUS)) return;
    for (const a of ATTRIBUTS) if (noeud.hasAttribute(a)) poser(noeud, a);
    if (!noeud.matches(SAISIE)) for (let n = noeud.firstChild; n; n = n.nextSibling) parcourir(n);
  }
  // translate=yes, dans un parent exclu, se traduit quand même : les vraies cartes montrées dans le funnel.
  const exclu = (el, liste) => { const e = el?.closest(`${liste},[translate=yes]`); return !!e && !e.matches('[translate=yes]'); };
  const dehors = noeud => (noeud.nodeType === Node.ELEMENT_NODE && exclu(noeud, EXCLUS)) || exclu(noeud.parentElement, `${EXCLUS},${SAISIE}`);

  // Relire la page : le français d'origine tant que le texte affiché est notre anglais.
  const natif = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  const lire = n => { const e = etats.get(n)?.['']; return e && n.data === e[1] ? e[0] : n.data; };
  Object.defineProperty(Node.prototype, 'textContent', { ...natif, get() {
    if (this.nodeType === Node.TEXT_NODE) return lire(this);
    if (!this.firstChild) return natif.get.call(this);
    if (this.firstChild === this.lastChild && this.firstChild.nodeType === Node.TEXT_NODE) return lire(this.firstChild);
    if (this.nodeType === Node.DOCUMENT_NODE) return null;
    let texte = '';
    const w = document.createTreeWalker(this, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) texte += lire(w.currentNode);
    return texte;
  } });
  const label = Object.getOwnPropertyDescriptor(Element.prototype, 'ariaLabel');
  if (label) Object.defineProperty(Element.prototype, 'ariaLabel', { ...label, get() {
    const v = label.get.call(this), e = etats.get(this)?.['aria-label'];
    return e && v === e[1] ? e[0] : v;
  } });

  window.folvaAnglais = textes => {
    exacts = Object.fromEntries(Object.entries(textes.exacts).map(([fr, en]) => [net(fr), en]));
    bas = new Map(Object.entries(exacts).map(([fr, en]) => [fr.toLowerCase(), en]).reverse());
    contextes = Object.entries(textes.contextes);
    noms = new Map(Object.entries(textes.noms).flatMap(([fr, [un, des = `${un}s`]]) => {
      const pluriel = fr.split(' ').map(m => /[sxz]$|^[àde]$/.test(m) ? m : `${m}s`).join(' ');
      return [[pluriel, [un, des, 1]], [fr, [un, des, 0]]];
    }));
    // Le modèle le plus précis d'abord. « {0} recettes » n'accepte qu'un nombre au début.
    const nus = fr => fr.replace(/\{\d+\}/g, ''), lettres = fr => nus(fr).replace(/[^\p{L}]/gu, '').length;
    modeles = Object.entries(textes.modeles).map(([fr, en]) => [net(fr), en]).sort(([a], [b]) => lettres(b) - lettres(a) || nus(b).length - nus(a).length || b.length - a.length).map(([fr, en]) => {
      const nombre = /^\{0\}(?: \p{L}+)+(?:\{\d+\})?$/u.test(fr) && lettres(fr) < 14 && !/vide$|calme$|options$/.test(fr);
      const source = fr.split(/(\{\d+\})/).map((b, i) => i % 2 ? (nombre && i === 1 ? '(\\D?\\d.*?)' : '(.*?)') : b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('');
      return [new RegExp(`^${source}$`, 's'), { fr, en }];
    });
    window.folvaT = texte => traduire(texte);
    new MutationObserver(liste => {
      for (const m of liste) {
        if (m.type === 'childList') { for (const n of m.addedNodes) if (n.isConnected && !dehors(n)) parcourir(n); }
        else if (m.target.isConnected && !dehors(m.target)) { if (m.type === 'attributes') { if (m.target.hasAttribute(m.attributeName)) poser(m.target, m.attributeName); } else poser(m.target, ''); }
      }
    }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTS });
    parcourir(document.documentElement);
  };
  document.write('<script src="dash/anglais-textes.js"><\/script>');
})();
