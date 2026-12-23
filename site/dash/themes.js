// Thèmes de widgets Pixel, Glow, Minimal Dark et Glass, validés par Damien les 19 et 20 déc. 2026 (maquette/themes-widgets).
// Glass reprend les dessins de Minimal Dark sur du verre : fumé en mode sombre, clair en mode clair (glass-tous.html).
// Chaque thème est un « modèle » de Finition des widgets. Un widget qui a une face ici la montre au repos ;
// ses vrais réglages restent dans la vue agrandie. La face lit l'état réel du widget (son DOM ou son journal), sans le dupliquer.
// Tout le dessin vient de ce fichier : aucun texte de l'utilisateur ne passe par innerHTML (textContent seulement).
(() => {
  const THEMES = ['pixel', 'glow', 'minimal', 'glass'];
  const theme = () => document.documentElement.dataset.modele;
  // Glass dessine comme la V1 de Minimal Dark (« minimal »), puis vitrer() passe les gris en verre : blanc translucide en sombre, encre en clair.
  // Minimal Dark dessine sa V2, façon EV Drive (« ev ») ; un widget sans dessin V2 reprend la V1.
  const dessinDe = t => (t === 'glass' ? 'minimal' : t === 'minimal' ? 'ev' : t);
  const COULEUR = /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)/gi;
  const lire = c => {
    if (c[0] === '#') { const h = c.length === 4 ? [...c.slice(1)].map(x => x + x).join('') : c.slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).concat(1); }
    const n = c.match(/[\d.]+%?/g)?.map(v => (v.endsWith('%') ? parseFloat(v) / 100 : +v)) ?? [];
    return n.length >= 3 ? [n[0], n[1], n[2], n[3] ?? 1] : null;
  };
  const verre = (c, clair) => {
    const v = lire(c);
    if (!v) return c;
    const [r, g, b, a] = v, lum = (r + g + b) / 765;
    if (Math.max(r, g, b) - Math.min(r, g, b) > 14) return c; // une couleur (bleu, vert, rose) : gardée
    if (clair) {
      if (lum > .9) return `rgba(23,25,28,${a})`; // le blanc devient l'encre
      if (lum < .08) return '#fff'; // le noir sur une bulle devient blanc
      return lum < .3 ? `rgba(23,25,28,${(.06 + lum * .5).toFixed(2)})` : 'rgba(23,25,28,.62)';
    }
    if (lum > .9 || lum < .08) return c;
    return lum < .3 ? `rgba(255,255,255,${(.08 + lum * .6).toFixed(2)})` : 'rgba(255,255,255,.72)';
  };
  const vitrer = node => {
    if (theme() !== 'glass') return;
    const clair = document.documentElement.dataset.theme !== 'dark';
    for (const n of [node, ...node.querySelectorAll('*')]) for (const k of ['style', 'fill', 'stroke']) {
      const v = n.getAttribute(k);
      if (v && COULEUR.test(v)) n.setAttribute(k, v.replace(COULEUR, c => verre(c, clair)));
      COULEUR.lastIndex = 0;
    }
  };
  const NS = 'http://www.w3.org/2000/svg';
  // Ma note. Une fiche Notion passe avant elle (FACES.notes, vraie).
  const texteNotes = ctx => String(ctx.peer('notes')?.text ?? '');
  const OR = '#e2a22e', GRIS = ['#c4c4c1', '#a9a9a6', '#8a8a87', '#6c6c69'];
  const B = '#5b9cf5', V = '#6ee07a';
  const div = (cls, text) => Object.assign(document.createElement('div'), { className: cls, textContent: text ?? '' });
  const svg = (w, h, markup) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('aria-hidden', 'true'); s.innerHTML = markup; return s; };
  // Pixel : une grille de cases de 5 px (4 px pleins), calée sur la taille réelle de la face.
  // Pixels de couleur (OR) : ils scintillent en vague de gauche à droite. Le retard suit l'horloge, pas le dessin :
  // une carte redessinée chaque seconde (Heure) ne relance pas l'animation.
  const px = (w, h, draw) => { let out = ''; const t0 = Date.now() % 3200; const put = (x, y, f) => { x = Math.round(x); y = Math.round(y); out += `<rect x="${x * 5}" y="${y * 5}" width="4" height="4" fill="${f}"${f === OR ? ` class="t-or" style="animation-delay:${-(t0 + (3200 - (x * 90 + y * 40) % 3200)) % 3200}ms"` : ''}/>`; }; draw(put, Math.floor(w / 5), Math.floor(h / 5)); return svg(w, h, out); };
  const anneauPx = (put, cx, cy, r, part, on, off) => { for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) { const d = Math.hypot(x - cx, y - cy); if (d > r - 1.6 && d <= r) { const a = (Math.atan2(x - cx, -(y - cy)) + 2 * Math.PI) % (2 * Math.PI); put(x, y, a < 2 * Math.PI * part ? on : off); } } };
  let fid = 0;
  const anneau = (cx, cy, r, ep, part, coul, lum) => { const L = 2 * Math.PI * r, id = `fl${++fid}`; return `<defs><filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgb(255 255 255/.13)" stroke-width="${ep}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${coul}" stroke-width="${ep}" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - part)}" transform="rotate(-90 ${cx} ${cy})" filter="url(#${id})" opacity=".85"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${lum}" stroke-width="${ep * .6}" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - part)}" transform="rotate(-90 ${cx} ${cy})"/>`; };
  const rond = (cx, cy, r, part, c, w = 14) => { const L = 2 * Math.PI * r; return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgb(255 255 255/.07)" stroke-width="${w}"/>${part > 0 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - part)}" transform="rotate(-90 ${cx} ${cy})"/>` : ''}`; };
  const tag = (haut, bas) => { const t = div('t-tag', haut); t.append(div('', bas)); return t; };
  const lundi = () => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
  const semaine = logs => { const d = lundi(); return Array.from({ length: 7 }, (_, i) => { const k = new Date(d); k.setDate(d.getDate() + i); const key = dayKey(k); return logs.reduce((s, l) => s + (l[key] ?? 0), 0); }); };
  const hm = m => { const t = Math.round(m); return t >= 60 ? `${Math.floor(t / 60)} h ${String(t % 60).padStart(2, '0')}` : `${t} min`; };

  // Pixel : dessin à la taille de la maquette (case de 5 px), mis à l'échelle de la carte. S = carré, L = large, XL = grand.
  const S = [162, 162], L = [346, 162], XL = [346, 346];
  const dim = (w, h) => [w > 250 ? 346 : 162, h > 250 ? 346 : 162];
  const ligne = (put, x0, y0, x1, y1, f) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, f); };
  const cadre = (put, x, y, w, h, f, pas = 1) => { for (let i = 0; i < w; i += pas) { put(x + i, y, f); put(x + i, y + h - 1, f); } for (let j = 0; j < h; j += pas) { put(x, y + j, f); put(x + w - 1, y + j, f); } };
  const GLYPHES = { '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'], '+': ['00100', '00100', '11111', '00100', '00100'] };
  const glyphe = (put, g, x, y, f, k = 1) => GLYPHES[g].forEach((l, j) => [...l].forEach((b, i) => { if (b === '1') for (let a = 0; a < k; a++) for (let c = 0; c < k; c++) put(x + i * k + a, y + j * k + c, f); }));
  const mono = (text, style) => Object.assign(div('t-mono', text), { style });
  const big = (text, style) => Object.assign(div('t-big', text), style ? { style } : {});
  const bouton = (text, fn, cls = 't-go') => { const b = Object.assign(document.createElement('button'), { type: 'button', className: cls, textContent: text }); b.addEventListener('click', fn); return b; };
  // Étoiles placées toujours au même endroit (pas de hasard d'un rendu à l'autre), en zigzag de gauche à droite.
  const etoiles = (n, w, h, m = Math.min(n, 14)) => Array.from({ length: m }, (_, i) => ({ x: Math.round(w * (.08 + .84 * (i + .5) / m)), y: Math.round(h * (.18 + .5 * ((i * 37) % 11) / 10)) }));
  const relier = (put, a, b, f) => { const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)); for (let i = 2; i < n - 1; i += 2) put(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, f); };
  const nombre = t => parseInt(/\d+/.exec(t || '')?.[0] ?? '0', 10);
  const court = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
  const items = (ctx, type) => (Array.isArray(ctx.peer(type)?.items) ? ctx.peer(type).items : []);
  const jour = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return dayKey(d); };

  // Chaque face : `etat` lit l'état réel ; une fonction par thème dessine (absente = le widget garde son contenu habituel).
  // `w` et `h` = taille réelle de la face. `evenement` et `tick` : quand redessiner en plus des changements du widget.
  // Chill : les faces lisent et pilotent les vrais contrôles du widget (boutons, cases), jamais un état à part.
  const vrai = (ctx, re) => [...ctx.body.querySelectorAll('button,input')].find(x => re.test(x.ariaLabel || x.textContent.trim() || x.closest('label')?.textContent.trim() || ''));
  const presse = (ctx, re) => [...ctx.body.querySelectorAll('button[aria-pressed=true]')].map(b => b.textContent.trim()).find(t => re.test(t));
  const trame = (put, x0, y0, w, h, s) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const v = Math.sin((i + s) * .7) + Math.cos((j - s) * .9 + i * .3); put(x0 + i, y0 + j, v > 1.3 ? OR : GRIS[Math.max(0, Math.min(3, Math.round(v + 1.6)))]); } };
  const SONS = [['Pluie', /^Pluie/], ['Vent', /^Vent/], ['Feu', /^Feu/], ['Avion', /avion/i], ['Bruit', /^Bruit/]];
  const ICO_SON = {
    Pluie: '<path d="M7 15a4 4 0 01-.5-8A5.5 5.5 0 0117 7.5a3.5 3.5 0 01.5 7"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
    Vent: '<path d="M3 8h11a3 3 0 10-3-3M3 16h15a3 3 0 11-3 3M3 12h7"/>',
    Feu: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-4 5-4 7-1-1-2-2-2-3-2 2-3 5-3 8 0 4 3 7 7 7z"/>',
    Avion: '<path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    Bruit: '<path d="M2 12h2l2-6 3 12 3-14 3 16 3-10 2 2h2"/>',
  };
  const icone = (n, c) => svg(24, 24, `<g fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO_SON[n]}</g>`);

  const FACES = {
    minuteur(ctx) {
      return {
        etat: () => {
          const b = ctx.body, go = [...b.querySelectorAll('.ctrl button')].find(x => x.classList.contains('primary'));
          const m = /scaleX\(([\d.]+)\)/.exec(b.querySelector('.bar i')?.style.transform || '');
          return { temps: b.querySelector('.focus-time')?.textContent || '', part: m ? +m[1] : 0, go, label: go?.textContent || 'Démarrer', dur: ctx.peer('minuteur')?.length ?? 25 };
        },
        pixel: s => [px(...S, put => { anneauPx(put, 16, 12, 8.5, s.part, OR, GRIS[0]); for (let i = -1; i <= 1; i++) put(16 + i, 12, GRIS[3]); put(16, 11, GRIS[3]); put(16, 10, GRIS[3]); }), big(s.temps), tag('Focus', `/${s.dur}`)],
        glow: (s, w, h) => { const r = Math.min(w, h) * .3, cx = w / 2, cy = h / 2 - 6; return [svg(w, h, anneau(cx, cy, r, 10, s.part, '#c8ff4c', '#d8ff7a')), div('t-lab', 'Focus'), div('t-mid', s.temps), bouton(s.label, () => s.go?.click())]; },
        minimal: (s, w, h) => { const r = Math.min(w, h) * .3, cx = w / 2, cy = h / 2 - 6; return [div('t-ttl', 'Focus'), svg(w, h, rond(cx, cy, r, s.part, V)), Object.assign(div('t-bubble', s.temps), { style: `left:${cx - 34}px;top:${cy - 34}px` }), bouton(s.label, () => s.go?.click())]; },
      };
    },
    compte(ctx) {
      return {
        evenement: 'renzvi:donnees',
        etat: () => { const auj = jour(0); const a = items(ctx, 'compte').filter(i => typeof i?.date === 'string' && i.date >= auj).sort((x, y) => x.date.localeCompare(y.date))[0]; return a ? { titre: String(a.title || ''), jours: Math.round((new Date(`${a.date}T12:00`) - new Date(`${auj}T12:00`)) / 864e5) } : null; },
        pixel: s => [px(...S, put => { const n = s ? Math.min(27, s.jours) : -1; for (let i = 0; i < 28; i++) { const x = 4 + (i % 7) * 3.5, y = 4 + Math.floor(i / 7) * 4, f = i === 0 ? GRIS[3] : i === n ? OR : i < n ? GRIS[1] : GRIS[0]; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) put(x + a, y + b, f); } }), big(s ? `${s.jours}j` : '—'), tag(s ? 'Jours' : 'Compte', s ? s.titre : 'à ajouter')],
      };
    },
    vol(ctx) {
      return {
        etat: () => { const dur = parseInt(ctx.body.querySelector('.vol-time output')?.textContent, 10) || 25; return { dur, route: ROUTES.find(r => dur <= r.upTo) || ROUTES[0], go: ctx.body.querySelector('.vol-go') }; },
        // Pas de bouton sur la face (comme la maquette) : un clic sur la carte fait décoller.
        clic: s => s.go?.click(),
        pixel: s => [px(...L, (put, W) => { for (let x = 4; x < W - 4; x += 2) { const t = (x - 4) / (W - 8), y = Math.round(18 - Math.sin(t * Math.PI) * 13); put(x, y, t < .55 ? GRIS[2] : GRIS[0]); } const p = 4 + Math.round(.55 * (W - 8)), q = Math.round(18 - Math.sin(.55 * Math.PI) * 13) - 1; [[0, 0], [1, 0], [2, 0], [3, 0], [-1, 0], [1, -1], [1, -2], [1, 1], [1, 2], [-1, -1], [-1, 1], [4, 0]].forEach(([x, y]) => put(p + x, q + y, OR)); [[4, 18], [W - 5, 18]].forEach(([x, y]) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) put(x + i, y + j, GRIS[3]); }); }), big(`PAR→${s.route.code}`), tag(`Vol RZ${100 + s.dur}`, `${s.dur} min`)],
        glow: s => { const l = div('t-route'); l.append(div('', 'PAR'), div('t-pointilles'), div('', s.route.code)); return [div('t-ligne', `Paris  ·  ${s.dur} min  ·  ${s.route.city}`), l, div('t-foot', `Vol de focus · RZ ${100 + s.dur}`), bouton('Décoller', () => s.go?.click())]; },
        minimal: (s, w, h) => [div('t-ttl', 'Vol de focus'), div('t-k t-sous2', `RZ ${100 + s.dur} · ${s.dur} min`), svg(w, h, `<path d="M${w - 150} ${h - 18} A110 110 0 0 1 ${w - 20} ${h - 114}" fill="none" stroke="rgb(255 255 255/.07)" stroke-width="14" stroke-linecap="round"/><path d="M${w - 150} ${h - 18} A110 110 0 0 1 ${w - 98} ${h - 90}" fill="none" stroke="${B}" stroke-width="14" stroke-linecap="round"/>`), div('t-trajet', `PAR → ${s.route.code}`), bouton('Décoller', () => s.go?.click())],
      };
    },
    cahier(ctx) {
      return {
        etat: () => { const vide = /Importer un cours/.test(ctx.body.innerText) && !ctx.body.querySelector('[data-course],.cahier-course,.course'); const titre = ctx.body.querySelector('h3,.cahier-title,.course-title')?.textContent?.trim(); return { vide, titre: titre || 'Ton cahier', meta: ctx.meta.textContent }; },
        pixel: (s, w, h) => [px(...dim(w, h), put => {
          const livres = [[5, 6, 20, 2], [12, 5, 24, 1], [18, 7, 18, 2], [26, 6, 27, -1], [33, 7, 22, 0], [41, 5, 17, 0], [47, 6, 25, 0]];
          livres.forEach(([x, lw, lh, g]) => { for (let i = 0; i < lw; i++) for (let j = 0; j < lh; j++) put(x + i, 44 - j, s.vide ? GRIS[0] : g < 0 ? OR : GRIS[g]); });
          cadre(put, 55, 26, 6, 19, GRIS[1], 2); glyphe(put, '+', 56, 33, GRIS[2]);
          for (let x = 3; x < 66; x++) put(x, 45, GRIS[3]);
        }), mono(s.vide ? 'Importe ton premier cours' : court(s.titre, 26), 'left:14px;top:14px;font-size:15px'), tag('Cahier', s.vide ? 'vide' : court(s.meta || 'en cours', 14)), bouton(s.vide ? 'Importer ▸' : 'Reprendre ▸', () => ([...ctx.body.querySelectorAll('button')].find(x => /Importer un cours|Ouvrir|Reprendre/.test(x.textContent)) ?? { click: ctx.open }).click())],
      };
    },
    semaine(ctx) {
      return {
        evenement: 'renzvi:donnees',
        etat: () => { const j = semaine(ctx.focusLogs()); return { j, total: j.reduce((a, b) => a + b, 0), auj: (new Date().getDay() + 6) % 7 }; },
        pixel: (s, w, h) => { const max = Math.max(30, ...s.j); return [px(...L, (put, W, H) => { s.j.forEach((m, i) => { const x = 20 + i * 5, hh = Math.max(1, Math.round(m / max * 20)); for (let y = 0; y < hh; y++) for (let k = 0; k < 3; k++) put(x + k, H - 4 - y, i === s.auj ? OR : m ? GRIS[1 + (y > 10 ? 1 : 0)] : GRIS[0]); }); for (let i = 0; i < 7; i++) put(21 + i * 5, H - 2, i === s.auj ? OR : GRIS[0]); }), big(hm(s.total).replace(' h ', 'h').replace(' min', 'm')), tag('Semaine', 'focus')]; },
        glow: (s, w, h) => { const max = Math.max(30, ...s.j); const pts = s.j.map((m, i) => [i / 6 * w, h - 24 - m / max * (h * .55)]); const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' '); const [ax, ay] = pts[s.auj]; return [svg(w, h, `<path d="${d} V${h} H0Z" fill="rgb(255 255 255/.16)"/><path d="${d}" fill="none" stroke="rgb(255 255 255/.55)" stroke-width="2"/><line x1="${ax}" y1="0" x2="${ax}" y2="${h}" stroke="rgb(255 255 255/.45)" stroke-width="1.5"/><circle cx="${ax}" cy="${ay}" r="7" fill="#fff" stroke="#2a68e6" stroke-width="3"/>`), div('t-labl', 'Temps de focus'), div('t-big2', hm(s.total)), div('t-sous', 'cette semaine')]; },
        minimal: (s, w, h) => { const max = Math.max(30, ...s.j); const barres = div('t-barres'); s.j.forEach((m, i) => { const b = document.createElement('i'); b.style.height = `${Math.max(8, m / max * (h - 70))}px`; b.style.background = i === s.auj ? V : m ? '#3a3a3e' : '#2a2a2d'; barres.append(b); }); const chiffre = div('t-chiffre'); chiffre.append(div('t-big2', hm(s.total)), div('t-k', 'cette semaine')); return [div('t-ttl', 'Temps de focus'), chiffre, barres]; },
      };
    },
    taches(ctx) {
      return {
        evenement: 'renzvi:donnees',
        etat: () => { const l = items(ctx, 'taches').filter(t => t && typeof t.text === 'string'); return { faites: l.filter(t => t.done).length, total: l.length, reste: l.filter(t => !t.done).slice(0, 3) }; },
        pixel: s => {
          const liste = div('t-liste');
          for (const t of s.reste) {
            // La case coche la vraie tâche : on clique la case du widget qui porte le même texte.
            const b = bouton('', () => [...ctx.body.querySelectorAll('label')].find(l => l.textContent.trim() === t.text.trim())?.querySelector('input')?.click(), 't-tache');
            b.append(document.createElement('i'), Object.assign(document.createElement('span'), { textContent: court(t.text, 24) }));
            b.ariaLabel = `Cocher « ${t.text} »`;
            liste.append(b);
          }
          return [px(...L, put => anneauPx(put, 12, 12, 8.5, s.total ? s.faites / s.total : 0, OR, GRIS[0])), big(`${s.faites}/${s.total}`, 'left:34px;bottom:62px;font-size:22px'), liste, tag('Tâches', `${s.total - s.faites} à faire`)];
        },
      };
    },
    revisions(ctx) {
      return {
        etat: () => ({ n: /Crée des cartes/.test(ctx.body.innerText) ? 0 : nombre(ctx.meta.textContent) }),
        pixel: s => [px(...S, put => { cadre(put, 11, 3, 16, 11, GRIS[0]); cadre(put, 8, 5, 16, 11, GRIS[1]); for (let i = 0; i < 16; i++) for (let j = 0; j < 11; j++) put(5 + i, 7 + j, i === 0 || j === 0 || i === 15 || j === 10 ? GRIS[3] : '#f2f2f0'); glyphe(put, '?', 10, 9, s.n ? OR : GRIS[1]); }), big(String(s.n)), tag('À revoir', 'cartes')],
      };
    },
    cartes(ctx) {
      return {
        etat: () => ({ n: /Crée ta première carte/.test(ctx.body.innerText) ? 0 : nombre(ctx.meta.textContent), meta: ctx.meta.textContent }),
        pixel: s => [px(...S, put => { cadre(put, 6, 3, 21, 17, GRIS[3]); glyphe(put, '?', 11, 5, s.n ? OR : GRIS[1], 2); }), big(String(s.n)), tag('Cartes', s.n ? court(s.meta, 14) : 'à créer')],
      };
    },
    // Mon espace Study : une étoile par chapitre (jusqu'à 14), reliées cours par cours dans l'ordre.
    etude(ctx) {
      return {
        etat: () => { const t = ctx.body.querySelector('.etude-sum')?.textContent ?? ''; const cours = +(/(\d+) cours/.exec(t)?.[1] ?? 0), chap = +(/(\d+) chapitre/.exec(t)?.[1] ?? 0); return { cours, chap, vide: !cours }; },
        clic: () => ctx.body.querySelector('.etude-foot .primary')?.click(),
        pixel: s => [px(...L, (put, W, H) => { const pts = etoiles(Math.max(s.chap, 5), W, H - 8); pts.forEach((p, i) => { if (i && i < s.chap) relier(put, pts[i - 1], p, GRIS[1]); }); pts.forEach((p, i) => { const c = i < s.chap ? OR : GRIS[0]; put(p.x, p.y, c); if (i < s.chap) { put(p.x - 1, p.y, c); put(p.x + 1, p.y, c); put(p.x, p.y - 1, c); put(p.x, p.y + 1, c); } }); }), big(String(s.chap)), tag('Mon espace', s.vide ? 'à remplir' : `${s.cours} cours`)],
      };
    },
    habitudes(ctx) {
      return {
        evenement: 'renzvi:donnees',
        etat: () => {
          const l = items(ctx, 'habitudes').filter(h => h && typeof h.name === 'string').slice(0, 2);
          const serie = h => { let n = 0; while ((h.days || []).includes(jour(-n))) n++; return n; };
          // Les 7 derniers jours, aujourd'hui à droite.
          return { l: l.map(h => ({ nom: h.name, faits: Array.from({ length: 7 }, (_, i) => (h.days || []).includes(jour(i - 6))), serie: serie(h) })) };
        },
        pixel: s => [px(...L, put => { s.l.forEach((h, r) => { for (let d = 0; d < 7; d++) { const x = 36 + d * 4, y = 5 + r * 6; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) put(x + a, y + b, h.faits[d] ? OR : GRIS[0]); if (d === 6) cadre(put, x - 1, y - 1, 5, 5, GRIS[3]); } }); }),
          ...s.l.map((h, r) => mono(court(h.nom.toUpperCase(), 11), `left:14px;top:${25 + r * 30}px`)), big(`${s.l[0]?.serie ?? 0}j`), tag('Habitudes', 'série')],
      };
    },
    notes(ctx) {
      const fiche = div('t-fiche');
      let vu;
      return {
        evenement: 'renzvi:donnees',
        // Une fiche Notion : la face montre la vraie page (couverture, icône, titre) à la place du dessin.
        vraie: () => {
          const page = ctx.body.querySelector('.nn-page:not([hidden])');
          if (page && page.outerHTML !== vu) {
            vu = page.outerHTML;
            fiche.replaceChildren(page.cloneNode(true));
            fiche.querySelector('.nn-corps').inert = true; // une copie : le titre se lit, rien dedans ne prend le focus
          }
          return page && fiche;
        },
        etat: () => { const t = texteNotes(ctx); const lignes = t.split('\n').filter(x => x.trim()); return { mot: (lignes[0] || '').trim().split(/\s+/)[0] || 'Vide', n: lignes.length }; },
        pixel: s => [px(...S, put => { [[20, 3], [26, 1], [15, 1], [23, 1], [11, 0]].slice(0, Math.max(1, s.n)).forEach(([l, g], j) => { for (let i = 0; i < l; i++) put(4 + i, 4 + j * 3, GRIS[g]); }); put(28, 4, OR); put(29, 4, OR); }), big(court(s.mot, 7), 'font-size:24px'), tag('Notes', `${s.n} ligne${s.n > 1 ? 's' : ''}`)],
      };
    },
    quiz(ctx) {
      return {
        etat: () => { const m = /(\d+)\s*\/\s*(\d+)/.exec(ctx.meta.textContent); return m ? { ok: +m[1], tot: +m[2] } : null; },
        pixel: s => [px(...S, put => { for (let i = 0; i < 10; i++) for (let j = 0; j < 11; j++) for (let k = 0; k < 2; k++) put(2 + i * 3 + k, 4 + j, s && i < Math.round(s.ok / Math.max(1, s.tot) * 10) ? OR : GRIS[0]); }), big(s ? `${s.ok}/${s.tot}` : '0/0'), tag('Quiz', s ? 'dernier' : 'à créer')],
      };
    },
    raccourcis(ctx) {
      return {
        evenement: 'renzvi:donnees',
        etat: () => ({ l: items(ctx, 'raccourcis').filter(l => l && /^https?:\/\//.test(l.url || '')).slice(0, 2) }),
        pixel: s => {
          const tuiles = s.l.map((l, i) => { const a = Object.assign(document.createElement('a'), { className: 't-tuile', href: l.url, target: '_blank', rel: 'noopener noreferrer' }); a.style.left = `${25 + i * 70}px`; a.append(div('t-lettre', (l.label || l.url).trim()[0]?.toUpperCase() || '?'), div('', court((l.label || '').toUpperCase(), 9))); a.ariaLabel = l.label || l.url; return a; });
          const plus = bouton('', () => ctx.open(), 't-tuile t-tuile-plus'); plus.style.left = `${25 + s.l.length * 70}px`; plus.append(div('t-lettre', '+'), div('', 'AJOUTER')); plus.ariaLabel = 'Ajouter un raccourci';
          return [px(...L, () => {}), ...tuiles, plus, tag('Raccourcis', `${s.l.length} lien${s.l.length > 1 ? 's' : ''}`)];
        },
      };
    },
    respiration(ctx) {
      return {
        etat: () => {
          const go = vrai(ctx, /Commencer|Arrêter/), mot = /\b(Inspire|Expire|Bloque|Retiens)\b/.exec(ctx.body.innerText)?.[1];
          return { on: !!go && /Arrêter/.test(go.ariaLabel || go.textContent), mot, duree: presse(ctx, /min/) ?? '3 min' };
        },
        // Toute la carte est la respiration : un clic lance ou arrête la vraie séance.
        clic: () => vrai(ctx, /Commencer|Arrêter/)?.click(),
        pixel: s => {
          const choix = div('t-choix');
          for (const n of ['1 min', '3 min', '5 min']) { const b = bouton(n.toUpperCase(), () => vrai(ctx, new RegExp(`^${n}$`))?.click(), 't-pill'); b.setAttribute('aria-pressed', String(s.duree === n)); b.disabled = s.on; choix.append(b); }
          return [px(...XL, put => { const cx = 34, cy = 28; for (let y = 0; y < 60; y++) for (let x = 0; x < 69; x++) { const d = Math.hypot(x - cx, y - cy); if (d <= 8) put(x, y, d < 5 ? '#f0b440' : OR); else if (d > 12 && d <= 14) put(x, y, s.on ? OR : GRIS[1]); else if (d > 18 && d <= 19.5 && (x + y) % 2) put(x, y, GRIS[0]); } }),
            big(s.on ? s.mot || 'Respire' : 'Prêt ?'), Object.assign(tag('Respiration', s.duree), { style: 'top:16px;bottom:auto' }), choix];
        },
      };
    },
    ambiance(ctx) {
      // Les sons sont des volumes : on passe par les pastilles de la face Illustratif, qui allument le son et lancent l'ambiance.
      const pastilles = () => ctx.body.parentNode?.querySelector(':scope > .f-sons');
      const NOMS = { Pluie: 'Pluie', Vent: 'Vent', Feu: 'Feu de bois', Avion: "Cabine d'avion", Bruit: 'Bruit blanc' };
      return {
        voir: () => [pastilles()].filter(Boolean),
        etat: () => ({ sons: SONS.map(([n]) => { const i = [...(pastilles()?.querySelectorAll('button') ?? [])].find(b => b.ariaLabel === NOMS[n]); return { n, i, on: i?.getAttribute('aria-pressed') === 'true' }; }) }),
        pixel: s => {
          const nb = s.sons.filter(x => x.on).length;
          const tuiles = s.sons.map((x, k) => { const b = bouton('', () => x.i?.click(), 't-son'); b.style.left = `${20 + k * 65}px`; b.setAttribute('aria-pressed', String(x.on)); b.ariaLabel = x.n; b.append(icone(x.n, x.on ? OR : GRIS[2]), div('', x.n.toUpperCase())); return b; });
          return [px(...L, put => s.sons.forEach((x, k) => { const X = 4 + k * 13; cadre(put, X, 3, 10, 10, x.on ? OR : GRIS[1]); if (x.on) for (let c = 0; c < 3; c++) for (let j = 0; j < 2 + ((c * 7 + k) % 3); j++) put(X + 3 + c * 2, 18 - j, OR); })),
            ...tuiles, tag('Ambiance', nb ? `${nb} son${nb > 1 ? 's' : ''}` : 'silence')];
        },
      };
    },
    playlist(ctx) {
      return {
        etat: () => { const vide = !!vrai(ctx, /^Ajouter$/) && !ctx.body.querySelector('iframe,img'); const titre = ctx.body.querySelector('h3,strong,.pl-title')?.textContent.trim(); return { vide, titre }; },
        pixel: s => [px(...L, put => { trame(put, 3, 3, 26, 26, 2); [3, 5, 2, 6, 4, 3, 5, 2].forEach((h, i) => { for (let j = 0; j < h; j++) put(34 + i * 2, 20 - j, !s.vide && i < 5 ? OR : GRIS[1]); }); }),
          mono(s.vide ? 'Ta playlist' : court(s.titre || 'Ta playlist', 18), 'left:170px;top:18px;font-size:14px'),
          mono(s.vide ? 'SPOTIFY OU YOUTUBE' : 'EN LECTURE', 'left:170px;top:38px;font-size:9px;color:#555'),
          ...(s.vide ? [bouton('Ajouter ▸', () => ctx.open())] : []), tag('Playlist', s.vide ? 'à ajouter' : 'prête')],
      };
    },
    lecture(ctx) {
      return {
        evenement: 'renzvi:donnees',
        etat: () => { const d = ctx.peer('lecture') ?? {}, b = d.book; const q = Array.isArray(d.quotes) ? d.quotes.at(-1)?.text : ''; return b?.title ? { titre: b.title, auteur: b.author ?? '', page: +b.page || 0, pages: +b.pages || 0, q } : null; },
        pixel: s => {
          const pct = s && s.pages ? Math.round((s.page / s.pages) * 100) : 0;
          return [px(...L, put => { for (let i = 0; i < 16; i++) for (let j = 0; j < 24; j++) put(4 + i, 3 + j, !s ? (i === 0 || i === 15 || j === 0 || j === 23 ? GRIS[1] : null) : i < 2 ? GRIS[3] : i === 15 || j === 0 || j === 23 ? GRIS[2] : '#f2f2f0'); if (s) for (let i = 5; i < 17; i++) { put(i, 7, GRIS[3]); if (i < 14) put(i, 9, GRIS[3]); } for (let x = 26; x < 66; x++) put(x, 14, x < 26 + 40 * pct / 100 ? OR : GRIS[0]); }),
            ...(s ? [mono(court(s.titre.replace(/^(Le|La|Les|L’|L')\s*/i, ''), 22), 'left:130px;top:20px;font-size:13px'), mono(`${court(s.auteur.split(' ').at(-1).toUpperCase(), 12)} · P. ${s.page}/${s.pages}`, 'left:130px;top:40px;font-size:9px;color:#555'),
              ...(s.q ? [mono(`« ${court(s.q, 26)} »`, 'left:130px;top:92px;font-size:10px;font-style:italic')] : []), big(`${pct}%`, 'left:130px'), tag('Lecture', 'en cours')]
              : [mono('Aucun livre', 'left:130px;top:20px;font-size:13px'), bouton('Ajouter ▸', () => ctx.open()), tag('Lecture', 'à choisir')])];
        },
      };
    },
    pause(ctx) {
      return {
        etat: () => ({ on: !!vrai(ctx, /Arrêter la pause/)?.offsetParent }),
        pixel: () => [px(...S, (put, Wc) => { for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) + Math.abs(y) <= 4 && x * x + y * y <= 10) put(23 + x, 6 + y, OR); for (let x = 0; x < Wc; x++) { const h1 = 8 + Math.round(5 * Math.sin(x * .35)), h2 = 4 + Math.round(2 * Math.sin(x * .6 + 1)); for (let j = 0; j < h1; j++) put(x, 21 - j, j < h2 ? GRIS[3] : GRIS[1]); } }),
          big('20s'), tag('Pause', 'au loin')],
        // Un clic lance la vraie pause « Regarder au loin » et ouvre son décompte.
        clic: () => { vrai(ctx, /^Regarder au loin/)?.click(); ctx.open(); },
      };
    },
    jardin(ctx) {
      return {
        etat: () => { const e = [...ctx.body.querySelectorAll('button')].filter(b => /^Emplacement \d/.test(b.ariaLabel || '')); return { plantes: e.filter(b => !/libre/.test(b.ariaLabel)).length, places: e.length || 6 }; },
        pixel: s => [px(...S, put => { for (let j = 0; j < 12; j++) put(16, 7 + j, s.plantes ? GRIS[3] : GRIS[0]); [[[17, 9], [18, 8], [19, 8], [20, 7], [18, 9], [19, 9]], [[15, 12], [14, 11], [13, 11], [12, 10], [14, 12], [13, 12]], [[17, 5], [16, 5], [17, 4], [16, 6]]].forEach((f, k) => { if (k < s.plantes + 1) f.forEach(([x, y]) => put(x, y, k === 0 && s.plantes ? OR : GRIS[1])); }); for (let i = 0; i < 12; i++) put(10 + i, 19, GRIS[3]); for (let j = 0; j < 4; j++) for (let i = 1 + j * .3; i < 11 - j * .3; i++) put(10 + i, 20 + j, GRIS[2]); }),
          big(`${s.plantes}/${s.places}`), tag('Jardin', s.plantes ? 'plantes' : 'à planter')],
      };
    },
    inspiration(ctx) {
      return {
        etat: () => ({ n: +(/(\d+)\s*\//.exec(ctx.meta.textContent)?.[1] ?? 0) }),
        pixel: s => [px(...L, put => [[3, 3, 1], [24, 2, 5], [45, 4, 9]].forEach(([x, y, g], k) => { cadre(put, x, y, 20, 18, k < s.n ? GRIS[3] : GRIS[0], k < s.n ? 1 : 2); if (k < s.n) trame(put, x + 2, y + 2, 16, 11, g); })),
          ...(s.n ? [] : [bouton('Ajouter ▸', () => vrai(ctx, /Ajouter une photo/)?.click())]), tag('Inspiration', `${s.n} image${s.n > 1 ? 's' : ''}`)],
      };
    },
    cinq(ctx) {
      return {
        etat: () => ({}),
        pixel: () => [px(...S, put => { cadre(put, 9, 3, 15, 15, GRIS[3]); [[12, 6], [20, 6], [16, 10], [12, 14], [20, 14]].forEach(([x, y]) => { put(x, y, OR); put(x + 1, y, OR); put(x, y + 1, OR); put(x + 1, y + 1, OR); }); }), big('5:00'), tag('Au hasard', 'tirer')],
        // Le dé : un clic tire une vraie activité et l'ouvre.
        clic: () => { vrai(ctx, /Propose-moi/)?.click(); ctx.open(); },
      };
    },
    fenetre(ctx) {
      return {
        etat: () => ({ scene: presse(ctx, /^(Pluie|Forêt|Cheminée)$/) ?? 'Pluie', pause: /Reprendre/.test(vrai(ctx, /^(Pause|Reprendre)$/)?.textContent ?? '') }),
        pixel: s => {
          let germe = 3; const alea = () => (germe = (germe * 16807) % 2147483647) / 2147483647;
          return [px(...L, (put, Wc) => { cadre(put, 3, 2, Wc - 6, 20, GRIS[3]); for (let j = 2; j < 22; j++) put(Wc / 2 | 0, j, GRIS[3]); for (let i = 3; i < Wc - 3; i++) put(i, 12, GRIS[3]);
            if (s.scene === 'Forêt') for (let k = 0; k < 9; k++) { const x = 6 + k * 7, h = 4 + (k * 5) % 5; for (let j = 0; j < h; j++) for (let i = -((h - j) >> 1); i <= (h - j) >> 1; i++) if (x + i !== (Wc / 2 | 0)) put(x + i, 20 - j, j < 2 ? GRIS[3] : GRIS[2]); }
            else if (s.scene === 'Cheminée') for (let k = 0; k < 30; k++) { const x = 20 + Math.floor(alea() * 30), y = 13 + Math.floor(alea() * 8); if (x !== (Wc / 2 | 0)) put(x, y, y > 17 ? OR : '#efc77a'); }
            else for (let k = 0; k < 40; k++) { const x = 5 + Math.floor(alea() * (Wc - 10)), y = 4 + Math.floor(alea() * 15); if (x !== (Wc / 2 | 0) && y !== 12 && y !== 11) { put(x, y, GRIS[2]); put(x, y + 1, GRIS[1]); } } }),
            tag('Fenêtre', s.pause ? 'en pause' : s.scene.toLowerCase())];
        },
      };
    },
    puzzle(ctx) {
      return {
        etat: () => { const p = [...ctx.body.querySelectorAll('button')].map(b => /Pièce (\d+), ligne (\d+), colonne (\d+)/.exec(b.ariaLabel || '')).filter(Boolean); const cols = Math.max(3, ...p.map(m => +m[3])); return { bien: p.filter(m => +m[1] === (m[2] - 1) * cols + +m[3]).length, total: p.length || 8, cases: p.map(m => ({ n: +m[1], r: +m[2], c: +m[3], ok: +m[1] === (m[2] - 1) * cols + +m[3] })) }; },
        pixel: s => [px(...S, put => { for (let t = 0; t < 9; t++) { const r = Math.floor(t / 3) + 1, c = (t % 3) + 1, x = 7 + (t % 3) * 7, y = 2 + Math.floor(t / 3) * 7, piece = s.cases.find(q => q.r === r && q.c === c); if (!piece) { cadre(put, x, y, 6, 6, GRIS[0], 2); continue; } for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) put(x + i, y + j, piece.ok ? OR : GRIS[(t + i + j) % 3]); } }),
          tag('Puzzle', `${s.bien} / ${s.total}`)],
      };
    },
    heure() {
      return {
        tick: 1000,
        etat: () => { const d = new Date(); return { h: d.getHours(), m: d.getMinutes(), t: d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }; },
        pixel: s => [px(...S, put => { const cx = 16, cy = 14; for (let a = 0; a < 360; a += 6) put(cx + Math.sin(a * Math.PI / 180) * 12, cy - Math.cos(a * Math.PI / 180) * 12, a % 90 === 0 ? GRIS[3] : GRIS[0]); const main = (deg, l, f) => ligne(put, cx, cy, cx + Math.sin(deg * Math.PI / 180) * l, cy - Math.cos(deg * Math.PI / 180) * l, f); main((s.h % 12) * 30 + s.m / 2, 6, GRIS[3]); main(s.m * 6, 10, OR); put(cx, cy, '#1a1a1a'); }), tag('Heure', s.t)],
      };
    },
    guide(ctx) {
      return {
        etat: () => { const m = /(\d+)\s*\/\s*(\d+)/.exec(ctx.meta.textContent); const titre = ctx.body.querySelector('.guide-step.now > b')?.textContent.trim() || (m && +m[1] >= +m[2] ? 'Tout est prêt' : ''); return { k: m ? +m[1] : 1, n: m ? +m[2] : 4, titre }; },
        pixel: s => [px(...S, put => { const pas = Math.max(2, s.n), x0 = 4, ecart = Math.floor(24 / (pas - 1)); for (let i = 0; i < pas; i++) { const x = x0 + i * ecart, f = i + 1 < s.k ? GRIS[3] : i + 1 === s.k ? OR : null; if (f) { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) put(x + a, 7 + b, f); } else cadre(put, x, 7, 4, 4, GRIS[1]); if (i < pas - 1) for (let k = x + 5; k < x + ecart - 1; k += i + 1 < s.k ? 1 : 2) put(k, 9, i + 1 < s.k ? GRIS[3] : GRIS[0]); } }), big(`${s.k}/${s.n}`), tag('Guide', s.titre.replace(/^\d+\s*/, '').toLowerCase())],
      };
    },
  };

  // Glow (maquette study.html) : une couleur pleine par widget (fond dans themes.css), gros texte blanc, une lumière sur l'instant présent.
  // Chaque dessin reçoit l'état lu par la face Pixel du même widget, et ctx pour cliquer les vrais contrôles.
  const g = (cls, text, style) => Object.assign(div(cls, text), { style });
  const el = (tag, style, text) => Object.assign(document.createElement(tag), { style, textContent: text ?? '' });
  const ajouter = ctx => bouton('Ajouter', () => ctx.open());
  const GLOW = {
    compte: (s, w, h, ctx) => {
      if (!s) return [g('t-lab', 'Compte', 'color:#ffb4a3'), g('t-big2', '—', 'top:30px;font-size:64px;line-height:1'), g('t-foot', 'à ajouter', 'color:#ffb4a3'), ajouter(ctx)];
      const pts = g('', '', 'left:20px;bottom:20px;display:flex;gap:4px');
      for (let i = 0; i < Math.max(1, Math.min(12, s.jours)); i++) pts.append(el('i', `width:6px;height:6px;border-radius:3px;background:${i ? 'rgb(255 255 255/.28)' : '#fff;box-shadow:0 0 10px 2px #ffb4a3'}`));
      return [g('t-big2', String(s.jours), 'top:30px;font-size:64px;line-height:1'), g('t-foot', s.jours > 1 ? 'jours' : 'jour', 'bottom:auto;top:98px;color:#ffb4a3'), g('t-lab', court(s.titre, 18), 'color:#ffb4a3;max-width:50%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'), pts];
    },
    cahier: (s, w, h, ctx) => {
      const hs = [120, 140, 110, 150, 128, 100, 136], k = Math.min(1, (h - 120) / 240), base = h - 128;
      const livres = hs.map((hh, i) => { const x = 26 + i * 40, y = base - hh * k; return i === 3 && !s.vide ? `<rect x="${x}" y="${y}" width="30" height="${hh * k}" rx="6" fill="#8ff5e4" opacity=".6" style="filter:blur(6px)"/><rect x="${x}" y="${y}" width="30" height="${hh * k}" rx="6" fill="#b9fff2"/>` : `<rect x="${x}" y="${y}" width="30" height="${hh * k}" rx="6" fill="rgb(255 255 255/${s.vide ? .12 : .18 + (i % 3) * .1})"/>`; }).join('');
      const go = bouton(s.vide ? 'Importer' : 'Reprendre', () => ([...ctx.body.querySelectorAll('button')].find(x => /Importer un cours|Ouvrir|Reprendre/.test(x.textContent)) ?? { click: ctx.open }).click());
      go.style.color = '#0b4f49';
      return [svg(w, h, `${h > 260 ? livres : ''}<line x1="16" y1="${base + 4}" x2="${w - 16}" y2="${base + 4}" stroke="rgb(255 255 255/.4)" stroke-width="2" stroke-linecap="round"/>`),
        g('t-labl', s.vide ? 'Cahier' : `Cahier · ${court(s.meta || 'en cours', 20)}`, 'color:#8ff5e4'),
        g('', s.vide ? 'Importe ton premier cours' : court(s.titre, 26), 'left:20px;right:20px;bottom:70px;font:700 22px var(--sans);letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'),
        g('', s.vide ? 'PDF, photo ou Google Drive' : 'Reprends où tu t’es arrêté', 'left:20px;bottom:50px;font:400 13px var(--sans);opacity:.75'), go];
    },
    taches: (s, w, h, ctx) => {
      const r = Math.min(44, h * .27), cx = 20 + r + 12, cy = h / 2;
      const liste = g('t-gliste', '', `left:${cx + r + 26}px;top:46px;right:14px`);
      for (const t of s.reste) {
        const b = bouton('', () => [...ctx.body.querySelectorAll('label')].find(l => l.textContent.trim() === t.text.trim())?.querySelector('input')?.click(), 't-tache');
        b.append(document.createElement('i'), Object.assign(document.createElement('span'), { textContent: court(t.text, 26) }));
        b.ariaLabel = `Cocher « ${t.text} »`;
        liste.append(b);
      }
      if (!s.total) liste.append(el('span', 'font:600 13px var(--sans);opacity:.75', 'Rien à faire pour l’instant'));
      return [svg(w, h, anneau(cx, cy, r, 10, s.total ? s.faites / s.total : 0, '#ffc56b', '#ffe0a8')), g('', `${s.faites}/${s.total}`, `left:${cx - 40}px;width:80px;top:${cy - 14}px;text-align:center;font:700 22px var(--sans)`), liste,
        g('', 'Tâches', `left:${cx + r + 26}px;top:20px;font:800 11px var(--sans);letter-spacing:.05em;text-transform:uppercase;color:#ffd08a`)];
    },
    revisions: s => {
      const pile = g('', '', 'left:34px;top:46px;width:100px;height:64px');
      [[-9, .25], [6, .45]].forEach(([r, o]) => pile.append(el('i', `position:absolute;inset:0;border-radius:12px;background:rgb(255 255 255/${o});transform:rotate(${r}deg)`)));
      pile.append(el('b', 'position:absolute;inset:0;border-radius:12px;background:#fff;color:#a8236c;display:flex;align-items:center;justify-content:center;font:800 30px var(--sans);box-shadow:0 0 28px rgb(255 160 210/.7)', String(s.n)));
      return [g('t-lab', 'Révisions', 'font-size:11px;top:14px;right:16px;color:#ffc2e2'), pile, g('t-foot', s.n ? 'à revoir' : 'rien à revoir', 'color:#ffc2e2')];
    },
    etude: (s, w, h) => {
      const pts = etoiles(Math.max(s.chap, 5), w, h - 60);
      const lignes = pts.map((p, i) => i && i < s.chap ? `<line x1="${pts[i - 1].x}" y1="${pts[i - 1].y + 20}" x2="${p.x}" y2="${p.y + 20}" stroke="rgb(196 190 255/.5)" stroke-width="1.5"/>` : '').join('');
      const astres = pts.map((p, i) => i < s.chap ? `<circle class="t-scint" style="animation-delay:${(i * .37) % 2.4}s" cx="${p.x}" cy="${p.y + 20}" r="9" fill="#a5b4fc" opacity=".35"/><circle cx="${p.x}" cy="${p.y + 20}" r="3.5" fill="#fff"/>` : `<circle cx="${p.x}" cy="${p.y + 20}" r="2" fill="rgb(255 255 255/.3)"/>`).join('');
      return [g('t-lab', 'Mon espace', 'color:#c4beff'), svg(w, h, lignes + astres), g('', s.vide ? 'Ton ciel est vide' : `${s.chap} étoiles`, 'left:20px;bottom:38px;font:700 20px var(--sans)'), g('', s.vide ? 'Importe un cours' : `${s.cours} cours`, 'left:20px;bottom:18px;font:400 12px var(--sans);opacity:.8')];
    },
    cartes: s => [g('t-lab', 'Flashcards', 'font-size:11px;top:14px;right:16px;color:#c4beff'),
      g('', '?', `left:30px;top:42px;width:108px;height:70px;border-radius:12px;background:#fff;color:#2a218f;display:flex;align-items:center;justify-content:center;font:400 44px Georgia,serif;box-shadow:0 0 34px rgb(150 140 255/${s.n ? .8 : .3})`),
      g('t-foot', s.n ? court(`${s.n} · ${s.meta}`, 22) : 'à créer', 'color:#c4beff')],
    habitudes: (s, w, h, ctx) => {
      if (!s.l.length) return [g('t-labl', 'Habitudes', 'color:#a5f3fc'), g('', 'Une habitude par jour', 'left:20px;top:46px;font:700 18px var(--sans)'), ajouter(ctx)];
      const grille = g('', '', 'left:20px;top:44px;display:grid;grid-template-columns:80px repeat(7,22px);column-gap:8px;row-gap:12px;align-items:center;font:600 13px var(--sans)');
      grille.append(el('span', ''));
      for (let i = 0; i < 7; i++) grille.append(el('span', `text-align:center;font-size:10px;opacity:${i === 6 ? 1 : .6}`, new Date(`${jour(i - 6)}T12:00`).toLocaleDateString('fr-FR', { weekday: 'narrow' }).toUpperCase()));
      for (const x of s.l) { grille.append(el('span', 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap', x.nom)); x.faits.forEach((f, d) => grille.append(el('i', `width:22px;height:22px;border-radius:11px;${f ? 'background:#fff;box-shadow:0 0 12px #67e8f9' : 'background:rgb(255 255 255/.16)'}${d === 6 ? ';outline:2px solid #fff;outline-offset:3px' : ''}`))); }
      const top = s.l[0];
      return [g('t-labl', 'Habitudes', 'color:#a5f3fc'), grille, g('t-foot', top.serie ? `${court(top.nom, 14)} · ${top.serie} jour${top.serie > 1 ? 's' : ''} de suite` : `${court(top.nom, 14)} · à commencer`, 'color:#a5f3fc')];
    },
    notes: (s, w, h, ctx) => {
      const lignes = texteNotes(ctx).split('\n').map(x => x.trim()).filter(Boolean);
      const post = g('', '', 'left:18px;right:18px;top:20px;bottom:20px;border-radius:10px 20px 10px 10px;background:#fff3a6;color:#3a3110;padding:10px 12px;font:400 11px/19px var(--sans);transform:rotate(-3deg);box-shadow:0 0 34px rgb(255 230 120/.35);overflow:hidden');
      post.append(el('b', 'display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', lignes[0] || 'Vide'));
      for (const l of lignes.slice(1, 4)) post.append(el('div', 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis', `— ${l.replace(/^[-—•*]+\s*/, '')}`));
      if (!lignes.length) post.append(el('div', '', 'Écris une idée'));
      return [post];
    },
    quiz: s => {
      const barre = g('', '', 'left:20px;right:20px;bottom:22px;display:flex;gap:4px'), on = s ? Math.round(s.ok / Math.max(1, s.tot) * 10) : 0;
      for (let i = 0; i < 10; i++) barre.append(el('i', `flex:1;height:12px;border-radius:4px;background:${i < on ? '#fff;box-shadow:0 0 10px #a99cff' : 'rgb(255 255 255/.2)'}`));
      const big = g('t-big2', s ? String(s.ok) : '—', 'top:44px;font-size:40px');
      if (s) big.append(el('span', 'opacity:.5', `/${s.tot}`));
      return [g('t-lab', 'Quiz', 'font-size:11px;top:14px;right:16px;color:#cfc8ff'), big, barre];
    },
    raccourcis: (s, w, h, ctx) => {
      const tuile = (lettre, fond, label) => { const t = document.createElement('span'); t.style.cssText = `width:62px;height:62px;border-radius:18px;display:flex;align-items:center;justify-content:center;font:700 24px var(--sans);${fond}`; t.textContent = lettre; return [t, el('span', '', label)]; };
      const rang = g('t-grang', '', 'left:20px;top:44px;display:flex;gap:22px;font:600 11px var(--sans)');
      s.l.forEach((l, i) => { const a = Object.assign(document.createElement('a'), { className: 't-gtuile', href: l.url, target: '_blank', rel: 'noopener noreferrer' }); a.ariaLabel = l.label || l.url; a.append(...tuile((l.label || l.url).trim()[0]?.toUpperCase() || '?', i ? 'background:linear-gradient(160deg,rgb(255 255 255/.28),rgb(255 255 255/.08));color:#fff' : 'background:#fff;color:#111;box-shadow:0 0 24px rgb(255 255 255/.35)', court(l.label || '', 9))); rang.append(a); });
      const plus = bouton('', () => ctx.open(), 't-gtuile'); plus.ariaLabel = 'Ajouter un raccourci'; plus.append(...tuile('+', 'box-shadow:inset 0 0 0 1.5px rgb(255 255 255/.35);font-weight:300;color:#fff', 'Ajouter')); rang.append(plus);
      return [g('t-lab', 'Raccourcis', 'color:#bdbdc6'), rang];
    },
    heure: (s, w, h) => {
      const cx = w / 2, cy = h / 2, r = Math.min(w, h) * .37, d = new Date();
      const aig = (deg, l, ep, c, f = '') => `<line x1="${cx}" y1="${cy}" x2="${cx + Math.sin(deg * Math.PI / 180) * l}" y2="${cy - Math.cos(deg * Math.PI / 180) * l}" stroke="${c}" stroke-width="${ep}" stroke-linecap="round" ${f}/>`;
      const sec = d.getSeconds() * 6;
      return [svg(w, h, `<circle cx="${cx}" cy="${cy}" r="${r}" fill="rgb(255 255 255/.06)"/>${[0, 90, 180, 270].map(a => `<circle cx="${cx + Math.sin(a * Math.PI / 180) * r * .84}" cy="${cy - Math.cos(a * Math.PI / 180) * r * .84}" r="3" fill="rgb(255 255 255/.6)"/>`).join('')}${aig((s.h % 12) * 30 + s.m / 2, r * .48, 6, '#fff')}${aig(s.m * 6, r * .74, 4, '#fff')}${aig(sec, r * .8, 4, '#5eead4', 'opacity=".6" style="filter:blur(3px)"')}${aig(sec, r * .8, 2, '#a7fff0')}<circle cx="${cx}" cy="${cy}" r="5" fill="#a7fff0"/>`), g('t-lab', s.t, 'font-size:11px;top:14px;right:16px;color:#5eead4')];
    },
    guide: s => {
      const rang = g('', '', 'left:20px;right:20px;top:58px;display:flex;align-items:center');
      for (let i = 1; i <= s.n; i++) {
        const fait = i < s.k, ici = i === s.k, rond = el('span', `flex:none;width:26px;height:26px;border-radius:13px;display:flex;align-items:center;justify-content:center;${fait ? 'background:#fff' : ici ? 'background:#d9f99d;box-shadow:0 0 18px 4px #a3e635' : 'box-shadow:inset 0 0 0 2px rgb(255 255 255/.4)'}`);
        if (fait) rond.append(svg(14, 14, '<path d="M3 7.5l3 3 5.5-6.5" fill="none" stroke="#2f5208" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'));
        rang.append(rond);
        if (i < s.n) rang.append(el('span', `flex:1;height:2px;background:${fait ? '#fff' : 'rgb(255 255 255/.25)'}`));
      }
      return [g('t-lab', 'Guide', 'font-size:11px;top:14px;right:16px;color:#d9f99d'), rang, g('', `Étape ${s.k} sur ${s.n}`, 'left:20px;bottom:36px;font:700 15px var(--sans)'), g('t-foot', court(s.titre.replace(/^\d+\s*/, ''), 22), 'color:#d9f99d;text-transform:none;letter-spacing:0')];
    },
    // Chill (maquette chill.js).
    respiration: (s, w, h, ctx) => {
      const cx = w / 2, cy = h * .45, r = Math.min(w, h) * .32;
      const seg = g('t-gseg', '', 'left:20px;right:20px;bottom:18px');
      for (const n of ['1 min', '3 min', '5 min']) { const b = bouton(n, () => vrai(ctx, new RegExp(`^${n}$`))?.click(), 't-pill'); b.setAttribute('aria-pressed', String(s.duree === n)); b.disabled = s.on; seg.append(b); }
      return [svg(w, h, `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#7dd3fc" opacity=".14"/><circle cx="${cx}" cy="${cy}" r="${r * .75}" fill="#7dd3fc" opacity=".26"/><circle cx="${cx}" cy="${cy}" r="${r * .52}" fill="#bae6fd" opacity=".9" style="filter:blur(10px)"/><circle cx="${cx}" cy="${cy}" r="${r * .46}" fill="#e0f7ff"/>`),
        g('', s.on ? s.mot || 'Respire' : 'Prêt ?', `left:0;right:0;top:${cy - 14}px;text-align:center;font:700 22px var(--sans);color:#0c4a6e`), g('t-labl', 'Respiration', 'color:#bae6fd'), seg];
    },
    ambiance: s => {
      const rang = g('', '', 'left:20px;right:20px;top:50px;display:flex;justify-content:space-between');
      for (const x of s.sons) {
        const b = bouton('', () => x.i?.click(), 't-gson'); b.ariaLabel = x.n; b.setAttribute('aria-pressed', String(x.on));
        const rond = el('span', ''); rond.append(icone(x.n, x.on ? '#5b21b6' : '#fff'));
        b.append(rond, el('span', '', x.n)); rang.append(b);
      }
      const nb = s.sons.filter(x => x.on).length;
      return [g('t-labl', 'Ambiance sonore', 'color:#d8b4fe'), rang, g('t-foot', nb ? `${nb} son${nb > 1 ? 's' : ''}` : 'silence', 'color:#d8b4fe')];
    },
    // Playlist : juste la pochette et le titre. La pochette vient du serveur d'images du service, et seulement avec l'accord cookies.
    playlist: (s, w, h, ctx) => {
      if (s.vide) return [g('t-lab', 'Playlist', 'color:#fed7aa'), g('', 'Ta playlist', 'left:20px;top:46px;font:700 20px var(--sans)'), g('', 'Spotify ou YouTube', 'left:20px;top:74px;font:400 12px var(--sans);opacity:.8'), ajouter(ctx)];
      const d = ctx.peer('playlist') ?? {}, c = Math.min(h - 32, w * .42), fs = w < 260 ? 14 : w < 340 ? 17 : 20;
      const hote = { spotify: 'i.scdn.co', youtube: 'i.ytimg.com' }[d.provider];
      let src = null;
      try { const u = new URL(d.thumb); if (u.protocol === 'https:' && u.hostname === hote) src = u.href; } catch {}
      const cadre = g('', '', `left:16px;top:16px;width:${c}px;height:${c}px;border-radius:16px;overflow:hidden;background:linear-gradient(150deg,rgb(255 255 255/.28),rgb(255 255 255/.06));box-shadow:0 0 30px rgb(255 140 90/.55);display:flex;align-items:center;justify-content:center`);
      if (src && window.flowzviPlaylistCovers?.()) { const im = Object.assign(document.createElement('img'), { src, alt: '', referrerPolicy: 'no-referrer' }); im.style.cssText = 'width:100%;height:100%;object-fit:cover'; cadre.append(im); }
      else cadre.append(Object.assign(svg(40, 40, '<path d="M15 30V10l18-4v20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="11" cy="30" r="4.5" fill="#fff"/><circle cx="29" cy="26" r="4.5" fill="#fff"/>'), { style: 'width:40px;height:40px' }));
      return [cadre, g('', d.title || s.titre || 'Ta playlist', `left:${c + 28}px;right:14px;top:50%;transform:translateY(-50%);font:700 ${fs}px/1.2 var(--sans);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden`)];
    },
    lecture: (s, w, h, ctx) => {
      if (!s) return [g('t-lab', 'Lecture', 'color:#fcd34d'), g('', 'Aucun livre', 'left:20px;top:46px;font:700 20px var(--sans)'), ajouter(ctx)];
      const pct = s.pages ? Math.round((s.page / s.pages) * 100) : 0;
      const livre = g('', '', 'left:20px;top:16px;width:92px;height:136px;border-radius:4px 10px 10px 4px;background:#f6efe2;color:#3b2a14;box-shadow:inset 6px 0 0 rgb(0 0 0/.12),0 0 30px rgb(255 200 120/.45);padding:14px 8px 10px 14px;font:400 13px/1.15 Georgia,serif;overflow:hidden');
      livre.append(el('div', 'max-height:92px;overflow:hidden', s.titre), el('div', 'position:absolute;left:16px;right:6px;bottom:10px;font:700 9px var(--sans);letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', s.auteur));
      const barre = g('', '', 'left:132px;right:24px;top:82px;height:6px;border-radius:3px;background:rgb(255 255 255/.2)');
      barre.append(el('div', `width:${pct}%;height:6px;border-radius:3px;background:#fde68a;box-shadow:0 0 12px #fcd34d`));
      return [livre, g('t-lab', 'Lecture', 'color:#fcd34d'), g('', s.pages ? `${pct} %` : `p. ${s.page}`, 'left:132px;top:40px;font:700 34px var(--sans)'), barre, ...(s.q ? [g('', `« ${court(s.q, 40)} »`, 'left:132px;right:20px;top:102px;font:italic 16px Georgia,serif;opacity:.9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')] : [])];
    },
    pause: (s, w, h) => [svg(w, h, `<circle cx="${w * .67}" cy="${h * .42}" r="16" fill="#ffd29a" style="filter:blur(6px)"/><circle cx="${w * .67}" cy="${h * .42}" r="11" fill="#fff3dc"/><path d="M0 ${h} L0 ${h * .69} L${w * .24} ${h * .5} L${w * .38} ${h * .62} L${w * .57} ${h * .43} L${w * .79} ${h * .64} L${w} ${h * .55} V${h}Z" fill="rgb(255 255 255/.18)"/><path d="M0 ${h} L0 ${h * .79} L${w * .18} ${h * .7} L${w * .36} ${h * .76} L${w * .57} ${h * .67} L${w * .77} ${h * .75} L${w} ${h * .7} V${h}Z" fill="rgb(40 20 60/.55)"/>`),
      g('t-lab', 'Pause', 'font-size:11px;top:14px;right:16px;color:#fed7aa'), g('', s.on ? 'En pause…' : 'Regarder\nau loin', 'left:18px;top:16px;font:700 15px/1.2 var(--sans);white-space:pre'), g('t-foot', '20 s', 'left:18px;color:#fff')],
    jardin: (s, w, h) => { const cx = w / 2, b = h * .55; return [svg(w, h, `<path d="M${cx} ${b}V${b - 56}" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M${cx} ${b - 32}c0-14 10-24 28-24 0 16-10 25-28 24z" fill="#bef264" opacity=".8" style="filter:blur(5px)"/><path d="M${cx} ${b - 32}c0-14 10-24 28-24 0 16-10 25-28 24z" fill="${s.plantes ? '#d9f99d' : 'rgb(255 255 255/.3)'}"/><path d="M${cx} ${b - 20}c0-12-8-20-22-20 0 14 8 21 22 20z" fill="rgb(255 255 255/.85)"/><path d="M${cx - 20} ${b - 2}h40l-6 30H${cx - 14}z" fill="#fff"/><rect x="${cx - 24}" y="${b - 6}" width="48" height="9" rx="3" fill="#fff"/>`),
      g('t-lab', 'Jardin', 'font-size:11px;top:14px;right:16px;color:#d9f99d'), g('t-foot', s.plantes ? `${s.plantes}/${s.places} plantes` : 'à planter', 'color:#fff')]; },
    inspiration: (s, w, h, ctx) => {
      const photos = [...ctx.body.querySelectorAll('img')].filter(i => i.src).slice(0, 3);
      if (!photos.length) return [g('t-labl', 'Inspiration', 'color:#d4d4d8'), g('', 'Tes images préférées', 'left:20px;top:46px;font:700 18px var(--sans)'), bouton('Ajouter', () => vrai(ctx, /Ajouter une photo/)?.click() ?? ctx.open())];
      const pos = [[20, 46, -7], [118, 36, 4], [214, 50, -3]];
      return [g('t-labl', 'Inspiration', 'color:#d4d4d8'), ...photos.map((p, i) => { const [l, t, r] = pos[i]; const c = g('', '', `left:${l}px;top:${t}px;width:118px;padding:5px 5px 18px;background:#fff;border-radius:4px;transform:rotate(${r}deg);box-shadow:0 10px 24px rgb(0 0 0/.4),0 0 24px rgb(255 255 255/.12);z-index:${i === 1 ? 2 : 1}`); const im = Object.assign(document.createElement('img'), { src: p.src, alt: '' }); im.style.cssText = 'display:block;width:108px;height:72px;object-fit:cover'; c.append(im); return c; })];
    },
    cinq: (s, w, h) => { const cx = w / 2, cy = h * .4; return [g('t-lab', '5 minutes', 'font-size:11px;top:14px;right:16px;color:#fecdd3'), svg(w, h, `<g transform="rotate(-10 ${cx} ${cy})"><rect x="${cx - 28}" y="${cy - 28}" width="56" height="56" rx="13" fill="#fff" style="filter:drop-shadow(0 0 16px rgb(255 180 200/.8))"/><g fill="#be123c">${[[-15, -15], [15, -15], [0, 0], [-15, 15], [15, 15]].map(([x, y]) => `<circle cx="${cx + x}" cy="${cy + y}" r="4.5"/>`).join('')}</g></g>`), g('', 'Tirer au hasard', 'left:16px;right:16px;bottom:16px;height:38px;border-radius:99px;background:rgb(255 255 255/.18);display:flex;align-items:center;justify-content:center;font:700 13px var(--sans)')]; },
    fenetre: (s, w, h) => {
      const ciel = { Pluie: 'linear-gradient(180deg,#1e3a5f,#0b1a2e)', Forêt: 'linear-gradient(180deg,#14532d,#052e16)', Cheminée: 'radial-gradient(90% 80% at 50% 90%,#ea580c,#431407 60%,#1c0a03)' }[s.scene];
      const pluie = s.scene === 'Pluie' ? Array.from({ length: 14 }, (_, i) => el('i', `position:absolute;left:${5 + i * 7}%;top:${(i * 37) % Math.max(40, h - 60)}px;width:1.5px;height:${18 + (i % 3) * 6}px;background:rgb(255 255 255/.6);box-shadow:0 0 6px #bae6fd`)) : [];
      const fond = g('', '', `inset:0;background:${ciel}`); fond.append(...pluie);
      const pill = g('', '', 'left:20px;bottom:20px;display:inline-flex;gap:6px;align-items:center;padding:6px 12px;border-radius:99px;background:rgb(12 40 70/.65);font:700 12px var(--sans);box-shadow:0 0 16px rgb(186 230 253/.5)');
      pill.append(el('span', '', s.pause ? `${s.scene} · en pause` : s.scene));
      return [fond, g('', '', 'top:0;bottom:0;left:50%;width:6px;margin-left:-3px;background:rgb(245 243 238/.92)'), g('', '', 'left:0;right:0;top:50%;height:6px;margin-top:-3px;background:rgb(245 243 238/.92)'), g('', '', 'inset:0;border-radius:28px;box-shadow:inset 0 0 0 8px rgb(245 243 238/.92)'), pill];
    },
    puzzle: (s, w, h, ctx) => {
      const n = Math.max(3, ...s.cases.map(c => c.c)), t = Math.floor(Math.min(110, h - 74) / n) - 3;
      const grille = g('', '', `left:24px;top:36px;display:grid;grid-template-columns:repeat(${n},${t}px);gap:3px`);
      const vrais = [...ctx.body.querySelectorAll('.taquin-tile')];
      for (let k = 0; k < n * n; k++) {
        const c = s.cases.find(q => (q.r - 1) * n + q.c - 1 === k), b = c && vrais.find(x => x.ariaLabel?.startsWith(`Pièce ${c.n},`));
        const sp = el('span', `height:${t}px;border-radius:7px;${c ? (b?.style.backgroundImage ? '' : `background:rgb(255 255 255/${c.ok ? .9 : .3})`) : 'box-shadow:inset 0 0 0 1.5px rgb(255 255 255/.35)'}`);
        if (b?.style.backgroundImage) Object.assign(sp.style, { backgroundImage: b.style.backgroundImage, backgroundSize: b.style.backgroundSize, backgroundPosition: b.style.backgroundPosition });
        grille.append(sp);
      }
      return [g('t-lab', 'Puzzle', 'font-size:11px;top:14px;right:16px;color:#c4beff'), grille, g('t-foot', `${s.bien} / ${s.total}`, 'left:auto;right:16px;color:#c4beff')];
    },
  };
  // Minimal Dark (maquette study.html) : carte noire, une couleur par face (vert = focus, bleu = tâches, rose = échéances), bulle blanche pour le chiffre.
  const R = '#f0647e', NOIR = '#0d0d0e';
  const bulle = (txt, sous, style) => { const b = g('t-bubble', txt, style); if (sous) b.append(el('span', 'font:700 9px var(--sans);letter-spacing:.08em', sous)); return b; };
  const ttl = t => div('t-ttl', t);
  const k = (t, style) => g('t-k', t, style);
  const MINI = {
    compte: (s, w, h, ctx) => {
      if (!s) return [ttl('Compte à rebours'), k('aucune date', 'left:22px;top:46px'), ajouter(ctx)];
      const p = 1 - Math.min(60, s.jours) / 60, cx = w - 18, cy = h + 2, r = h * .55, a = (180 + 90 * Math.max(.06, p)) * Math.PI / 180;
      return [ttl(court(s.titre, 14)), k(s.jours > 1 ? 'jours restants' : s.jours ? 'demain' : "aujourd'hui", 'left:22px;top:46px'),
        svg(w, h, `<path d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx} ${cy - r}" fill="none" stroke="rgb(255 255 255/.06)" stroke-width="16" stroke-linecap="round"/><path d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r}" fill="none" stroke="${R}" stroke-width="16" stroke-linecap="round"/><circle cx="${cx + Math.cos(a) * r}" cy="${cy + Math.sin(a) * r}" r="8" fill="#ffa3b4"/>`),
        bulle(String(s.jours), s.jours > 1 ? 'JOURS' : 'JOUR', 'right:16px;bottom:16px;width:70px;height:70px;flex-direction:column;font-size:24px')];
    },
    cahier: (s, w, h, ctx) => {
      const barres = g('', '', `left:22px;right:22px;top:84px;height:${Math.max(40, h - 260)}px;display:flex;align-items:flex-end;gap:12px`);
      [96, 120, 84, 136, 108, 72, 116].forEach((hh, i) => barres.append(el('i', `width:28px;height:${hh / 136 * 100}%;border-radius:14px;background:${s.vide ? '#1c1c1f' : i === 3 ? V : i < 3 ? '#3a3a3e' : '#232326'}`)));
      const go = bouton(s.vide ? 'Importer' : 'Reprendre', () => ([...ctx.body.querySelectorAll('button')].find(x => /Importer un cours|Ouvrir|Reprendre/.test(x.textContent)) ?? { click: ctx.open }).click());
      return [ttl('Cahier'), k(s.vide ? 'vide' : court(s.meta || 'en cours', 28), 'left:22px;top:46px'), ...(h > 260 ? [barres] : []),
        g('', s.vide ? 'Importe ton premier cours' : court(s.titre, 26), 'left:22px;right:22px;bottom:84px;font:700 22px var(--sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap'),
        k(s.vide ? 'PDF, photo ou Google Drive' : 'Reprends où tu t’es arrêté', 'left:22px;bottom:62px'), go];
    },
    taches: (s, w, h, ctx) => {
      const r = Math.min(44, h * .27), cx = 22 + r + 8, cy = h / 2 + 8;
      const liste = g('t-gliste', '', `left:${cx + r + 30}px;top:58px;right:14px`);
      for (const t of s.reste) {
        const b = bouton('', () => [...ctx.body.querySelectorAll('label')].find(l => l.textContent.trim() === t.text.trim())?.querySelector('input')?.click(), 't-tache');
        b.append(document.createElement('i'), Object.assign(document.createElement('span'), { textContent: court(t.text, 26) }));
        b.ariaLabel = `Cocher « ${t.text} »`;
        liste.append(b);
      }
      if (!s.total) liste.append(k('Rien à faire pour l’instant'));
      return [svg(w, h, rond(cx, cy, r, s.total ? s.faites / s.total : 0, B)), bulle(`${s.faites}/${s.total}`, 'FAITES', `left:${cx - 29}px;top:${cy - 29}px;width:58px;height:58px;flex-direction:column;font-size:17px`), Object.assign(ttl('Tâches'), { style: `left:${cx + r + 30}px` }), liste];
    },
    revisions: s => {
      const pile = g('', '', 'right:18px;bottom:22px;width:56px;height:70px');
      ['#232326', '#3a3a3e', s.n ? R : '#48484d'].forEach((c, i) => pile.append(el('i', `position:absolute;left:${i * 6}px;top:${12 - i * 6}px;width:44px;height:58px;border-radius:12px;background:${c}`)));
      const bas = g('', '', 'left:22px;bottom:18px'); bas.append(el('div', 'font:800 44px/1 var(--sans);letter-spacing:-.03em', String(s.n)), el('div', 'font:400 12px var(--sans);color:#8e8e93', s.n ? 'à revoir' : 'rien à revoir'));
      return [ttl('Révisions'), bas, pile];
    },
    etude: (s, w, h) => {
      const pts = etoiles(Math.max(s.chap, 5), w - 110, h - 70);
      const lignes = pts.map((p, i) => i && i < s.chap ? `<line x1="${pts[i - 1].x}" y1="${pts[i - 1].y + 40}" x2="${p.x}" y2="${p.y + 40}" stroke="#3a3a3e" stroke-width="2"/>` : '').join('');
      const astres = pts.map((p, i) => `<circle cx="${p.x}" cy="${p.y + 40}" r="${i < s.chap ? 6 : 3}" fill="${i < s.chap ? (i === s.chap - 1 ? V : '#fff') : '#2a2a2d'}"/>`).join('');
      return [ttl('Mon espace Study'), k(s.vide ? 'Importe un cours' : `${s.cours} cours`, 'left:22px;top:46px'), svg(w, h, lignes + astres), bulle(String(s.chap), 'CHAP.', 'right:16px;bottom:16px;width:70px;height:70px;flex-direction:column;font-size:22px')];
    },
    cartes: s => [ttl('Flashcards'), g('', String(s.n), 'left:22px;top:52px;font:800 40px var(--sans);letter-spacing:-.03em'), k(s.n ? court(s.meta, 22) : 'à créer', 'left:22px;bottom:20px')],
    habitudes: (s, w, h, ctx) => {
      if (!s.l.length) return [ttl('Habitudes'), k('Une habitude par jour', 'left:22px;top:48px'), ajouter(ctx)];
      const grille = g('', '', 'left:22px;top:62px;display:grid;grid-template-columns:76px repeat(7,22px) 30px;column-gap:7px;row-gap:14px;align-items:center;font:400 14px var(--sans)');
      s.l.forEach((x, n) => { grille.append(el('span', 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap', x.nom)); x.faits.forEach((f, d) => grille.append(el('i', `width:22px;height:22px;border-radius:11px;background:${f ? [V, B][n] : '#232326'}${d === 6 ? ';box-shadow:0 0 0 2px #0d0d0e,0 0 0 4px #fff' : ''}`))); grille.append(el('span', 'text-align:right;font-weight:700', x.serie ? `${x.serie} j` : '—')); });
      return [ttl('Habitudes'), grille];
    },
    notes: (s, w, h, ctx) => {
      const lignes = texteNotes(ctx).split('\n').map(x => x.trim()).filter(Boolean);
      const bloc = g('', '', 'left:22px;right:18px;top:56px;font:400 13px/22px var(--sans)');
      bloc.append(el('b', 'display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', lignes[0] || 'Vide'));
      for (const l of lignes.slice(1, 3)) bloc.append(el('div', 'color:#8e8e93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', l.replace(/^[-—•*]+\s*/, '')));
      if (!lignes.length) bloc.append(el('div', 'color:#8e8e93', 'Écris une idée'));
      return [ttl('Notes'), ...(lignes.length ? [g('', '', `right:20px;top:26px;width:8px;height:8px;border-radius:4px;background:${R}`)] : []), bloc];
    },
    quiz: (s, w, h) => { const cx = w / 2, cy = h / 2 + 14, r = Math.min(w, h) * .29; return [ttl('Quiz'), svg(w, h, rond(cx, cy, r, s ? s.ok / Math.max(1, s.tot) : 0, R)), bulle(s ? `${s.ok}/${s.tot}` : '—', s ? 'DERNIER' : 'À CRÉER', `left:${cx - 33}px;top:${cy - 33}px;width:66px;height:66px;flex-direction:column;font-size:18px`)]; },
    raccourcis: (s, w, h, ctx) => {
      const tuile = (lettre, fond, label) => { const t = document.createElement('span'); t.style.cssText = `width:60px;height:60px;border-radius:18px;display:flex;align-items:center;justify-content:center;font:800 22px var(--sans);${fond}`; t.textContent = lettre; return [t, el('span', '', label)]; };
      const rang = g('', '', 'left:22px;top:58px;display:flex;gap:22px;font:400 11px var(--sans);color:#8e8e93');
      s.l.forEach((l, i) => { const a = Object.assign(document.createElement('a'), { className: 't-gtuile', href: l.url, target: '_blank', rel: 'noopener noreferrer' }); a.ariaLabel = l.label || l.url; a.append(...tuile((l.label || l.url).trim()[0]?.toUpperCase() || '?', i ? 'background:#232326;color:#fff' : 'background:#fff;color:#0d0d0e', court(l.label || '', 9))); rang.append(a); });
      const plus = bouton('', () => ctx.open(), 't-gtuile'); plus.ariaLabel = 'Ajouter un raccourci'; plus.append(...tuile('+', 'box-shadow:inset 0 0 0 1.5px #3a3a3e;color:#fff;font-weight:300', 'Ajouter')); rang.append(plus);
      return [ttl('Raccourcis'), rang];
    },
    heure: (s, w, h) => {
      const cx = w / 2, cy = h / 2, r = Math.min(w, h) * .38, sec = new Date().getSeconds() * 6;
      const aig = (deg, l, ep, c) => `<line x1="${cx}" y1="${cy}" x2="${cx + Math.sin(deg * Math.PI / 180) * l}" y2="${cy - Math.cos(deg * Math.PI / 180) * l}" stroke="${c}" stroke-width="${ep}" stroke-linecap="round"/>`;
      return [svg(w, h, `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/>${[0, 90, 180, 270].map(a => `<circle cx="${cx + Math.sin(a * Math.PI / 180) * r * .81}" cy="${cy - Math.cos(a * Math.PI / 180) * r * .81}" r="3.5" fill="${NOIR}"/>`).join('')}${aig((s.h % 12) * 30 + s.m / 2, r * .44, 7, NOIR)}${aig(s.m * 6, r * .69, 5, NOIR)}${aig(sec, r * .75, 2.5, V)}<circle cx="${cx}" cy="${cy}" r="5" fill="${V}"/>`)];
    },
    guide: s => {
      const rang = g('', '', 'left:22px;right:22px;top:62px;display:flex;align-items:center');
      for (let i = 1; i <= s.n; i++) {
        const fait = i < s.k, ici = i === s.k, o = el('span', `flex:none;width:24px;height:24px;border-radius:12px;display:flex;align-items:center;justify-content:center;${fait ? 'background:#fff' : ici ? `background:${V};box-shadow:0 0 0 4px rgb(110 224 122/.25)` : 'box-shadow:inset 0 0 0 2px #3a3a3e'}`);
        if (fait) o.append(Object.assign(svg(14, 14, `<path d="M3 7.5l3 3 5.5-6.5" fill="none" stroke="${NOIR}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`), { style: 'width:13px;height:13px' }));
        rang.append(o);
        if (i < s.n) rang.append(el('span', `flex:1;height:3px;background:${fait ? '#fff' : '#232326'}`));
      }
      const bas = g('', '', 'left:22px;right:18px;bottom:18px'); bas.append(el('div', 'font:700 15px var(--sans)', `Étape ${s.k} sur ${s.n}`), el('div', 'font:400 12px var(--sans);color:#8e8e93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', s.titre.replace(/^\d+\s*/, '')));
      return [ttl('Guide'), rang, bas];
    },
    // Chill (maquette chill.js).
    respiration: (s, w, h, ctx) => {
      const cx = w / 2, cy = h * .47, r = Math.min(w, h) * .3;
      const seg = g('t-gseg', '', 'left:22px;right:22px;bottom:20px');
      for (const n of ['1 min', '3 min', '5 min']) { const b = bouton(n, () => vrai(ctx, new RegExp(`^${n}$`))?.click(), 't-pill'); b.setAttribute('aria-pressed', String(s.duree === n)); b.disabled = s.on; seg.append(b); }
      return [ttl('Respiration'), k(s.on ? 'Suis le cercle' : 'Touche la carte pour commencer', 'left:22px;top:46px'),
        svg(w, h, `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${B}" opacity=".12"/><circle cx="${cx}" cy="${cy}" r="${r * .75}" fill="${B}" opacity=".28"/><circle cx="${cx}" cy="${cy}" r="${r * .52}" fill="${B}"/>`),
        bulle(s.on ? s.mot || 'Respire' : 'Prêt ?', s.duree.toUpperCase(), `left:${cx - 42}px;top:${cy - 42}px;width:84px;height:84px;flex-direction:column;font-size:16px`), seg];
    },
    ambiance: s => {
      const rang = g('', '', 'left:22px;right:22px;top:62px;display:flex;justify-content:space-between');
      let n = 0;
      for (const x of s.sons) {
        const b = bouton('', () => x.i?.click(), 't-gson t-mson'); b.ariaLabel = x.n; b.setAttribute('aria-pressed', String(x.on));
        const rond = el('span', x.on ? `background:${[B, V, R][n++ % 3]}` : ''); rond.append(icone(x.n, x.on ? NOIR : '#8e8e93'));
        b.append(rond, el('span', '', x.n)); rang.append(b);
      }
      return [ttl('Ambiance sonore'), rang];
    },
    playlist: (s, w, h, ctx) => {
      if (s.vide) return [ttl('Playlist'), k('Spotify ou YouTube', 'left:22px;top:46px'), ajouter(ctx)];
      const d = ctx.peer('playlist') ?? {}, c = Math.min(h - 32, w * .42), fs = w < 260 ? 14 : w < 340 ? 17 : 20;
      const hote = { spotify: 'i.scdn.co', youtube: 'i.ytimg.com' }[d.provider];
      let src = null;
      try { const u = new URL(d.thumb); if (u.protocol === 'https:' && u.hostname === hote) src = u.href; } catch {}
      const cadre = g('', '', `left:16px;top:16px;width:${c}px;height:${c}px;border-radius:18px;overflow:hidden;background:#1c1c1f;display:flex;align-items:center;justify-content:center`);
      if (src && window.flowzviPlaylistCovers?.()) { const im = Object.assign(document.createElement('img'), { src, alt: '', referrerPolicy: 'no-referrer' }); im.style.cssText = 'width:100%;height:100%;object-fit:cover'; cadre.append(im); }
      else cadre.append(Object.assign(svg(40, 40, `<path d="M15 30V10l18-4v20" fill="none" stroke="${V}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="11" cy="30" r="4.5" fill="${V}"/><circle cx="29" cy="26" r="4.5" fill="${V}"/>`), { style: 'width:40px;height:40px' }));
      return [cadre, g('', d.title || s.titre || 'Ta playlist', `left:${c + 28}px;right:14px;top:50%;transform:translateY(-50%);font:700 ${fs}px/1.2 var(--sans);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden`)];
    },
    lecture: (s, w, h, ctx) => {
      if (!s) return [ttl('Lecture'), k('Aucun livre', 'left:22px;top:46px'), ajouter(ctx)];
      const pct = s.pages ? Math.round((s.page / s.pages) * 100) : 0;
      const livre = g('', '', 'left:20px;top:18px;width:88px;height:132px;border-radius:6px 14px 14px 6px;background:#1c1c1f;box-shadow:inset 5px 0 0 #2a2a2d;padding:14px 8px 0 14px;font:400 13px/1.15 Georgia,serif;overflow:hidden');
      livre.append(el('div', 'max-height:110px;overflow:hidden', s.titre));
      const barre = g('', '', 'left:128px;right:24px;top:98px;height:10px;border-radius:5px;background:#232326');
      barre.append(el('div', `width:${pct}%;height:10px;border-radius:5px;background:${B}`));
      return [livre, Object.assign(ttl('Lecture'), { style: 'left:128px' }), g('', s.pages ? `${pct} %` : `p. ${s.page}`, 'left:128px;top:52px;font:800 36px var(--sans);letter-spacing:-.03em'), barre,
        ...(s.q ? [k(`« ${court(s.q, 40)} »`, 'left:128px;right:20px;top:122px;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')] : [])];
    },
    pause: (s, w, h) => [ttl('Pause'), k(s.on ? 'En pause…' : 'Regarder au loin', 'left:22px;top:42px'),
      svg(w, h, `<circle cx="${w * .7}" cy="${h * .44}" r="14" fill="${R}"/><path d="M0 ${h} V${h * .74} L${w * .21} ${h * .55} L${w * .37} ${h * .67} L${w * .57} ${h * .5} L${w * .79} ${h * .69} L${w} ${h * .6} V${h}Z" fill="#232326"/><path d="M0 ${h} V${h * .83} L${w * .2} ${h * .76} L${w * .39} ${h * .81} L${w * .6} ${h * .74} L${w * .8} ${h * .8} L${w} ${h * .76} V${h}Z" fill="#3a3a3e"/>`),
      bulle('20 s', '', 'right:14px;bottom:14px;width:52px;height:52px;font-size:14px')],
    jardin: (s, w, h) => { const cx = w / 2, b = h * .7; return [ttl('Jardin'), k(`${s.plantes}/${s.places}`, 'right:20px;top:24px;color:#fff;font-weight:700'),
      svg(w, h, `<path d="M${cx} ${b}V${b - 56}" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M${cx} ${b - 32}c0-14 10-24 28-24 0 16-10 25-28 24z" fill="${s.plantes ? V : '#3a3a3e'}"/><path d="M${cx} ${b - 20}c0-12-8-20-22-20 0 14 8 21 22 20z" fill="#3a3a3e"/><rect x="${cx - 22}" y="${b - 4}" width="44" height="34" rx="10" fill="#232326"/>`)]; },
    inspiration: (s, w, h, ctx) => {
      const photos = [...ctx.body.querySelectorAll('img')].filter(i => i.src).slice(0, 3);
      if (!photos.length) return [ttl('Inspiration'), k('Tes images préférées', 'left:22px;top:46px'), bouton('Ajouter', () => vrai(ctx, /Ajouter une photo/)?.click() ?? ctx.open())];
      const t = Math.min(94, (w - 44 - 16) / 3);
      return [ttl('Inspiration'), ...photos.map((p, i) => { const im = Object.assign(document.createElement('img'), { src: p.src, alt: '' }); im.style.cssText = `position:absolute;left:${22 + i * (t + 8)}px;top:58px;width:${t}px;height:${Math.min(88, h - 74)}px;border-radius:16px;object-fit:cover`; return im; })];
    },
    cinq: (s, w, h) => { const cx = w / 2, cy = h * .48; return [ttl('5 minutes'), svg(w, h, `<rect x="${cx - 30}" y="${cy - 30}" width="60" height="60" rx="16" fill="#fff"/><g fill="${NOIR}">${[[-14, -14], [14, -14], [0, 0], [-14, 14], [14, 14]].map(([x, y]) => `<circle cx="${cx + x}" cy="${cy + y}" r="5"/>`).join('')}</g>`), k('Tirer au hasard', 'left:0;right:0;bottom:20px;text-align:center')]; },
    fenetre: (s, w, h) => {
      const ciel = { Pluie: 'linear-gradient(180deg,#1e3a5f,#0b1a2e)', Forêt: 'linear-gradient(180deg,#14532d,#052e16)', Cheminée: 'radial-gradient(90% 80% at 50% 90%,#ea580c,#431407 60%,#1c0a03)' }[s.scene];
      const fond = g('', '', `inset:10px;border-radius:20px;overflow:hidden;background:${ciel};filter:brightness(.7)`);
      if (s.scene === 'Pluie') fond.append(...Array.from({ length: 12 }, (_, i) => el('i', `position:absolute;left:${6 + i * 8}%;top:${16 + (i * 29) % Math.max(30, h - 70)}px;width:1.5px;height:${16 + (i % 3) * 6}px;background:rgb(255 255 255/.55)`)));
      const b = bulle('', s.pause ? 'PAUSE' : s.scene.toUpperCase(), 'right:20px;bottom:20px;width:62px;height:62px;flex-direction:column');
      b.prepend(Object.assign(s.scene === 'Pluie' ? icone('Pluie', NOIR) : s.scene === 'Cheminée' ? icone('Feu', NOIR) : svg(24, 24, `<path d="M12 3l6 9h-4l5 7H5l5-7H6z" fill="none" stroke="${NOIR}" stroke-width="2" stroke-linejoin="round"/>`), { style: 'position:static;width:20px;height:20px' }));
      return [fond, ttl('Fenêtre'), b];
    },
    puzzle: (s, w, h, ctx) => {
      const n = Math.max(3, ...s.cases.map(c => c.c)), t = Math.floor(Math.min(110, h - 74) / n) - 5;
      const grille = g('', '', `left:30px;top:50px;display:grid;grid-template-columns:repeat(${n},${t}px);gap:5px`);
      const vrais = [...ctx.body.querySelectorAll('.taquin-tile')];
      for (let q = 0; q < n * n; q++) {
        const c = s.cases.find(x => (x.r - 1) * n + x.c - 1 === q), b = c && vrais.find(x => x.ariaLabel?.startsWith(`Pièce ${c.n},`));
        const sp = el('i', `height:${t}px;border-radius:9px;${c ? `background:${c.ok ? V : ['#232326', '#2c2c30', '#3a3a3e'][q % 3]}` : 'box-shadow:inset 0 0 0 1.5px #3a3a3e'}`);
        if (b?.style.backgroundImage) Object.assign(sp.style, { backgroundImage: b.style.backgroundImage, backgroundSize: b.style.backgroundSize, backgroundPosition: b.style.backgroundPosition, boxShadow: c.ok ? `0 0 0 2px ${V}` : '' });
        grille.append(sp);
      }
      return [ttl('Puzzle'), k(`${s.bien}/${s.total}`, 'right:20px;top:24px;color:#fff;font-weight:700'), grille];
    },
  };
  for (const [type, dessin] of Object.entries(MINI)) {
    const base = FACES[type];
    FACES[type] = ctx => { const d = base(ctx); d.minimal ??= (s, w, h) => dessin(s, w, h, ctx); return d; };
  }
  for (const [type, dessin] of Object.entries(GLOW)) {
    const base = FACES[type];
    FACES[type] = ctx => { const d = base(ctx); d.glow ??= (s, w, h) => dessin(s, w, h, ctx); return d; };
  }

  // Minimal Dark V2, façon EV Drive (20 déc. 2026, maquette/themes-widgets/ev.html) : un grand chiffre, des capsules
  // lumineuses, et une seule couleur qui suit le niveau. La couleur vient de l'accent choisi (--ev, posé par le dashboard).
  // Glass garde les dessins de la V1 (MINI) ; un widget sans dessin ici reprend celui de la V1.
  const ICO = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', flag: '<path d="M4 22V4M4 4h12l-2 4 2 4H4"/>',
    plane: '<path d="M2 16l20-8-6 14-3-6z"/>', book: '<path d="M4 19V5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 002 2h13"/>', check: '<path d="M4 12l5 5L20 6"/>',
    cards: '<rect x="3" y="6" width="14" height="14" rx="3"/><path d="M7 3h11a3 3 0 013 3v11"/>', loop: '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3"/>',
    pen: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 015.8 1c0 2-3 2-3 4M12 17h.01"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', steps: '<path d="M5 12h14M13 6l6 6-6 6"/>', star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    wind: '<path d="M3 8h10a3 3 0 10-3-3M3 16h14a3 3 0 11-3 3M3 12h17"/>', sound: '<path d="M4 9v6M8 6v12M12 3v18M16 7v10M20 10v4"/>', music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', leaf: '<path d="M11 20A7 7 0 014 13c0-6 7-10 16-10 0 9-4 16-10 16zM4 21c3-5 6-8 10-10"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>', dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1"/><circle cx="16" cy="16" r="1"/><circle cx="12" cy="12" r="1"/>',
    rain: '<path d="M20 15a5 5 0 00-9.8-1.5A4 4 0 004 17h15"/><path d="M8 21l1-2M12 21l1-2M16 21l1-2"/>', puzzle: '<path d="M10 3h4v3a2 2 0 104 0V3h3v7h-3a2 2 0 100 4h3v7h-7v-3a2 2 0 10-4 0v3H3v-7h3a2 2 0 100-4H3V3z"/>',
  };
  const lab = (i, t) => { const d = div('e-lab'); d.append(svg(24, 24, `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO[i]}</g>`), Object.assign(document.createElement('span'), { textContent: t })); return d; };
  const gros = (n, u, style) => { const d = g('e-big', String(n), style); if (u) d.append(el('u', '', u)); return d; };
  const stat = (b, s, style) => { const d = g('e-stat', '', style); d.append(el('b', '', b), el('span', '', s)); return d; };
  // Capsules : `niv` = remplissage de chacune (0 à 1) ; ton = '' (accent), 'e-r' (rouge, urgent) ou 'e-a' (ambre).
  const caps = (niv, ton, style) => { const d = g(`e-caps ${ton}`, '', style); for (const v of niv) { const c = el('span', ''); c.className = 'e-cap'; c.append(el('i', `height:${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`)); d.append(c); } return d; };
  const remplir = (n, part) => Array.from({ length: n }, (_, i) => Math.max(0, Math.min(1, part * n - i)));
  const barre = (p, ton, style) => { const d = g(`e-bar ${ton}`, '', style); d.append(el('i', `width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%`)); return d; };
  const echelle = (ls, style) => { const d = g('e-echelle', '', style); for (const l of ls) d.append(el('span', '', l)); return d; };
  const ton = p => (p < .34 ? 'e-r' : p < .67 ? 'e-a' : '');
  // Reprend le dessin de la V1 avec le titre façon EV.
  const v1 = (type, i, t) => (s, w, h, ctx) => MINI[type](s, w, h, ctx).map(n => (n.classList?.contains('t-ttl') ? lab(i, t) : n));
  const EV = {
    minuteur: (s, w, h) => [lab('timer', 'Focus'), gros(s.temps, '', w < 200 ? 'font-size:40px' : ''), caps(remplir(5, s.part), '', 'left:18px;right:18px;bottom:18px;height:44px'), (b => { b.dataset.etat = /Pause/.test(s.label) ? 'pause' : 'go'; return b; })(bouton(s.label, () => s.go?.click(), 't-go e-go'))],
    compte: (s, w, h, ctx) => {
      if (!s) return [lab('flag', 'Compte à rebours'), g('t-k', 'aucune date', 'left:20px;top:52px'), ajouter(ctx)];
      const p = Math.min(60, s.jours) / 60;
      return [lab('flag', court(s.titre, 14)), gros(s.jours, 'j'), g('t-k', s.jours > 1 ? 'jours restants' : s.jours ? 'demain' : "aujourd'hui", 'left:20px;top:94px'), caps(remplir(6, 1 - p), ton(p), 'left:18px;right:18px;bottom:18px;height:30px')];
    },
    vol: (s, w, h) => [svg(w, h, `<g stroke="#232428" stroke-width="10" stroke-linecap="round" fill="none"><path d="M${w * .54} -10V${h + 10}M${w * .71} -10V${h + 10}M${w * .88} -10V${h + 10}M${w * .43} ${h * .24}H${w + 10}M${w * .43} ${h * .6}H${w + 10}M${w * .43} ${h * .9}H${w + 10}"/></g><path d="M${w * .71} ${h + 10}V${h * .6}H${w * .88}V${h * .24}" fill="none" style="stroke:var(--ev)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".45" filter="blur(3px)"/><path d="M${w * .71} ${h + 10}V${h * .6}H${w * .88}V${h * .24}" fill="none" style="stroke:color-mix(in srgb,var(--ev) 55%,#fff)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M${w * .71} ${h * .7}l-9 16 9-5 9 5z" fill="#fff"/>`),
      lab('plane', 'Vol de focus'), gros(s.route.code, '', 'font-size:40px'), g('t-k', `depuis Paris · RZ ${100 + s.dur}`, 'left:20px;top:100px'), g('e-pied', `${s.dur} min`, 'left:20px;bottom:16px')],
    cahier: (s, w, h, ctx) => {
      const go = bouton(s.vide ? 'Importer' : 'Reprendre', () => ([...ctx.body.querySelectorAll('button')].find(x => /Importer un cours|Ouvrir|Reprendre/.test(x.textContent)) ?? { click: ctx.open }).click(), 't-go e-pill');
      return [lab('book', 'Cahier'), g('e-titre', s.vide ? 'Importe ton premier cours' : court(s.titre, 26), 'left:20px;right:20px;top:50px'), g('t-k', s.vide ? 'PDF, photo ou Google Drive' : court(s.meta || 'en cours', 28), 'left:20px;top:84px'),
        ...(h > 260 ? [caps(Array(7).fill(s.vide ? 0 : .12), '', `left:20px;right:20px;top:120px;height:${Math.max(40, h - 210)}px`)] : []), go];
    },
    semaine: (s, w, h) => {
      const max = Math.max(30, ...s.j);
      return [lab('bolt', 'Temps de focus'), gros(hm(s.total), '', 'font-size:44px'), g('t-k', 'cette semaine', 'left:20px;bottom:18px'),
        caps(s.j.map(m => Math.max(m ? .1 : 0, m / max)), '', `left:${Math.round(w * .55)}px;right:20px;bottom:30px;height:${Math.max(40, h - 100)}px`), echelle(['L', 'M', 'M', 'J', 'V', 'S', 'D'], `left:${Math.round(w * .55) + 4}px;right:24px;bottom:12px`)];
    },
    taches: (s, w, h, ctx) => {
      const liste = g('t-gliste', '', `left:${Math.round(w * .45)}px;top:50px;right:14px`);
      for (const t of s.reste) {
        const b = bouton('', () => [...ctx.body.querySelectorAll('label')].find(l => l.textContent.trim() === t.text.trim())?.querySelector('input')?.click(), 't-tache');
        b.append(document.createElement('i'), Object.assign(document.createElement('span'), { textContent: court(t.text, 24) }));
        b.ariaLabel = `Cocher « ${t.text} »`;
        liste.append(b);
      }
      if (!s.total) liste.append(g('t-k', 'Rien à faire pour l’instant', 'position:static'));
      return [lab('check', 'Tâches'), gros(s.faites, `/${s.total}`), caps(remplir(Math.min(8, Math.max(4, s.total)), s.total ? s.faites / s.total : 0), '', `left:20px;width:${Math.round(w * .45) - 44}px;bottom:20px;height:26px`), liste];
    },
    revisions: s => [lab('loop', 'Révisions'), gros(s.n), g('t-k', s.n ? 'à revoir' : 'rien à revoir', 'left:20px;top:94px'), barre(Math.min(1, s.n / 30), s.n > 20 ? 'e-r' : 'e-a', 'left:20px;right:20px;bottom:24px')],
    cartes: s => [lab('cards', 'Flashcards'), gros(s.n), g('t-k', s.n ? court(s.meta, 22) : 'à créer', 'left:20px;top:94px'), barre(s.n ? 1 : 0, '', 'left:20px;right:20px;bottom:24px')],
    etude: s => [lab('star', 'Mon espace Study'), gros(s.chap, 'chap.'), g('t-k', s.vide ? 'Importe un cours' : `${s.cours} cours`, 'left:20px;top:94px'), caps(remplir(Math.min(8, Math.max(4, s.chap)), s.chap ? 1 : 0), '', 'left:18px;right:18px;bottom:18px;height:30px')],
    habitudes: (s, w, h, ctx) => {
      if (!s.l.length) return [lab('check', 'Habitudes'), g('t-k', 'Une habitude par jour', 'left:20px;top:52px'), ajouter(ctx)];
      const rangs = s.l.map((x, r) => { const d = g('e-rang', '', `left:20px;right:20px;top:${58 + r * 52}px`); d.append(el('span', '', court(x.nom, 10)), caps(x.faits.map(f => (f ? 1 : 0)), '', 'position:static;flex:1;height:40px')); return d; });
      return [lab('check', 'Habitudes'), stat(s.l[0].serie ? `${s.l[0].serie} j` : '—', 'de suite', 'top:16px'), ...rangs];
    },
    notes: (s, w, h, ctx) => {
      const lignes = texteNotes(ctx).split('\n').map(x => x.trim()).filter(Boolean);
      const bloc = g('', '', 'left:20px;right:16px;top:50px');
      bloc.append(el('b', 'display:block;font:600 16px/22px var(--sans);white-space:nowrap;overflow:hidden;text-overflow:ellipsis', lignes[0] || 'Vide'));
      for (const l of lignes.slice(1, 3)) bloc.append(el('div', 'font:400 12px/20px var(--sans);color:#8d8e93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', l.replace(/^[-—•*]+\s*/, '')));
      if (!lignes.length) bloc.append(el('div', 'font:400 12px/20px var(--sans);color:#8d8e93', 'Écris une idée'));
      return [lab('pen', 'Notes'), bloc, g('t-k', `${lignes.length} ligne${lignes.length > 1 ? 's' : ''}`, 'left:20px;bottom:16px')];
    },
    quiz: s => [lab('help', 'Quiz'), s ? gros(s.ok, `/${s.tot}`) : gros('—'), ...(s ? [caps(remplir(Math.min(10, Math.max(4, s.tot)), s.ok / Math.max(1, s.tot)), ton(s.ok / Math.max(1, s.tot)), 'left:18px;right:18px;bottom:20px;height:30px')] : [g('t-k', 'à créer', 'left:20px;top:94px')])],
    raccourcis: v1('raccourcis', 'grid', 'Raccourcis'),
    heure: s => [lab('clock', 'Heure'), gros(s.t), g('t-k', new Date().toLocaleDateString('fr-FR', { weekday: 'long' }), 'left:20px;top:94px'), barre((s.h * 60 + s.m) / 1440, '', 'left:20px;right:20px;bottom:24px')],
    guide: s => [lab('steps', 'Guide'), gros(s.k, `/${s.n}`), g('t-k', court(s.titre.replace(/^\d+\s*/, ''), 22), 'left:20px;top:94px'), caps(Array.from({ length: s.n }, (_, i) => (i + 1 < s.k ? 1 : i + 1 === s.k ? .5 : 0)), '', 'left:18px;right:18px;bottom:20px;height:26px')],
    // Chill.
    respiration: (s, w, h, ctx) => {
      const seg = g('t-gseg', '', 'left:16px;right:16px;bottom:14px');
      for (const n of ['1 min', '3 min', '5 min']) { const b = bouton(n, () => vrai(ctx, new RegExp(`^${n}$`))?.click(), 't-pill'); b.setAttribute('aria-pressed', String(s.duree === n)); b.disabled = s.on; seg.append(b); }
      const c = caps([s.on ? 1 : .35], '', `left:${Math.round(w / 2 - 38)}px;width:76px;top:${Math.round(h * .36)}px;height:${Math.round(h * .42)}px`);
      if (s.on) c.classList.add('e-souffle');
      return [lab('wind', 'Respiration'), gros(s.on ? s.mot || 'Respire' : 'Prêt ?', '', 'font-size:44px'), g('t-k', s.on ? 'Suis la capsule' : 'Touche la carte pour commencer', 'left:20px;top:100px'), c, seg];
    },
    ambiance: s => {
      const rang = g('e-sons', '', 'left:20px;right:20px;top:48px;bottom:12px');
      for (const x of s.sons) {
        const b = bouton('', () => x.i?.click(), 'e-son'); b.ariaLabel = x.n; b.setAttribute('aria-pressed', String(x.on));
        b.append(caps([x.on ? .7 : 0], '', 'position:static;flex:1;width:100%'), el('span', '', x.n));
        rang.append(b);
      }
      return [lab('sound', 'Ambiance sonore'), rang];
    },
    playlist: v1('playlist', 'music', 'Playlist'),
    lecture: (s, w, h, ctx) => {
      if (!s) return v1('lecture', 'book', 'Lecture')(s, w, h, ctx);
      const p = s.pages ? s.page / s.pages : 0;
      return [lab('book', court(s.titre, 26)), gros(Math.round(p * 100), '%'), g('t-k', `${court(s.auteur, 20)} · p. ${s.page}/${s.pages}`, 'left:20px;top:94px'), barre(p, '', 'left:20px;right:20px;bottom:24px')];
    },
    pause: s => [lab('eye', 'Pause'), gros(20, 's'), g('t-k', s.on ? 'En pause…' : 'regarde au loin', 'left:20px;top:94px'), barre(s.on ? .66 : 0, 'e-a', 'left:20px;right:20px;bottom:24px')],
    jardin: s => [lab('leaf', 'Jardin'), gros(s.plantes, `/${s.places}`), g('t-k', s.plantes ? 'plantes' : 'plante une graine', 'left:20px;top:94px'), caps(remplir(s.places, s.plantes / Math.max(1, s.places)), '', 'left:18px;right:18px;bottom:20px;height:26px')],
    inspiration: v1('inspiration', 'image', 'Inspiration'),
    cinq: () => [lab('dice', '5 minutes'), gros(5, 'min'), g('t-k', 'une activité calme', 'left:20px;top:94px'), g('e-pied', 'Tirer au hasard', 'left:20px;bottom:18px')],
    fenetre: v1('fenetre', 'rain', 'Fenêtre'),
    puzzle: v1('puzzle', 'puzzle', 'Puzzle'),
  };
  for (const [type, dessin] of Object.entries(EV)) {
    const base = FACES[type];
    if (base) FACES[type] = ctx => { const d = base(ctx); d.ev ??= (s, w, h) => dessin(s, w, h, ctx); return d; };
  }

  // Widgets sans dessin à eux (Damien, 19 déc. : plus de cartes « ancien Folva ») : une face simple dans chaque thème,
  // l'icône du widget, son nom et sa ligne d'état. Un clic ouvre la vue agrandie, où se trouvent les vrais contrôles.
  // Dictée et les jeux (dessin, coloriage, tangram) gardent leur contenu : leur bouton ou leur toile servent dès la carte.
  const SIMPLES = ['schemas', 'repas', 'aujourdhui', 'agenda', 'courses', 'depenses', 'abos', 'ambiances'];
  const simple = ctx => {
    const etat = () => ({ titre: ctx.body.parentElement?.querySelector(':scope > .head h2')?.textContent.trim() ?? '', meta: ctx.meta?.textContent.trim() ?? '' });
    const ico = type => { const i = window.renzviIcone?.(type); if (i) i.classList.add('t-ico'); return i ?? div('t-ico'); };
    const type = ctx.body.parentElement?.dataset.widget || '';
    const dessin = (s, w) => [ico(type), Object.assign(div('t-simple-titre', court(s.titre, w > 250 ? 40 : 22))), div('t-simple-meta', s.meta)];
    return { etat, clic: () => ctx.open?.(), pixel: dessin, glow: dessin, minimal: dessin };
  };
  for (const type of SIMPLES) FACES[type] ??= simple;

  // Bonjour n'est pas un widget monté : le dashboard le passe en carte de la grille en Pixel, et cette face le dessine.
  // Tout vient de la bannière elle-même (prénom, date, bilan) ; l'heure suit l'horloge.
  let bonjourStop;
  window.folvaBonjourFace = (banner, on) => {
    bonjourStop?.(); bonjourStop = null;
    banner.querySelector(':scope > .t-face')?.remove();
    if (!on) return;
    const node = div('face t-face');
    banner.append(node);
    let germe = 7;
    const alea = () => (germe = (germe * 16807) % 2147483647) / 2147483647;
    const dessiner = () => {
      const now = new Date(), bilan = document.getElementById('bonjour-bilan')?.textContent ?? '';
      const taches = /(\d+) tâches? à faire/.exec(bilan)?.[1];
      const date = now.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').toUpperCase();
      germe = 7;
      if (theme() === 'glow') {
        // Glow : le soleil suit l'heure sur un arc (6 h à gauche, 22 h à droite).
        const { offsetWidth: w, offsetHeight: h } = node; // taille de mise en page : une animation (scale) ne la fausse pas
        if (!w || !h) return;
        const t = Math.max(0, Math.min(1, (now.getHours() + now.getMinutes() / 60 - 6) / 16)), u = 1 - t;
        const [x0, y0, x1, y1, x2, y2] = [14, h * .67, w / 2, h * .24, w - 14, h * .67];
        const sx = u * u * x0 + 2 * u * t * x1 + t * t * x2, sy = u * u * y0 + 2 * u * t * y1 + t * t * y2;
        const moment = now.getHours() < 12 ? 'Matin' : now.getHours() < 18 ? 'Après-midi' : 'Soir';
        return node.replaceChildren(svg(w, h, `<defs><linearGradient id="arcor" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".15"/><stop offset=".62" stop-color="#ffe95a"/><stop offset="1" stop-color="#ffd23a"/></linearGradient></defs><path d="M${x0} ${y0} Q${x1} ${y1} ${x2} ${y2}" fill="none" stroke="url(#arcor)" stroke-width="9" stroke-linecap="round"/><circle cx="${sx}" cy="${sy}" r="16" fill="#fff6a8" style="filter:blur(5px)"/><circle cx="${sx}" cy="${sy}" r="8" fill="#fff"/>`),
          Object.assign(div('t-big2', now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })), { style: 'top:16px;font-size:30px' }),
          Object.assign(div('t-lab', moment), { style: 'color:#e9d43a' }),
          Object.assign(div('t-foot', taches ? `${taches} tâche${taches > 1 ? 's' : ''} à faire` : date), { style: 'color:#e9d43a' }));
      }
      if (theme() === 'minimal') {
        // Minimal Dark V2 : l'heure en grand, les tâches du jour, et une capsule par heure de la journée (6 h à 22 h) qui se remplit.
        const { offsetWidth: w, offsetHeight: h } = node;
        if (!w || !h) return;
        const part = Math.max(0, Math.min(1, (now.getHours() + now.getMinutes() / 60 - 6) / 16));
        return node.replaceChildren(lab('sun', date.charAt(0) + date.slice(1).toLowerCase()), gros(now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })),
          stat(taches ? `${taches} tâche${taches > 1 ? 's' : ''}` : 'Rien', "à faire aujourd'hui"),
          ...(h > 150 ? [caps(remplir(16, part), '', 'left:20px;right:20px;bottom:30px;height:34px;gap:5px'), echelle(['6 h', '10 h', '14 h', '18 h', '22 h'], 'left:20px;right:20px;bottom:12px')] : []));
      }
      if (dessinDe(theme()) === 'minimal') {
        // Minimal Dark : la date, les tâches (bleu) et le focus du jour (vert) ; les arcs suivent la journée écoulée et le focus (2 h = arc plein).
        const { offsetWidth: w, offsetHeight: h } = node; // taille de mise en page : une animation (scale) ne la fausse pas
        if (!w || !h) return;
        const focus = /· ([^·]+) de focus/.exec(bilan)?.[1];
        const fm = focus ? (+(/(\d+) h/.exec(focus)?.[1] ?? 0) * 60 + +(/(\d+) min/.exec(focus)?.[1] ?? 0)) : 0;
        const jourPart = Math.max(.04, Math.min(1, (now.getHours() + now.getMinutes() / 60 - 6) / 16)), focusPart = Math.max(.04, Math.min(1, fm / 120));
        const arcM = (r, p, c, pt) => { const a = (180 + 90 * p) * Math.PI / 180, x = w - 22 + Math.cos(a) * r, y = h - 28 + Math.sin(a) * r; return `<circle cx="${w - 22}" cy="${h - 28}" r="${r}" fill="none" stroke="rgb(255 255 255/.05)" stroke-width="18"/><path d="M${w - 22 - r} ${h - 28} A${r} ${r} 0 0 1 ${x} ${y}" fill="none" stroke="${c}" stroke-width="18" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="9" fill="${pt}"/>`; };
        const ligne = (ico, c, v, kk) => { const r = div(''); r.style.cssText = 'position:static;display:flex;gap:12px;align-items:center'; const t = div(''); t.style.position = 'static'; t.append(Object.assign(div('', v), { style: 'position:static;font:700 19px var(--sans)' }), Object.assign(div('', kk), { style: 'position:static;font:400 12px var(--sans);color:#8e8e93' })); r.append(Object.assign(svg(24, 24, `<g fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ico}</g>`), { style: 'position:static;width:22px;height:22px' }), t); return r; };
        const lignes = div(''); lignes.style.cssText = 'left:22px;top:60px;display:flex;flex-direction:column;gap:14px';
        lignes.append(ligne('<path d="M4 7l2 2 4-4M4 17l2 2 4-4M14 7h6M14 17h6"/>', B, taches ? `${taches} tâche${taches > 1 ? 's' : ''}` : 'Aucune tâche', "à faire aujourd'hui"));
        if (h > 150) lignes.append(ligne('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', V, focus ?? '0 min', 'de focus'));
        const heure = div('t-bubble', now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
        heure.style.cssText = 'right:-4px;bottom:-8px;width:84px;height:84px;flex-direction:column;font-size:20px';
        heure.append(Object.assign(document.createElement('span'), { textContent: 'HEURE', style: 'font:700 9px var(--sans);letter-spacing:.08em' }));
        node.replaceChildren(svg(w, h, arcM(112, jourPart, B, '#9cc2ff') + arcM(84, focusPart, V, '#a8f0b0')), Object.assign(div('t-ttl', date.charAt(0) + date.slice(1).toLowerCase()), {}), lignes, heure);
        return vitrer(node);
      }
      node.replaceChildren(px(...L, (put, Wc, H) => {
        const cx = 46, cy = 11;
        for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.abs(x) + Math.abs(y); if (d <= 4) put(cx + x, cy + y, d <= 2 ? '#f0b440' : OR); }
        [[0, -7], [0, 7], [-7, 0], [7, 0], [-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(([x, y]) => { put(cx + x, cy + y, OR); put(cx + x * 1.2 | 0, cy + y * 1.2 | 0, '#efc77a'); });
        for (let x = 30; x < Wc - 24; x++) { const h = 2 + Math.floor(alea() * 6); for (let y = 0; y < h; y++) if (alea() > .12) put(x, H - 2 - y, GRIS[Math.min(3, (y / 2) | 0)]); }
        [[8, 4], [16, 3], [22, 6]].forEach(([x, y]) => { for (let i = 0; i < 5; i++) put(x + i, y, GRIS[0]); for (let i = 1; i < 4; i++) put(x + i, y - 1, GRIS[0]); });
      }), big(now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })), tag(date, taches ? `${taches} tâche${taches > 1 ? 's' : ''}` : document.getElementById('title-bonjour')?.textContent.replace(/\.$/, '') ?? ''));
    };
    dessiner();
    const horloge = setInterval(dessiner, 20000);
    const obs = new MutationObserver(dessiner);
    obs.observe(document.getElementById('bonjour-bilan'), { childList: true, characterData: true, subtree: true });
    const taille = new ResizeObserver(() => dessiner());
    taille.observe(node);
    bonjourStop = () => { clearInterval(horloge); obs.disconnect(); taille.disconnect(); };
  };

  const vivantes = new Set();
  // Appelé par le dashboard pour chaque widget monté. Renvoie la fonction de nettoyage, ou rien si ce widget n'a pas de face.
  window.folvaThemeFace = (type, ctx, face) => {
    const def = FACES[type]?.(ctx);
    if (!def || !face) return;
    const node = document.createElement('div');
    node.className = 't-face';
    let prevu = 0;
    const dessiner = () => {
      prevu = 0;
      const t = theme(), d = dessinDe(t), dessin = def[d] ?? (d === 'ev' ? def.minimal : undefined);
      // Pas de dessin pour ce thème : la face se cache, le widget montre son contenu habituel.
      node.hidden = !THEMES.includes(t) || !dessin;
      if (node.hidden) return node.replaceChildren();
      const { offsetWidth: w, offsetHeight: h } = node; // taille de mise en page : une animation (scale) ne la fausse pas
      if (!w || !h) return;
      const vraie = def.vraie?.();
      if (vraie) { if (node.firstChild !== vraie) node.replaceChildren(vraie); return; }
      node.replaceChildren(...dessin(def.etat(), Math.round(w), Math.round(h)));
      vitrer(node);
    };
    const plus_tard = () => { if (!prevu) prevu = requestAnimationFrame(dessiner); };
    face(node, plus_tard);
    if (def.clic) node.addEventListener('click', e => { if (!e.target.closest('button,a')) { e.stopPropagation(); def.clic(def.etat()); } }, true);
    const horloge = def.tick && setInterval(plus_tard, def.tick);
    const obs = new MutationObserver(plus_tard);
    obs.observe(ctx.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style', 'class'] });
    const taille = new ResizeObserver(plus_tard);
    taille.observe(node);
    if (def.evenement) document.addEventListener(def.evenement, plus_tard);
    for (const n of def.voir?.() ?? []) obs.observe(n, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'class'] });
    vivantes.add(plus_tard);
    plus_tard();
    return () => { clearInterval(horloge); obs.disconnect(); taille.disconnect(); if (def.evenement) document.removeEventListener(def.evenement, plus_tard); vivantes.delete(plus_tard); cancelAnimationFrame(prevu); };
  };
  // Changer de thème redessine toutes les faces.
  new MutationObserver(() => vivantes.forEach(f => f())).observe(document.documentElement, { attributes: true, attributeFilter: ['data-modele', 'data-theme'] });
  window.FOLVA_THEMES = [['pixel', 'Pixel'], ['glow', 'Glow'], ['minimal', 'Minimal Dark'], ['glass', 'Glass']];
})();
