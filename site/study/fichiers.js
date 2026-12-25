// Study : lire autre chose qu'un PDF ou du texte. Word, Excel, PowerPoint et CSV deviennent du texte dans le navigateur ;
// des photos deviennent un PDF. Rien n'est envoyé à un service : ni coût, ni fuite.
// Convention du texte d'un cours : « # Titre » pour un chapitre, et une ligne de tableau = des cellules séparées par une tabulation.
// Utilise cahierUserError, cahierClean, cahierReadText (cahier.js).
const FICHIERS = {
  accept: '.pdf,.docx,.xlsx,.xlsm,.pptx,.csv,.txt,.md,application/pdf,image/jpeg,image/png,image/webp,image/heic',
  dezip: 120 * 1048576, cellules: 20000, colonnes: 60, photos: 30, images: 6 * 1048576,
};
const fichierType = f => {
  const ext = /\.([a-z0-9]+)$/i.exec(f.name ?? '')?.[1].toLowerCase();
  if (f.type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (['docx', 'xlsx', 'pptx', 'csv'].includes(ext)) return ext;
  if (ext === 'xlsm') return 'xlsx';
  if (/^image\/(?!svg)/.test(f.type) || ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'].includes(ext)) return 'photo';
  if (['doc', 'xls', 'ppt'].includes(ext)) return 'ancien';
  if (/^text\/(plain|markdown)/.test(f.type) || ['txt', 'md'].includes(ext)) return 'texte';
  return null;
};

// ——— Archive zip (Word, Excel et PowerPoint en sont) ———
async function fichierZip(blob) {
  const octets = new Uint8Array(await blob.arrayBuffer()), vue = new DataView(octets.buffer);
  let fin = octets.length - 22;
  while (fin >= 0 && vue.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw cahierUserError(renzviT('fichierIllisible'));
  const entrees = new Map(), utf8 = new TextDecoder();
  let at = vue.getUint32(fin + 16, true), reste = FICHIERS.dezip;
  for (let n = vue.getUint16(fin + 10, true); n > 0 && vue.getUint32(at, true) === 0x02014b50; n--) {
    const nom = vue.getUint16(at + 28, true);
    entrees.set(utf8.decode(octets.subarray(at + 46, at + 46 + nom)), { methode: vue.getUint16(at + 10, true), taille: vue.getUint32(at + 20, true), at: vue.getUint32(at + 42, true) });
    at += 46 + nom + vue.getUint16(at + 30, true) + vue.getUint16(at + 32, true);
  }
  async function lire(nom) {
    const e = entrees.get(nom);
    if (!e) return null;
    const debut = e.at + 30 + vue.getUint16(e.at + 26, true) + vue.getUint16(e.at + 28, true);
    const brut = octets.subarray(debut, debut + e.taille);
    if (e.methode === 0) return brut;
    if (e.methode !== 8) throw cahierUserError(renzviT('fichierIllisible'));
    const morceaux = [];
    // Un petit fichier peut se décompresser en gigaoctets : on s'arrête avant de remplir la mémoire.
    for (let lecteur = new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), r; !(r = await lecteur.read()).done;) {
      if ((reste -= r.value.length) < 0) { void lecteur.cancel(); throw cahierUserError(renzviT('fichierTropLong')); }
      morceaux.push(r.value);
    }
    return new Uint8Array(await new Blob(morceaux).arrayBuffer());
  }
  const xml = async nom => {
    const o = await lire(nom);
    return o && new DOMParser().parseFromString(utf8.decode(o), 'application/xml');
  };
  // Les liens d'une partie : identifiant → chemin dans l'archive.
  const liens = async nom => {
    const i = nom.lastIndexOf('/') + 1, doc = await xml(`${nom.slice(0, i)}_rels/${nom.slice(i)}.rels`);
    return new Map(xmlTous(doc, 'Relationship').filter(r => r.getAttribute('TargetMode') !== 'External')
      .map(r => [r.getAttribute('Id'), new URL(r.getAttribute('Target'), `http://x/${nom}`).pathname.slice(1)]));
  };
  return { lire, xml, liens };
}
const xmlTous = (n, nom) => n ? [...n.getElementsByTagNameNS('*', nom)] : [];
const xmlEnfant = (n, ...noms) => noms.reduce((p, nom) => p && [...p.children].find(e => e.localName === nom), n) ?? null;
const xmlAttr = (n, nom) => n ? [...n.attributes].find(a => a.localName === nom)?.value ?? null : null;
const cellule = t => t.replace(/\s+/g, ' ').trim();
const rangee = cellules => cellules.map(cellule).join('\t').replace(/\t+$/, '');

// ——— Formules : une écriture sur une ligne, lisible aussi par l'IA. « x² », « (a + b)/(2c) », « √(x + 1) ». ———
const EXPOSANTS = Object.fromEntries([...'0123456789+-=()niabcdefghjklmoprstuvwxyz'].map((c, i) => [c, [...'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱᵃᵇᶜᵈᵉᶠᵍʰʲᵏˡᵐᵒᵖʳˢᵗᵘᵛʷˣʸᶻ'][i]]));
const INDICES = Object.fromEntries([...'0123456789+-=()aehijklmnoprstuvx'].map((c, i) => [c, [...'₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ'][i]]));
const formuleTexte = t => t.replace(/[\u{1d400}-\u{1d7ff}ℎ]/gu, c => c.normalize('NFKC'));
function formuleScript(texte, haut) {
  const t = formuleTexte(texte).trim(), table = haut ? EXPOSANTS : INDICES, serre = [...t.replace(/[−–]/g, '-').replace(/\s/g, '')];
  if (!t) return '';
  if (serre.every(c => table[c])) return serre.map(c => table[c]).join('');
  return (haut ? '^' : '_') + (serre.length > 1 ? `(${t})` : t);
}
const formuleGroupe = t => /^(?:\p{L}|[\d.,]+)[⁰¹²³⁴-⁹ⁿ₀-₉]*$/u.test(t) || /^\([^()]*\)$/.test(t) ? t : `(${t})`;
const formuleFraction = (haut, bas) => `${formuleGroupe(haut.trim())}/${formuleGroupe(bas.trim())}`;
// Les équations de Word (OMML).
function formuleWord(n) {
  const dans = (...noms) => { const e = xmlEnfant(n, ...noms); return e ? formuleWord(e) : ''; };
  switch (n.localName) {
    case 't': return formuleTexte(n.textContent);
    case 'f': return formuleFraction(dans('num'), dans('den'));
    case 'sSup': return dans('e') + formuleScript(dans('sup'), true);
    case 'sSub': return dans('e') + formuleScript(dans('sub'), false);
    case 'sSubSup': return dans('e') + formuleScript(dans('sub'), false) + formuleScript(dans('sup'), true);
    case 'rad': { const d = dans('deg').trim(); return (d ? formuleScript(d, true) : '') + '√' + formuleGroupe(dans('e').trim()); }
    case 'nary': return (xmlAttr(xmlEnfant(n, 'naryPr', 'chr'), 'val') ?? '∫') + formuleScript(dans('sub'), false) + formuleScript(dans('sup'), true) + ' ' + dans('e');
    case 'd': {
      const p = xmlEnfant(n, 'dPr'), borne = (nom, defaut) => xmlAttr(xmlEnfant(p ?? n, nom), 'val') ?? defaut;
      return borne('begChr', '(') + [...n.children].filter(e => e.localName === 'e').map(formuleWord).join(borne('sepChr', '|')) + borne('endChr', ')');
    }
    case 'm': return '[' + [...n.children].filter(e => e.localName === 'mr').map(l => [...l.children].map(formuleWord).join(', ')).join(' ; ') + ']';
    default: return n.localName.endsWith('Pr') ? '' : [...n.children].map(formuleWord).join('');
  }
}

// ——— Images d'un document : réduites, et gardées à côté du texte ———
async function fichierImage(octets) {
  try {
    const b = await createImageBitmap(new Blob([octets]));
    if (b.width < 48 || b.height < 48) return null; // puces et filets décoratifs
    const k = Math.min(1, 1200 / Math.max(b.width, b.height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(b.width * k), height: Math.round(b.height * k) });
    canvas.getContext('2d').drawImage(b, 0, 0, canvas.width, canvas.height);
    b.close();
    return { src: await cahierImage(canvas), width: canvas.width, height: canvas.height };
  } catch { return null; } // formats que le navigateur ne lit pas (EMF, WMF)
}
// Assemble le texte, et note la position de chaque image dans ce texte.
function fichierRedaction(zip) {
  let texte = '', poids = 0;
  const images = [], attente = [];
  return {
    ajouter(t, saut = '\n\n') { if (t.trim()) texte += (texte ? saut : '') + t.normalize('NFC'); },
    image(chemin) { if (chemin) attente.push({ chemin, offset: texte.length }); },
    async finir() {
      for (const { chemin, offset } of attente) {
        const octets = await zip.lire(chemin), i = octets && await fichierImage(octets);
        if (!i || (poids += i.src.length) > FICHIERS.images) continue;
        images.push({ page: 0, offset: Math.max(0, Math.min(offset, texte.length) - 1), ...i });
      }
      return { pages: [texte], outline: [], images };
    },
  };
}

// ——— Word ———
async function fichierWord(blob) {
  const zip = await fichierZip(blob), doc = await zip.xml('word/document.xml');
  if (!doc) throw cahierUserError(renzviT('fichierIllisible'));
  const liens = await zip.liens('word/document.xml'), out = fichierRedaction(zip);
  const titres = new Map(xmlTous(await zip.xml('word/styles.xml'), 'style').flatMap(s => {
    const nom = xmlAttr(xmlEnfant(s, 'name'), 'val') ?? '', niveau = /^(?:heading|titre) ([1-6])$/i.exec(nom)?.[1] ?? (/^(title|titre)$/i.test(nom) ? 1 : 0);
    return niveau ? [[xmlAttr(s, 'styleId'), +niveau]] : [];
  }));
  const vues = [];
  const texteDe = n => {
    switch (n.localName) {
      case 't': return n.textContent;
      case 'tab': return ' ';
      case 'br': case 'cr': return '\n';
      case 'noBreakHyphen': return '-';
      case 'oMath': return ` ${formuleWord(n).trim()} `;
      case 'del': case 'instrText': case 'Fallback': case 'pPr': case 'rPr': case 'txbxContent': return '';
      case 'blip': vues.push(liens.get(xmlAttr(n, 'embed'))); return '';
      default: return [...n.children].map(texteDe).join('');
    }
  };
  const suite = [];
  const parcourir = n => {
    for (const e of n.children) {
      if (e.localName === 'p') {
        const pr = xmlEnfant(e, 'pPr'), niveau = titres.get(xmlAttr(xmlEnfant(pr ?? e, 'pStyle'), 'val'));
        const t = texteDe(e).replace(/[ \t]{2,}/g, ' ').trim(), puce = !niveau && pr && xmlEnfant(pr, 'numPr');
        out.ajouter(niveau ? `${'#'.repeat(niveau)} ${cellule(t)}`.replace(/^#+ $/, '') : (puce && t ? '• ' : '') + t, puce && suite.at(-1) === 'puce' ? '\n' : '\n\n');
        if (t) suite.push(puce ? 'puce' : 'p');
      } else if (e.localName === 'tbl') {
        const lignes = [...e.children].filter(l => l.localName === 'tr').map(l => rangee([...l.children].filter(c => c.localName === 'tc').flatMap(c =>
          [texteDe(c), ...Array(Math.min(FICHIERS.colonnes, Math.max(1, +xmlAttr(xmlEnfant(c, 'tcPr', 'gridSpan'), 'val') || 1) - 1)).fill('')])));
        out.ajouter(lignes.filter(l => l.trim()).join('\n'));
        suite.push('tbl');
      } else if (['sdt', 'sdtContent', 'ins', 'customXml'].includes(e.localName)) parcourir(e);
      for (const v of vues.splice(0)) out.image(v);
    }
  };
  parcourir(xmlEnfant(doc.documentElement, 'body') ?? doc.documentElement);
  return out.finir();
}

// ——— PowerPoint : une diapo = un titre et son contenu ———
async function fichierPowerpoint(blob) {
  const zip = await fichierZip(blob), doc = await zip.xml('ppt/presentation.xml');
  if (!doc) throw cahierUserError(renzviT('fichierIllisible'));
  const liens = await zip.liens('ppt/presentation.xml'), out = fichierRedaction(zip);
  const para = p => [...p.children].map(function lire(n) {
    return n.localName === 't' ? n.textContent : n.localName === 'br' ? ' ' : n.localName === 'oMath' ? ` ${formuleWord(n)} ` : n.localName === 'Fallback' ? '' : [...n.children].map(lire).join('');
  }).join('').trim();
  let numero = 0;
  for (const s of xmlTous(doc, 'sldId')) {
    const nom = liens.get(s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')), diapo = nom && await zip.xml(nom);
    if (!diapo) continue;
    numero++;
    const images = await zip.liens(nom), formes = [...xmlTous(diapo, 'sp'), ...xmlTous(diapo, 'graphicFrame')];
    const titre = formes.find(f => /^(title|ctrTitle)$/.test(xmlTous(f, 'ph')[0]?.getAttribute('type') ?? ''));
    out.ajouter(`## ${titre && cellule(xmlTous(titre, 'p').map(para).join(' ')) || `Diapo ${numero}`}`);
    for (const f of formes) {
      if (f === titre || /^(sldNum|dt|ftr)$/.test(xmlTous(f, 'ph')[0]?.getAttribute('type') ?? '')) continue;
      const lignes = xmlTous(f, 'tr');
      out.ajouter(lignes.length ? lignes.map(l => rangee(xmlTous(l, 'tc').map(c => xmlTous(c, 'p').map(para).join(' ')))).join('\n') : xmlTous(f, 'p').map(para).filter(Boolean).join('\n'));
    }
    for (const b of xmlTous(diapo, 'blip')) out.image(images.get(xmlAttr(b, 'embed')));
  }
  return out.finir();
}

// ——— Excel : une feuille = un chapitre ———
async function fichierExcel(blob) {
  const zip = await fichierZip(blob), doc = await zip.xml('xl/workbook.xml');
  if (!doc) throw cahierUserError(renzviT('fichierIllisible'));
  const liens = await zip.liens('xl/workbook.xml'), out = fichierRedaction(zip);
  const riche = n => xmlTous(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const partages = xmlTous(await zip.xml('xl/sharedStrings.xml'), 'si').map(riche);
  // Une date et un pourcentage sont des nombres : seul le format de la cellule le dit.
  const styles = await zip.xml('xl/styles.xml'), formats = new Map(xmlTous(styles, 'numFmt').map(f => [f.getAttribute('numFmtId'), f.getAttribute('formatCode')]));
  const genres = [...(xmlTous(styles, 'cellXfs')[0]?.children ?? [])].map(x => {
    const id = x.getAttribute('numFmtId'), code = (formats.get(id) ?? '').replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '');
    if (+id === 9 || +id === 10 || code.includes('%')) return 'pourcent';
    if (/[dy]/i.test(code) || (+id >= 14 && +id <= 17) || +id === 22) return 'date';
    return /h/i.test(code) || (+id >= 18 && +id <= 21) ? 'heure' : '';
  });
  const base = xmlAttr(xmlTous(doc, 'workbookPr')[0], 'date1904') === '1' ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const nombre = (v, genre) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return v;
    if (genre === 'date') return new Date(base + Math.round(n * 864e5)).toLocaleDateString(folvaLocale, { timeZone: 'UTC' });
    if (genre === 'heure') return new Date(Math.round(n * 864e5)).toLocaleTimeString(folvaLocale, { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' });
    return String(+(genre === 'pourcent' ? n * 100 : n).toPrecision(12)).replace('.', ',') + (genre === 'pourcent' ? ' %' : '');
  };
  let total = 0;
  for (const s of xmlTous(doc, 'sheet')) {
    const nom = liens.get(s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
    if (!nom || s.getAttribute('state')) continue; // feuille masquée
    const lignes = [];
    for (const r of xmlTous(await zip.xml(nom), 'row')) {
      const cases = [];
      for (const c of r.children) {
        const col = [...(/^[A-Z]+/.exec(c.getAttribute('r') ?? '')?.[0] ?? '')].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1, i = col < 0 ? cases.length : col;
        if (i >= FICHIERS.colonnes) continue;
        const type = c.getAttribute('t'), v = xmlEnfant(c, 'v')?.textContent ?? '';
        const t = type === 's' ? partages[+v] ?? '' : type === 'inlineStr' ? riche(c) : type === 'b' ? (v === '1' ? 'Vrai' : 'Faux') : type === 'str' || type === 'e' || !v ? v : nombre(v, genres[+c.getAttribute('s')]);
        if (!t) continue;
        cases[i] = t;
        if (++total > FICHIERS.cellules) throw cahierUserError(renzviT('fichierTropLong'));
      }
      if (cases.length) lignes.push(Array.from(cases, x => x ?? ''));
    }
    if (!lignes.length) continue;
    const vide = Math.min(...lignes.map(l => l.findIndex(Boolean))); // colonnes laissées vides à gauche
    out.ajouter(`# ${cellule(s.getAttribute('name') ?? 'Feuille')}`);
    out.ajouter(lignes.map(l => rangee(l.slice(vide))).join('\n'));
  }
  return out.finir();
}
function fichierCsv(texte) {
  const tete = texte.slice(0, texte.indexOf('\n') + 1 || undefined), sep = [';', '\t', ','].sort((a, b) => tete.split(b).length - tete.split(a).length)[0];
  const lignes = [[]];
  let c = '', cite = false, total = 0;
  const fin = () => { lignes.at(-1).push(c); c = ''; if (++total > FICHIERS.cellules) throw cahierUserError(renzviT('fichierTropLong')); };
  for (let i = 0; i < texte.length; i++) {
    const x = texte[i];
    if (cite) { if (x !== '"') c += x; else if (texte[i + 1] === '"') { c += x; i++; } else cite = false; }
    else if (x === '"' && !c) cite = true;
    else if (x === sep) fin();
    else if (x === '\n') { fin(); lignes.push([]); }
    else c += x;
  }
  fin();
  return lignes.map(rangee).filter(l => l.trim()).join('\n');
}

// ——— Photos : un PDF d'une page par photo ———
async function fichierPhotos(photos) {
  if (photos.length > FICHIERS.photos) throw cahierUserError(renzviT('tropDePhotos', FICHIERS.photos));
  const morceaux = [], positions = [], enc = new TextEncoder();
  let taille = 0;
  const ecrire = x => { const o = typeof x === 'string' ? enc.encode(x) : x; morceaux.push(o); taille += o.length; };
  const objet = (n, ...corps) => { positions[n] = taille; ecrire(`${n} 0 obj\n`); corps.forEach(ecrire); ecrire('\nendobj\n'); };
  ecrire('%PDF-1.4\n');
  objet(1, '<</Type/Catalog/Pages 2 0 R>>');
  objet(2, `<</Type/Pages/Count ${photos.length}/Kids[${photos.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  for (const [i, f] of photos.entries()) {
    let b;
    try { b = await createImageBitmap(f); } catch { throw cahierUserError(renzviT('photoIllisible', f.name)); }
    const k = Math.min(1, 2000 / Math.max(b.width, b.height)), w = Math.round(b.width * k), h = Math.round(b.height * k);
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(b, 0, 0, w, h);
    b.close();
    const jpeg = new Uint8Array(await (await new Promise(r => canvas.toBlob(r, 'image/jpeg', .85))).arrayBuffer());
    const n = 3 + i * 3, H = Math.round(595 * h / w), dessin = `q 595 0 0 ${H} 0 0 cm /I Do Q`;
    objet(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 ${H}]/Contents ${n + 1} 0 R/Resources<</XObject<</I ${n + 2} 0 R>>>>>>`);
    objet(n + 1, `<</Length ${dessin.length}>>stream\n${dessin}\nendstream`);
    objet(n + 2, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>stream\n`, jpeg, '\nendstream');
  }
  const debut = taille;
  ecrire(`xref\n0 ${positions.length}\n0000000000 65535 f \n${positions.slice(1).map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size ${positions.length}/Root 1 0 R>>\nstartxref\n${debut}\n%%EOF`);
  return new File(morceaux, photos[0].name.replace(/\.[^.]*$/, '') + '.pdf', { type: 'application/pdf' });
}

const FICHIER_LECTEURS = {
  docx: fichierWord, xlsx: fichierExcel, pptx: fichierPowerpoint,
  csv: async f => { const { pages } = await cahierReadText(f); return { pages: [fichierCsv(pages[0])], outline: [] }; },
  texte: cahierReadText,
};

// ——— PDF : un PDF ne contient que des mots posés à des endroits. On retrouve les tableaux et les formules par ces positions. ———
const PDF_PUCE = /^(?:[•●○■□◦▪➢➤✓‣·*o–—-]|\d+(?:\.\d+)+\.?|\(?(?:\d{1,3}|[a-zA-Z]|[ivxIVX]{1,4})[.)])$/;
const PDF_MATHS = /[√∑∫∏∂∞]|[\u{1d400}-\u{1d7ff}]/u, PDF_EGAL = /[=≤≥≈≠<>→√∑∫∏]/;
const PDF_FONCTIONS = /\b(?:sinh?|cosh?|tanh?|log|ln|lim|exp|max|min|arcsin|arccos|arctan|sinus|avec|pour)\b/g;
// Rend { texte, formules: [{ texte, x0, x1, haut, bas }] }, en coordonnées du PDF. Au moindre doute, le texte d'avant.
function pdfTexte(items) {
  const brut = cahierClean(items.map(i => (i.str ?? '').replace(/\t+/g, ' ') + (i.hasEOL ? '\n' : '')).join(''));
  items = items.map(i => i.str?.includes('\t') ? { ...i, str: i.str.replace(/\t+/g, ' ') } : i); // la tabulation sépare nos cellules
  const mots = [];
  let avant = '';
  for (const i of items) {
    if (i.str?.trim()) {
      if (Math.abs(i.transform[1]) > .01) return { texte: brut, formules: [] }; // texte tourné
      const h = i.height || Math.abs(i.transform[3]) || 10;
      mots.push({ t: i.str, x0: i.transform[4], x1: i.transform[4] + i.width, y: i.transform[5], h, avant });
      avant = '';
    } else avant += i.str ?? '';
    if (i.hasEOL) avant += '\n';
  }
  // Morceaux : des mots qui se suivent sans grand blanc.
  const morceaux = [];
  for (const m of mots) {
    const c = morceaux.at(-1), d = c?.mots.at(-1), blanc = d ? m.x0 - d.x1 : 0;
    const puce = c && PDF_PUCE.test(c.mots.map(x => x.t).join('').trim());
    if (c && !m.avant.includes('\n') && blanc > -.5 * m.h && (blanc < .8 * Math.max(m.h, d.h) || puce)) { c.mots.push(m); c.x1 = Math.max(c.x1, m.x1); }
    else morceaux.push({ mots: [m], x0: m.x0, x1: m.x1, avant: m.avant });
  }
  for (const c of morceaux) {
    const poids = new Map();
    for (const m of c.mots) { const k = Math.round(m.h * 2) / 2; poids.set(k, (poids.get(k) ?? 0) + m.t.length); }
    c.h = [...poids].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
    c.y = c.mots.find(m => Math.abs(m.h - c.h) <= .5)?.y ?? c.mots[0].y;
    c.texte = pdfLigne(c.mots, c.h, c.y);
  }
  // Rangées : une cellule est à droite de la précédente et commence à la même hauteur ; elle peut aller à la ligne.
  const rangees = [];
  for (const m of morceaux) {
    const r = rangees.at(-1), c = r?.at(-1), d = c?.at(-1);
    if (d && m.x0 > Math.max(...c.map(x => x.x1)) + .3 * m.h && m.y > d.y - .4 * m.h && m.y < c[0].y + .4 * m.h) {
      // Un paragraphe collé au-dessus de la première cellule n'en fait pas partie.
      const coupe = r.length === 1 ? c.findIndex(x => x.y <= m.y + .6 * m.h) : 0;
      if (coupe > 0) rangees.splice(-1, 1, [c.slice(0, coupe)], [c.slice(coupe)]);
      rangees.at(-1).push([m]);
    } else if (d && d.y - m.y > 0 && d.y - m.y < 1.7 * Math.max(m.h, d.h) && m.x0 > c[0].x0 - .5 * m.h && m.x0 < Math.max(...c.map(x => x.x1)) && (r.length === 1 || m.x0 > r[0][0].x1)) c.push(m);
    else rangees.push([[m]]);
  }
  let texte = '';
  const formules = [];
  const poser = (t, saut) => { texte += texte && !/\n$/.test(texte) ? saut + t : t; };
  for (let i = 0; i < rangees.length;) {
    let j = i;
    while (j < rangees.length && rangees[j].length > 1 && rangees[j].every(c => c.length <= 8) && (j === i || rangees.slice(i, j).some(r => pdfAligne(r, rangees[j])))) j++;
    const table = j - i >= 2 && pdfTableau(rangees.slice(i, j));
    if (table) { poser(table, '\n'); texte += '\n'; i = j; continue; }
    // Hors tableau : le texte dans l'ordre du PDF, et les formules posées à part.
    const suite = [];
    do suite.push(...rangees[i++].flat()); while (i < rangees.length && rangees[i].length === 1);
    for (let k = 0; k < suite.length;) {
      const f = pdfFormule(suite, k);
      if (f) { formules.push(f); poser(f.texte, '\n\n'); texte += '\n\n'; k = f.fin; continue; }
      const m = suite[k++];
      if (/\n$/.test(texte)) texte += m.avant.replace(/^\s+/, '') + m.texte;
      else texte += (texte ? m.avant || ' ' : '') + m.texte;
    }
  }
  texte = cahierClean(texte);
  // Garde-fou : si des lettres ont disparu ou bougé, on garde le texte d'origine.
  const lettres = t => [...formuleTexte(t).normalize('NFKC').replace(/[^\p{L}]/gu, '')].sort().join('');
  return lettres(texte) === lettres(brut) ? { texte, formules } : { texte: brut, formules: [] };
}
// Une ligne, avec ses exposants et ses indices : plus petits, et décalés vers le haut ou le bas.
function pdfLigne(mots, h, y) {
  let out = '', groupe = null;
  const finir = () => { if (groupe) out += formuleScript(groupe.t, groupe.haut); groupe = null; };
  for (const m of mots) {
    const ecart = m.y - y, script = m.h < .9 * h && Math.abs(ecart) > .08 * h && Math.abs(ecart) < h && m.t.trim().length <= 12 && out.trim();
    // Un appel de note ou « 1er », « XIXe » reste du texte ordinaire s'il suit un mot.
    if (script && (PDF_MATHS.test(m.t) || !/\p{L}{2,}/u.test(m.t))) {
      if (groupe?.haut !== ecart > 0) { finir(); groupe = { haut: ecart > 0, t: '' }; }
      groupe.t += m.t;
    } else { finir(); out += (out ? m.avant.replace(/\n/g, ' ') : '') + formuleTexte(m.t); }
  }
  finir();
  return out;
}
// Deux rangées sont d'un même tableau si une colonne, hors la première, s'aligne à gauche, au centre ou à droite.
function pdfAligne(a, b) {
  const reperes = r => r.slice(1).map(c => { const x0 = Math.min(...c.map(m => m.x0)), x1 = Math.max(...c.map(m => m.x1)); return [x0, (x0 + x1) / 2, x1]; });
  const autres = reperes(b);
  return reperes(a).some(x => autres.some(y => x.some((v, k) => Math.abs(v - y[k]) < 2.5)));
}
function pdfTableau(rangees) {
  if (rangees.some(r => r.some(c => /(?:[.…·] ?){5}/.test(c.map(m => m.texte).join(' '))))) return null; // points de suite : un sommaire
  const large = rangees.reduce((a, b) => b.length > a.length ? b : a);
  const bornes = c => [Math.min(...c.map(m => m.x0)), Math.max(...c.map(m => m.x1))];
  // Chaque colonne va du mot le plus à gauche au plus à droite, sur toutes les rangées complètes.
  const pleines = rangees.filter(r => r.length === large.length);
  const colonnes = large.map((_, k) => { const b = pleines.map(r => bornes(r[k])); return [Math.min(...b.map(x => x[0])), Math.max(...b.map(x => x[1]))]; });
  const lignes = [];
  for (const r of rangees) {
    const ligne = Array(colonnes.length).fill('');
    let min = 0;
    for (const c of r) {
      const [a, b] = bornes(c), note = ([x, y]) => Math.min(b, y) - Math.max(a, x);
      let col = min;
      for (let k = min; k < colonnes.length; k++) if (note(colonnes[k]) > note(colonnes[col])) col = k;
      if (col >= colonnes.length) return null;
      ligne[col] = c.map(m => m.texte).join(' ');
      min = col + 1;
    }
    lignes.push(rangee(ligne));
  }
  return lignes.join('\n');
}
// Une formule écrite seule sur sa ligne, éventuellement sur plusieurs hauteurs (fraction).
function pdfFormule(suite, debut) {
  const maths = m => m.texte.length <= 100 && !/\p{L}{4,}/u.test(m.texte.replace(PDF_FONCTIONS, ''));
  const premier = suite[debut];
  if (!maths(premier) || (debut && !premier.avant.includes('\n'))) return null;
  let fin = debut + 1;
  const mots = [...premier.mots];
  // Deux lignes ordinaires sont écartées de plus d'une hauteur ; les étages d'une fraction, de moins.
  while (fin < suite.length && maths(suite[fin]) && mots.some(m => { const e = Math.abs(m.y - suite[fin].y); return e < 1.05 * premier.h && (e > .05 * premier.h || !suite[fin].avant.includes('\n')); })) mots.push(...suite[fin++].mots);
  if (fin < suite.length && !suite[fin].avant.includes('\n')) return null; // la ligne continue avec du texte
  const brut = mots.map(m => m.t).join(''), h = Math.max(...suite.slice(debut, fin).map(m => m.h));
  const pleins = mots.filter(m => m.h >= .9 * h), axe = (pleins.find(m => /[=≤≥≈≠<>]/.test(m.t)) ?? pleins[0])?.y;
  const etages = pleins.some(m => Math.abs(m.y - axe) > .2 * h);
  if (axe === undefined || !PDF_EGAL.test(brut) || !(etages || PDF_MATHS.test(brut) || mots.length > pleins.length)) return null;
  const texte = pdfEtages(mots, h, axe);
  return { texte: cahierClean(texte).replace(/ {2,}/g, ' ').trim(), fin, x0: Math.min(...mots.map(m => m.x0)), x1: Math.max(...mots.map(m => m.x1)), haut: Math.max(...mots.map(m => m.y + 1.15 * m.h)), bas: Math.min(...mots.map(m => m.y - .4 * m.h)) };
}
function pdfEtages(mots, h, axe) {
  const ligne = l => { const tri = [...l].sort((a, b) => a.x0 - b.x0); return pdfLigne(tri.map((m, i) => ({ ...m, avant: i && (m.x0 - tri[i - 1].x1 > .16 * h || m.avant.includes(' ')) ? ' ' : '' })), h, tri.find(m => m.h >= .9 * h)?.y ?? tri[0].y); };
  // Un exposant suit l'étage du mot plein qui le précède.
  const tri = [...mots].sort((a, b) => a.x0 - b.x0), etage = new Map();
  for (const m of tri) if (m.h >= .9 * h) etage.set(m, m.y - axe > .2 * h ? 1 : axe - m.y > .2 * h ? -1 : 0);
  for (const m of tri) if (!etage.has(m)) {
    const pres = tri.filter(p => p.h >= .9 * h && p.x0 <= m.x0 && Math.abs(p.y - m.y) < .75 * h).sort((a, b) => (m.x0 - a.x1) - (m.x0 - b.x1))[0];
    etage.set(m, pres ? etage.get(pres) : 0);
  }
  const groupes = n => tri.filter(m => etage.get(m) === n).reduce((g, m) => {
    const d = g.at(-1);
    if (d && m.x0 - d.x1 < 1.2 * h) { d.mots.push(m); d.x1 = Math.max(d.x1, m.x1); } else g.push({ mots: [m], x0: m.x0, x1: m.x1 });
    return g;
  }, []);
  const hauts = groupes(1), bas = groupes(-1), morceaux = groupes(0).flatMap(g => g.mots.map(m => ({ x0: m.x0, x1: m.x1, m })));
  for (const n of hauts) {
    const i = bas.findIndex(d => Math.min(d.x1, n.x1) > Math.max(d.x0, n.x0) && Math.abs(d.x0 + d.x1 - n.x0 - n.x1) / 2 < Math.max(.5 * h, .12 * (n.x1 - n.x0)));
    const d = i < 0 ? null : bas.splice(i, 1)[0];
    morceaux.push({ x0: Math.min(n.x0, d?.x0 ?? n.x0), x1: Math.max(n.x1, d?.x1 ?? n.x1), t: d ? formuleFraction(ligne(n.mots), ligne(d.mots)) : ligne(n.mots) });
  }
  for (const d of bas) morceaux.push({ x0: d.x0, x1: d.x1, t: ligne(d.mots) });
  morceaux.sort((a, b) => a.x0 - b.x0);
  let out = '', file = [];
  const vider = () => { if (file.length) out += (out ? ' ' : '') + ligne(file); file = []; };
  for (const x of morceaux) if (x.m) file.push(x.m); else { vider(); out += (out ? ' ' : '') + x.t; }
  vider();
  return out;
}

// ——— Affichage : les lignes à tabulations deviennent un tableau ———
// Coupe un texte en morceaux [{ start, end, table }]. Un tableau : au moins deux lignes de suite avec des cellules.
function tableauxDans(texte) {
  const out = [];
  let from = 0, at = 0, debut = -1, pleines = 0;
  const clore = fin => {
    if (debut >= 0 && pleines >= 2) { if (debut > from) out.push({ start: from, end: debut }); out.push({ start: debut, end: fin, table: true }); from = fin; }
    debut = -1; pleines = 0;
  };
  while (at < texte.length) {
    const nl = texte.indexOf('\n', at), fin = nl < 0 ? texte.length : nl, ligne = texte.slice(at, fin);
    if (/\t/.test(ligne) && ligne.trim()) { if (debut < 0) debut = at; if (/\S.*\t.*\S/.test(ligne)) pleines++; } else clore(at);
    at = fin + 1;
  }
  clore(texte.length);
  if (from < texte.length) out.push({ start: from, end: texte.length });
  return out;
}
// Chaque cellule est un bloc de lecture : surligner, chercher et annoter y marchent comme dans le texte.
function tableauVue(texte, page, start) {
  const cadre = el('div', 'cahier-tableau'), table = el('table'), lignes = [];
  let at = 0;
  for (const l of texte.split('\n')) { if (l.trim()) lignes.push({ at, cases: l.split('\t') }); at += l.length + 1; }
  const colonnes = Math.max(...lignes.map(l => l.cases.length)), entete = lignes.length > 1 && !lignes[0].cases.some(c => /^[\d\s.,%€$+-]+$/.test(c));
  lignes.forEach((l, i) => {
    const tr = el('tr');
    let pos = l.at;
    for (let k = 0; k < colonnes; k++) {
      const t = l.cases[k] ?? '', td = el(!i && entete ? 'th' : 'td', /^[\d\s.,%€$+−-]+$/.test(t) && t ? 'nombre' : '');
      if (!i && entete) td.scope = 'col';
      if (t) { const b = el('div', 'cahier-block', t); b.translate = false; Object.assign(b.dataset, { page, start: start + pos }); td.append(b); }
      pos += t.length + 1;
      tr.append(td);
    }
    table.append(tr);
  });
  cadre.tabIndex = 0;
  cadre.setAttribute('role', 'region');
  cadre.ariaLabel = 'Tableau du cours';
  cadre.append(table);
  return cadre;
}
