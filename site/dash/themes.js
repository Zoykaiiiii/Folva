// Thèmes de widgets Pixel, Glow, Minimal Dark et Glass, validés par Damien les 19 et 20 déc. 2026 (maquette/themes-widgets).
// Glass reprend les dessins de Minimal Dark sur du verre : fumé en mode sombre, clair en mode clair (glass-tous.html).
// Chaque thème est un « modèle » de Finition des widgets. Un widget qui a une face ici la montre au repos ;
// ses vrais réglages restent dans la vue agrandie. La face lit l'état réel du widget (son DOM ou son journal), sans le dupliquer.
// Tout le dessin vient de ce fichier : aucun texte de l'utilisateur ne passe par innerHTML (textContent seulement).
(() => {
  const THEMES = ['pixel', 'glow', 'minimal', 'glass', 'nuit', 'trait', 'masse']; // les trois derniers : dash/classic.js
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
    for (const n of [node, ...node.querySelectorAll('*')]) if (!n.closest('.q-brut')) for (const k of ['style', 'fill', 'stroke']) { // q-brut : les couleurs de la personne, jamais reteintées
      const v = n.getAttribute(k);
      if (v && COULEUR.test(v)) n.setAttribute(k, v.replace(COULEUR, c => verre(c, clair)));
      COULEUR.lastIndex = 0;
    }
  };
  const NS = 'http://www.w3.org/2000/svg';
  // Ma note. Une fiche Notion passe avant elle (FACES.notes, vraie).
  const texteNotes = ctx => String(ctx.peer('notes')?.text ?? '');
  const OR = '#e2a22e', GRIS = ['#c4c4c1', '#a9a9a6', '#8a8a87', '#6c6c69'];
  // L'accent choisi dans Personnaliser (--ev, posé par dashboard.html), et deux teintes plus douces quand un dessin en demande plusieurs.
  const V = 'var(--ev)', B = V, TEINTES = [V, 'color-mix(in srgb,var(--ev) 72%,transparent)', 'color-mix(in srgb,var(--ev) 48%,transparent)'];
  // Pixel : l'ambre et ses nuances suivent l'accent.
  const AMBRES = { '#e2a22e': V, '#f0b440': 'color-mix(in srgb,var(--ev) 82%,white)', '#efb949': 'color-mix(in srgb,var(--ev) 80%,white)', '#efc77a': 'color-mix(in srgb,var(--ev) 60%,white)' };
  const div = (cls, text) => Object.assign(document.createElement('div'), { className: cls, textContent: text ?? '' });
  const svg = (w, h, markup) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('aria-hidden', 'true'); s.innerHTML = markup; return s; };
  // Pixel : une grille de cases de 5 px (4 px pleins), calée sur la taille réelle de la face.
  // Pixels de couleur (OR) : ils scintillent en vague de gauche à droite. Le retard suit l'horloge, pas le dessin :
  // une carte redessinée chaque seconde (Heure) ne relance pas l'animation.
  // Un tracé par couleur, pas une balise par pixel : l'ambre se partage en seize groupes décalés, la vague reste et le navigateur souffle.
  const px = (w, h, draw) => {
    const cases = new Map(), groupes = new Map(), t0 = Date.now() % 3200;
    draw((x, y, f) => { x = Math.round(x); y = Math.round(y); const c = `${x},${y}`; cases.delete(c); cases.set(c, [x, y, f]); }, Math.floor(w / 5), Math.floor(h / 5));
    for (const [x, y, f] of cases.values()) { const g = f === OR ? Math.floor(((x * 90 + y * 40) % 3200 + 3200) % 3200 / 200) : f; groupes.set(g, `${groupes.get(g) ?? ''}M${x * 5} ${y * 5}h4v4h-4z`); }
    return svg(w, h, [...groupes].map(([g, d]) => (typeof g === 'number' ? `<path class="t-or" fill="${V}" style="animation-delay:${-(t0 + 3200 - g * 200) % 3200}ms" d="${d}"/>` : `<path fill="${AMBRES[g] ?? g}" d="${d}"/>`)).join(''));
  };
  // La pochette en gros pixels : dessinée en 26 × 26, puis agrandie sans lissage, à la place de la trame.
  const pochettePx = src => {
    const c = Object.assign(document.createElement('canvas'), { width: 26, height: 26 }), im = Object.assign(new Image(), { referrerPolicy: 'no-referrer' });
    c.style.cssText = 'position:absolute;left:15px;top:15px;width:130px;height:130px;image-rendering:pixelated';
    im.onload = () => { const z = Math.min(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, (im.naturalWidth - z) / 2, (im.naturalHeight - z) / 2, z, z, 0, 0, 26, 26); };
    im.src = src;
    return c;
  };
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
        // Carte basse : l'anneau se range en haut à droite et le bouton en bas à gauche, pour ne pas se toucher.
        minimal: (s, w, h) => {
          const bas = h < 230, r = bas ? 43 : Math.min(w, h) * .3, cx = bas ? w - 60 : w / 2, cy = bas ? 62 : h / 2 - 6, go = bouton(s.label, () => s.go?.click());
          if (bas) go.style.cssText = 'left:18px;transform:none';
          return [div('t-ttl', 'Focus'), svg(w, h, rond(cx, cy, r, s.part, V)), Object.assign(div('t-bubble', s.temps), { style: `left:${cx - 34}px;top:${cy - 34}px` }), go];
        },
      };
    },
    compte(ctx) {
      return {
        evenement: 'renzvi:donnees',
        etat: () => { const auj = jour(0); const a = items(ctx, 'compte').filter(i => typeof i?.date === 'string' && i.date >= auj).sort((x, y) => x.date.localeCompare(y.date))[0]; return a ? { titre: String(a.title || ''), jours: Math.round((new Date(`${a.date}T12:00`) - new Date(`${auj}T12:00`)) / 864e5) } : null; },
        pixel: s => [px(...S, put => { const n = s ? Math.min(27, s.jours) : -1; for (let i = 0; i < 28; i++) { const x = 4 + (i % 7) * 3.5, y = 4 + Math.floor(i / 7) * 4, f = i === 0 ? GRIS[3] : i === n ? OR : i < n ? GRIS[1] : GRIS[0]; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) put(x + a, y + b, f); } }), big(s ? `${s.jours}j` : '—'), tag(s ? 'Jours' : 'Compte', s ? s.titre : 'à ajouter')],
      };
    },
    // Le réglage du temps est une vraie molette : la carte la montre telle quelle, dans tous les styles (dashboard.html, widget « vol »).
    vol: ctx => ({ etat: () => null, vraie: () => ctx.body.maree, clic: () => {}, minimal: () => [], glow: () => [], pixel: () => [] }),
    cahier(ctx) {
      return {
        etat: () => { const vide = !!ctx.body.querySelector('.cahier-book-vide'), titre = ctx.body.querySelector('.cahier-livre-titre')?.textContent?.trim(); return { vide, titre: titre || 'Tes cours', meta: ctx.meta.textContent }; },
        pixel: (s, w, h) => [px(...dim(w, h), put => {
          const livres = [[5, 6, 20, 2], [12, 5, 24, 1], [18, 7, 18, 2], [26, 6, 27, -1], [33, 7, 22, 0], [41, 5, 17, 0], [47, 6, 25, 0]];
          livres.forEach(([x, lw, lh, g]) => { for (let i = 0; i < lw; i++) for (let j = 0; j < lh; j++) put(x + i, 44 - j, s.vide ? GRIS[0] : g < 0 ? OR : GRIS[g]); });
          cadre(put, 55, 26, 6, 19, GRIS[1], 2); glyphe(put, '+', 56, 33, GRIS[2]);
          for (let x = 3; x < 66; x++) put(x, 45, GRIS[3]);
        }), mono(s.vide ? 'Importe ton premier cours' : court(s.titre, 26), 'left:14px;top:14px;font-size:15px'), tag('Cours', s.vide ? 'vide' : court(s.meta || 'en cours', 14)), bouton(s.vide ? 'Importer ▸' : 'Reprendre ▸', () => (ctx.body.querySelector('.cahier-livre-open') ?? { click: ctx.open }).click())],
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
          return [px(...L, put => anneauPx(put, 12, 12, 8.5, s.total ? s.faites / s.total : 0, OR, GRIS[0])), big(`${s.faites}/${s.total}`, 'left:20px;width:80px;text-align:center;bottom:auto;top:50px;font-size:20px'), liste, tag('Tâches', `${s.total - s.faites} à faire`)];
        },
      };
    },
    revisions(ctx) {
      return {
        etat: () => ({ n: /Crée des cartes/.test(ctx.body.textContent) ? 0 : nombre(ctx.meta.textContent) }),
        pixel: s => [px(...S, put => { cadre(put, 11, 3, 16, 11, GRIS[0]); cadre(put, 8, 5, 16, 11, GRIS[1]); for (let i = 0; i < 16; i++) for (let j = 0; j < 11; j++) put(5 + i, 7 + j, i === 0 || j === 0 || i === 15 || j === 10 ? GRIS[3] : '#f2f2f0'); glyphe(put, '?', 10, 9, s.n ? OR : GRIS[1]); }), big(String(s.n)), tag('À revoir', 'cartes')],
      };
    },
    cartes(ctx) {
      return {
        etat: () => ({ n: nombre(ctx.meta.textContent), meta: ctx.meta.textContent }),
        pixel: s => [px(...S, put => { cadre(put, 6, 3, 21, 17, GRIS[3]); glyphe(put, '?', 11, 5, s.n ? OR : GRIS[1], 2); }), big(String(s.n)), tag('Cartes', s.n ? court(s.meta, 14) : 'à créer')],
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
          const go = vrai(ctx, /Commencer|Arrêter/), mot = /\b(Inspire|Expire|Bloque|Retiens)\b/.exec(ctx.body.textContent)?.[1];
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
          const tuiles = s.sons.map((x, k) => { const b = bouton('', () => x.i?.click(), 't-son'); b.style.left = `${20 + k * 65}px`; b.setAttribute('aria-pressed', String(x.on)); b.ariaLabel = x.n; b.append(icone(x.n, x.on ? V : GRIS[2]), div('', x.n.toUpperCase())); return b; });
          return [px(...L, put => s.sons.forEach((x, k) => { const X = 4 + k * 13; cadre(put, X, 3, 10, 10, x.on ? OR : GRIS[1]); if (x.on) for (let c = 0; c < 3; c++) for (let j = 0; j < 2 + ((c * 7 + k) % 3); j++) put(X + 3 + c * 2, 18 - j, OR); })),
            ...tuiles, tag('Ambiance', nb ? `${nb} son${nb > 1 ? 's' : ''}` : 'silence')];
        },
      };
    },
    playlist(ctx) {
      return {
        etat: () => { const vide = !!vrai(ctx, /^Ajouter$/) && !ctx.body.querySelector('iframe,img'); const titre = ctx.body.querySelector('h3,strong,.pl-title')?.textContent.trim(), d = ctx.peer('playlist'); return { vide, titre, service: d?.provider, src: window.flowzviPlaylistCovers?.() && window.folvaPochette?.(d?.provider, d?.thumb) }; },
        pixel: s => [px(...L, put => { if (!s.src) trame(put, 3, 3, 26, 26, 2); [3, 5, 2, 6, 4, 3, 5, 2].forEach((h, i) => { for (let j = 0; j < h; j++) put(34 + i * 2, 20 - j, !s.vide && i < 5 ? OR : GRIS[1]); }); }), ...(s.src ? [pochettePx(s.src)] : []),
          mono(s.vide ? 'Ta playlist' : court(s.titre || 'Ta playlist', 18), 'left:170px;top:18px;font-size:14px'),
          mono(s.vide ? 'SPOTIFY OU YOUTUBE' : (s.service ?? 'playlist').toUpperCase(), 'left:170px;top:38px;font-size:9px;color:#555'),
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
              ...(s.q ? [mono(`« ${court(s.q, 26)} »`, 'left:130px;top:92px;font-size:10px;font-style:italic')] : []), big(`${pct}%`, 'left:130px;bottom:auto;top:112px;font-size:26px'), tag('Lecture', 'en cours')]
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
        etat: () => { const d = new Date(); return { h: d.getHours(), m: d.getMinutes(), t: d.toLocaleTimeString(folvaLocale, { hour: '2-digit', minute: '2-digit' }) }; },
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
      const go = bouton(s.vide ? 'Importer' : 'Reprendre', () => (ctx.body.querySelector('.cahier-livre-open') ?? { click: ctx.open }).click());
      go.style.color = '#0b4f49';
      return [svg(w, h, `${h > 260 ? livres : ''}<line x1="16" y1="${base + 4}" x2="${w - 16}" y2="${base + 4}" stroke="rgb(255 255 255/.4)" stroke-width="2" stroke-linecap="round"/>`),
        g('t-labl', s.vide ? 'Cours' : `Cours · ${court(s.meta || 'en cours', 20)}`, 'color:#8ff5e4'),
        g('', s.vide ? 'Importe ton premier cours' : court(s.titre, 26), 'left:20px;right:20px;bottom:70px;font:700 22px var(--sans);letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'),
        g('', s.vide ? 'PDF, Word, Excel ou photo' : 'Reprends où tu t’es arrêté', 'left:20px;right:130px;bottom:50px;font:400 13px var(--sans);opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'), go];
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
    cartes: s => [g('t-lab', 'Flashcards', 'font-size:11px;top:14px;right:16px;color:#c4beff'),
      g('', '?', `left:30px;top:42px;width:108px;height:70px;border-radius:12px;background:#fff;color:#2a218f;display:flex;align-items:center;justify-content:center;font:400 44px Georgia,serif;box-shadow:0 0 34px rgb(150 140 255/${s.n ? .8 : .3})`),
      g('t-foot', s.n ? court(`${s.n} · ${s.meta}`, 22) : 'à créer', 'color:#c4beff')],
    habitudes: (s, w, h, ctx) => {
      if (!s.l.length) return [g('t-labl', 'Habitudes', 'color:#a5f3fc'), g('', 'Une habitude par jour', 'left:20px;top:46px;font:700 18px var(--sans)'), ajouter(ctx)];
      const grille = g('', '', 'left:20px;top:44px;display:grid;grid-template-columns:80px repeat(7,22px);column-gap:8px;row-gap:12px;align-items:center;font:600 13px var(--sans)');
      grille.append(el('span', ''));
      for (let i = 0; i < 7; i++) grille.append(el('span', `text-align:center;font-size:10px;opacity:${i === 6 ? 1 : .6}`, new Date(`${jour(i - 6)}T12:00`).toLocaleDateString(folvaLocale, { weekday: 'narrow' }).toUpperCase()));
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
      const src = window.flowzviPlaylistCovers?.() && window.folvaPochette?.(d.provider, d.thumb);
      const cadre = g('', '', `left:16px;top:16px;width:${c}px;height:${c}px;border-radius:16px;overflow:hidden;background:linear-gradient(150deg,rgb(255 255 255/.28),rgb(255 255 255/.06));box-shadow:0 0 30px rgb(255 140 90/.55);display:flex;align-items:center;justify-content:center`);
      if (src) { const im = Object.assign(document.createElement('img'), { src, alt: '', referrerPolicy: 'no-referrer' }); im.style.cssText = 'width:100%;height:100%;object-fit:cover'; cadre.append(im); }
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
  const R = V, NOIR = '#0d0d0e';
  const bulle = (txt, sous, style) => { const b = g('t-bubble', txt, style); if (sous) b.append(el('span', 'font:700 9px var(--sans);letter-spacing:.08em', sous)); return b; };
  const ttl = t => div('t-ttl', t);
  const k = (t, style) => g('t-k', t, style);
  const MINI = {
    compte: (s, w, h, ctx) => {
      if (!s) return [ttl('Compte à rebours'), k('aucune date', 'left:22px;top:46px'), ajouter(ctx)];
      const p = 1 - Math.min(60, s.jours) / 60, cx = w - 18, cy = h + 2, r = h * .55, a = (180 + 90 * Math.max(.06, p)) * Math.PI / 180;
      return [ttl(court(s.titre, w > 300 ? 32 : 14)), k(s.jours > 1 ? 'jours restants' : s.jours ? 'demain' : "aujourd'hui", 'left:22px;top:46px'),
        svg(w, h, `<path d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx} ${cy - r}" fill="none" stroke="rgb(255 255 255/.06)" stroke-width="16" stroke-linecap="round"/><path d="M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r}" fill="none" stroke="${R}" stroke-width="16" stroke-linecap="round"/><circle cx="${cx + Math.cos(a) * r}" cy="${cy + Math.sin(a) * r}" r="8" fill="color-mix(in srgb,var(--ev) 70%,white)"/>`),
        bulle(String(s.jours), s.jours > 1 ? 'JOURS' : 'JOUR', 'right:16px;bottom:16px;width:70px;height:70px;flex-direction:column;font-size:24px')];
    },
    cahier: (s, w, h, ctx) => {
      const barres = g('', '', `left:22px;right:22px;top:84px;height:${Math.max(40, h - 260)}px;display:flex;align-items:flex-end;gap:12px`);
      [96, 120, 84, 136, 108, 72, 116].forEach((hh, i) => barres.append(el('i', `width:28px;height:${hh / 136 * 100}%;border-radius:14px;background:${s.vide ? '#1c1c1f' : i === 3 ? V : i < 3 ? '#3a3a3e' : '#232326'}`)));
      const go = bouton(s.vide ? 'Importer' : 'Reprendre', () => (ctx.body.querySelector('.cahier-livre-open') ?? { click: ctx.open }).click());
      return [ttl('Cours'), k(s.vide ? 'vide' : court(s.meta || 'en cours', 28), 'left:22px;top:46px'), ...(h > 260 ? [barres] : []),
        g('', s.vide ? 'Importe ton premier cours' : court(s.titre, 26), 'left:22px;right:22px;bottom:84px;font:700 22px var(--sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap'),
        k(s.vide ? 'PDF, Word, Excel ou photo' : 'Reprends où tu t’es arrêté', 'left:22px;bottom:62px'), go];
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
    cartes: s => [ttl('Flashcards'), g('', String(s.n), 'left:22px;top:52px;font:800 40px var(--sans);letter-spacing:-.03em'), k(s.n ? court(s.meta, 22) : 'à créer', 'left:22px;bottom:20px')],
    habitudes: (s, w, h, ctx) => {
      if (!s.l.length) return [ttl('Habitudes'), k('Une habitude par jour', 'left:22px;top:48px'), ajouter(ctx)];
      const grille = g('', '', 'left:22px;top:62px;display:grid;grid-template-columns:76px repeat(7,22px) 30px;column-gap:7px;row-gap:14px;align-items:center;font:400 14px var(--sans)');
      s.l.forEach((x, n) => { grille.append(el('span', 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap', x.nom)); x.faits.forEach((f, d) => grille.append(el('i', `width:22px;height:22px;border-radius:11px;background:${f ? TEINTES[n * 2] : '#232326'}${d === 6 ? ';box-shadow:0 0 0 2px #0d0d0e,0 0 0 4px #fff' : ''}`))); grille.append(el('span', 'text-align:right;font-weight:700', x.serie ? `${x.serie} j` : '—')); });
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
        const fait = i < s.k, ici = i === s.k, o = el('span', `flex:none;width:24px;height:24px;border-radius:12px;display:flex;align-items:center;justify-content:center;${fait ? 'background:#fff' : ici ? `background:${V};box-shadow:0 0 0 4px color-mix(in srgb,var(--ev) 25%,transparent)` : 'box-shadow:inset 0 0 0 2px #3a3a3e'}`);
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
      for (const x of s.sons) {
        const b = bouton('', () => x.i?.click(), 't-gson t-mson'); b.ariaLabel = x.n; b.setAttribute('aria-pressed', String(x.on));
        const rond = el('span', x.on ? `background:${TEINTES[0]}` : ''); rond.append(icone(x.n, x.on ? 'var(--sur-ev)' : '#8e8e93'));
        b.append(rond, el('span', '', x.n)); rang.append(b);
      }
      return [ttl('Ambiance sonore'), rang];
    },
    playlist: (s, w, h, ctx) => {
      if (s.vide) return [ttl('Playlist'), k('Spotify ou YouTube', 'left:22px;top:46px'), ajouter(ctx)];
      const d = ctx.peer('playlist') ?? {}, c = Math.min(h - 32, w * .42), fs = w < 260 ? 14 : w < 340 ? 17 : 20;
      const src = window.flowzviPlaylistCovers?.() && window.folvaPochette?.(d.provider, d.thumb);
      const cadre = g('', '', `left:16px;top:16px;width:${c}px;height:${c}px;border-radius:18px;overflow:hidden;background:#1c1c1f;display:flex;align-items:center;justify-content:center`);
      if (src) { const im = Object.assign(document.createElement('img'), { src, alt: '', referrerPolicy: 'no-referrer' }); im.style.cssText = 'width:100%;height:100%;object-fit:cover'; cadre.append(im); }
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
    vague: '<path d="M2 9c3.3 0 3.3-3 6.7-3S12 9 15.3 9 18.7 6 22 6M2 14c3.3 0 3.3-3 6.7-3s3.3 3 6.6 3 3.4-3 6.7-3M2 19c3.3 0 3.3-3 6.7-3s3.3 3 6.6 3 3.4-3 6.7-3"/>', book: '<path d="M4 19V5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 002 2h13"/>', check: '<path d="M4 12l5 5L20 6"/>',
    cards: '<rect x="3" y="6" width="14" height="14" rx="3"/><path d="M7 3h11a3 3 0 013 3v11"/>', loop: '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3"/>',
    pen: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 015.8 1c0 2-3 2-3 4M12 17h.01"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>', part: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M16 3.500A9 9 0 0 1 20.500 8H16z"/>',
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
    minuteur: (s, w, h) => [lab('timer', 'Focus'), gros(s.temps, '', w < 200 ? 'font-size:34px' : ''), caps(remplir(5, s.part), '', 'left:18px;right:18px;bottom:18px;height:44px'), (b => { b.dataset.etat = /Pause/.test(s.label) ? 'pause' : 'go'; return b; })(bouton(s.label, () => s.go?.click(), 't-go e-go'))],
    compte: (s, w, h, ctx) => {
      if (!s) return [lab('flag', 'Compte à rebours'), g('t-k', 'aucune date', 'left:20px;top:52px'), ajouter(ctx)];
      const p = Math.min(60, s.jours) / 60;
      return [lab('flag', court(s.titre, w > 300 ? 32 : 14)), gros(s.jours, 'j'), g('t-k', s.jours > 1 ? 'jours restants' : s.jours ? 'demain' : "aujourd'hui", 'left:20px;top:94px'), caps(remplir(6, 1 - p), ton(p), 'left:18px;right:18px;bottom:18px;height:30px')];
    },
    cahier: (s, w, h, ctx) => {
      const go = bouton(s.vide ? 'Importer' : 'Reprendre', () => (ctx.body.querySelector('.cahier-livre-open') ?? { click: ctx.open }).click(), 't-go e-pill');
      return [lab('book', 'Cours'), g('e-titre', s.vide ? 'Importe ton premier cours' : court(s.titre, 26), 'left:20px;right:20px;top:50px'), g('t-k', s.vide ? 'PDF, Word, Excel ou photo' : court(s.meta || 'en cours', 28), 'left:20px;top:84px'),
        ...(h > 260 ? [caps(Array(7).fill(s.vide ? 0 : .12), '', `left:20px;right:20px;top:120px;height:${Math.max(40, h - 210)}px`)] : []), go];
    },
    semaine: (s, w, h) => {
      const max = Math.max(30, ...s.j);
      return [lab('bolt', 'Temps de focus'), gros(hm(s.total), '', 'font-size:44px'), g('t-k', 'cette semaine', 'left:20px;bottom:18px'),
        caps(s.j.map(m => Math.max(m ? .1 : 0, m / max)), '', `left:${Math.round(w * .55)}px;right:20px;bottom:30px;height:${Math.max(40, h - 100)}px`), echelle([...(folvaLocale === 'fr-FR' ? 'LMMJVSD' : 'MTWTFSS')], `left:${Math.round(w * .55) + 4}px;right:24px;bottom:12px`)];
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
    heure: s => [lab('clock', 'Heure'), gros(s.t), g('t-k', new Date().toLocaleDateString(folvaLocale, { weekday: 'long' }), 'left:20px;top:94px'), barre((s.h * 60 + s.m) / 1440, '', 'left:20px;right:20px;bottom:24px')],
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
  // Dictée et les jeux (dessin, coloriage, tangram) gardent leur contenu quand la carte est trop petite pour un dessin.
  const SIMPLES = ['schemas', 'repas', 'aujourdhui', 'courses', 'depenses', 'reste', 'abos', 'voix', 'jours', 'cagnotte', 'dettes', 'ambiances'];
  const simple = ctx => {
    const etat = () => ({ titre: ctx.body.parentElement?.querySelector(':scope > .head h2')?.textContent.trim() ?? '', meta: ctx.meta?.textContent.trim() ?? '' });
    const ico = type => { const i = window.renzviIcone?.(type); if (i) i.classList.add('t-ico'); return i ?? div('t-ico'); };
    const type = ctx.body.parentElement?.dataset.widget || '';
    const dessin = (s, w) => [ico(type), Object.assign(div('t-simple-titre', court(s.titre, w > 250 ? 40 : 22))), div('t-simple-meta', s.meta)];
    return { etat, clic: () => ctx.open?.(), pixel: dessin, glow: dessin, minimal: dessin };
  };
  for (const type of SIMPLES) FACES[type] ??= simple;

  // Agenda. Grande : le grand agenda en réduit, du lundi au dimanche, avec les dessins. Moyenne, petite et téléphone : la journée
  // dessinée (dash/agenda-ciel.js). Planches validées par Damien le 24 déc.
  FACES.agenda = ctx => {
    const bloc = (cls, text) => Object.assign(document.createElement('div'), { className: cls, textContent: text ?? '' });
    const etat = () => { const r = ctx.body.querySelector('.agenda-reperes'); return { jours: r?.jours ?? [], ciel: r?.ciel, meta: ctx.meta?.textContent ?? '' }; };
    // Trop de rendez-vous pour la place : ceux d'aujourd'hui déjà finis cèdent la leur en premier.
    const garder = (rdv, n) => rdv.length > n ? [...rdv.filter(r => !r.passe), ...rdv.filter(r => r.passe)].slice(0, n) : rdv;
    const dessin = ({ jours, ciel, meta }, w, h) => {
      if (!ciel) return [];
      if (w < 560) return [folvaCiel.carte({ ...ciel, jours }, w, h)];
      const basse = h < 220, node = div(`t-agenda ta-grande${basse ? ' ta-basse' : ''}`), haut = bloc('ta-haut'), grille = bloc('ta-grille');
      haut.append(bloc('ta-titre', 'Agenda'), bloc('ta-meta', meta));
      node.append(haut, grille);
      // Le dessin au-dessus du nom ; si une journée n'y tient pas, il passe à côté de l'heure.
      const libre = h - (basse ? 85 : 119), aise = Math.floor((libre + 5) / 93), large = aise > 0 && jours.every(j => j.rdv.length <= aise), une = libre < 100;
      const n = large ? aise : Math.max(1, Math.floor((libre + 5) / (une ? 45 : 51))), taille = large ? 26 : 14;
      for (const j of jours) {
        const col = bloc(`ta-col${j.auj ? ' ta-auj' : ''}`), tete = bloc('ta-tete');
        tete.append(bloc('ta-dow', Q.majuscule(Q.fmt(j.jour, { weekday: 'short' }).replace('.', ''))), bloc('ta-num', String(Number(j.jour.slice(8)))));
        if (j.rdv.length > n) tete.append(bloc('ta-plus', `+${j.rdv.length - n}`));
        col.append(tete);
        for (const r of garder(j.rdv, n)) {
          const c = bloc(`ta-rdv${une ? ' ta-une' : ''}${large ? ' ta-large' : ''}`), ico = bloc('ta-ico');
          ico.innerHTML = `<svg viewBox="0 0 ${taille} ${taille}" width="${taille}" height="${taille}" aria-hidden="true">${folvaCiel.dessin(folvaCiel.nom(r.titre), taille / 2, taille / 2, taille, { nu: true })}</svg>`;
          c.append(ico, bloc('ta-h', large ? r.quand : r.quand.replace('Dès ', '').replace(/^(Fin .*) 00$/, '$1')), bloc('ta-t', r.titre));
          col.append(c);
        }
        grille.append(col);
      }
      return [node];
    };
    return { etat, clic: () => ctx.open?.(), pixel: dessin, glow: dessin, minimal: dessin };
  };

  // Une carte plus petite que le dessin prévu : on dessine à la taille minimale, puis on réduit le tout d'un bloc.
  // Textes, boutons et formes gardent leurs places : rien ne se chevauche, quelle que soit la taille (Damien, 24 déc. 2026).
  const mesurer = node => ({ w: node.offsetWidth, h: node.offsetHeight, rayon: parseFloat(getComputedStyle(node).borderTopLeftRadius) }); // taille de mise en page : une animation (scale) ne la fausse pas
  const cadrer = (node, [mw, mh], { w, h, rayon }) => {
    if (!w || !h) return null;
    const k = Math.min(1, w / mw, h / mh);
    if (k === 1) return [w, h];
    const W = Math.round(w / k), H = Math.round(h / k);
    node.style.cssText = `inset:0 auto auto 0;width:${W}px;height:${H}px;transform:scale(${w / W},${h / H});transform-origin:0 0;border-radius:${rayon / k}px`;
    return [W, H];
  };
  // Toutes les cartes à redessiner passent ensemble : on les remet à leur taille, on les lit toutes, puis on les dessine.
  // Lire puis dessiner carte par carte refaisait la mise en page de toute la page à chaque carte (1,9 s à l'ouverture sur téléphone).
  // Une carte : { node, preparer() (faux : rien à dessiner), lire(), dessiner(taille, lu) }. Une carte en panne n'arrête pas les autres.
  const attente = new Set();
  let image = 0;
  const essayer = f => { try { return f(); } catch (e) { reportError(e); } };
  const redessiner = () => {
    image = 0;
    const cartes = [...attente].filter(c => { if (c.node.style.cssText) c.node.style.cssText = ''; return essayer(c.preparer); });
    attente.clear();
    const lues = cartes.map(c => essayer(() => { const taille = mesurer(c.node); return taille.w && taille.h ? [taille, c.lire()] : null; }));
    cartes.forEach((c, i) => lues[i] && essayer(() => c.dessiner(...lues[i])));
  };
  const prevoir = carte => { attente.add(carte); image ||= requestAnimationFrame(redessiner); };
  const MIN_BONJOUR = [300, 170], MIN_CARTE = [165, 165];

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
    const dessiner = place => {
      const now = new Date(), bilan = document.getElementById('bonjour-bilan')?.textContent ?? '';
      const taches = /(\d+) tâches? à faire/.exec(bilan)?.[1];
      const enTitre = d => folvaLocale === 'fr-FR' ? d.charAt(0) + d.slice(1).toLowerCase() : d.toLowerCase().replace(/\b[a-z]/g, l => l.toUpperCase()); // Ven 25 déc / Fri, Dec 25
      const date = now.toLocaleDateString(folvaLocale, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').toUpperCase();
      germe = 7;
      const [w, h] = place;
      if (folvaClassic.est()) return node.replaceChildren(...folvaClassic.bonjour({ nom: document.getElementById('title-bonjour')?.textContent.replace(/\.$/, '') ?? '', date: enTitre(date), heure: now.toLocaleTimeString(folvaLocale, { hour: '2-digit', minute: '2-digit' }), taches: taches && `${taches} tâche${taches > 1 ? 's' : ''}`, p: (now.getHours() + now.getMinutes() / 60) / 24 }, w, h));
      if (theme() === 'glow') {
        // Glow : le soleil suit l'heure sur un arc (6 h à gauche, 22 h à droite).
        const t = Math.max(0, Math.min(1, (now.getHours() + now.getMinutes() / 60 - 6) / 16)), u = 1 - t;
        const [x0, y0, x1, y1, x2, y2] = [14, h * .67, w / 2, h * .24, w - 14, h * .67];
        const sx = u * u * x0 + 2 * u * t * x1 + t * t * x2, sy = u * u * y0 + 2 * u * t * y1 + t * t * y2;
        const moment = now.getHours() < 12 ? 'Matin' : now.getHours() < 18 ? 'Après-midi' : 'Soir';
        return node.replaceChildren(svg(w, h, `<defs><linearGradient id="arcor" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".15"/><stop offset=".62" stop-color="#ffe95a"/><stop offset="1" stop-color="#ffd23a"/></linearGradient></defs><path d="M${x0} ${y0} Q${x1} ${y1} ${x2} ${y2}" fill="none" stroke="url(#arcor)" stroke-width="9" stroke-linecap="round"/><circle cx="${sx}" cy="${sy}" r="16" fill="#fff6a8" style="filter:blur(5px)"/><circle cx="${sx}" cy="${sy}" r="8" fill="#fff"/>`),
          Object.assign(div('t-big2', now.toLocaleTimeString(folvaLocale, { hour: '2-digit', minute: '2-digit' })), { style: 'top:16px;font-size:30px' }),
          Object.assign(div('t-lab', moment), { style: 'color:#e9d43a' }),
          Object.assign(div('t-foot', taches ? `${taches} tâche${taches > 1 ? 's' : ''} à faire` : date), { style: 'color:#e9d43a' }));
      }
      if (theme() === 'minimal') {
        // Minimal Dark V2 : l'heure en grand, les tâches du jour, et une capsule par heure de la journée (6 h à 22 h) qui se remplit.
        const part = Math.max(0, Math.min(1, (now.getHours() + now.getMinutes() / 60 - 6) / 16));
        return node.replaceChildren(lab('sun', enTitre(date)), gros(now.toLocaleTimeString(folvaLocale, { hour: '2-digit', minute: '2-digit' })),
          stat(taches ? `${taches} tâche${taches > 1 ? 's' : ''}` : 'Rien', "à faire aujourd'hui"),
          ...(h > 150 ? [caps(remplir(16, part), '', 'left:20px;right:20px;bottom:30px;height:34px;gap:5px'), echelle(['6 h', '10 h', '14 h', '18 h', '22 h'], 'left:20px;right:20px;bottom:12px')] : []));
      }
      if (dessinDe(theme()) === 'minimal') {
        // Minimal Dark : la date, les tâches (bleu) et le focus du jour (vert) ; les arcs suivent la journée écoulée et le focus (2 h = arc plein).
        const focus = /· ([^·]+) de focus/.exec(bilan)?.[1];
        const fm = focus ? (+(/(\d+) h/.exec(focus)?.[1] ?? 0) * 60 + +(/(\d+) min/.exec(focus)?.[1] ?? 0)) : 0;
        const jourPart = Math.max(.04, Math.min(1, (now.getHours() + now.getMinutes() / 60 - 6) / 16)), focusPart = Math.max(.04, Math.min(1, fm / 120));
        const arcM = (r, p, c, pt) => { const a = (180 + 90 * p) * Math.PI / 180, x = w - 22 + Math.cos(a) * r, y = h - 28 + Math.sin(a) * r; return `<circle cx="${w - 22}" cy="${h - 28}" r="${r}" fill="none" stroke="rgb(255 255 255/.05)" stroke-width="18"/><path d="M${w - 22 - r} ${h - 28} A${r} ${r} 0 0 1 ${x} ${y}" fill="none" stroke="${c}" stroke-width="18" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="9" fill="${pt}"/>`; };
        const ligne = (ico, c, v, kk) => { const r = div(''); r.style.cssText = 'position:static;display:flex;gap:12px;align-items:center'; const t = div(''); t.style.position = 'static'; t.append(Object.assign(div('', v), { style: 'position:static;font:700 19px var(--sans)' }), Object.assign(div('', kk), { style: 'position:static;font:400 12px var(--sans);color:#8e8e93' })); r.append(Object.assign(svg(24, 24, `<g fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ico}</g>`), { style: 'position:static;width:22px;height:22px' }), t); return r; };
        const lignes = div(''); lignes.style.cssText = 'left:22px;top:60px;display:flex;flex-direction:column;gap:14px';
        lignes.append(ligne('<path d="M4 7l2 2 4-4M4 17l2 2 4-4M14 7h6M14 17h6"/>', B, taches ? `${taches} tâche${taches > 1 ? 's' : ''}` : 'Aucune tâche', "à faire aujourd'hui"));
        if (h > 150) lignes.append(ligne('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', V, focus ?? '0 min', 'de focus'));
        const heure = div('t-bubble', now.toLocaleTimeString(folvaLocale, { hour: '2-digit', minute: '2-digit' }));
        heure.style.cssText = 'right:-4px;bottom:-8px;width:84px;height:84px;flex-direction:column;font-size:20px';
        heure.append(Object.assign(document.createElement('span'), { textContent: 'HEURE', style: 'font:700 9px var(--sans);letter-spacing:.08em' }));
        node.replaceChildren(svg(w, h, arcM(112, jourPart, V, 'color-mix(in srgb,var(--ev) 70%,white)') + arcM(84, focusPart, TEINTES[2], TEINTES[1])), Object.assign(div('t-ttl', enTitre(date)), {}), lignes, heure);
        return vitrer(node);
      }
      node.replaceChildren(px(...L, (put, Wc, H) => {
        const cx = 46, cy = 11;
        for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.abs(x) + Math.abs(y); if (d <= 4) put(cx + x, cy + y, d <= 2 ? '#f0b440' : OR); }
        [[0, -7], [0, 7], [-7, 0], [7, 0], [-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(([x, y]) => { put(cx + x, cy + y, OR); put(cx + x * 1.2 | 0, cy + y * 1.2 | 0, '#efc77a'); });
        for (let x = 30; x < Wc - 24; x++) { const h = 2 + Math.floor(alea() * 6); for (let y = 0; y < h; y++) if (alea() > .12) put(x, H - 2 - y, GRIS[Math.min(3, (y / 2) | 0)]); }
        [[8, 4], [16, 3], [22, 6]].forEach(([x, y]) => { for (let i = 0; i < 5; i++) put(x + i, y, GRIS[0]); for (let i = 1; i < 4; i++) put(x + i, y - 1, GRIS[0]); });
      }), big(now.toLocaleTimeString(folvaLocale, { hour: '2-digit', minute: '2-digit' })), tag(date, taches ? `${taches} tâche${taches > 1 ? 's' : ''}` : document.getElementById('title-bonjour')?.textContent.replace(/\.$/, '') ?? ''));
    };
    const carte = { node, preparer: () => true, lire() {}, dessiner: taille => dessiner(cadrer(node, MIN_BONJOUR, taille)) };
    const plus_tard = () => prevoir(carte);
    plus_tard();
    const horloge = setInterval(plus_tard, 20000);
    const obs = new MutationObserver(plus_tard);
    obs.observe(document.getElementById('bonjour-bilan'), { childList: true, characterData: true, subtree: true });
    const taille = new ResizeObserver(plus_tard);
    taille.observe(node);
    taille.observe(banner);
    bonjourStop = () => { clearInterval(horloge); obs.disconnect(); taille.disconnect(); attente.delete(carte); };
  };

  // Chill et Quotidien dans les quatre styles. Canvas validé par Damien le 24 déc. 2026 (maquette/widgets-dessines/gen.cjs) :
  // le graphique vient des vraies données. `verre` (Glass), `ev` (Minimal Dark), `pixel` et `glow` : moyen et grand ;
  // `pv`, `pm`, `pp` et `pg` : les mêmes en petit, un seul dessin et un seul chiffre.
  {
    ICO.cart = '<path d="M3 4h2.5l2 11H18l2-8H6.5"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>';
    ICO.euro = '<path d="M18 6.5a7 7 0 100 11M3.5 10.5h9M3.5 14h8"/>';
    ICO.fork = '<path d="M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-3 2-4 6-4 10h4"/>';
    ICO.mic = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>';
    ICO.reglages = '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>';
    ICO.drop = '<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/>';
    ICO.tan = '<path d="M4 20h16L12 6zM12 6v14"/>';
    ICO.plus = '<path d="M12 5v14M5 12h14"/>';
    const trait = (d, c, ep) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${ep}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const signe = (n, t) => Object.assign(svg(24, 24, `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO[n] ?? ICO_SON[n]}</g>`), { style: `width:${t}px;height:${t}px;flex:none` });
    const rondBtn = (nom, icone, taille, style, fn) => { const b = bouton('', fn, 'q-rond'); b.ariaLabel = nom; b.style.cssText = `width:${taille}px;height:${taille}px;${style}`; b.append(signe(icone, Math.round(taille * .4))); return b; };
    const bas = (gros, sous) => { const d = g('q-bas', ''); d.append(el('b', '', gros), el('span', '', sous)); return d; };
    const titre = (t, s) => [ttl(t), ...(s ? [k(s, 'left:22px;top:43px;right:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis')] : [])];
    const pluriel = (n, un, des = `${un}s`) => (n > 1 ? des : un);
    const euros = c => (c / 100).toLocaleString(folvaLocale, { maximumFractionDigits: 0 });
    const ouvrir = (ctx, t = 'Ajouter') => bouton(t, () => ctx.open?.());
    const ENC = '#1a1a1a', PALETTE = [OR, '#efb949', ...GRIS, ENC, '#f7f7f5'];
    const bloc = (put, x, y, l, h, f) => { for (let i = 0; i < l; i++) for (let j = 0; j < h; j++) put(x + i, y + j, f); };
    const CHIFFRES = ['01110100011000110001100011000101110', '00100011000010000100001000010001110', '01110100010000100110010001000011111', '11110000010000101110000010000111110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '00110010001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110', '01110100011000101111000010001001100'];
    const nomP = (t, style) => mono(t, `left:16px;top:16px;font-size:14px;${style ?? ''}`);
    const tagP = (a, b) => { const t = tag(a, b); t.style.cssText = 'top:auto;bottom:14px'; return t; };
    // Une vraie image (photo, dessin, coloriage) relue case par case, dans les gris et l'ambre de Pixel. Le résultat est gardé : une carte redessinée ne clignote pas.
    const trames = new Map();
    const tramer = (cle, source, x, y, L, H, lireCase) => {
      const c = Object.assign(document.createElement('canvas'), { width: L * 5, height: H * 5, className: 'q-brut q-trame' });
      c.style.cssText = `left:${x * 5}px;top:${y * 5}px;width:${L * 5}px;height:${H * 5}px`;
      const poser = cases => { const g2 = c.getContext('2d'), ev = getComputedStyle(document.documentElement).getPropertyValue('--ev').trim() || OR; cases.forEach((f, i) => { if (f) { g2.fillStyle = f === OR ? ev : f; g2.fillRect(i % L * 5, Math.floor(i / L) * 5, 4, 4); } }); };
      const id = `${cle}|${L}|${H}`;
      if (cle && trames.has(id)) { poser(trames.get(id)); return c; }
      const lireImage = im => {
        const z = 4, t = Object.assign(document.createElement('canvas'), { width: L * z, height: H * z }), g2 = t.getContext('2d', { willReadFrequently: true }), l = im.naturalWidth || im.width, h = im.naturalHeight || im.height, q = Math.max(L * z / l, H * z / h);
        g2.drawImage(im, (L * z - l * q) / 2, (H * z - h * q) / 2, l * q, h * q);
        const d = g2.getImageData(0, 0, L * z, H * z).data, cases = [];
        for (let i = 0; i < L * H; i++) { const px4 = []; for (let j = 0; j < z * z; j++) { const o = ((Math.floor(i / L) * z + Math.floor(j / z)) * L * z + i % L * z + j % z) * 4; px4.push([d[o], d[o + 1], d[o + 2], d[o + 3]]); } cases.push(lireCase(px4)); }
        if (trames.size > 40) trames.clear();
        if (cle) trames.set(id, cases); // sans clé : le dessin change, on le relit à chaque fois
        poser(cases);
      };
      const essai = im => { try { lireImage(im); } catch { /* image d'un autre site : la case reste vide */ } };
      if (typeof source !== 'string') essai(source);
      else { const im = new Image(); im.onload = () => essai(im); im.src = source; }
      return c;
    };
    const proche = ([a, b, c]) => PALETTE.map(f => [lire(f).slice(0, 3).reduce((t, v, i) => t + (v - [a, b, c][i]) ** 2, 0), f]).sort((x, y) => x[0] - y[0])[0][1];
    // Photo : la lumière en quatre gris, les tons chauds en ambre.
    const casePhoto = l => { const [a, b, c] = [0, 1, 2].map(i => l.reduce((t, v) => t + v[i], 0) / l.length), lum = (a * .3 + b * .59 + c * .11) / 255; return a - c > 45 ? (lum > .5 ? '#efb949' : OR) : GRIS[lum > .62 ? 0 : lum > .42 ? 1 : lum > .22 ? 2 : 3]; };
    const photoP = (id, x, y, L, H) => { const f = WALLPAPERS.find(q => q.id === id)?.file; return f ? [tramer(`fond ${id}`, `assets/${f}`, x, y, L, H, casePhoto)] : [px(350, 350, put => bloc(put, x, y, L, H, GRIS[1]))]; };
    const labG = (t, c) => g('t-labl', t, `opacity:1;color:${c}`);
    const piedG = (t, c) => g('t-foot q-pied', t, `color:${c}`);
    const lueur = (markup, c) => `<g class="q-lueur" style="--l:${c}">${markup}</g>`;
    const anneauG = (cx, cy, r, part, c, ep) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="${ep}"/>${part > 0 ? lueur(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width="${ep}" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * r * part} 999" transform="rotate(-90 ${cx} ${cy})"/>`, c) : ''}`;
    const discG = (cx, cy, l) => l.map(x => `<circle cx="${cx}" cy="${cy}" r="${x}" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="5"/>`).join('') + lueur(trait(`M${cx - l[0]} ${cy}A${l[0]} ${l[0]} 0 0 1 ${cx} ${cy - l[0]}`, '#fff', 6), '#fff');
    const orbe = (txt, x, y, d, encre) => g('q-orbe', txt, `left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px;color:${encre};font-size:${Math.round(d * .36)}px`);
    const boutonG = (nom, ico, x, y, d, encre, fn) => { const b = rondBtn(nom, ico, d, `left:${x - d / 2}px;top:${y - d / 2}px;color:${encre}`, fn); b.classList.add('q-orbe'); return b; };
    const invisible = (nom, style, fn) => { const b = bouton('', fn, 'q-nu'); b.ariaLabel = nom; b.style.cssText = style; return b; };
    const vide = (ctx, nom, ico, phrase) => ({
      pixel: (w, h) => [px(w, h, (put, W) => { for (let x = 3; x + 8 <= W; x += 11) cadre(put, x, 9, 8, 8, GRIS[1], 2); }), nomP(nom), big('0'), bouton('Ajouter ▸', () => ctx.open?.())],
      pp: (w, h) => [px(w, h, (put, W) => { for (let x = 3; x + 7 <= W; x += 9) cadre(put, x, 9, 7, 7, GRIS[1], 2); }), nomP(court(nom, 14), 'left:13px;font-size:12px'), big('0'), bouton('Ajouter', () => ctx.open?.())],
      glow: () => [labG(nom, 'rgba(255,255,255,.85)'), g('t-big2', '0'), piedG(phrase, 'rgba(255,255,255,.85)'), ouvrir(ctx)],
      pg: () => [labG(nom.replace('Mes ', ''), 'rgba(255,255,255,.85)'), g('t-big2', '0'), ouvrir(ctx)],
      pv: () => [ttl(Q0(nom.replace('Mes ', ''))), k(phrase, 'left:18px;right:14px;top:42px'), ouvrir(ctx)],
      pm: () => [lab(ico, Q0(nom.replace('Mes ', ''))), gros(0), bouton('Ajouter', () => ctx.open?.(), 't-go e-pill')],
      verre: () => [...titre(nom, phrase), ouvrir(ctx)],
      ev: () => [lab(ico, nom), gros(0), k(phrase, 'left:20px;top:94px'), bouton('Ajouter', () => ctx.open?.(), 't-go e-pill')],
    });
    ICO.but = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>';
    ICO.gens = '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-4 2.5-6 6-6s6 2 6 6M16 5a3.5 3.5 0 010 6.500M18 14.500c2 .8 3 2.700 3 5.500"/>';
    ICO.cal ??= '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>';
    const somme = (c, devise = Q.DEVISE) => Q.argent(c, devise).replace(/[.,]00(?!\d)/, '');
    // Un montant long rétrécit au lieu de passer sous le dessin.
    const tenir = (n, large) => { const b = n.querySelector?.('b') ?? n, t = b.firstChild?.data?.length ?? 1, u = n.querySelector?.('u')?.textContent.length ?? 0, p = parseFloat(b.style.fontSize) || (n.matches('.e-big') ? 52 : n.matches('.t-big2') ? 32 : 30); b.style.fontSize = `${Math.max(16, Math.min(p, large / (t * .57 + u * .28)))}px`; if (n !== b) b.style.whiteSpace = 'nowrap'; return n; };
    // Pixel : le chiffre à gauche, l'étiquette dans la place qui reste.
    const pieceP = (t, w, a, b, dy = 0) => { const petit = w < 250, x = petit ? t.replace(/[\s\u202f\u00a0]/g, '') : t, f = petit ? (x.length > 6 ? 18 : 23) : w < 330 && x.length > 6 ? 24 : 32; return [big(x, `font-size:${f}px;${dy ? `bottom:${dy}px` : ''}`), Object.assign(tagP(a, b), { style: `top:auto;bottom:${dy ? dy + 4 : 14}px;max-width:${Math.max(30, w - 38 - x.length * f * .6)}px` })]; };
    const coteP = (t, z, a, b) => [big(t, `font-size:${Math.max(15, Math.min(30, (z.x - 26) / (t.length * .6)))}px`), Object.assign(tagP(a, b), { style: `left:15px;right:auto;top:16px;bottom:auto;text-align:left;max-width:${z.x - 26}px` })];
    const droite = (a, b) => { const d = bas(a, b); d.classList.add('q-dr'); return d; };
    // Où va le dessin : sous le titre, ou à droite des textes quand la carte est basse ou très large.
    const place = (w, h, haut, pied) => {
      if (w < 250 || (h >= 230 && w < 520)) return { cote: false, x: 22, y: haut, l: w - 44, H: h - haut - pied };
      const x = Math.round(w * (w < 420 ? .48 : .5)), l = w - 20 - x, H = Math.min(h - 36, l * .9);
      return { cote: true, x, y: (h - H) / 2, l, H };
    };
    // Dire une dépense : des vagues rondes partent du micro, fortes près de lui, puis elles s'effacent. L'heure seule décide du dessin :
    // une carte redessinée ne saute pas. Mouvement réduit : une image fixe.
    const CALME = matchMedia('(prefers-reduced-motion: reduce)');
    const vagueRonde = (or, w, h, cx, cy, r) => {
      const S = or ? 5 : 10, X = Math.ceil(w / S), Y = Math.ceil(h / S), c = Object.assign(document.createElement('canvas'), { width: X, height: Y, className: `q-brut q-vague${or ? ' q-grille' : ''}` }), g2 = c.getContext('2d'), img = g2.createImageData(X, Y);
      c.style.cssText = `width:${X * S}px;height:${Y * S}px`;
      g2.fillStyle = OR; g2.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ev').trim() || OR; // une couleur illisible garde l'ambre
      const P = (or ? ['#d3d3d0', '#c4c4c1', '#a9a9a6', g2.fillStyle] : ['#13509f', '#2280d3', '#56b0ea', '#a9dbf3', '#f7b83d']).map(f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16)));
      const dessiner = t => {
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
          const dx = (x + .5) * S - cx, dy = (y + .5) * S - cy, i = (y * X + x) * 4, d = Math.hypot(dx, dy) - r + Math.sin(Math.atan2(dy, dx) * 5 + t * .9) * r * .1, force = Math.max(0, 1 - Math.max(0, d) / (r * 1.15)), v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
          const f = force * (.35 + .65 * (.5 + .5 * Math.sin(d / r * 7 - t * 2.6))) + (v - Math.floor(v) - .5) * .2 * force, n = P[Math.max(0, Math.min(P.length - 1, Math.floor(f * (P.length - .4))))];
          img.data[i] = n[0]; img.data[i + 1] = n[1]; img.data[i + 2] = n[2]; img.data[i + 3] = f > (or ? .22 : .16) && d > -r * (or ? .12 : .35) ? (or ? 255 : 60 + 195 * Math.min(1, f * 1.15)) : 0;
        }
        g2.putImageData(img, 0, 0);
      };
      let avant = 0;
      const boucle = ms => { if (!c.isConnected || CALME.matches) return; if (ms - avant > 45) { avant = ms; dessiner(ms / 1000); } requestAnimationFrame(boucle); };
      dessiner(CALME.matches ? 1 : performance.now() / 1000);
      requestAnimationFrame(boucle);
      return c;
    };
    const photo = (id, style) => {
      const f = WALLPAPERS.find(x => x.id === id)?.file, d = g('q-brut q-photo', '', style);
      d.style.backgroundImage = f ? `url("assets/${f}")` : 'linear-gradient(150deg,#5b6270,#23262d)';
      return d;
    };

    const Q2 = {
      aujourdhui: ctx => {
        const liste = s => [...ctx.body.querySelectorAll(`.q-sec-${s} li`)];
        const coche = (li, c) => { const i = li.querySelector('input'); return { t: li.querySelector('.q-titre')?.textContent ?? '', i, ok: !!i?.checked, c }; };
        const minutes = t => { const m = /(\d+)(?: h |:)(\d+)/.exec(t); return m ? +m[1] * 60 + +m[2] : null; };
        const rangs = (s, n) => {
          const [un, ...reste] = [...s.faire.filter(x => x.type === 't')];
          const l = [un, ...s.faire.filter(x => x.type === 'r'), ...reste, ...s.faire.filter(x => x.type === 'h')].filter(Boolean).slice(0, n);
          return l.map(x => {
            const b = x.i && !x.i.disabled ? bouton('', () => x.i.click(), 't-tache') : g('t-tache', '');
            if (x.i && !x.i.disabled) b.ariaLabel = `Cocher : ${x.t}`;
            b.append(el('i', x.c ? `box-shadow:inset 0 0 0 2px ${x.c}` : ''), el('span', '', x.t), ...(x.h ? [el('small', '', x.h)] : []));
            return b;
          });
        };
        return {
          etat: () => {
            if (!ctx.body.querySelector('.q-auj')) return null;
            const demain = /^Demain/.test(ctx.body.querySelector('.choices [aria-pressed=true]')?.textContent ?? ''), now = new Date(), m = now.getHours() * 60 + now.getMinutes();
            const l = [...liste('retard').map(x => ({ ...coche(x, '#f0647e'), type: 't' })), ...liste('taches').map(x => ({ ...coche(x, B), type: 't' })),
              ...liste('agenda').map(x => { const h = x.querySelector('.q-when')?.textContent ?? '', [d, f] = h.split(' – '), fin = minutes(f ?? d); return { t: x.querySelector('.q-titre')?.textContent ?? '', h: d.replace(/ h 00$/, ' h').replace('Toute la journée', ''), ok: !demain && fin !== null && !/^Dès/.test(d) && fin < m, c: R, type: 'r' }; }),
              ...liste('habitudes').map(x => ({ ...coche(x, V), type: 'h' }))];
            const d = new Date(now); d.setDate(d.getDate() + demain);
            return { nom: demain ? 'Demain' : "Aujourd'hui", num: d.getDate(), faire: l.filter(x => !x.ok), fait: l.filter(x => x.ok).length };
          },
          ...(() => {
            const date = (s, w, h, z, x0) => px(w, h, put => [...String(s.num)].forEach((c, n) => [...CHIFFRES[c]].forEach((b, i) => { if (b === '1') for (let q = 0; q < z * z; q++) { const y = Math.floor(i / 5) * z + Math.floor(q / z); put(x0 + n * 6 * z + i % 5 * z + q % z, 4 + y, y >= 7 * z * (1 - s.fait / Math.max(1, s.fait + s.faire.length)) ? OR : GRIS[0]); } })));
            const nus = (s, n) => rangs(s, n).map(b => { b.querySelector('i').style.boxShadow = ''; return b; });
            const part = s => s.fait / Math.max(1, s.fait + s.faire.length), reste = s => (s.faire.length ? pluriel(s.faire.length, 'reste', 'restent') : s.fait ? 'tout est fait' : 'rien de prévu');
            return {
              // Pixel : la date du jour se remplit d'ambre à mesure que tu coches.
              pixel: (s, w, h) => { const gd = h > 300, l = g('t-liste', '', gd ? 'left:16px;top:200px' : `left:${(5 + 11 * 3) * 5}px`); l.append(...nus(s, Math.max(1, Math.floor((h - (gd ? 250 : 72)) / 28)))); return [date(s, w, h, gd ? 5 : 3, 3), l, big(String(s.faire.length)), tagP(s.nom, reste(s))]; },
              glow: (s, w, h) => { const gd = h > 300, l = g('t-gliste', '', `left:20px;top:46px;right:${gd ? 20 : 146}px`), x = gd ? w / 2 : w - 74, y = gd ? h * .67 : h / 2; l.append(...nus(s, Math.max(1, Math.floor((gd ? y - 122 : h - 82) / 30)))); return [svg(w, h, anneauG(x, y, gd ? 66 : 46, part(s), '#ffe0b0', gd ? 14 : 10)), labG(s.nom, '#ffd0b8'), l, g('q-centre', String(s.faire.length), `left:${x - 46}px;width:92px;top:${y - 20}px;font-size:28px`), piedG(s.fait ? `${s.fait} déjà ${pluriel(s.fait, 'fait')}` : reste(s), '#ffd0b8')]; },
              pv: s => [g('q-date', String(s.num)), ttl(s.nom), bulle(String(s.faire.length), s.faire.length ? pluriel(s.faire.length, 'RESTE', 'RESTENT') : 'À FAIRE', 'left:18px;bottom:18px;width:64px;height:64px;flex-direction:column;font-size:19px')],
              pm: s => { const n = s.faire.length + s.fait; return [lab('sun', s.nom), gros(s.faire.length, n ? `/${n}` : ''), k(s.faire.length ? 'à faire' : reste(s), 'left:16px;bottom:14px'), caps(remplir(Math.max(1, Math.min(n, 7)), part(s)), '', 'left:16px;right:16px;top:98px;height:36px;gap:6px')]; },
              pp: (s, w, h) => [date(s, w, h, 2, 5), big(String(s.faire.length)), tagP(s.nom, reste(s))],
              pg: (s, w, h) => [svg(w, h, anneauG(w / 2, h / 2 + 3, 42, part(s), '#ffe0b0', 9)), labG(s.nom, '#ffd0b8'), g('q-centre', String(s.faire.length), `left:0;right:0;top:${h / 2 - 17}px;font-size:30px`), piedG(s.faire.length ? 'à faire' : reste(s), '#ffd0b8')],
            };
          })(),
          verre: (s, w, h) => {
            const n = s.faire.length, bloc = g('t-gliste', '', 'left:22px;top:52px;right:100px');
            bloc.append(...rangs(s, Math.max(1, Math.floor((h - 92) / 32))));
            return [g('q-date', String(s.num), `font-size:${Math.min(300, h * 1.18)}px`), ttl(s.nom), n ? bloc : k(s.fait ? 'Tout est fait.' : 'Rien de prévu.', 'left:22px;top:48px'),
              ...(s.fait ? [k(`${s.fait} déjà ${pluriel(s.fait, 'fait')}`, 'left:22px;bottom:17px')] : []), ...(n ? [bulle(String(n), pluriel(n, 'RESTE', 'RESTENT'), 'right:18px;bottom:18px;width:72px;height:72px;flex-direction:column;font-size:22px')] : [])];
          },
          ev: (s, w, h) => {
            const n = s.faire.length, tout = n + s.fait, bloc = g('t-gliste', '', `left:${Math.round(w * .46)}px;top:46px;right:14px`);
            bloc.append(...rangs(s, Math.max(1, Math.floor((h - 60) / 32))).map(b => { b.querySelector('i').style.boxShadow = ''; return b; }));
            return [lab('sun', s.nom), gros(n, tout ? `/${tout}` : ''), k(n ? 'à faire' : s.fait ? 'tout est fait' : 'rien de prévu', 'left:20px;top:100px'), ...(tout ? [caps(remplir(Math.min(tout, 7), s.fait / tout), '', `left:20px;width:${Math.round(w * .46 - 40)}px;bottom:20px;height:30px;gap:6px`)] : []), bloc];
          },
        };
      },

      courses: ctx => {
        const nuage = (s, rangees, style) => { const d = g('q-nuage', '', `${style};max-height:${rangees * 37 - 7}px`); d.append(...s.l.map(x => Object.assign(el('span', '', court(x.n, 22)), { className: x.ok ? 'pris' : '' }))); return d; };
        const v = vide(ctx, 'Courses', 'cart', 'Ta liste est vide');
        return {
          etat: () => { if (typeof coursesNettoyer !== 'function') return null; const l = coursesNettoyer(ctx.peer('courses')).items; return { l: [...l.filter(x => !x.ok), ...l.filter(x => x.ok)], n: l.filter(x => !x.ok).length }; },
          vide: v,
          ...(() => {
            // Une case par article, pleine une fois l'article pris.
            const cases = (put, s, W, rangees, y0) => { for (const t of rangees > 30 ? [13, 7, 5, 4, 3, 2] : [7, 5, 4, 3, 2]) { const col = Math.floor((W - 4) / (t + 2)), lig = Math.ceil(s.l.length / col); if (lig * (t + 2) > rangees && t > 2) continue; [...s.l.filter(x => x.ok), ...s.l.filter(x => !x.ok)].slice(0, col * Math.floor(rangees / (t + 2))).forEach((x, i) => { const a = 3 + i % col * (t + 2), b = y0 + Math.floor(i / col) * (t + 2); if (x.ok) bloc(put, a, b, t, t, OR); else cadre(put, a, b, t, t, GRIS[3]); }); return y0 + Math.min(lig, Math.floor(rangees / (t + 2))) * (t + 2); } };
            const reste = s => (s.n ? 'à prendre' : 'tout est pris');
            return {
              pixel: (s, w, h) => { let y; const d = px(w, h, (put, W) => { y = cases(put, s, W, h > 300 ? 32 : 9, 3) * 5 + 4; }), noms = g('q-noms', '', `top:${y}px;max-height:${Math.floor((h - y - 48) / 21) * 21}px`); noms.append(...s.l.filter(x => !x.ok).slice(0, 24).map(x => el('span', '', x.n))); return [d, noms, big(`${s.n}/${s.l.length}`), tagP('Courses', reste(s))]; },
              glow: (s, w, h) => { const b = g('q-reste', '', ''); b.append(el('span', '', reste(s)), el('b', '', String(s.n))); return [labG('Courses', '#a7f3c4'), nuage(s, Math.max(1, Math.floor((h - 92) / 37)), 'left:20px;right:16px;top:46px'), b]; },
              pv: s => [ttl('Courses'), nuage({ l: s.l.filter(x => !x.ok).map(x => ({ n: court(x.n, 14) })) }, 2, 'left:16px;right:10px;top:46px'), bulle(String(s.n), '', 'right:12px;bottom:12px;width:54px;height:54px;font-size:19px')],
              pm: s => [lab('cart', 'Courses'), gros(s.n, `/${s.l.length}`), k(reste(s), 'left:16px;bottom:14px'), caps(remplir(Math.min(s.l.length, 7), 1 - s.n / s.l.length), '', 'left:16px;right:16px;top:98px;height:36px;gap:5px')],
              pp: (s, w, h) => [px(w, h, (put, W, H) => cases(put, s, W, H - 13, 3)), big(`${s.n}/${s.l.length}`), tagP('Courses', reste(s))],
              pg: s => { const l = g('q-pile', ''); l.append(...s.l.filter(x => !x.ok).slice(0, 2).map(x => el('span', '', court(x.n, 11)))); return [labG('Courses', '#a7f3c4'), g('t-big2', String(s.n), 'font-size:60px;top:34px'), l, piedG(reste(s), '#a7f3c4')]; },
            };
          })(),
          verre: (s, w, h) => (!s.l.length ? v.verre() : [ttl('Courses'), nuage(s, Math.max(1, Math.floor((h - (h < 190 ? 62 : 120)) / 37)), `left:20px;right:${h < 190 ? 92 : 18}px;top:54px`), bulle(String(s.n), 'À PRENDRE', 'right:14px;bottom:14px;width:70px;height:70px;flex-direction:column;font-size:22px')]),
          ev: (s, w, h) => (!s.l.length ? v.ev() : [lab('cart', 'Courses'), gros(s.n, `/${s.l.length}`), k(s.n ? 'à prendre' : 'tout est pris', 'left:20px;top:100px'), nuage(s, Math.max(1, Math.floor((h - 62) / 37)), 'left:128px;right:14px;top:48px')]),
        };
      },

      // Reste à vivre (canvas Finance validé le 26 déc. 2026) : le budget du mois qui descend, jour après jour, et ce qu'il reste par jour.
      // Trois places : haute (tout, avec le bouton), moyenne (micro rond en haut à droite) et petite (par jour seulement).
      reste: ctx => {
        const dire = () => ctx.body.dire?.(), haute = h => h >= 300;
        // Pas encore de budget : le même vide que les autres, sans faux zéro, et un bouton qui dit ce qu'il fait.
        const v = Object.fromEntries(Object.entries(vide({ ...ctx, open: () => ctx.body.budget?.() }, 'Reste à vivre', 'euro', 'Pose ton budget du mois')).map(([nom, f]) => [nom, (w, h) => f(w, h).filter(n => !n.matches('.e-big,.t-big,.t-big2') && !(nom === 'ev' && n.matches('.t-k') && h < 180)).map(n => { if (n.matches('button')) n.textContent = 'Mon budget'; else if (n.matches('.t-k') && nom === 'ev') n.style.top = '48px'; else if (n.matches('.q-pied')) Object.assign(n.style, { top: '42px', bottom: 'auto', maxWidth: 'none', width: 'auto' }); return n; })]));
        const lire = r => {
          const N = +Q.plus(Q.plusMois(r.mois, 1), -1).slice(8), fin = +r.jour.slice(8), j = Array(N).fill(0);
          for (const l of r.lignes) if (l.devise === Q.DEVISE) j[+l.jour.slice(8) - 1] += l.cents;
          let c = r.budget; const restes = j.map(x => c -= x), q = Q.reste(r.budget, r.budget - restes[N - 1], r.jour), trop = q.reste < 0;
          return { l: [1], N, fin, restes, budget: r.budget, trop, mois: Q.fmt(r.mois, { month: 'long' }), gros: `${trop ? '−' : ''}${euros(Math.abs(q.reste))}`, parJour: `${euros(q.parJour)} €`, sous: trop ? 'budget dépassé' : `${euros(q.parJour)} € par jour` };
        };
        // Du budget entier le 1er à aujourd'hui, un point tous les cinq jours : la courbe reste douce.
        const trace = (s, x0, x1, y0, y1) => {
          const X = i => x0 + i / s.N * (x1 - x0), Y = c => y1 - Math.max(0, Math.min(1, c / s.budget)) * (y1 - y0);
          const p = [[x0, y0], ...s.restes.slice(0, s.fin).map((c, i) => [X(i + 1), Y(c)]).filter((_, i) => i % 5 === 4 && i < s.fin - 3), [X(s.fin), Y(s.restes[s.fin - 1])]], [x, y] = p.at(-1);
          return { x, y, d: p.map(([a, b], i) => { if (!i) return `M${a} ${b}`; const [u, w] = p[i - 1], m = (a - u) / 2; return `C${u + m} ${w} ${a - m} ${b} ${a} ${b}`; }).join('') };
        };
        const courbe = (s, w, h, x0, x1, y0, y1, ep) => { const { d, x, y } = trace(s, x0, x1, y0, y1); return svg(w, h, `<path d="${d}L${x} ${y1}L${x0} ${y1}z" fill="${B}" opacity=".18"/><path d="M${x0} ${y0}L${x1} ${y1}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2" stroke-linecap="round" stroke-dasharray=".1 7"/>${s.trop ? '' : trait(`M${x} ${y}L${x1} ${y1}`, TEINTES[2], ep)}${trait(d, B, ep)}<circle cx="${x}" cy="${y}" r="${ep * .95}" fill="#fff"/>`); };
        const courbeG = (s, w, h, x0, x1, y0, y1, ep) => { const { d, x, y } = trace(s, x0, x1, y0, y1); return svg(w, h, `<path d="${d}L${x} ${h}L${x0} ${h}z" fill="rgba(110,215,255,.12)"/>${s.trop ? '' : trait(`M${x} ${y}L${x1} ${y1}`, 'rgba(127,220,255,.35)', ep)}${lueur(trait(d, '#7fdcff', ep), '#4cc8ff')}${lueur(`<circle cx="${x}" cy="${y}" r="${ep * 1.5}" fill="#fff"/>`, '#fff')}`); };
        const jours = (s, style) => echelle(['1', String(Math.ceil(s.N / 2)), String(s.N)], style);
        const large = (cls = 't-go q-large') => bouton('Dire une dépense', dire, cls);
        const micro = style => rondBtn('Dire une dépense', 'mic', 44, `top:14px;right:14px;${style ?? ''}`, dire);
        // Pixel : une marche par jour, la place des jours à venir en pointillé.
        const marches = (s, w, h, bas, droite = 3) => px(w, h, (put, W, H) => {
          const y1 = H - bas, place = W - 3 - droite, plein = j => Math.floor(place / Math.ceil(s.N / j)) * Math.ceil(s.N / j);
          // Des marches toutes pareilles : une par jour, ou une pour deux ou trois jours quand la largeur est mieux remplie ainsi.
          const saut = Math.floor(place / s.N) >= 2 && plein(1) >= place * .8 ? 1 : [2, 3].find(j => plein(j) >= place * .8) ?? 2, n = Math.ceil(s.N / saut), pas = Math.max(2, Math.floor(place / n));
          for (let k = 0; k < n; k++) {
            // La marche d'aujourd'hui passe toujours, même quand la carte ne montre qu'un jour sur deux.
            const i = Math.min(s.N, k * saut + saut) - 1, auj = s.fin - 1 <= i && s.fin - 1 > i - saut, v = auj ? s.restes[s.fin - 1] : s.restes[i], x = 3 + k * pas, futur = !auj && i >= s.fin;
            bloc(put, x, futur ? y1 - 1 : y1 - Math.max(1, Math.round(Math.max(0, v) / s.budget * (y1 - 3))), pas - 1, futur ? 1 : Math.max(1, Math.round(Math.max(0, v) / s.budget * (y1 - 3))), auj ? OR : futur ? GRIS[0] : GRIS[2]);
          }
        });
        const capsules = (s, n) => Array.from({ length: n }, (_, k) => { const i = Math.min(s.N, Math.round((k + 1) * s.N / n)) - 1; return i < s.fin ? Math.max(s.restes[i] > 0 ? .08 : 0, s.restes[i] / s.budget) : 0; });
        const taille = (s, px) => (s.gros.length > 5 ? `font-size:${px}px` : '');
        return {
          vide: v,
          etat: () => { const r = ctx.body.releve; if (!r) return null; return r.budget ? lire(r) : { l: [] }; },
          verre: (s, w, h) => (haute(h)
            ? [courbe(s, w, h, 26, w - 26, Math.min(170, h * .4), h - 104, 9), ...titre('Reste à vivre', `budget de ${s.mois}`), g('q-somme', `${s.gros} €`, 'left:22px;top:66px;font:700 44px/54px var(--sans);letter-spacing:-.03em'), s.trop ? k('budget dépassé', 'right:22px;top:88px') : g('q-somme', s.sous, 'right:22px;top:82px;font:600 14px/20px var(--sans)'), jours(s, 'left:22px;right:22px;bottom:78px'), large()]
            : h >= 230 ? [courbe(s, w, h, 22, w - 22, 76, h - 84, 8), ...titre('Reste à vivre', `budget de ${s.mois}`), bas(`${s.gros} €`, s.sous), micro()]
              : [courbe(s, w, h, w * .46, w - 24, 72, h - 28, 8), ...titre('Reste à vivre', `budget de ${s.mois}`), bas(`${s.gros} €`, s.sous), micro()]),
          pv: (s, w, h) => [courbe(s, w, h, 18, w - 18, 52, h - 72, 6), ttl('Reste à vivre'), bas(s.trop ? `${s.gros} €` : s.parJour, s.trop ? 'budget dépassé' : 'par jour')],
          ev: (s, w, h) => { const grand = h >= 230, n = w < 330 || (!grand && w < 640) ? 16 : s.N, gauche = grand ? 20 : Math.round(w * .46);
            return [lab('euro', 'Reste à vivre'), gros(s.gros, '€', taille(s, 40)), grand ? stat(s.trop ? '!' : s.parJour, s.trop ? 'budget dépassé' : 'par jour') : k(s.sous, 'left:20px;bottom:16px'),
              caps(capsules(s, n), s.trop ? 'e-r' : '', `left:${gauche}px;right:20px;bottom:${grand ? 90 : 34}px;height:${h - (grand ? 208 : 100)}px;gap:3px`), jours(s, `left:${gauche}px;right:20px;bottom:${grand ? 70 : 14}px`), grand ? large() : micro('width:36px;height:36px;top:12px')]; },
          pm: (s, w, h) => [lab('euro', 'Reste à vivre'), gros(s.trop ? s.gros : s.parJour.replace(/\s?€$/, ''), s.trop ? '€' : '€ / jour', 'font-size:34px'), caps(capsules(s, 16), s.trop ? 'e-r' : '', `left:16px;right:16px;bottom:16px;height:${h - 112}px;gap:3px`)],
          pixel: (s, w, h) => (haute(h)
            ? [marches(s, w, h, 32), jours(s, 'left:15px;right:15px;bottom:138px'), big(`${s.gros} €`, 'bottom:78px;font-size:34px'), Object.assign(tagP('Reste à vivre', s.sous), { style: 'top:auto;bottom:82px' }), large()]
            : [marches(s, w, h, 12, 13), big(`${s.gros} €`), Object.assign(tagP('Reste à vivre', s.sous), { style: 'top:auto;bottom:14px' }), micro()]),
          pp: (s, w, h) => [marches(s, w, h, 11), big(s.trop ? `${s.gros}€` : s.parJour.replace(/\s/, '')), tagP('Reste', s.trop ? 'dépassé' : 'par jour')],
          glow: (s, w, h) => { const c = '#a5e4ff'; return haute(h)
            ? [courbeG(s, w, h, 0, w - 26, Math.min(150, h * .38), h - 92, 7), labG('Reste à vivre', c), g('t-big2', `${s.gros} €`, 'font-size:42px'), g('q-somme', s.sous, `right:20px;top:19px;font:800 12px/18px var(--sans);letter-spacing:.05em;text-transform:uppercase;color:${c}`), large()]
            : [courbeG(s, w, h, h >= 230 ? 0 : w * .46, w - 22, h >= 230 ? 92 : 72, h >= 230 ? h - 58 : h - 30, 6), labG('Reste à vivre', c), g('t-big2', `${s.gros} €`), piedG(s.sous, c), micro('color:#0d2a4a')]; },
          pg: (s, w, h) => [courbeG(s, w, h, 0, w - 14, h * .45, h - 40, 5), labG('Reste à vivre', '#a5e4ff'), g('t-big2', s.trop ? `${s.gros} €` : s.parJour), piedG(s.trop ? 'dépassé' : 'par jour', '#a5e4ff')],
        };
      },

      // Dépenses (même canvas) : l'anneau des catégories, puis le mois qui monte à côté du précédent quand il y a la place.
      depenses: ctx => {
        const COUL = [V, '#f0647e', '#c3a6ff', '#6ee07a', '#ffd166'], TON = [OR, ENC, GRIS[3], GRIS[1], GRIS[0]], BL = [1, .72, .5, .34, .22];
        const cumul = (l, n) => { const j = Array(n).fill(0); for (const x of l) if (x.devise === Q.DEVISE) j[+x.jour.slice(8) - 1] += x.cents; let c = 0; return j.map(x => (c += x)); };
        const lire = s => {
          const auj = Q.aujourdhui(), ici = auj.slice(0, 7) === s.mois.slice(0, 7), n = +Q.plus(Q.plusMois(s.mois, 1), -1).slice(8), prec = Q.plusMois(s.mois, -1), m = +Q.plus(s.mois, -1).slice(8);
          const fin = ici ? +auj.slice(8) : n, c = cumul(s.lignes, n), a = cumul(s.avant, m), total = c[n - 1], alors = a[Math.min(fin, m) - 1], ecart = total - alors;
          const parCat = Object.entries(s.lignes.filter(l => l.devise === Q.DEVISE).reduce((o, l) => ({ ...o, [l.cat]: (o[l.cat] ?? 0) + l.cents }), {})).sort((x, y) => y[1] - x[1]);
          // Quatre catégories et le reste : au-delà, l'anneau ne se lit plus.
          const cats = parCat.length > 5 ? [...parCat.slice(0, 4), ['Autres', parCat.slice(4).reduce((t, x) => t + x[1], 0)]] : parCat;
          const mois = Q.fmt(s.mois, { month: 'long' }), avant = Q.fmt(prec, { month: 'long' }), quand = ici && fin < m ? `que le ${Q.fmt(Q.plus(prec, fin - 1), { day: 'numeric', month: 'long' })}` : `qu’en ${avant}`;
          const compte = s.lignes.length ? `${s.lignes.length} ${pluriel(s.lignes.length, 'dépense')}` : 'Rien ce mois-ci';
          return { compte, c: c.slice(0, fin), a: a[m - 1] ? a : null, total, cats, mois, avant, ecart, n: s.lignes.length,
            phrase: !a[m - 1] ? compte : Math.abs(ecart) < 100 ? `Autant ${quand}` : `${euros(Math.abs(ecart))} € de ${ecart < 0 ? 'moins' : 'plus'} ${quand}`,
            court: a[m - 1] ? `${ecart < 0 ? '−' : '+'}${euros(Math.abs(ecart))} € sur ${avant}` : compte,
            diff: !a[m - 1] ? null : `${ecart < 0 ? '−' : '+'}${euros(Math.abs(ecart))} €` };
        };
        // Où vont l'anneau, la liste et les courbes, selon la carte.
        const plan = (s, w, h, haut, pied) => {
          const cote = w >= 500, dessous = !cote && w >= 250 && h >= 340, colonne = w < 250 && h >= 260, Z = cote ? w * (w < 640 ? .58 : .5) : w, yb = colonne ? Math.max(haut + 110, h - 24 - s.cats.length * 22) : dessous ? haut + (h - haut - pied) * .56 : h - pied;
          const R = Math.min((yb - haut) / 2, colonne || w < 250 ? (w - 28) / 2 : w < 330 ? (w - 178) / 2 : cote ? (Z - 195) / 2 : Z * .22, 110), ep = R * .24, r = R - ep / 2, cx = w < 250 ? w / 2 : 22 + R, cy = (haut + yb) / 2, x = cx + R + (w < 330 ? 14 : 18);
          const n = colonne ? s.cats.length : w < 250 ? 0 : Math.min(s.cats.length, Math.floor((yb - haut) / 22)), pas = colonne ? 22 : Math.min(28, (yb - haut) / Math.max(1, n));
          return { cx, cy, r, R, ep, liste: n && { n, pas, haut: colonne ? yb + 8 : cy - n * pas / 2, left: colonne ? 18 : x, right: colonne ? 18 : w - Z + (cote ? 30 : 20) },
            courbes: cote ? [Z + w * .04, w - 26, haut + 6, h - 46] : dessous ? [24, w - 26, yb + 22, h - pied - 8] : null, phraseX: cote ? Z + w * .04 - 4 : 22, serre: (cote ? w - Z - w * .04 : w) < 280, phrase: cote || (h >= 230 && w >= 250) };
        };
        const arcs = (s, { cx, cy, r, ep }, teinte, fond) => {
          if (!s.total) return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${fond}" stroke-width="${ep}"/>`;
          if (s.cats.length === 1) return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${teinte(0)}" stroke-width="${ep}"/>`;
          // Une petite part garde un point visible ; les bouts ronds demandent un écart de l'épaisseur du trait.
          const jeu = (ep + 4) / (2 * Math.PI * r), mini = jeu + .012, parts = s.cats.map(x => Math.max(mini, x[1] / s.total)), somme = parts.reduce((a, b) => a + b, 0);
          let a = -.25;
          return parts.map((p, i) => { p /= somme; const d = (a + jeu / 2) * 2 * Math.PI, f = Math.max(d + .01, (a + p - jeu / 2) * 2 * Math.PI); a += p; return trait(`M${cx + r * Math.cos(d)} ${cy + r * Math.sin(d)}A${r} ${r} 0 ${f - d > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(f)} ${cy + r * Math.sin(f)}`, teinte(i), ep); }).join('');
        };
        const lisse = p => p.map(([a, b], i) => { if (!i) return `M${a} ${b}`; const [u, w] = p[i - 1], m = (a - u) / 2; return `C${u + m} ${w} ${a - m} ${b} ${a} ${b}`; }).join('');
        const compare = (s, [x0, x1, y0, y1], c1, c2, ep, eclat = x => x) => {
          const max = Math.max(1, s.total, s.a?.at(-1) ?? 0), P = l => { const N = 30; return [[x0, y1], ...l.map((c, i) => [x0 + (i + 1) / (N + 1) * (x1 - x0), y1 - c / max * (y1 - y0)]).filter((_, i) => (i % 5 === 4 && i < l.length - 3) || i === l.length - 1)]; };
          const p = P(s.c), [x, y] = p.at(-1);
          return (s.a ? trait(lisse(P(s.a)), c1, ep * .7) : '') + eclat(trait(lisse(p), c2, ep)) + `<circle cx="${x}" cy="${y}" r="${ep}" fill="#fff"/>`;
        };
        const centre = (s, { cx, cy, r, ep }, police = 'var(--sans)') => { const t = `${euros(s.total)} €`, p = Math.min(30, r * .52, (2 * r - ep - 10) / (t.length * .56)); return g('q-centre', t, `left:${cx - r}px;width:${2 * r}px;top:${cy - p * .6}px;font:700 ${p}px/1.2 ${police};letter-spacing:-.03em;text-align:center;white-space:nowrap`); };
        const liste = (s, { liste: L }, teinte, police, rayon) => {
          if (!L) return [];
          const d = g('q-parts q-brut', '', `left:${L.left}px;right:${L.right}px;top:${L.haut}px;--pas:${L.pas}px;font:${police}`);
          s.cats.slice(0, L.n).forEach(([n, c], i) => { const l = el('div', ''); l.append(el('i', `background:${teinte(i)};border-radius:${rayon}px`), el('span', '', n), el('b', '', `${euros(c)} €`)); d.append(l); });
          return [d];
        };
        const verre = (s, w, h) => { const petit = w < 250, p = plan(s, w, h, petit ? 46 : 70, petit ? 14 : h >= 230 ? 46 : 16), c = i => COUL[i]; const dessin = svg(w, h, arcs(s, p, c, 'rgba(255,255,255,.14)') + (p.courbes ? compare(s, p.courbes, 'rgba(255,255,255,.45)', B, 7) : ''));
          return [dessin, ...(petit ? [ttl('Dépenses')] : titre('Dépenses', s.mois)), centre(s, p), ...liste(s, p, c, '600 13px/20px var(--sans)', 5), ...(p.phrase ? [g('q-phrase', p.serre ? s.court : s.phrase, `left:${p.phraseX}px;right:20px;bottom:15px;font:600 13px/18px var(--sans)`)] : [])]; };
        const glow = (s, w, h) => { const petit = w < 250, rose = '#ffc4d6', p = plan(s, w, h, petit ? 44 : 50, petit ? 14 : h >= 230 ? 46 : 16), c = i => `rgba(255,255,255,${BL[i]})`;
          return [svg(w, h, lueur(arcs(s, p, c, 'rgba(255,255,255,.16)'), '#ff7aa5') + (p.courbes ? compare(s, p.courbes, 'rgba(255,255,255,.34)', '#fff', 6, x => lueur(x, '#ff9dbb')) : '')), labG(petit ? 'Dépenses' : `Dépenses · ${s.mois}`, rose), centre(s, p), ...liste(s, p, c, '700 13px/20px var(--sans)', 5), ...(p.phrase ? [Object.assign(piedG(p.serre ? s.court : s.phrase, rose), { style: `color:${rose};left:${p.phraseX}px;right:16px;max-width:none` })] : [])]; };
        const pixel = (s, w, h) => {
          const petit = w < 250, p = plan(s, w, h, 14, petit && h < 260 ? 58 : petit ? 62 : 62), cx = Math.round(p.cx / 5), cy = Math.round(p.cy / 5), r2 = Math.floor(p.R / 5) - .4, r1 = r2 * .58, total = Math.max(1, s.total);
          if (petit && p.liste) { p.liste.haut -= 46; }
          const cyP = petit && p.liste ? Math.round((p.liste.haut - 8) / 10) : cy, rP = petit && p.liste ? Math.min(r2, cyP - 2.4) : r2, rI = rP * .58;
          return [px(w, h, put => {
            for (let y = Math.floor(-rP); y <= rP; y++) for (let x = Math.floor(-rP); x <= rP; x++) {
              const d = Math.hypot(x, y); if (d > rP || d < rI) continue;
              let a = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1 * total, q = 0;
              while (q < s.cats.length - 1 && a >= s.cats[q][1]) a -= s.cats[q++][1];
              put(cx + x, cyP + y, s.total ? TON[q] : GRIS[0]);
            }
            if (!p.courbes) return;
            const [x0, x1, y0, y1] = p.courbes.map(v => Math.round(v / 5)), max = Math.max(1, s.total, s.a?.at(-1) ?? 0), bas2 = Math.round((h - 66) / 5);
            for (const [l, f] of [...(s.a ? [[s.a, GRIS[1]]] : []), [s.c, OR]]) { let av = bas2; for (let x = x0; x <= x1; x++) { const i = Math.floor((x - x0) / (x1 - x0 + 1) * 31); if (i >= l.length) break; const y = Math.round(bas2 - l[i] / max * (bas2 - y0)); bloc(put, x, Math.min(y, av), 1, Math.max(1, Math.abs(av - y)), f); av = y; } }
          }), ...liste(s, p, i => TON[i] === OR ? V : TON[i], '700 12px/18px ui-monospace,Menlo,monospace', 0), big(petit ? `${euros(s.total)}€` : `${euros(s.total)} €`), petit ? tagP('Dépenses', s.mois) : w < 330 && s.diff ? tagP(`sur ${s.avant}`, s.diff) : tagP(`Dépenses · ${s.mois}`, s.diff ? `${s.diff} sur ${s.avant}` : s.compte)];
        };
        const barres = s => s.cats.map(x => Math.max(.1, x[1] / s.cats[0][1]));
        return {
          etat: () => { const s = ctx.body.releve; return s ? lire(s) : null; },
          verre, pv: verre, glow, pg: glow, pixel, pp: pixel,
          ev: (s, w, h) => {
            const basse = h < 230, colonnes = w >= (basse ? 500 : 330), n = colonnes ? 0 : Math.min(s.cats.length, Math.floor((h - (basse ? 34 : 172)) / 22)), gauche = basse ? Math.round(w * .46) : 20, sol = colonnes && s.cats.length ? 62 : n * 22 + 26;
            const noms = g('q-sous-caps', '', `left:${gauche}px;right:20px;bottom:16px`), tete = [lab('part', 'Dépenses'), gros(euros(s.total), '€', basse && w < 330 && s.total >= 1e6 ? 'font-size:34px' : ''), basse ? k(s.court, 'left:20px;bottom:16px') : stat(...(s.diff ? [s.diff, `sur ${s.avant}`] : s.n ? [String(s.n), pluriel(s.n, 'dépense')] : ['Rien', 'ce mois-ci']))];
            if (colonnes) for (const [t, c] of s.cats) { const x = el('div', ''); x.append(el('b', '', `${euros(c)} €`), el('span', '', t)); noms.append(x); }
            const rangs = liste(s, { liste: n && { n, pas: 22, haut: basse ? (h - n * 22) / 2 : h - 14 - n * 22, left: gauche, right: 20 } }, () => V, '500 13px/20px var(--sans)', 5);
            return [...tete, ...(basse && !colonnes ? [] : [caps(s.cats.length ? barres(s) : [0, 0, 0, 0, 0], '', `left:${gauche}px;right:20px;bottom:${sol}px;height:${h - (basse ? 24 : 112) - sol}px;gap:10px`)]), ...(colonnes ? [noms] : rangs)]; },
          pm: (s, w, h) => { const L = h >= 260 && s.cats.length ? { liste: { n: s.cats.length, pas: 22, haut: h - 14 - s.cats.length * 22, left: 16, right: 16 } } : {}, sol = L.liste ? s.cats.length * 22 + 26 : 16;
            return [lab('part', 'Dépenses'), gros(euros(s.total), '€', 'font-size:34px'), caps(s.cats.length ? barres(s) : [0, 0, 0, 0, 0], '', `left:16px;right:16px;bottom:${sol}px;height:${h - 96 - sol}px;gap:7px`), ...liste(s, L, () => V, '500 13px/20px var(--sans)', 5)]; },
        };
      },

      // Quatre widgets Finance (canvas validé le 30 déc. 2026, quotidien/finance.js). Trois places : petite, haute (le dessin sous
      // le titre) et de côté (carte basse ou très large : les textes à gauche, le dessin à droite).
      voix: ctx => {
        const NOM = 'Dire une dépense', dire = () => ctx.body.dire?.(), C = '#c9d0ff';
        const cote = (w, h) => h < 230 || w >= 520, mot = s => (s.m ? `${s.nom} · ${s.m}` : 'Appuie et parle');
        const ligne = (t, style) => g('q-phrase', t, `left:16px;right:16px;bottom:13px;font:600 13px/18px var(--sans);${style ?? ''}`);
        const rond = (x, y, d, style = '') => rondBtn(NOM, 'mic', d, `left:${x - d / 2}px;top:${y - d / 2}px;${style}`, dire);
        const large = t => { const b = bouton(t, dire, 't-go q-large'); b.ariaLabel = NOM; return b; };
        const barres = (n, style) => { const d = g('q-voix', '', style); for (let i = 0; i < n; i++) d.append(el('i', `height:${Math.round(100 * (.16 + .84 * Math.sin((i + .5) / n * Math.PI) ** 1.5 * (.42 + .58 * Math.abs(Math.sin(i * 1.7 + .6)))))}%;animation-delay:${-(i * 137 % 900)}ms`)); return d; };
        const halos = (x, y, l) => l.map((d, i) => g('q-halo', '', `left:${x - d / 2}px;top:${y - d / 2}px;width:${d}px;height:${d}px;background:rgba(160,175,255,${[.2, .12, .07][i]});animation-delay:${i * 220}ms`));
        const MICRO = ['....###....', ...Array(5).fill('...#####...'), '#..#####..#', '#..#####..#', '#...###...#', '.#.......#.', '..#.....#..', '...#####...', '.....#.....', '.....#.....', '...#####...'];
        const pixel = (s, w, h) => {
          const petit = w < 250, haute = !petit && h >= 230, z = haute && h >= 290 ? 2 : 1, H = Math.floor(h / 5), x = Math.floor(w / 10) - Math.floor(5.5 * z), y = Math.max(4, Math.floor((H - (haute ? 26 : 9) - 15 * z) / 2)), cx = (x + 5.5 * z) * 5, cy = (y + 7.5 * z) * 5;
          return [vagueRonde(true, w, h, cx, cy, z === 2 ? 80 : 44), px(w, h, put => MICRO.forEach((l, j) => [...l].forEach((c, i) => c === '#' && bloc(put, x + i * z, y + j * z, z, z, ENC)))), invisible(NOM, `left:${cx - 45 * z}px;top:${cy - 45 * z}px;width:${90 * z}px;height:${90 * z}px`, dire),
            ...(s.m ? pieceP(s.m, w, s.nom, s.reste && !petit ? `${s.reste} restants` : s.quand, haute ? 78 : 0) : [Object.assign(tagP('Dire', petit ? 'parle' : 'Appuie et parle'), { style: `top:auto;bottom:${haute ? 82 : 14}px` })]), ...(haute ? [large(NOM)] : [])];
        };
        return {
          // Le micro reste là même pendant le chargement ou hors connexion : seule la dernière dépense manque.
          etat: () => {
            if (!ctx.body.dire) return null;
            const r = ctx.body.releve, d = r?.lignes[0], q = r?.budget && Q.reste(r.budget, r.lignes.reduce((t, l) => t + (l.devise === Q.DEVISE ? l.cents : 0), 0), r.jour);
            return { l: [1], m: d && somme(d.cents, d.devise), nom: d && (d.txt || d.cat), quand: d && Q.jourLabel(d.jour, r.jour), reste: q && q.reste >= 0 ? somme(Math.floor(q.reste / 100) * 100) : null };
          },
          pv: (s, w, h) => { const d = Math.min(76, w * .44, h - 94), y = 40 + (h - 74) / 2; return [vagueRonde(false, w, h, w / 2, y, d * .56), ttl('Dire'), rond(w / 2, y, d), ligne(mot(s))]; },
          verre: (s, w, h) => {
            if (cote(w, h)) { const d = Math.min(128, h * .54), x = w - 40 - d / 2; return [vagueRonde(false, w, h, x, h / 2, d * .57), ...titre(NOM, 'Appuie et parle'), rond(x, h / 2, d), ...(s.m ? [tenir(bas(s.m, court(s.nom, w < 420 ? 18 : 30)), x - d / 2 - 34)] : [])]; }
            const d = Math.min(128, h * .34), y = h * .47;
            return [vagueRonde(false, w, h, w / 2, y, d * .57), ...titre(NOM, 'Appuie et parle'), rond(w / 2, y, d), ...(s.m ? [bas(s.m, court(s.nom, w < 330 ? 30 : 20))] : []), ...(s.reste && w >= 330 ? [droite(s.reste, 'restants')] : [])];
          },
          pm: (s, w, h) => [lab('mic', 'Dire'), barres(13, `left:16px;right:16px;top:44px;height:${h - 116}px;gap:4px`), ...(s.m ? [ligne(s.m, 'right:70px;bottom:31px;font-size:17px;line-height:22px'), ligne(s.nom, 'right:70px;font-weight:400;font-size:12px;color:#8d8e93')] : [ligne('Appuie et parle', 'right:70px;white-space:normal')]), rondBtn(NOM, 'mic', 48, 'right:14px;bottom:12px;background:#fff;color:#0d0d0e', dire)],
          ev: (s, w, h) => (cote(w, h)
            ? [lab('mic', NOM), ...(s.m ? [tenir(gros(s.m, '', ''), w * .5 - 24), g('q-phrase t-k', s.nom, `left:20px;bottom:16px;width:${w * .4 - 20}px`)] : [k('Appuie et parle', 'left:20px;bottom:16px')]), barres(w < 420 ? 11 : 27, `left:${w * .52}px;right:88px;top:${h * .3}px;height:${h * .5}px;gap:4px`), rondBtn(NOM, 'mic', 52, `right:20px;top:${h * .55 - 26}px;background:#fff;color:#0d0d0e`, dire)]
            : [lab('mic', NOM), ...(s.m ? [tenir(gros(s.m, '', ''), w - (w < 330 ? 40 : 130)), g('q-phrase t-k', s.nom, 'left:20px;right:20px;top:100px')] : [k('Appuie et parle', 'left:20px;top:48px')]), ...(s.reste && w >= 330 ? [stat(s.reste, 'restants')] : []), barres(w < 330 ? 17 : 27, `left:20px;right:20px;top:126px;height:${h - 204}px;gap:5px`), large('Parler')]),
          pixel, pp: pixel,
          pg: (s, w, h) => { const y = h * .5; return [...halos(w / 2, y, [92, 126, 164]), labG('Dire', C), boutonG(NOM, 'mic', w / 2, y, 62, '#1b2292', dire), ligne(mot(s), `font-weight:700;font-size:12px;color:${C}`)]; },
          glow: (s, w, h) => {
            const c = cote(w, h), d = c ? Math.min(108, h * .46) : Math.min(108, h * .32), x = c ? w - 44 - d / 2 : w / 2, y = c ? h / 2 : h * .55;
            return [...halos(x, y, [d * 1.48, d * 2.1, d * 2.78]), labG(NOM, C), boutonG(NOM, 'mic', x, y, d, '#1b2292', dire), ...(s.m ? [tenir(g('t-big2', s.m), c ? x - d / 2 - 30 : w - 130), piedG(c || w < 330 ? court(s.nom, 20) : `${court(s.nom, 20)} · ${s.quand}`, C)] : [piedG('Appuie et parle', C)]), ...(s.reste && !c && w >= 330 ? [g('q-somme', s.reste, 'right:20px;top:42px;font:800 22px/26px var(--sans)'), g('q-somme', 'restants', `right:20px;top:68px;font:800 11px/16px var(--sans);color:${C};text-transform:uppercase`)] : [])];
          },
        };
      },

      jours: ctx => {
        const C = '#ffd0b8', NOM = 'Jour par jour';
        const cal = (s, z, gap, rayon) => {
          const rangs = Math.ceil((s.dow + s.N) / 7), a = (z.l - 6 * gap) / 7, b = (z.H - (rangs - 1) * gap) / rangs, d = g('q-cal-mois', '', `left:${z.x}px;top:${z.y}px;width:${z.l}px;height:${z.H}px;gap:${gap}px;grid-template-rows:repeat(${rangs},minmax(0,1fr));--r:${Math.min(rayon, a / 2, b / 2)}px`);
          s.j.forEach((v, i) => { const n = el('i', i ? '' : `grid-column-start:${s.dow + 1}`, a >= 22 && b >= 20 ? String(i + 1) : ''); n.className = `${i >= s.fin && !v ? 'futur' : `n${v ? Math.min(3, 1 + Math.floor(v / s.max * 3)) : 0}`}${i === s.fin - 1 ? ' auj' : ''}${v && i === s.gi ? ' max' : ''}`; d.append(n); });
          return d;
        };
        const lettres = (z, y, c) => { const d = g('q-cal-mois q-lettres', '', `left:${z.x}px;top:${y}px;width:${z.l}px;color:${c}`); for (let i = 0; i < 7; i++) d.append(el('span', '', Q.fmt(Q.plus('2024-01-01', i), { weekday: 'narrow' }))); return d; };
        const phrase = s => (s.max ? `${s.m} ${s.le}` : 'Rien ce mois-ci'), petitBas = (s, c = '') => g('q-phrase', phrase(s), `left:16px;right:16px;bottom:13px;font:600 13px/18px var(--sans);${c}`);
        const zeros = s => `${pluriel(s.zeros, 'jour')} à 0 €`;
        const pixel = (s, w, h) => {
          const petit = w < 250, z = place(w, h, 0, 0), W = Math.floor(w / 5), H = Math.floor(h / 5), rangs = Math.ceil((s.dow + s.N) / 7), noms = !petit && !z.cote && h >= 330;
          const x0 = z.cote ? Math.ceil(z.x / 5) : 3, y0 = noms ? 8 : 3, l = W - x0 - 2, haut = H - y0 - (z.cote ? 2 : petit ? 9 : 13), pas = Math.max(3, Math.min(Math.floor(l / 7), 14)), pasY = Math.max(3, Math.min(Math.floor(haut / rangs), pas)), a = pas - 1, b = pasY - 1, x1 = x0 + Math.floor((l - 7 * pas + 1) / 2);
          const L = noms ? lettres({ x: x1 * 5, l: 7 * pas * 5 - 5 }, 17, '#555') : null;
          return [px(w, h, put => s.j.forEach((v, i) => { const c = s.dow + i, x = x1 + c % 7 * pas, y = y0 + Math.floor(c / 7) * pasY, n = v ? Math.max(1, Math.round(v / s.max * b)) : 0; if (i >= s.fin && !v) cadre(put, x, y, a, b, GRIS[0], 2); else { bloc(put, x, y, a, b - n, '#d3d3d0'); if (n) bloc(put, x, y + b - n, a, n, i === s.gi ? OR : GRIS[3]); } })), ...(L ? [L] : []),
            ...(z.cote ? coteP(s.max ? s.m : '0 €', z, NOM, s.max ? s.le : 'ce mois-ci') : pieceP(s.max ? s.m : '0 €', w, s.max ? (petit ? s.le : `${s.le}, plus gros jour`) : NOM, petit ? (s.max ? 'le plus gros' : 'ce mois-ci') : `${s.zeros} ${zeros(s)}`))];
        };
        const verre = (s, w, h) => {
          const noms = h >= 330, z = place(w, h, noms ? 92 : 66, 78);
          return [cal(s, z, z.cote && w < 420 ? 4 : 5, 11), ...titre(NOM, s.mois), ...(noms && !z.cote ? [lettres(z, 71, 'inherit')] : []), tenir(bas(s.max ? s.m : '0 €', s.max ? (z.cote || w < 330 ? s.le : `${s.le}, ton plus gros jour`) : 'Rien ce mois-ci'), z.cote ? z.x - 36 : w - 140), ...(!z.cote && s.max && w >= 265 ? [droite(String(s.zeros), zeros(s))] : [])];
        };
        return {
          etat: () => {
            const r = ctx.body.releve; if (!r) return null;
            const N = +Q.plus(Q.plusMois(r.mois, 1), -1).slice(8), j = Array(N).fill(0), fin = +r.jour.slice(8);
            for (const l of r.lignes) if (l.devise === Q.DEVISE) j[+l.jour.slice(8) - 1] += l.cents;
            const max = Math.max(...j), gros = Q.plus(r.mois, j.indexOf(max));
            return { l: [1], j, N, fin, max, le: finLe(gros), gi: j.indexOf(max), m: somme(max), dow: Q.jourSemaine(r.mois), zeros: j.slice(0, fin).filter(c => !c).length, mois: Q.fmt(r.mois, { month: 'long' }) };
          },
          pv: (s, w, h) => [cal(s, { x: 16, y: 44, l: w - 32, H: Math.min(h - 84, w * .9) }, 4, 5), ttl(NOM), petitBas(s)],
          verre,
          pm: (s, w, h) => [lab('cal', NOM), cal(s, { x: 16, y: 44, l: w - 32, H: Math.min(h - 84, w * .9) }, 4, 9), petitBas(s)],
          ev: (s, w, h) => { const noms = h >= 330, z = place(w, h, noms ? 76 : 52, 76); return [lab('cal', NOM), cal(s, z, z.cote && w < 420 ? 4 : 6, 18), ...(noms && !z.cote ? [lettres(z, 54, '#8d8e93')] : []), tenir(gros(s.max ? s.m : '0 €', s.max ? s.le : '', `top:auto;bottom:14px;font-size:${z.cote || w < 330 ? 28 : 38}px`), z.cote ? z.x - 44 : w - 130), ...(!z.cote && w >= 330 ? [Object.assign(stat(String(s.zeros), zeros(s)), { style: 'top:auto;bottom:16px' })] : [])]; },
          pixel, pp: pixel,
          pg: (s, w, h) => [cal(s, { x: 16, y: 42, l: w - 32, H: Math.min(h - 80, w * .9) }, 4, 5), labG(NOM, C), petitBas(s, `color:${C}`)],
          glow: (s, w, h) => { const noms = h >= 330, z = place(w, h, noms ? 72 : 48, 98); return [cal(s, z, z.cote && w < 420 ? 4 : 5.5, 12), labG(NOM, C), ...(noms && !z.cote ? [lettres(z, 50, C)] : []), tenir(g('t-big2', s.max ? s.m : '0 €', z.cote ? '' : 'top:auto;bottom:44px'), z.cote ? z.x - 34 : w - 40), piedG(s.max ? (z.cote ? s.le : `${s.le}, le plus gros`) : 'Rien ce mois-ci', C), ...(!z.cote && w >= 330 ? [g('q-somme', `${s.zeros} ${zeros(s)}`, `right:20px;bottom:15px;font:800 11px/14px var(--sans);letter-spacing:.05em;text-transform:uppercase;color:${C}`)] : [])]; },
        };
      },

      cagnotte: ctx => {
        const C = '#a7f3c4', v = vide({ ...ctx, open: () => ctx.body.creer?.() }, 'Cagnotte', 'but', 'Un but, et le jour où tu y arrives');
        const cases = (s, z, gap, rayon) => { const d = g('q-cents', '', `left:${z.x}px;top:${z.y}px;width:${z.l}px;height:${z.H}px;gap:${gap}px;--r:${rayon}px`); for (let i = 0; i < 100; i++) { const n = el('i', ''); if ((9 - Math.floor(i / 10)) * 10 + i % 10 < s.pct) n.className = 'plein'; d.append(n); } return d; };
        const nom = (n, max) => { const t = court(n, max); return t; }, quand = s => (s.atteint ? 'but atteint' : s.date ? `le ${s.date}` : `${s.mis} sur ${s.but}`);
        const petitBas = (s, c = '') => g('q-phrase', `${s.mis} sur ${s.but}`, `left:16px;right:16px;bottom:13px;font:600 13px/18px var(--sans);${c}`);
        const pixel = (s, w, h) => {
          const petit = w < 250, z = place(w, h, 0, 0), W = Math.floor(w / 5), H = Math.floor(h / 5), x0 = z.cote ? Math.ceil(z.x / 5) : 3, y0 = 3, l = W - x0 - 2, pas = Math.max(2, Math.min(Math.floor((l + 1) / 10), 12)), pasY = Math.max(2, Math.min(Math.floor((H - y0 - (z.cote ? 1 : petit ? 8 : 12)) / 10), pas)), x1 = x0 + Math.floor((l + 1 - 10 * pas) / 2), y1 = y0 + (z.cote ? Math.max(0, Math.floor((H - 6 - 10 * pasY) / 2)) : 0);
          return [px(w, h, put => { for (let i = 0; i < 100; i++) bloc(put, x1 + i % 10 * pas, y1 + (9 - Math.floor(i / 10)) * pasY, pas - 1, pasY - 1, i < s.pct ? OR : GRIS[0]); }), ...(z.cote ? coteP(s.mis, z, s.nom, s.atteint ? 'but atteint' : `sur ${s.but}`) : pieceP(s.mis, w, s.nom, petit || (!s.date && !s.atteint) ? `sur ${s.but}` : quand(s)))];
        };
        return {
          vide: v,
          etat: () => { const r = ctx.body.releve; if (!r) return null; const c = r.c; return c ? { l: [1], nom: c.nom, mis: somme(c.mis), but: somme(c.but), part: Math.min(1, c.mis / c.but), pct: Math.min(100, Math.floor(c.mis / c.but * 100)), atteint: c.mis >= c.but, date: r.date && Q.fmt(r.date, { day: 'numeric', month: r.date.slice(0, 4) === r.jour.slice(0, 4) || Q.ecart(r.jour, r.date) < 300 ? 'long' : 'short', ...(Q.ecart(r.jour, r.date) < 300 ? {} : { year: 'numeric' }) }), rythme: c.semaine && c.mis < c.but ? `à ${somme(c.semaine)} par semaine` : '' } : { l: [] }; },
          pv: (s, w, h) => [cases(s, { x: 16, y: 44, l: w - 32, H: Math.min(h - 84, w) }, 3, 3), ttl(nom(s.nom, 15)), petitBas(s)],
          verre: (s, w, h) => { const z = place(w, h, 74, 84); return [cases(s, z, w < 420 && z.cote ? 3 : 4.6, 6), ...titre(nom(s.nom, z.cote ? Math.floor((z.x - 34) / 10) : 26), `${s.mis} sur ${s.but}`), ...(s.date && !z.cote ? [bas(s.date, w < 330 ? s.rythme : `date d’arrivée, ${s.rythme}`), ...(w >= 330 ? [droite(`${s.pct} %`, 'atteint')] : [])] : [bas(`${s.pct} %`, s.atteint ? 'but atteint' : s.date ? `le ${s.date}` : 'atteint')])]; },
          pm: (s, w, h) => [lab('but', nom(s.nom, 13)), cases(s, { x: 16, y: 44, l: w - 32, H: Math.min(h - 84, w) }, 3, 4), petitBas(s)],
          ev: (s, w, h) => { const z = place(w, h, 116, 52), serre = z.cote && w < 420; return [lab('but', nom(s.nom, z.cote ? Math.floor((z.x - 50) / 8) : 24)), tenir(gros(serre ? `${s.pct} %` : s.mis, serre ? '' : `sur ${s.but}`, `font-size:${serre ? 34 : w < 330 ? 32 : 44}px`), z.cote ? z.x - 34 : w - (w < 330 ? 40 : 120)), ...(!z.cote && w >= 330 ? [stat(`${s.pct} %`, 'atteint')] : []), cases(s, z, serre ? 3 : 5, 8), g('e-pied q-phrase', s.atteint ? 'But atteint' : z.cote ? quand(s) : s.date ? `Le ${s.date}${w < 330 ? '' : `, ${s.rythme}`}` : 'Ajoute un rythme par semaine', `left:20px;bottom:17px;${z.cote ? `width:${z.x - 34}px` : 'right:20px'};font-size:14px`)]; },
          pixel, pp: pixel,
          pg: (s, w, h) => { const r = Math.min(w * .25, (h - 82) / 2), y = (h + 2) / 2; return [svg(w, h, anneauG(w / 2, y, r, s.part, C, 11)), labG(nom(s.nom, 14), C), g('q-centre', `${s.pct} %`, `left:0;right:0;top:${y - 15}px;font-size:21px;line-height:30px`), petitBas(s, `color:${C};font-size:12px;text-align:center`)]; },
          glow: (s, w, h) => {
            const z = place(w, h, 0, 0), r = z.cote ? Math.min(h / 2 - 24, (w - z.x) / 2 - 24, 130) : Math.min((h - 120) / 2, w * .32), x = z.cote ? w - 26 - r - 10 : w / 2, y = z.cote ? h / 2 : 46 + r + (h - 108 - 2 * r) / 2, ep = Math.max(11, r * .18);
            const p = Math.min(r * .42, (2 * r - ep - 16) / ((z.cote ? 4 : s.mis.length) * .58));
            return [svg(w, h, anneauG(x, y, r, s.part, C, ep)), labG(nom(s.nom, z.cote ? Math.floor((x - r - 30) / 9) : 24), C), g('q-centre', z.cote ? `${s.pct} %` : s.mis, `left:${x - r}px;width:${2 * r}px;top:${y - p * .6 - (z.cote ? 0 : 9)}px;font-size:${p}px;line-height:1.2`), ...(z.cote ? [tenir(g('t-big2', s.mis), z.x - 30)] : [g('q-centre', `sur ${s.but}`, `left:${x - r}px;width:${2 * r}px;top:${y + p * .6 - 8}px;font-size:13px;line-height:18px;color:${C}`)]), piedG(z.cote && !s.date && !s.atteint ? `sur ${s.but}` : s.date || s.atteint ? quand(s) : `${s.pct} %`, C), ...(!z.cote && s.rythme && w >= 330 ? [g('q-somme', s.rythme.replace(/^à /, ''), `right:20px;bottom:15px;font:800 11px/14px var(--sans);letter-spacing:.05em;text-transform:uppercase;color:${C}`)] : [])];
          },
        };
      },

      dettes: ctx => {
        const C = '#b5f5ea', v = vide({ ...ctx, open: () => ctx.body.ajouter?.() }, 'On se doit', 'gens', 'Personne ne te doit rien'), NOM = 'On se doit';
        const signe = c => (c ? `${c < 0 ? '−' : '+'}${somme(Math.abs(c))}` : '0 €'), fin = s => (s.net > 0 ? 'pour toi' : s.net < 0 ? 'à rendre' : 'vous êtes quittes'), finL = (s, w) => (s.net && w >= 330 ? `${fin(s)}, une fois tout réglé` : fin(s));
        // Une barre par personne, de part et d'autre d'un axe : à droite on te doit, à gauche tu dois. En grand, le nom prend la place libre.
        const barres = (s, z, { plus, moins, axe, encre, gris, noms, police = 'var(--sans)', halo }) => {
          const n = Math.min(s.l.length, Math.max(1, Math.floor(z.H / (noms ? 34 : 14)))), l = s.l.slice(0, n), pas = Math.min(noms ? 62 : 24, z.H / n), hb = Math.min(noms ? 36 : 14, pas * .62), y0 = z.y + (z.H - pas * n) / 2;
          const pos = Math.max(0, ...l.map(x => x.cents)), neg = Math.max(0, ...l.map(x => -x.cents)), demi = z.l / 2;
          const cx = noms ? z.x + demi : z.x + 4 + (z.l - 8) * neg / Math.max(1, pos + neg), q = noms ? (demi - 6) / Math.max(pos, neg) : (z.l - 14) / Math.max(1, pos + neg), textes = [];
          let d = '';
          l.forEach((x, i) => {
            const L = Math.max(hb * .7, Math.abs(x.cents) * q), y = y0 + i * pas + (pas - hb) / 2, te = x.cents > 0, m = somme(Math.abs(x.cents)), lm = m.length * 8.6 + 12, dedans = L >= lm + 6, r = `<rect x="${te ? cx + 4 : cx - 4 - L}" y="${y}" width="${L}" height="${hb}" rx="${hb / 2}" fill="${te ? plus : moins}"/>`;
            d += halo && !i ? lueur(r, halo) : r;
            if (!noms) return;
            const deux = pas >= 44, nom = g('q-qui', '', `${te ? `right:${z.w - cx + 12}px;text-align:right` : `left:${cx + 12}px`};width:${demi - 14}px;top:${y + hb / 2 - (deux ? 18 : 10)}px;font-family:${police}`);
            nom.append(el('b', '', x.nom), ...(deux ? [el('span', `color:${gris}`, te ? 'te doit' : 'tu lui dois')] : []));
            const xm = dedans ? 14 : L + 9;
            textes.push(nom, g('q-somme', m, `${te ? `left:${cx + xm}px` : `right:${z.w - cx + xm}px`};top:${y + hb / 2 - 10}px;font:700 14px/20px ${police}${dedans ? `;color:${te ? encre[0] : encre[1]}` : ''}`));
          });
          return [svg(z.w, z.h, d + `<path d="M${cx} ${y0 - 2}V${y0 + pas * n + 2}" stroke="${axe}" stroke-width="1.5" stroke-linecap="round"/>`), ...textes];
        };
        const zone = (w, h, haut, pied) => ({ ...place(w, h, haut, pied), w, h }), gens = s => `${s.l.length} ${pluriel(s.l.length, 'personne')}`;
        const petite = (w, h, haut, pied) => ({ x: 14, y: haut, l: w - 28, H: h - haut - pied, w, h });
        const GL = { plus: V, moins: '#f0647e', axe: 'rgba(255,255,255,.45)', encre: ['var(--sur-ev)', '#1b0710'], gris: 'inherit' }, MI = { plus: V, moins: '#d9dade', axe: '#55575d', encre: ['var(--sur-ev)', '#17181a'], gris: '#8d8e93' }, LU = { plus: '#fff', moins: 'rgba(255,255,255,.3)', axe: 'rgba(255,255,255,.4)', encre: ['#06413b', '#fff'], gris: C, halo: '#7ff5e0' };
        const pixel = (s, w, h) => {
          const petit = w < 250, z = zone(w, h, 0, 0), noms = !petit, x0 = z.cote ? Math.ceil(z.x / 5) : 3, W = Math.floor(w / 5) - x0 - 2, H = Math.floor(h / 5) - 3 - (z.cote ? 2 : petit ? 9 : 13), n = Math.min(s.l.length, Math.max(1, Math.floor(H / (noms ? 7 : 3)))), pas = Math.min(noms ? 15 : 6, Math.floor(H / n)), hb = Math.max(2, Math.min(8, pas - (noms ? 3 : 1))), l = s.l.slice(0, n), pos = Math.max(0, ...l.map(x => x.cents)), neg = Math.max(0, ...l.map(x => -x.cents)), demi = Math.floor(W / 2);
          const cx = noms ? x0 + demi : x0 + Math.round((W - 1) * neg / Math.max(1, pos + neg)), q = noms ? (demi - 1) / Math.max(pos, neg) : (W - 2) / Math.max(1, pos + neg), y0 = 3 + Math.floor((H - pas * n) / 2), textes = [], MONO = 'ui-monospace,Menlo,monospace';
          return [px(w, h, put => {
            bloc(put, cx, y0 - 1, 1, pas * n + 1, ENC);
            l.forEach((x, i) => {
              const te = x.cents > 0, L = Math.max(1, Math.floor(Math.abs(x.cents) * q)), y = y0 + i * pas + Math.floor((pas - hb) / 2); bloc(put, te ? cx + 1 : cx - L, y, L, hb, te ? OR : GRIS[3]);
              if (!noms) return;
              // Le montant passe sous le nom, du côté libre : sur les cases, il ne se lirait pas.
              const nom = g('q-qui', '', `${te ? `right:${w - cx * 5 + 8}px;text-align:right` : `left:${cx * 5 + 13}px`};width:${demi * 5 - 14}px;top:${(y + hb / 2) * 5 - (pas >= 7 ? 17 : 9)}px;font-family:${MONO}`);
              nom.append(el('b', 'font-size:13px;line-height:18px', x.nom), ...(pas >= 7 ? [el('span', '', `${te ? '+' : '−'}${somme(Math.abs(x.cents))}`)] : [])); textes.push(nom);
            });
          }), ...textes, ...(z.cote ? coteP(signe(s.net), z, NOM, fin(s)) : pieceP(signe(s.net), w, NOM, fin(s)))];
        };
        return {
          vide: v,
          etat: () => { const r = ctx.body.releve; return r ? { l: r.l, net: r.net } : null; },
          pv: (s, w, h) => [...barres(s, petite(w, h, 44, 66), GL), ttl(NOM), bas(signe(s.net), fin(s))],
          verre: (s, w, h) => [...barres(s, zone(w, h, 70, 78), { ...GL, noms: true }), ...titre(NOM, gens(s)), tenir(bas(signe(s.net), finL(s, w)), h < 230 || w >= 520 ? w * .46 - 30 : w - 44)],
          pm: (s, w, h) => [lab('gens', NOM), gros(signe(s.net), '', 'font-size:32px'), ...barres(s, petite(w, h, 86, 14), MI)],
          ev: (s, w, h) => { const z = zone(w, h, 116, 16); return [lab('gens', NOM), tenir(gros(signe(s.net), z.cote || w < 330 ? '' : fin(s), `font-size:${w < 420 ? 34 : 44}px`), z.cote ? z.x - 34 : w - 50), ...(z.cote || w < 330 ? [k(fin(s), z.cote ? 'left:20px;bottom:16px' : 'left:20px;top:92px')] : []), ...barres(s, z, { ...MI, noms: true })]; },
          pixel, pp: pixel,
          pg: (s, w, h) => [...barres(s, petite(w, h, 72, 34), LU), labG(NOM, C), g('t-big2', signe(s.net)), piedG(fin(s), C)],
          glow: (s, w, h) => [...barres(s, zone(w, h, 84, 48), { ...LU, noms: true }), labG(NOM, C), tenir(g('t-big2', signe(s.net)), h < 230 || w >= 520 ? w * .46 - 26 : w - 40), piedG(w < 330 ? fin(s) : finL(s, w), C)],
        };
      },

      abos: ctx => {
        const v = vide(ctx, 'Abonnements', 'loop', 'Aucun abonnement suivi');
        const jourJ = s => (s.j ? `${s.j} j` : '!');
        // Les prochains prélèvements : une part de hauteur par prix, un seul par abonnement, et la liste avec dates et prix.
        const prochains = (s, n) => { const l = [...s.l].sort((a, b) => a.next.localeCompare(b.next)).slice(0, n), max = Math.max(...l.map(a => a.cents)); return l.map(a => ({ a, q: Math.max(.2, Math.sqrt(a.cents / max)) })); };
        const jours20 = (s, n) => { const l = Q.prevision(s.l, s.auj, Q.plus(s.auj, n - 1)), max = Math.max(1, ...l.map(x => x.cents)); return Array.from({ length: n }, (_, i) => { const c = l.filter(x => x.date === Q.plus(s.auj, i)).reduce((t, x) => t + x.cents, 0); return c ? Math.min(1, Math.max(.22, Math.sqrt(c / max))) : 0; }); };
        const lignes = (s, h, haut, pied, police = 'var(--sans)') => {
          const n = Math.max(1, Math.floor((h - haut - pied) / 26)), d = g('q-parts q-brut', '', `left:22px;right:22px;top:${haut}px;--pas:26px;font:600 14px/20px ${police}`);
          for (const { a } of prochains(s, n)) { const l = el('div', ''); l.append(el('span', '', a.nom), el('span', 'flex:0 0 74px;font-weight:400;font-size:13px;opacity:.8', a.next <= s.auj ? 'à confirmer' : Q.dateCourte(a.next)), el('b', 'flex:0 0 auto;min-width:62px;text-align:right', Q.argent(a.cents, a.devise))); d.append(l); }
          return d;
        };
        const frise = (s, x0, x1, H) => { const X = d => x0 + d / H * (x1 - x0), p = Q.prevision(s.l, Q.plus(s.auj, s.j + 1), Q.plus(s.auj, H)).slice(0, 8), max = Math.max(...p.map(x => x.cents), 1); return { X, p: p.map(x => ({ x: X(Q.ecart(s.auj, x.date)), q: Math.sqrt(x.cents / max), n: +x.date.slice(8) })) }; };
        const cinqSemaines = s => { const l = Q.lundi(s.auj), dus = new Set(Q.prevision(s.l, s.auj, Q.plus(l, 34)).map(x => x.date)); return Array.from({ length: 35 }, (_, i) => { const d = Q.plus(l, i); return { un: d === s.un.next, du: dus.has(d), auj: d === s.auj }; }); };
        const calendrier = (s, w, h) => px(w, h, (put, W, H) => { const t = Math.min(7, Math.floor((W - 4) / 7) - 2, Math.floor((H - 12) / 5) - 1), pas = Math.min(Math.floor((W - 4) / 7), t + 3), pasY = Math.min(t + 2, Math.floor((H - 12) / 5)), x0 = Math.floor((W - 6 * pas - t) / 2); cinqSemaines(s).forEach((d, i) => { const x = x0 + i % 7 * pas, y = 3 + Math.floor(i / 7) * pasY; bloc(put, x, y, t, t, d.un ? OR : d.du ? GRIS[3] : GRIS[0]); if (d.auj) cadre(put, x - 1, y - 1, t + 2, t + 2, ENC); }); });
        const glowF = (s, w, y, x0, x1, H, d) => { const { X, p } = frise(s, x0, x1, H), x = Math.max(d / 2 + 14, X(s.j)); let libre = x + d / 2 + 4; return { x, points: p.map((q, i) => `<circle cx="${q.x}" cy="${y}" r="${(d > 66 ? 12 : 9) + (d > 66 ? 16 : 9) * q.q}" fill="${['#c99bff', '#dcbcff', '#b57af5'][i % 3]}"/>`).join(''), dates: p.filter(q => q.x > libre && (libre = q.x + 22)) }; };
        return {
          vide: v,
          pixel: (s, w, h) => {
            if (h < 300) return [calendrier(s, w, h), big(s.j ? `${s.j}j` : '!'), tagP(s.nom, s.prix)];
            const n = Math.floor((w - 30) / 15), l = jours20(s, n), i1 = l.findIndex(Boolean);
            return [px(w, h, put => l.forEach((q, i) => { const H = q ? Math.max(2, Math.round(q * 20)) : 1; bloc(put, 3 + i * 3, 26 - H, 2, H, q ? (i === i1 ? OR : GRIS[3]) : GRIS[0]); })), lignes(s, h, 150, 66, 'ui-monospace,Menlo,monospace'), ...pieceP(s.an, w, 'Abonnements, par an', `${s.mois} par mois`)];
          },
          glow: (s, w, h) => { const tout = h >= 300, y = tout ? 132 : h * .54, f = glowF(s, w, y, 34, w - 48, Math.max(20, Math.ceil(s.j * 1.15)), 68); return [svg(w, h, trait(`M20 ${y}H${w - 20}`, 'rgba(255,255,255,.2)', 6) + f.points), labG(tout ? 'Abonnements, par an' : 'Abonnements', '#e6ccff'), orbe(jourJ(s), f.x, y, 68, '#4a1a94'), ...f.dates.map(q => g('q-centre', String(q.n), `left:${q.x - 20}px;width:40px;top:${y + 32}px;font-size:12px;line-height:16px;color:#e6ccff`)), ...(tout ? [tenir(g('t-big2', s.an), w - 40), lignes(s, h, 196, 48), piedG(`${s.mois} par mois`, '#e6ccff')] : [piedG(`${s.nom} · ${s.prix}`, '#e6ccff')])]; },
          pv: (s, w, h) => { const y = h * .53, { X, p } = frise(s, 24, w - 24, Math.max(12, Math.ceil(s.j * 1.6))), x = Math.max(44, X(s.j)); return [svg(w, h, trait(`M14 ${y}H${w - 14}`, 'rgba(255,255,255,.14)', 12) + p.map((q, i) => `<circle cx="${q.x}" cy="${y}" r="${9 + 10 * q.q}" fill="${TEINTES[i % 3]}" opacity=".85"/>`).join('')), ttl('Abonnements'), bulle(s.j ? String(s.j) : '!', s.j ? pluriel(s.j, 'JOUR', 'JOURS') : 'À VOIR', `left:${x - 29}px;top:${y - 29}px;width:58px;height:58px;flex-direction:column;font-size:18px`), Object.assign(bas(court(s.nom, 16), s.prix), { className: 'q-bas q-mini' })]; },
          pm: (s, w, h) => [lab('loop', 'Abonnements'), gros(s.j || '!', s.j ? pluriel(s.j, 'jour') : '', 'font-size:36px'), g('q-phrase', court(s.nom, 12), 'left:16px;bottom:30px;max-width:92px;font:600 15px/20px var(--sans)'), g('q-somme', s.prix, 'left:16px;bottom:13px;font:400 12px/16px var(--sans);color:#8d8e93'), caps(prochains(s, 4).map(x => x.q), '', `right:16px;width:46px;bottom:16px;height:${h - 108}px;gap:4px`)],
          pp: (s, w, h) => { const l = prochains(s, 5), sol = Math.floor(h / 5) - 10, large = Math.floor((Math.floor(w / 5) - 5) / l.length); return [px(w, h, put => l.forEach((x, i) => { const H = Math.max(2, Math.round(x.q * (sol - 3))); bloc(put, 3 + i * large, sol - H, Math.min(9, large - 1), H, i ? GRIS[3] : OR); })), big(s.j ? `${s.j}j` : '!'), tagP(court(s.nom, 9), s.prix)]; },
          pg: (s, w, h) => { const y = h * .52, f = glowF(s, w, y, 14, w - 14, Math.max(12, Math.ceil(s.j * 1.6)), 64); return [svg(w, h, trait(`M0 ${y}H${w}`, 'rgba(255,255,255,.2)', 6) + f.points), labG('Abonnements', '#e6ccff'), orbe(jourJ(s), f.x, y, 64, '#4a1a94'), piedG(s.nom, '#e6ccff')]; },
          etat: () => {
            if (typeof abosNettoyer !== 'function') return null;
            const auj = Q.aujourdhui(), l = abosNettoyer(ctx.peer('abos')).filter(a => a.actif).sort((a, b) => a.next.localeCompare(b.next)), un = l[0];
            if (!un) return { l };
            const meme = l.filter(a => a.next === un.next);
            return { l, auj, un, j: Math.max(0, Q.ecart(auj, un.next)), nom: meme.length > 1 ? `${meme.length} abonnements` : un.nom, prix: Q.totauxTexte(Q.totaux(meme)),
              an: Q.totauxTexte(Q.totaux(l.map(a => ({ cents: a.cents * { semaine: 52, mois: 12, trimestre: 4, an: 1 }[a.periode], devise: a.devise })))).replace(/[.,]00(?!\d)/g, ''), mois: Q.totauxTexte(Q.totaux(l.map(a => ({ cents: Q.equivalentMensuel(a), devise: a.devise })))) };
          },
          verre: (s, w, h) => {
            if (!s.un) return v.verre();
            const tout = h >= 300;
            const H = Math.max(20, Math.ceil(s.j * 1.15)), X = d => 40 + d / H * (w - 80), y = tout ? 108 : h * .66, p = Q.prevision(s.l, Q.plus(s.auj, s.j + 1), Q.plus(s.auj, H)).slice(0, 8), max = Math.max(...p.map(x => x.cents), 1);
            let libre = X(s.j) + 44;
            const dates = [], ronds = p.map((x, i) => { const cx = X(Q.ecart(s.auj, x.date)); if (cx >= libre) { dates.push(k(String(+x.date.slice(8)), `left:${cx - 20}px;width:40px;top:${y + 38}px;text-align:center`)); libre = cx + 20; } return `<circle cx="${cx}" cy="${y}" r="${12 + 16 * Math.sqrt(x.cents / max)}" fill="${TEINTES[i % 3]}" opacity=".85"/>`; }).join('');
            const b = bulle(s.j ? String(s.j) : '!', s.j ? pluriel(s.j, 'JOUR', 'JOURS') : 'À VOIR', `left:${X(s.j) - 31}px;top:${y - 31}px;width:62px;height:62px;flex-direction:column;font-size:19px`);
            return [svg(w, h, trait(`M22 ${y}H${w - 22}`, 'rgba(255,255,255,.14)', 14) + (X(s.j) > 60 ? trait(`M22 ${y}H${X(s.j)}`, 'rgba(255,255,255,.3)', 14) : '') + ronds), ...titre('Abonnements', tout ? 'prochains prélèvements' : `${s.nom}, ${s.prix}`), b, ...(tout ? [lignes(s, h, 172, 84), tenir(bas(s.an, 'par an, en tout'), w - 170), k(`${s.mois} par mois`, 'right:22px;bottom:17px;font-weight:600;color:#fff')] : []),
              k(s.j ? Q.dateCourte(s.un.next) : 'à confirmer', `left:${Math.max(4, X(s.j) - 50)}px;width:${X(s.j) < 54 ? 'auto' : '100px'};top:${y + 38}px;text-align:center;font-weight:700;color:#fff`), ...dates];
          },
          ev: (s, w, h) => {
            if (!s.un) return v.ev();
            if (h >= 300) return [lab('loop', 'Abonnements'), tenir(gros(s.an, 'par an'), w - 150), stat(s.mois, 'par mois'), caps(jours20(s, Math.min(40, Math.max(20, Math.floor((w - 40) / 18)))), '', 'left:20px;right:20px;top:122px;height:76px;gap:4px'), lignes(s, h, 214, 12)];
            // Cinq semaines depuis lundi ; aujourd'hui est cerclé, le prochain prélèvement plein, les suivants plus sombres.
            const l = Q.lundi(s.auj), dus = new Set(Q.prevision(s.l, s.auj, Q.plus(l, 34)).map(x => x.date)), cal = g('q-cal', '', `grid-auto-rows:${Math.min(26, Math.floor((h - 94) / 5))}px`);
            for (let i = 0; i < 35; i++) { const d = Q.plus(l, i), c = el('i', ''); c.className = `${d === s.un.next ? 'plein' : dus.has(d) ? 'du' : ''}${d === s.auj ? ' auj' : ''}`; cal.append(c); }
            return [lab('loop', 'Abonnements'), gros(s.j, 'j'), k(s.j ? `avant ${court(s.nom, 18)}` : `${court(s.nom, 18)}, à confirmer`, 'left:20px;top:100px'), g('e-pied', s.prix, 'left:20px;bottom:17px'), cal];
          },
        };
      },

      repas: ctx => {
        let noms = null;
        const tirer = () => { let b = ctx.body.querySelector('.repas-roulette .primary'); if (!b) { vrai(ctx, /^Surprends-moi$/)?.click(); b = ctx.body.querySelector('.repas-roulette .primary'); } b?.click(); };
        const rouleau = (s, h, serre) => { const d = g(`q-rouleau${serre ? ' serre' : ''}`, '', `top:${h > 300 ? h * .3 : serre ? 40 : 46}px`); d.append(el('span', '', s.avant), el('b', '', s.ici), ...(serre ? [] : [el('span', '', s.apres)])); return d; };
        const lancer = (s, t, cls) => { const b = bouton(s.tourne ? '…' : t, tirer, cls); b.disabled = s.tourne || !s.n; b.ariaLabel = 'Tirer une recette au sort'; return b; };
        const tirP = (s, w, h, petit) => { const o = h > 300 ? 90 : 0; return [px(w, h, (put, W) => { const y = 7 + o / 5; cadre(put, 2, y, W - 4, 10, GRIS[3]); bloc(put, 3, y + 4, 1, 2, OR); bloc(put, W - 4, y + 4, 1, 2, OR); }), g('t-mono q-ligne', s.avant, `top:${o + 13}px`), g('t-mono q-ligne q-ici', s.ici, `top:${o + 45}px;font-size:${petit ? '12px;left:25px;right:22px' : '19px'}`), ...(petit ? [] : [g('t-mono q-ligne', s.apres, `top:${o + 90}px`)])]; };
        const recettes = s => `${s.n.toLocaleString(folvaLocale)} recettes`;
        const petitR = (s, blanc) => { const d = g(`q-rouleau petit${blanc ? ' blanc' : ''}`, '', 'top:39px'); d.append(el('span', '', s.avant), el('b', '', s.ici)); return d; };
        return {
          pixel: (s, w, h) => { const b = lancer(s, 'Tirer ▸'); b.style.cssText = 'left:14px;right:auto;bottom:12px'; return [...tirP(s, w, h), b, tagP('Repas', recettes(s))]; },
          glow: (s, w, h) => { const d = rouleau(s, h, h < 190); d.classList.add('blanc'); return [labG('Repas', '#ffc9b5'), d, piedG(recettes(s), '#ffc9b5'), lancer(s, 'Tirer', 't-go q-voile')]; },
          pv: s => [ttl('Repas'), petitR(s), lancer(s, 'Tirer')],
          pm: s => [lab('fork', 'Repas'), petitR(s), lancer(s, 'Tirer au sort', 'q-lien')],
          pp: (s, w, h) => { const b = lancer(s, 'Tirer ▸'); b.style.cssText = 'left:12px;right:auto;bottom:12px'; return [...tirP(s, w, h, true), b]; },
          pg: s => [labG('Repas', '#ffc9b5'), petitR(s, true), lancer(s, 'Tirer', 't-go q-voile q-large')],
          etat: () => {
            if (typeof repasCharger !== 'function') return null;
            if (!noms) { noms = []; repasCharger().then(c => { noms = c.recettes.map(r => r.t); }).catch(() => { noms = null; }); }
            const t = ctx.body.querySelector('.repas-defile,.repas-roulette .book-title')?.textContent, i = Math.max(1, (noms ?? []).indexOf(t)), l = noms?.length ?? 0;
            const tourne = !!ctx.body.querySelector('.repas-defile');
            return { ici: t || 'On mange quoi ?', avant: noms?.[t ? i - 1 : Math.floor(l * .3)] ?? '', apres: noms?.[t ? (i + 1) % l : Math.floor(l * .7)] ?? '', n: l, tourne };
          },
          verre: (s, w, h) => { const b = bouton(s.tourne ? '…' : 'Tirer', tirer); b.disabled = s.tourne || !s.n; b.ariaLabel = 'Tirer une recette au sort'; return [ttl('Repas'), rouleau(s, h), b]; },
          ev: (s, w, h) => { const b = bouton('Tirer au sort', tirer, 'q-lien'); b.disabled = s.tourne || !s.n; return [lab('fork', 'Repas'), rouleau(s, h, h < 190), b, ...(s.n ? [k(`${s.n.toLocaleString(folvaLocale)} recettes`, 'right:20px;bottom:18px')] : [])]; },
        };
      },

      dictee: ctx => {
        // Le vrai bouton du widget (dash/voice-pill.js) écoute le clavier et le pointeur : on lui envoie la touche Entrée.
        const pilule = () => ctx.body.querySelector('.dictee-pill button');
        const parler = () => pilule()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        const onde = n => Array.from({ length: n }, (_, i) => .1 + .9 * Math.sin(Math.PI * i / (n - 1)) ** .8 * (.35 + .65 * Math.abs(Math.sin(i * 2.1 + .6))));
        const phrase = s => s.erreur || (s.ecoute ? s.live || 'Je t’écoute…' : s.texte ? `« ${s.texte.length > 60 ? `…${s.texte.slice(-58)}` : s.texte} »` : '');
        const barres = (n, haut, jusque, style) => { const d = g('q-onde', '', style); onde(n).forEach((v, i) => { const b = el('i', `height:${Math.round(Math.max(6, v * haut))}px;animation-delay:${(i % 7) * -.13}s`); b.className = i < jusque * n ? 'on' : ''; d.append(b); }); return d; };
        const declencheur = (s, taille, style) => { const b = rondBtn(s.ecoute ? 'Terminer la dictée' : 'Dicter', 'mic', taille, style, parler); b.setAttribute('aria-pressed', String(s.ecoute)); b.disabled = !s.pret; return b; };
        // L'onde de chaque côté du micro : à gauche ce qui est dit, à droite ce qui vient.
        const micro = (s, w, y, haut, T, marge) => {
          const larg = w / 2 - marge - T / 2 - 10, n = Math.max(3, Math.floor(larg / 9.75));
          const demi = (cote, on) => { const d = barres(n * 2, haut, 9, `${cote}:${marge}px;width:${larg}px;top:${y - haut / 2}px;height:${haut}px`); [...d.children].forEach((b, i) => { b.className = on ? 'on' : ''; if (cote === 'left' ? i >= n : i < n) b.remove(); }); d.classList.toggle('vit', s.ecoute); return d; };
          return [demi('left', true), demi('right', s.ecoute), declencheur(s, T, `left:${w / 2 - T / 2}px;top:${y - T / 2}px`)];
        };
        const ondeP = (s, w, h) => px(w, h, (put, W, H) => { const n = Math.floor((W - 5) / 2), moitie = Math.min(26, Math.floor((H - 14) / 2)), y = 3 + moitie; onde(n).forEach((v, i) => { const q = Math.max(1, Math.round(v * moitie)); bloc(put, 3 + i * 2, y - q, 1, 2 * q, s.ecoute || i < n * .55 ? OR : GRIS[1]); }); });
        const mot = s => (s.ecoute ? 'J’écoute' : 'Parle');
        const suite = (s, style) => (phrase(s) ? [k(phrase(s), `white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${style}`)] : []);
        return {
          pixel: (s, w, h) => [ondeP(s, w, h), phrase(s) ? g('t-mono', phrase(s), 'left:14px;right:76px;bottom:26px;overflow:hidden;text-overflow:ellipsis') : big(mot(s)), ...(phrase(s) ? [] : [g('t-mono', 'DICTÉE', 'right:70px;bottom:27px;font-size:9px;font-weight:400')]), declencheur(s, 48, 'right:12px;bottom:12px')],
          glow: (s, w, h) => [labG('Dictée', '#ffc4d6'), ...micro(s, w, h * .53, Math.min(150, h * .5), 76, 22), piedG(phrase(s) || 'Touche et parle', `#ffc4d6${phrase(s) ? ';text-transform:none' : ''}`)],
          pv: (s, w, h) => [ttl('Dictée'), ...micro(s, w, h * .58, 78, 66, 12), ...suite(s, 'left:16px;right:12px;bottom:12px')],
          pm: s => { const o = barres(10, 44, s.ecoute ? 1 : .6, 'left:16px;right:72px;bottom:16px;height:44px'); o.classList.toggle('vit', s.ecoute); return [lab('mic', 'Dictée'), gros(mot(s), '', 'font-size:34px;line-height:44px'), ...suite(s, 'left:16px;right:12px;top:84px'), o, declencheur(s, 44, 'right:14px;bottom:16px')]; },
          pp: (s, w, h) => [ondeP(s, w, h), phrase(s) ? g('t-mono', phrase(s), 'left:13px;right:66px;bottom:26px;overflow:hidden;text-overflow:ellipsis') : big(mot(s), 'font-size:18px;bottom:22px'), declencheur(s, 44, 'right:11px;bottom:12px')],
          pg: (s, w, h) => [labG('Dictée', '#ffc4d6'), ...micro(s, w, h * .53, 72, 68, 12), piedG(phrase(s) || 'Parle', `#ffc4d6${phrase(s) ? ';text-transform:none' : ''}`)],
          etat: () => { const a = ctx.body.querySelector('.dictee-text'); if (!a) return null; const p = pilule(), err = ctx.body.querySelector('.dictee-status.bad'); return { texte: a.value.trim(), live: ctx.body.querySelector('.dictee-live')?.textContent ?? '', ecoute: p?.getAttribute('aria-pressed') === 'true', pret: !!p && !p.disabled, erreur: err?.textContent ?? '' }; },
          verre: (s, w, h) => {
            return [...titre('Dictée', phrase(s) || 'Touche et parle'), ...micro(s, w, h * .6, Math.min(150, h * .46), 72, 22)];
          },
          ev: (s, w, h) => {
            const b = rondBtn(s.ecoute ? 'Terminer la dictée' : 'Dicter', 'mic', 44, 'right:14px;top:12px', parler); b.setAttribute('aria-pressed', String(s.ecoute)); b.disabled = !s.pret;
            const e = Math.max(36, Math.min(110, h - 138)), o = barres(29, e, s.ecoute ? 1 : .6, `left:20px;right:20px;bottom:16px;height:${e}px`); o.classList.toggle('vit', s.ecoute);
            return [lab('mic', 'Dictée'), gros(s.ecoute ? 'J’écoute' : 'Parle', '', 'font-size:44px'), k(phrase(s) || 'ton texte s’écrit tout seul', 'left:20px;right:20px;top:97px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'), o, b];
          },
        };
      },

      ambiances: ctx => {
        const SON = { pluie: 'Pluie', vent: 'Vent', feu: 'Feu', cabine: 'Avion', blanc: 'Bruit' };
        const mix = a => Object.entries(a.sound?.vol ?? {}).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
        const appliquer = a => [...ctx.body.querySelectorAll('button')].find(b => b.ariaLabel === `Appliquer : ${a.name}`)?.click();
        const v = vide(ctx, 'Mes ambiances', 'reglages', 'Garde ton fond et tes sons');
        const son = a => SON[mix(a)[0]?.[0]] ?? 'image', poser = (a, d, style) => rondBtn(`Appliquer : ${a.name}`, son(a), d, style, () => appliquer(a));
        const poserG = (a, x, y) => boutonG(`Appliquer : ${a.name}`, son(a), x, y, 44, '#3b1a78', () => appliquer(a));
        const plein = (a, style) => { const p = photo(a.wall, `border-radius:0;${style}`); p.classList.add('voile'); return p; };
        return {
          vide: v,
          pixel: ([a, b, c, ...x], w, h) => { const W = Math.floor(w / 5), H = Math.floor(h / 5) - 11; return [...photoP(a.wall, 3, 3, W - (b ? 36 : 6), H), ...(b ? photoP(b.wall, W - 31, 5, 16, H - 4) : []), ...(c ? photoP(c.wall, W - 13, 7, 10, H - 8) : []), big(court(a.name, 16), 'font-size:20px;bottom:14px'), tagP('Ambiances', `1 sur ${1 + !!b + !!c + x.length}`)]; },
          glow: ([a, b, c], w, h) => { const l = Math.round(w * (b ? .66 : 1)), m = Math.round((w - l) / (c ? 2 : 1)); return [plein(a, `left:0;top:0;bottom:0;width:${l}px`), ...(b ? [photo(b.wall, `border-radius:0;left:${l}px;top:0;bottom:0;width:${m}px`)] : []), ...(c ? [photo(c.wall, `border-radius:0;left:${l + m}px;right:0;top:0;bottom:0`)] : []), labG('Ambiances', '#fff'), g('q-nom', a.name, `left:20px;bottom:20px;width:${l - 84}px;font-weight:800`), poserG(a, l - 32, h - 36)]; },
          pv: ([a]) => [plein(a, 'inset:0'), g('q-brut q-blanc', 'Ambiances', 'left:18px;top:15px;font:700 16px/22px var(--sans)'), g('q-brut q-blanc q-nom', a.name, 'left:18px;right:64px;bottom:16px;font-size:18px;line-height:21px'), poser(a, 44, 'right:12px;bottom:14px')],
          pm: ([a]) => [photo(a.wall, 'border-radius:0;left:0;right:0;top:0;height:69%;-webkit-mask-image:linear-gradient(180deg,#000 30%,transparent);mask-image:linear-gradient(180deg,#000 30%,transparent)'), g('q-nom', a.name, 'left:16px;right:56px;bottom:32px;font-size:19px;line-height:22px;font-weight:500'), k('Ambiances', 'left:16px;bottom:14px'), poser(a, 44, 'right:10px;bottom:10px;background:none')],
          pp: (l, w, h) => [...photoP(l[0].wall, 2, 2, Math.floor(w / 5) - 4, Math.floor(h / 5) - 12), big(court(l[0].name, 17), 'font-size:14px;bottom:14px')],
          pg: ([a], w, h) => [plein(a, 'inset:0'), labG('Ambiance', '#fff'), g('q-nom', a.name, 'left:16px;right:62px;bottom:14px;font-size:19px;line-height:22px;font-weight:800'), poserG(a, w - 34, h - 36)],
          etat: () => (typeof ambiancesClean === 'function' ? ambiancesClean(ctx.peer('ambiances')).items : null),
          verre: (l, w, h) => {
            if (!l.length) return v.verre();
            const [a, b, c] = l, W = Math.round(w * .6), H = h - 20;
            const carte = photo(a.wall, `left:10px;top:10px;width:${W}px;height:${H}px`); carte.classList.add('voile');
            return [...(c ? [photo(c.wall, `right:18px;top:${h * .29}px;width:${w * .35}px;height:${h * .57}px;opacity:.55`)] : []), ...(b ? [photo(b.wall, `left:${w * .42}px;top:${h * .225}px;width:${w * .41}px;height:${h * .68}px;opacity:.85`)] : []), carte,
              g('q-brut q-blanc', 'Mes ambiances', 'left:24px;top:20px;font:700 18px/24px var(--sans)'), g('q-brut q-blanc q-nom', a.name, `left:24px;bottom:20px;width:${W - 78}px`),
              rondBtn(`Appliquer : ${a.name}`, SON[mix(a)[0]?.[0]] ?? 'image', 44, `left:${W - 46}px;bottom:18px`, () => appliquer(a))];
          },
          ev: (l, w, h) => {
            if (!l.length) return v.ev();
            const a = l[0], m = mix(a).slice(0, 3);
            return [photo(a.wall, `right:0;top:0;bottom:0;width:${Math.round(w * .56)}px;border-radius:0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 75%);mask-image:linear-gradient(90deg,transparent,#000 75%)`), lab('reglages', 'Mes ambiances'), g('q-nom', a.name, `left:20px;top:48px;width:${Math.round(w * .55)}px;font-size:32px;line-height:36px;font-weight:500`),
              ...(m.length ? [caps([0, 1, 2].map(i => (m[i]?.[1] ?? 0) / 100), '', 'left:20px;width:88px;bottom:18px;height:40px')] : []), k(`1 sur ${l.length}`, `left:${m.length ? 124 : 20}px;bottom:18px`), rondBtn(`Appliquer : ${a.name}`, SON[m[0]?.[0]] ?? 'image', 44, 'right:14px;bottom:14px', () => appliquer(a))];
          },
        };
      },

      dessin: ctx => {
        const boite = (w, h) => (h > 300 ? [10, 140, w - 20, h - 150] : [146, 10, w - 156, h - 20]);
        const feuille = (s, [X, Y, L, H], sombre) => {
          const c = Object.assign(document.createElement('canvas'), { width: L * 2, height: H * 2, className: 'q-brut q-feuille' });
          c.style.cssText = `left:${X}px;top:${Y}px;width:${L}px;height:${H}px`;
          const f = document.createElement('canvas'), z = Math.max(L * 2 / ATELIER.W, H * 2 / ATELIER.H), x = c.getContext('2d');
          f.width = ATELIER.W / 2; f.height = ATELIER.H / 2;
          const fx = f.getContext('2d'); fx.scale(.5, .5); atelierPeindreFond(fx, ATELIER.W, ATELIER.H, s.fond);
          for (const i of [f, s.papier]) x.drawImage(i, L - ATELIER.W * z / 2, H - ATELIER.H * z / 2, ATELIER.W * z, ATELIER.H * z);
          // Minimal Dark : la feuille claire passe en sombre, les couleurs gardent leur teinte.
          if (sombre && atelierFond(s.fond).papier !== 'ardoise') c.classList.add('nuit');
          return c;
        };
        const dessiner = () => ctx.body.parentElement?.querySelector('.atelier-zoom')?.click();
        const quand = s => (s.at ? (d => (d <= 0 ? "aujourd'hui" : d === 1 ? 'hier' : `il y a ${d} jours`))(Math.round((new Date().setHours(12, 0, 0, 0) - new Date(s.at).setHours(12, 0, 0, 0)) / 864e5)) : '');
        const crayon = (s, d, style) => { const b = rondBtn('Dessiner', 'pen', d, `${style};${atelierFond(s.fond).papier === 'ardoise' ? 'background:#fff;color:#0d0d0e' : 'background:#17191c;color:#fff'}`, dessiner); b.classList.add('q-brut'); return b; };
        // Pixel : dans chaque case, le trait le plus marqué l'emporte sur le papier.
        const feuilleP = (s, x, y, L, H, w, h) => {
          const f = feuille(s, [0, 0, (L - 2) * 5, (H - 2) * 5]), nuit = atelierFond(s.fond).papier === 'ardoise', papier = nuit ? 40 : 255;
          const c = tramer('', f, x + 1, y + 1, L - 2, H - 2, l => { const p = l.map(v => [Math.max(...[0, 1, 2].map(i => Math.abs(v[i] - papier))), v]).sort((a, b) => b[0] - a[0])[0]; return p[0] < 90 ? (nuit ? GRIS[3] : '#f7f7f5') : proche(p[1]); });
          return [px(w, h, put => cadre(put, x, y, L, H, GRIS[3])), c];
        };
        const nombreD = s => (s.n ? pluriel(s.n, 'dessin') : 'à toi de jouer');
        const penche = (s, b, r) => { const c = feuille(s, b); c.classList.add('q-penche'); c.style.transform = `rotate(${r}deg)`; return c; };
        return {
          pixel: (s, w, h) => { const W = Math.floor(w / 5), H = Math.floor(h / 5), gd = h > 300; return [...feuilleP(s, gd ? 3 : W - 43, gd ? 8 : 3, gd ? W - 6 : 40, H - (gd ? 18 : 12), w, h), nomP('Dessine'), big(String(s.n)), tagP(pluriel(s.n, 'dessin'), quand(s) || 'au doigt')]; },
          glow: (s, w, h) => { const gd = h > 300; return [penche(s, gd ? [28, 92, w - 56, h - 150] : [w - 218, 18, 196, h - 40], 3), labG('Dessin', '#eadfc8'), g('t-big2', String(s.n)), piedG(quand(s) || nombreD(s), '#eadfc8'), crayon(s, 44, 'right:14px;bottom:14px')]; },
          pv: (s, w, h) => [feuille(s, [8, 46, w - 16, h - 54]), ttl('Dessin'), ...(s.at ? [k(quand(s).replace('il y a ', '').replace(' jours', ' j'), 'right:18px;top:20px')] : []), crayon(s, 44, 'right:16px;bottom:16px')],
          pm: (s, w, h) => [feuille(s, [8, 88, w - 16, h - 96], true), lab('pen', 'Dessin'), gros(s.n), k(s.n ? quand(s).replace('il y a ', '').replace(' jours', ' j') : 'dessine', 'right:16px;top:60px')],
          pp: (s, w, h) => [...feuilleP(s, 2, 2, Math.floor(w / 5) - 4, Math.floor(h / 5) - 12, w, h), big(String(s.n)), tagP(pluriel(s.n, 'dessin'), quand(s).replace('il y a ', '').replace(' jours', ' j') || 'dessine')],
          pg: (s, w, h) => [penche(s, [20, 42, w - 40, h - 82], -3), labG('Dessin', '#eadfc8'), piedG(s.n ? `${s.n} ${pluriel(s.n, 'dessin')}` : 'Dessine', '#eadfc8')],
          clic: dessiner,
          etat: () => { const p = ctx.body.querySelector('.atelier-paper'); if (!p || typeof ATELIER === 'undefined') return null; const d = ctx.peer('dessin') ?? {}, l = items(ctx, 'dessin'), i = l.find(x => x?.slot === d.current); return { papier: p, fond: i?.fond ?? d.fond, n: l.length, at: Math.max(0, ...l.map(x => +x?.at || 0)) }; },
          verre: (s, w, h) => [feuille(s, boite(w, h)), ...titre('Dessin', quand(s)), ...(h > 300 ? [k(`${s.n} ${pluriel(s.n, 'dessin')}`, 'right:22px;top:24px')] : [bas(s.n ? String(s.n) : 'Dessine', s.n ? pluriel(s.n, 'dessin') : 'au doigt')]), rondBtn('Dessiner', 'pen', 44, `right:20px;bottom:20px;${atelierFond(s.fond).papier === 'ardoise' ? 'background:#fff;color:#0d0d0e' : 'background:#17191c;color:#fff'}`, dessiner)].map((n, i, l) => { if (i === l.length - 1) n.classList.add('q-brut'); return n; }),
          ev: (s, w, h) => [feuille(s, boite(w, h), true), lab('pen', 'Dessin'), gros(s.n), k(s.n ? pluriel(s.n, 'dessin') : 'à toi de jouer', 'left:20px;top:100px'), ...(h > 300 || !s.at ? [] : [g('e-pied', court(Q0(quand(s)), 14), 'left:20px;bottom:17px')]), rondBtn('Dessiner', 'pen', 44, 'right:20px;bottom:20px', dessiner)],
        };
      },

      coloriage: ctx => {
        const image = (s, w, h, vert, petit) => {
          const gd = h > 300, L = petit ? w : gd ? w : Math.round(w * .62), H = petit || (gd ? h - 130 : h), i = coloriageSvg(s.pic, {}), r = 1.4 / Math.max(L / 400, H / 300) * (!gd && s.pic.id === 'mandala' ? .57 : 1);
          i.setAttribute('class', `q-brut q-colo${vert ? ' vert' : ''}`); i.setAttribute('preserveAspectRatio', 'xMidYMid slice'); if (!gd && s.pic.id === 'mandala') i.setAttribute('viewBox', petit ? '64 14 272 272' : '85 64 230 172'); // les pétales de près, comme sur le canvas
          i.setAttribute('aria-hidden', 'true');
          i.style.cssText = `left:auto;right:0;top:auto;bottom:0;width:${L}px;height:${H}px`;
          if (vert) i.insertAdjacentHTML('afterbegin', '<defs><linearGradient id="q-vert" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="color-mix(in srgb,var(--ev) 60%,#fff)"/><stop offset="1" stop-color="color-mix(in srgb,var(--ev) 75%,#000)"/></linearGradient></defs>');
          for (const n of i.querySelectorAll('[data-z]')) {
            const c = s.f[n.dataset.z], fond = n.dataset.z === 'z0' && n.getAttribute('width') === '400' && n.getAttribute('height') === '300';
            n.removeAttribute('fill'); n.removeAttribute('stroke'); n.setAttribute('stroke-width', fond ? 0 : r); n.setAttribute('class', c ? 'mis' : fond ? 'fond' : 'libre');
            // Minimal Dark : une seule couleur ; les teintes sombres de la personne donnent un vert plus sombre.
            if (c) { const [a, b, d] = lire(c); n.style.fill = vert ? 'url(#q-vert)' : c; if (vert) n.style.opacity = fond ? .25 : (.45 + .55 * Math.max(a, b, d) / 255).toFixed(2); }
          }
          return i;
        };
        const lancer = () => ctx.body.parentElement?.querySelector('.atelier-zoom')?.click();
        // Une seule teinte : la couleur la plus utilisée ressort, les autres passent au second ton.
        const premiere = f => { const l = Object.values(f); return l.sort((a, b) => l.filter(x => x === b).length - l.filter(x => x === a).length)[0]; };
        const pixels = (s, x, y, L, H) => {
          const i = coloriageSvg(s.pic, {}), un = premiere(s.f), rond = s.pic.id === 'mandala', vb = rond ? [66, 16, 268, 268] : [0, 0, 400, 300], z = Math.min(L / vb[2], H / vb[3]);
          i.setAttribute('xmlns', NS); i.setAttribute('viewBox', vb.join(' ')); i.setAttribute('width', L * 8); i.setAttribute('height', H * 8); i.setAttribute('preserveAspectRatio', 'xMidYMid meet');
          for (const n of i.querySelectorAll('[data-z]')) { const c = s.f[n.dataset.z], grand = (n.getAttribute('width') === '400' && n.getAttribute('height') === '300') || (rond && +n.getAttribute('r') > 100); n.setAttribute('fill', c ? (c === un ? OR : GRIS[3]) : 'none'); n.setAttribute('stroke', grand ? 'none' : GRIS[1]); n.setAttribute('stroke-width', .7 / z); }
          return tramer(`coloriage ${s.pic.id} ${JSON.stringify(s.f)}`, `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(i))}`, x, y, L, H, l => { const v = l.filter(q => q[3] > 120); return v.length > l.length * .4 ? proche([0, 1, 2].map(q => v.reduce((t, a) => t + a[q], 0) / v.length)) : null; });
        };
        const lumiere = (s, w, h, petit) => { const i = image(s, w, h, false, petit), un = premiere(s.f); i.classList.add('q-lueur'); i.style.setProperty('--l', 'rgba(150,175,255,.8)'); for (const n of i.querySelectorAll('.mis')) n.style.fill = s.f[n.dataset.z] === un ? '#a9bcff' : '#fff'; return i; };
        const zones = s => `${s.n}/${s.tout}`;
        return {
          pixel: (s, w, h) => { const W = Math.floor(w / 5), H = Math.floor(h / 5), gd = h > 300, L = gd ? W - 6 : Math.floor(W / 2); return [pixels(s, W - L - 3, gd ? 7 : 2, L, H - (gd ? 18 : 11)), nomP(s.pic.name), big(zones(s)), tagP('Coloriage', 'zones')]; },
          glow: (s, w, h) => [lumiere(s, w, h), labG('Coloriage', '#c3d0ff'), g('t-big2', zones(s)), ...(h > 300 ? [] : [piedG(s.pic.name, '#c3d0ff')])],
          pv: (s, w, h) => [image(s, w, h, false, h - 44), ttl('Coloriage'), bulle(String(s.n), '', s.pic.id === 'mandala' ? `left:${w / 2 - 19}px;top:${44 + (h - 44) / 2 - 19}px;width:38px;height:38px;font-size:14px` : 'right:14px;bottom:14px;width:44px;height:44px')],
          pm: (s, w, h) => [image(s, w, h, true, h - 88), lab('drop', 'Coloriage'), gros(s.n, `/${s.tout}`)],
          pp: (s, w, h) => [pixels(s, 2, 2, Math.floor(w / 5) - 4, Math.floor(h / 5) - 12), big(zones(s)), tagP('Coloriage', 'zones')],
          pg: (s, w, h) => [lumiere(s, w, h, h - 44), labG('Coloriage', '#c3d0ff'), ...(s.pic.id === 'mandala' ? [g('q-centre', String(s.n), `left:0;right:0;top:${44 + (h - 44) / 2 - 20}px;font-size:15px`)] : [g('q-reste', String(s.n), 'font-size:20px')])],
          clic: lancer,
          etat: () => { if (typeof coloriageClean !== 'function') return null; const s = coloriageClean(ctx.peer('coloriage')), pic = COLORIAGES.find(p => p.id === s.pic), f = s.fills[s.pic] ?? {}; return { pic, f, n: Object.keys(f).length, tout: pic.shapes.length }; },
          verre: (s, w, h) => [image(s, w, h), ...titre('Coloriage', s.pic.name), ...(h > 300 ? [k(`${s.n} ${pluriel(s.n, 'zone')} sur ${s.tout}`, 'right:22px;top:24px')] : [bas(String(s.n), `${pluriel(s.n, 'zone')} sur ${s.tout}`)]), rondBtn('Colorier', 'drop', 48, h <= 300 && s.pic.id === 'mandala' ? `right:${Math.round(w * .31) - 24}px;top:${h / 2 - 24}px` : 'right:18px;bottom:18px', lancer)],
          ev: (s, w, h) => [image(s, w, h, true), lab('drop', 'Coloriage'), gros(s.n, `/${s.tout}`), k(s.n ? `${pluriel(s.n, 'zone coloriée', 'zones coloriées')}` : 'à colorier', 'left:20px;top:100px'), ...(h > 300 ? [] : [g('e-pied', s.pic.name, 'left:20px;bottom:17px')])],
        };
      },

      tangram: ctx => {
        const meme = (a, b) => a.length === b.length && a.every(([x, y]) => b.some(([u, v]) => Math.hypot(x - u, y - v) < .2));
        const plateau = (s, w, h, ton, boite) => {
          const p = s.m.polys.flat(), [x0, x1] = [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0]))], [y0, y1] = [Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))];
          const gd = h > 300, L = boite?.[2] ?? (gd ? w - 60 : w * .58), H = boite?.[3] ?? (gd ? h - 190 : h - 70), u = Math.min(L / (x1 - x0), H / (y1 - y0)), ox = boite ? boite[0] + (boite[2] - (x1 - x0) * u) / 2 : w - 24 - (x1 - x0) * u - (gd ? (L - (x1 - x0) * u) / 2 : 0), oy = boite ? boite[1] + (boite[3] - (y1 - y0) * u) / 2 : h - 26 - (y1 - y0) * u;
          const pts = q => { const cx = q.reduce((a, b) => a + b[0], 0) / q.length, cy = q.reduce((a, b) => a + b[1], 0) / q.length; return q.map(([x, y]) => `${(ox + (cx + (x - cx) * .94 - x0) * u).toFixed(1)},${(oy + (cy + (y - cy) * .94 - y0) * u).toFixed(1)}`).join(' '); };
          return svg(w, h, `<g class="q-tan ${ton ?? ''}">${s.vides.map(q => `<polygon class="libre" points="${pts(q)}"/>`).join('')}${s.posees.map(q => `<polygon class="p${q.i}" points="${pts(q.p)}"/>`).join('')}</g>`);
        };
        const lancer = () => vrai(ctx, /^Agrandir$/)?.click();
        const TONS = [GRIS[3], GRIS[1], GRIS[2], OR, GRIS[3], GRIS[1], GRIS[0]];
        const cases = (s, w, h, x, y, L, H) => px(w, h, put => {
          const p = s.m.polys.flat(), xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), dx = Math.max(...xs) - x0, dy = Math.max(...ys) - y0, u = Math.min(L / dx, H / dy), ox = x + Math.floor((L - dx * u) / 2), oy = y + Math.floor((H - dy * u) / 2);
          const dedans = (q, a, b) => { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [xi, yi] = q[i], [xj, yj] = q[j]; if ((yi > b) !== (yj > b) && a < (xj - xi) * (b - yi) / (yj - yi) + xi) r = !r; } return r; };
          const ici = (q, i, j) => dedans(q, x0 + (i + .5) / u, y0 + (j + .5) / u);
          for (let j = 0; j < Math.ceil(dy * u); j++) for (let i = 0; i < Math.ceil(dx * u); i++) {
            const q = s.posees.find(t => ici(t.p, i, j));
            if (q) { put(ox + i, oy + j, TONS[q.i]); continue; }
            const v = s.vides.find(t => ici(t, i, j));
            if (v && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !ici(v, i + a, j + b))) put(ox + i, oy + j, GRIS[0]);
          }
        });
        const fait = s => `${s.posees.length}/7`;
        return {
          pixel: (s, w, h) => { const W = Math.floor(w / 5), H = Math.floor(h / 5), gd = h > 300; return [cases(s, w, h, gd ? 5 : Math.floor(W * .4), gd ? 8 : 3, gd ? W - 10 : Math.floor(W * .54), H - (gd ? 20 : 13)), big(fait(s)), tagP('Tangram', s.m.name)]; },
          glow: (s, w, h) => [plateau(s, w, h, 'lumiere', h > 300 ? null : [w * .42, 30, w * .52, h - 62]), labG('Tangram', '#b5f5ea'), g('t-big2', fait(s)), piedG(s.m.name, '#b5f5ea')],
          pv: (s, w, h) => [plateau(s, w, h, '', [18, 46, w - 36, h - 92]), ttl('Tangram'), g('q-bas', '', 'font:700 24px/28px var(--sans)')].map((n, i) => { if (i === 2) n.textContent = fait(s); return n; }),
          pm: (s, w, h) => [plateau(s, w, h, 'vert', [18, 90, w - 36, h - 104]), lab('tan', 'Tangram'), gros(s.posees.length, '/7')],
          pp: (s, w, h) => [cases(s, w, h, 3, 3, Math.floor(w / 5) - 6, Math.floor(h / 5) - 14), big(fait(s)), tagP('Tangram', court(s.m.name, 10))],
          pg: (s, w, h) => [plateau(s, w, h, 'lumiere', [18, 44, w - 36, h - 84]), labG('Tangram', '#b5f5ea'), piedG(`${s.posees.length} sur 7`, '#b5f5ea')],
          clic: lancer,
          etat: () => {
            if (typeof tangramClean !== 'function') return null;
            const s = tangramClean(ctx.peer('tangram')), m = TANGRAM_MODELS.find(x => x.id === s.model), pieces = s.pieces.map((x, i) => ({ i, p: tangramWorld(TANGRAM_PIECES[i], x) }));
            // Une autre solution que la référence compte aussi : le widget dit « Réussi ».
            if (ctx.meta.textContent === 'Réussi') return { m, posees: pieces, vides: [] };
            const posees = [], vides = [];
            for (const q of m.polys) { const x = pieces.find(y => !posees.includes(y) && meme(y.p, q)); if (x) posees.push(x); else vides.push(q); }
            return { m, posees, vides };
          },
          verre: (s, w, h) => [plateau(s, w, h), ...titre('Tangram', s.m.name), bulle(`${s.posees.length}/7`, 'PIÈCES', `${h > 300 ? 'right:20px;top:18px' : 'left:26px;bottom:20px'};width:66px;height:66px;flex-direction:column;font-size:19px`)],
          ev: (s, w, h) => [plateau(s, w, h, 'vert'), lab('tan', 'Tangram'), gros(s.posees.length, '/7'), k(s.m.name, 'left:20px;top:100px')],
        };
      },

      playlist: ctx => {
        const disque = (w, h, rayons, dessin) => { const r = Math.min(104, h * .54), cx = w - 76, cy = h > 300 ? h * .42 : h / 2; return [svg(w, h, dessin(cx, cy, r)), rondBtn('Ajouter ta musique', 'plus', 56, `left:${cx - 28}px;top:${cy - 28}px`, () => ctx.open?.())]; };
        const arc = (cx, cy, r, a, b) => { const p = t => `${(cx + Math.cos(t) * r).toFixed(1)} ${(cy + Math.sin(t) * r).toFixed(1)}`; return `M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`; };
        const ouvre = () => ctx.open?.();
        const sillons = (w, h, cx, cy, l) => px(w, h, put => { l.forEach((r, i) => anneauPx(put, cx, cy, r, 1, GRIS[i % 2 ? 0 : 1], GRIS[0])); for (let a = Math.PI; a < 1.5 * Math.PI; a += .06) { put(cx + Math.cos(a) * (l[0] - .6), cy + Math.sin(a) * (l[0] - .6), OR); } glyphe(put, '+', cx - 2, cy - 2, ENC); });
        return {
          pixel: (s, w, h) => { const gd = h > 300, x = gd ? 16 : 150, y = gd ? 16 : 28; return [gd ? sillons(w, h, Math.floor(w / 10), 35, [19, 14, 9]) : sillons(w, h, 15, 14, [10.6, 7.6, 4.8]), g('t-mono', 'Ta musique', `left:${x}px;top:${y}px;font-size:17px`), g('t-mono', 'SPOTIFY OU YOUTUBE', `left:${x}px;top:${y + 26}px;font-size:9px;opacity:.75`), g('t-mono', 'PLAYLIST', 'left:16px;bottom:14px;font-size:9px;font-weight:400'), bouton('Ajouter ▸', ouvre)]; },
          glow: (s, w, h) => { const x = w - 84, y = h / 2; return [svg(w, h, discG(x, y, [74, 58, 42])), labG('Playlist', '#ffd9b5'), g('q-nom', 'Ajoute ta musique', 'left:20px;top:44px;width:130px;font-size:24px;line-height:28px;font-weight:800'), boutonG('Ajouter ta musique', 'plus', x, y, 54, '#c2410c', ouvre), piedG('Spotify ou YouTube', '#ffd9b5')]; },
          pv: (s, w, h) => { const x = w * .61, y = h * .64; return [svg(w, h, [70, 58, 46, 34].map(r => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.14)"/>`).join('') + trait(arc(x, y, 64, Math.PI, 1.5 * Math.PI), 'rgba(255,255,255,.55)', 7)), ttl('Playlist'), rondBtn('Ajouter ta musique', 'plus', 48, `left:${x - 24}px;top:${y - 24}px`, ouvre)]; },
          pm: (s, w, h) => { const x = w * .66, y = h * .69; return [svg(w, h, [76, 62, 48, 34].map(r => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#2b2c30" stroke-width="6"/>`).join('') + trait(arc(x, y, 62, Math.PI, 1.5 * Math.PI), '#5a5b61', 6)), lab('music', 'Playlist'), rondBtn('Ajouter ta musique', 'plus', 44, `left:${x - 22}px;top:${y - 22}px`, ouvre)]; },
          pp: (s, w, h) => [sillons(w, h, Math.floor(w / 10), 12, [10, 7.2, 4.6]), invisible('Ajouter ta musique', `left:${w / 2 - 30}px;top:30px;width:60px;height:60px`, ouvre), big('+'), tagP('Playlist', 'ajouter')],
          pg: (s, w, h) => [svg(w, h, discG(w / 2, h * .53, [54, 42])), labG('Playlist', '#ffd9b5'), boutonG('Ajouter ta musique', 'plus', w / 2, h * .53, 52, '#c2410c', ouvre), piedG('Ajouter', '#ffd9b5')],
          si: s => s.vide,
          verre: (s, w, h) => [...disque(w, h, 5, (cx, cy, r) => [1, .87, .73, .6, .46].map((q, i) => `<circle cx="${cx}" cy="${cy}" r="${r * q}" fill="rgba(255,255,255,${i ? .045 : .07})" stroke="rgba(255,255,255,.13)"/>`).join('') + trait(arc(cx, cy, r * .84, 3.5, 4.4), 'rgba(255,255,255,.55)', 9) + trait(arc(cx, cy, r * .84, .35, 1.25), 'rgba(255,255,255,.2)', 9)), ...titre('Playlist', 'Spotify ou YouTube'), g('q-nom', 'Ajoute ta musique', 'left:22px;bottom:20px')],
          ev: (s, w, h) => [...disque(w, h, 5, (cx, cy, r) => [1.08, .94, .79, .65, .5].map(q => `<circle cx="${cx}" cy="${cy}" r="${r * q}" fill="none" stroke="#2b2c30" stroke-width="7"/>`).join('') + trait(arc(cx, cy, r * .79, 3.6, 4.71), '#5a5b61', 7)), lab('music', 'Playlist'), g('q-nom', 'Ta musique', 'left:20px;top:48px;width:150px;font-size:36px;line-height:38px;font-weight:500'), k('Spotify ou YouTube', 'left:20px;bottom:17px')],
        };
      },

      inspiration: ctx => {
        const ajout = () => { const b = vrai(ctx, /Ajouter une photo/); if (b) b.click(); else ctx.open?.(); };
        const mur = (w, h) => {
          const photos = [...ctx.body.querySelectorAll('.insp img')].filter(i => i.src).slice(0, 4), z = h / 195, L = Math.max(84, (w - 188) / 2), x0 = w - 2 * L - 20;
          return [[x0, 12, 104], [x0 + L + 8, 76, 110], [x0, 124, 82], [x0 + L + 8, -14, 82]].flatMap(([x, y, t], i) => {
            const pos = `left:${x}px;top:${y * z}px;width:${L}px;height:${t * z}px`, p = photos[i];
            if (p) { const im = Object.assign(document.createElement('img'), { src: p.src, alt: '', className: 'q-cadre q-brut' }); im.style.cssText = pos; return [im]; }
            const c = g(`q-cadre${i === photos.length ? ' suivant' : ''}`, '', pos);
            return i === photos.length ? [c, rondBtn('Ajouter une photo', 'plus', 48, `left:${x + L / 2 - 24}px;top:${(y + t / 2) * z - 24}px`, ajout)] : [c];
          });
        };
        const photosDe = n => [...ctx.body.querySelectorAll('.insp img')].filter(i => i.src).slice(0, n);
        // Chaque cadre montre une vraie photo ; le premier cadre libre sert à en ajouter une.
        const cadres = (l, photo1, libre, ajoute) => { const ph = photosDe(l.length); return l.flatMap((b, i) => (ph[i] ? photo1(ph[i], b) : i === ph.length ? ajoute(b) : libre(b, i))); };
        const pos = ([x, y, L, H]) => `left:${x}px;top:${y}px;width:${L}px;height:${H}px`;
        const vraie = (im, b) => { const n = Object.assign(document.createElement('img'), { src: im.src, alt: '', className: 'q-cadre q-brut' }); n.style.cssText = pos(b); return [n]; };
        const plus = (b, T, encre) => { const [x, y, L, H] = b; return encre ? boutonG('Ajouter une photo', 'plus', x + L / 2, y + H / 2, T, encre, ajout) : rondBtn('Ajouter une photo', 'plus', T, `left:${x + L / 2 - T / 2}px;top:${y + H / 2 - T / 2}px`, ajout); };
        const murP = (w, h, l) => cadres(l, (im, [x, y, L, H]) => [im.complete && im.naturalWidth ? tramer(`photo ${im.src}`, im, x, y, L, H, casePhoto) : tramer(`photo ${im.src}`, im.src, x, y, L, H, casePhoto)], ([x, y, L, H]) => [px(w, h, put => cadre(put, x, y, L, H, GRIS[1], 2))], ([x, y, L, H]) => [px(w, h, put => { cadre(put, x, y, L, H, OR); glyphe(put, '+', x + Math.floor(L / 2) - 2, y + Math.floor(H / 2) - 2, ENC); }), invisible('Ajouter une photo', pos([x * 5, y * 5, L * 5, H * 5]), ajout)]);
        const DEGRADES = [['#ff9b6a', '#d1457c'], ['#5b8cff', '#3a3fb8'], ['#2fc4a4', '#0f6b66'], ['#a978ff', '#5a2bb0']];
        const murG = (l, T) => cadres(l, vraie, (b, i) => [g('q-cadre', '', `${pos(b)};box-shadow:none;opacity:.38;background:linear-gradient(160deg,${DEGRADES[i % 4]})`)], b => [g('q-cadre', '', `${pos(b)};background:linear-gradient(160deg,${DEGRADES[0]});box-shadow:0 0 26px rgba(255,140,120,.45)`), plus(b, T, '#d1457c')]);
        const murV = l => cadres(l, vraie, b => [g('q-cadre', '', pos(b))], b => [g('q-cadre suivant', '', pos(b)), plus(b, 44)]);
        return {
          pixel: (s, w, h) => { const W = Math.floor(w / 5), H = Math.floor(h / 5) - 13, m = Math.floor((W - 12) / 3), a = Math.ceil(H * .55); return [...murP(w, h, [[3, 3, m, H], [6 + m, 3, m, a], [6 + m, a + 5, m, H - a - 2], [9 + 2 * m, 3, m, H]]), big(`${s.n}/6`), tagP('Inspiration', s.n ? 'tes photos' : 'ajoute une image')]; },
          glow: (s, w, h) => { const z = h / 195, x = w - 190; return [...murG([[x, 14 * z, 82, 104 * z], [x, 126 * z, 82, 80 * z], [x + 90, -14 * z, 82, 84 * z], [x + 90, 78 * z, 82, 104 * z]], 46), labG('Inspiration', '#c9c9d2'), g('t-big2', `${s.n}/6`), piedG(s.n ? 'tes photos' : 'tes photos ici', '#c9c9d2')]; },
          pv: (s, w, h) => [...murV([[12, 48, 70, h - 60], [90, 48, w - 90, 54], [90, 110, w - 90, h - 110]]), ttl('Inspiration')],
          pm: (s, w, h) => [...murV([[w - 108, 92, 48, h - 100], [w - 54, 44, 54, 58], [w - 54, 108, 54, h - 108]]), lab('image', 'Inspiration'), gros(s.n, '/6')],
          pp: (s, w, h) => { const W = Math.floor(w / 5), H = Math.floor(h / 5) - 13, m = Math.floor((W - 6) / 2), a = Math.floor((H - 1) / 2); return [...murP(w, h, [[2, 3, m, H], [4 + m, 3, m, a], [4 + m, 4 + a, m, H - a - 1]]), big(`${s.n}/6`), tagP('Images', s.n ? 'tes photos' : 'ajouter')]; },
          pg: (s, w, h) => [...murG([[14, 40, 68, h - 74], [90, 40, w - 104, (h - 82) / 2], [90, 48 + (h - 82) / 2, w - 104, (h - 82) / 2]], 44), labG('Inspiration', '#c9c9d2'), piedG(`${s.n} sur 6`, '#c9c9d2')],
          verre: (s, w, h) => [...mur(w, h), ...(s.n ? [ttl('Inspiration'), bas(String(s.n), `${pluriel(s.n, 'photo')} sur 6`)] : [...titre('Inspiration', 'Tes photos ici'), g('q-nom', 'Ajoute une image', 'left:22px;bottom:20px;width:120px')])],
          ev: (s, w, h) => [...mur(w, h), lab('image', 'Inspiration'), gros(s.n, '/6'), k(s.n ? 'tes photos' : 'tes photos ici', 'left:20px;top:100px')],
        };
      },
    };
    const Q0 = t => t.charAt(0).toUpperCase() + t.slice(1);
    for (const [type, fabrique] of Object.entries(Q2)) {
      const avant = FACES[type];
      FACES[type] = ctx => {
        const base = avant?.(ctx) ?? {}, neuf = fabrique(ctx);
        const mettre = (nom, moyen, petit) => (_, w, h) => {
          const cle = w < 250 ? petit : moyen, s = (neuf.etat ?? base.etat)();
          if (s && (neuf.si?.(s) ?? true)) {
            const l = neuf.vide && !(s.l ?? s).length ? neuf.vide[cle](w, h) : neuf[cle](s, w, h);
            if (cle === petit) for (const n of l) n.classList.add('q-p');
            return l;
          }
          // Widget pas encore chargé : celui d'avant, sinon son titre seul.
          const ancien = base[nom] ?? (nom === 'ev' ? base.minimal : undefined);
          return ancien && !neuf.etat ? ancien(base.etat(), w, h) : [ttl(ctx.body.parentElement?.querySelector(':scope > .head h2')?.textContent ?? '')];
        };
        return { ...base, riche: neuf.etat ?? base.etat, etat: base.etat ?? (() => null), clic: neuf.clic ?? base.clic ?? (() => ctx.open?.()), minimal: mettre('minimal', 'verre', 'pv'), ev: mettre('ev', 'ev', 'pm'), pixel: mettre('pixel', 'pixel', 'pp'), glow: mettre('glow', 'glow', 'pg') };
      };
    }
  }

  // Petites cartes des widgets dessinés en large (Damien, 24 déc. 2026) : un seul dessin compact, dans la matière de chaque thème.
  // `[largeur, dessin]` : le dessin sert en dessous de cette largeur ; `sauf` : les thèmes dont le dessin tient déjà en petit.
  {
    const STYLE = {
      minimal: { police: 'var(--sans)', gris: '#8e8e93', vide: '#232326', plein: V, rayon: 99, titre: t => Object.assign(ttl(t), { className: 't-ttl q-p' }) },
      ev: { police: 'var(--sans)', gris: '#8d8e93', vide: '#26272b', plein: V, rayon: 99, titre: (t, i) => { const n = lab(i, t); n.classList.add('q-p'); return n; } },
      pixel: { police: 'ui-monospace,Menlo,monospace', gris: '#555', vide: GRIS[0], plein: V, rayon: 0, titre: t => mono(t, 'left:16px;top:16px;font-size:13px') },
      glow: { police: 'var(--sans)', gris: 'rgb(255 255 255/.8)', vide: 'rgb(255 255 255/.2)', plein: '#fff', rayon: 99, titre: t => g('t-labl q-p', t, 'opacity:.9') },
    };
    const coupe = ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    const gros = (T, t, px = 26) => g('', t, `left:18px;right:14px;top:42px;font:800 ${px}px/1.15 ${T.police};letter-spacing:-.03em${coupe}`);
    const sous = (T, t, haut) => g('', t, `left:18px;right:14px;top:${haut}px;font:400 12px/16px ${T.police};color:${T.gris}${coupe}`);
    const pied = (t, fn) => { const b = bouton(t, fn); b.style.cssText = 'left:auto;right:14px;top:auto;bottom:14px;transform:none'; return b; };
    const COMPACT = {
      compte: [200, (s, w, h, ctx, T) => [T.titre('Compte à rebours', 'flag'), sous(T, 'Aucune date', 44), pied('Ajouter', () => ctx.open())], { si: s => !s, sauf: ['ev', 'pixel'] }],
      cahier: [300, (s, w, h, ctx, T) => [T.titre('Cours', 'book'), g('', s.vide ? 'Importe ton premier cours' : s.titre, `left:18px;right:14px;top:42px;font:700 15px/19px ${T.police};letter-spacing:-.01em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden`),
        pied(s.vide ? 'Importer' : 'Reprendre', () => (ctx.body.querySelector('.cahier-livre-open') ?? { click: ctx.open }).click())], { sauf: ['ev'] }],
      semaine: [250, (s, w, h, ctx, T) => {
        const max = Math.max(30, ...s.j), haut = h - 118, barres = g('', '', `left:18px;right:18px;bottom:18px;height:${haut}px;display:flex;gap:6px;align-items:flex-end`);
        s.j.forEach((m, i) => barres.append(el('i', `flex:1;height:${Math.max(7, m / max * haut)}px;border-radius:${T.rayon}px;background:${i === s.auj && m ? T.plein : m ? `color-mix(in srgb,${T.plein} 45%,transparent)` : T.vide}`)));
        return [T.titre('Temps de focus', 'bolt'), gros(T, hm(s.total)), sous(T, 'cette semaine', 74), barres];
      }, { sauf: ['pixel'] }],
      taches: [300, (s, w, h, ctx, T) => {
        const liste = g(T === STYLE.pixel ? '' : 't-gliste', '', 'left:18px;right:12px;top:46px;display:flex;flex-direction:column;gap:4px');
        for (const x of s.reste.slice(0, Math.floor((h - 50) / 30))) {
          const b = bouton('', () => [...ctx.body.querySelectorAll('label')].find(l => l.textContent.trim() === x.text.trim())?.querySelector('input')?.click(), 't-tache');
          b.append(document.createElement('i'), el('span', '', x.text)); b.ariaLabel = `Cocher « ${x.text} »`; liste.append(b);
        }
        if (!s.reste.length) liste.append(el('span', `font:400 12px/18px ${T.police};color:${T.gris}`, s.total ? 'Tout est fait' : 'Rien à faire pour l’instant'));
        return [T.titre('Tâches', 'check'), ...(s.total ? [g('', `${s.faites}/${s.total}`, `right:16px;top:16px;font:700 14px/20px ${T.police}`)] : []), liste];
      }],
      habitudes: [360, (s, w, h, ctx, T) => {
        const n = Math.max(3, Math.min(7, Math.floor((w - 112) / 28))), grille = g('', '', `left:18px;right:18px;top:58px;display:grid;grid-template-columns:minmax(0,1fr) repeat(${n},20px);gap:16px 8px;align-items:center;font:600 13px/20px ${T.police}`);
        for (const x of s.l) { grille.append(el('span', coupe.slice(1), x.nom)); x.faits.slice(-n).forEach((f, d) => grille.append(el('i', `width:20px;height:20px;border-radius:${T.rayon}px;background:${f ? T.plein : T.vide}${d === n - 1 ? `;outline:1.5px solid ${T.gris};outline-offset:2px` : ''}`))); }
        return [T.titre('Habitudes', 'check'), ...(s.l[0].serie ? [g('', `${s.l[0].serie} j`, `right:16px;top:16px;font:700 14px/20px ${T.police}`)] : []), grille];
      }, { si: s => s.l.length }],
      raccourcis: [270, (s, w, h, ctx, T) => {
        const place = Math.floor((w - 36 + 12) / 64), rang = g('', '', `left:18px;top:52px;display:flex;gap:12px;font:500 11px ${T.police};color:${T.gris}`);
        const tuile = (n, lettre, nom, fort) => { n.style.cssText = `width:52px;display:flex;flex-direction:column;align-items:center;gap:7px;padding:0;border:0;background:none;color:inherit;font:inherit;text-decoration:none;cursor:pointer`; n.append(el('span', `width:52px;height:52px;border-radius:${Math.min(T.rayon, 16)}px;display:flex;align-items:center;justify-content:center;font:800 20px ${T.police};${fort ? 'background:var(--ink);color:var(--paper)' : `background:${T.vide};color:var(--ink)`}`, lettre), el('span', `max-width:58px${coupe}`, nom)); return n; };
        const liens = s.l.slice(0, Math.max(1, place - (s.l.length < place ? 1 : 0)));
        liens.forEach((l, i) => { const a = Object.assign(document.createElement('a'), { href: l.url, target: '_blank', rel: 'noopener noreferrer' }); a.ariaLabel = l.label || l.url; rang.append(tuile(a, (l.label || l.url).trim()[0]?.toUpperCase() || '?', l.label || '', !i)); });
        if (liens.length < place) { const b = bouton('', () => ctx.open(), ''); b.ariaLabel = 'Ajouter un raccourci'; rang.append(tuile(b, '+', 'Ajouter')); }
        return [T.titre('Raccourcis', 'grid'), rang];
      }],
      respiration: [300, (s, w, h, ctx, T) => {
        const cx = w - 62, cy = h - 60, c = T === STYLE.pixel
          ? px(w, h, put => { const x0 = Math.round(cx / 5), y0 = Math.round(cy / 5); for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const d = Math.hypot(x, y); if (d <= 4.5) put(x0 + x, y0 + y, OR); else if (d > 7.6 && d <= 9) put(x0 + x, y0 + y, s.on ? OR : GRIS[1]); } })
          : svg(w, h, [[44, .14], [33, .3], [21, 1]].map(([r, o]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${T.plein}" opacity="${o}"/>`).join(''));
        return [c, T.titre('Respiration', 'wind'), gros(T, s.on ? s.mot || 'Respire' : 'Prêt ?', 24), g('', s.duree, `left:18px;bottom:16px;font:600 13px/18px ${T.police};color:${T.gris}`)];
      }, { bas: 260 }],
      ambiance: [346, (s, w, h, ctx, T) => {
        const t = Math.min(52, Math.floor((w - 36 - 16) / 3), Math.floor((h - 72) / 2)), rang = g('', '', `left:18px;top:50px;display:grid;grid-template-columns:repeat(3,${t}px);gap:8px`);
        for (const x of s.sons) { const b = bouton('', () => x.i?.click(), ''); b.ariaLabel = x.n; b.setAttribute('aria-pressed', String(x.on)); b.style.cssText = `width:${t}px;height:${t}px;padding:0;border:0;cursor:pointer;border-radius:${T.rayon}px;display:flex;align-items:center;justify-content:center;background:${x.on ? T.plein : T.vide}`; b.append(Object.assign(icone(x.n, x.on ? (T === STYLE.glow ? '#5b21b6' : 'var(--sur-ev)') : 'var(--ink)'), { style: 'width:20px;height:20px' })); rang.append(b); }
        return [T.titre('Ambiance', 'sound'), rang];
      }, { sauf: ['ev'] }],
      lecture: [300, (s, w, h, ctx, T) => {
        if (!s) return [T.titre('Lecture', 'book'), sous(T, 'Aucun livre', 44), pied('Ajouter', () => ctx.open())];
        const pct = s.pages ? Math.round(s.page / s.pages * 100) : 0, b = g('', '', `left:18px;right:18px;bottom:20px;height:8px;border-radius:${T.rayon}px;overflow:hidden;background:${T.vide}`);
        b.append(el('i', `display:block;width:${pct}%;height:8px;border-radius:${T.rayon}px;background:${T.plein}`));
        return [T.titre('Lecture', 'book'), gros(T, s.pages ? `${pct} %` : `p. ${s.page}`, 30), sous(T, s.titre, 82), sous(T, s.pages ? `p. ${s.page} sur ${s.pages}` : s.auteur, 99), b];
      }, { sauf: ['ev'] }],
    };
    for (const [type, [largeur, dessin, { si, sauf = [], bas = 0 } = {}]] of Object.entries(COMPACT)) {
      const base = FACES[type];
      FACES[type] = ctx => {
        const d = base(ctx);
        for (const [nom, T] of Object.entries(STYLE)) {
          const grand = d[nom] ?? (nom === 'ev' ? d.minimal : undefined);
          // En Pixel, les dessins larges sont calés sur 346 px : le compact prend le relais en dessous.
          const seuil = nom === 'pixel' && ['ambiance', 'lecture', 'habitudes'].includes(type) ? 346 : largeur;
          if (grand && !sauf.includes(nom)) d[nom] = (s, w, h) => ((w < seuil || h < bas) && (si?.(s) ?? true) ? dessin(s, w, h, ctx, T) : grand(s, w, h));
        }
        return d;
      };
    }
    // Pixel : ces dessins portent des textes et des boutons calés case par case. Ils gardent leur taille, en haut à gauche, au lieu de s'étirer dessous.
    for (const type of ['taches', 'habitudes', 'raccourcis', 'ambiance', 'lecture']) {
      const base = FACES[type];
      FACES[type] = ctx => { const d = base(ctx), dessin = d.pixel; d.pixel = (s, w, h) => dessin(s, w, h).map(n => { if (n.matches('svg[viewBox="0 0 346 162"]')) n.style.cssText = 'inset:0 auto auto 0;width:346px;height:162px'; return n; }); return d; };
    }
  }

  const vivantes = new Set();
  // Appelé par le dashboard pour chaque widget monté. Renvoie la fonction de nettoyage, ou rien si ce widget n'a pas de face.
  window.folvaThemeFace = (type, ctx, face) => {
    const def = FACES[type]?.(ctx);
    if (!def || !face) return;
    const node = document.createElement('div');
    node.className = 't-face';
    let dessin;
    const preparer = () => {
      const t = theme(), d = dessinDe(t);
      dessin = folvaClassic.est() ? (s, w, h) => folvaClassic.dessiner(type, def, ctx, s, w, h, ICO_SON) : def[d] ?? (d === 'ev' ? def.minimal : undefined);
      // Pas de dessin pour ce thème : la face se cache, le widget montre son contenu habituel.
      node.hidden = !THEMES.includes(t) || !dessin;
      if (node.hidden) { node.replaceChildren(); return false; }
      return true;
    };
    const lire = () => { const vraie = def.vraie?.(); return { vraie, etat: vraie ? null : def.etat() }; };
    const dessiner = (taille, { vraie, etat }) => {
      const place = cadrer(node, vraie ? [1, 1] : MIN_CARTE, taille);
      if (vraie) { if (node.firstChild !== vraie) node.replaceChildren(vraie); return; }
      node.replaceChildren(...dessin(etat, ...place));
      vitrer(node);
    };
    const carte = { node, preparer, lire, dessiner };
    const plus_tard = () => prevoir(carte);
    face(node, plus_tard);
    if (def.clic) node.addEventListener('click', e => { if (!e.target.closest('button,a')) { e.stopPropagation(); def.clic(def.etat()); } }, true);
    const horloge = def.tick && setInterval(plus_tard, def.tick);
    // Le chrono de la dictée bat chaque seconde : redessiner la carte ferait sauter l'onde et perdre un clic en cours.
    const obs = new MutationObserver(l => { if (l.some(m => !m.target.matches?.('.voice-pill__time'))) plus_tard(); });
    obs.observe(ctx.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style', 'class'] });
    const taille = new ResizeObserver(plus_tard);
    taille.observe(node);
    if (node.parentElement) taille.observe(node.parentElement); // une face réduite a une taille fixe : c'est la carte qui dit quand redessiner
    if (def.evenement) document.addEventListener(def.evenement, plus_tard);
    for (const n of def.voir?.() ?? []) obs.observe(n, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'class'] });
    vivantes.add(plus_tard);
    plus_tard();
    return () => { clearInterval(horloge); obs.disconnect(); taille.disconnect(); if (def.evenement) document.removeEventListener(def.evenement, plus_tard); vivantes.delete(plus_tard); attente.delete(carte); };
  };
  // Changer de thème redessine toutes les faces.
  new MutationObserver(() => vivantes.forEach(f => f())).observe(document.documentElement, { attributes: true, attributeFilter: ['data-modele', 'data-theme', 'data-accent'] });
  // Noms affichés (Damien, 28 déc. 2026) : glass s'appelle « Classic », nuit s'appelle « Nuit ». Les identifiants ne changent pas, ils sont enregistrés dans les comptes.
  window.FOLVA_THEMES = [['pixel', 'Pixel'], ['glow', 'Glow'], ['minimal', 'Minimal Dark'], ['glass', 'Classic'], ['nuit', 'Nuit'], ['trait', 'Trait fin'], ['masse', 'Pleine masse']];
})();
