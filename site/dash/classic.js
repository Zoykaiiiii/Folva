// Famille Nuit : Nuit (« nuit »), Trait fin (« trait ») et Pleine masse (« masse »), canvas validé par Damien le 28 déc. 2026
// (maquette/classic). Sombre ou clair selon le réglage de la personne : toutes les couleurs sont des variables (dash/classic.css).
// Chaque widget décrit ce qu'il montre (FICHES : un titre, un chiffre, un graphique, un bouton) ; un seul moteur le pose selon la
// taille de la carte, et mesure les textes : rien ne se chevauche, quelle que soit la taille. Appelé par dash/themes.js.
(() => {
  const IDS = ['nuit', 'trait', 'masse'];
  const style = () => document.documentElement.dataset.modele;
  const NS = 'http://www.w3.org/2000/svg';
  const K = 'var(--c-k)', P = 'var(--c-p)', G = 'var(--c-g)', L = 'var(--c-l)', F = 'var(--c-f)', R = 'var(--c-r)';
  const n1 = v => +v.toFixed(1), seq = (n, f) => Array.from({ length: Math.max(0, Math.floor(n)) }, (_, i) => f(i)).join('');
  const borne = v => Math.max(0, Math.min(1, v || 0));

  // ——— Traits ———
  const ln = (x1, y1, x2, y2, c = K, e = 1.5, p = '') => `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="${c}" stroke-width="${e}" ${p}/>`;
  const pa = (d, c = K, e = 1.5, f = 'none', p = '') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${e}" ${p}/>`;
  const ci = (x, y, r, f = K, p = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(Math.max(.1, r))}" fill="${f}" ${p}/>`;
  const re = (x, y, w, h, f = K, p = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(Math.max(0, w))}" height="${n1(Math.max(0, h))}" fill="${f}" ${p}/>`;
  const vide = (x, y, r, c = K, e = 1.2) => ci(x, y, r, 'none', `stroke="${c}" stroke-width="${e}"`);
  const pol = (cx, cy, r, a) => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)];
  const ray = (cx, cy, r1, r2, a, c, e, p) => ln(...pol(cx, cy, r1, a), ...pol(cx, cy, r2, a), c, e, p);
  const arc = (cx, cy, r, a, b) => `M${pol(cx, cy, r, a).map(n1).join(' ')}A${n1(r)} ${n1(r)} 0 ${b - a > 180 ? 1 : 0} 1 ${pol(cx, cy, r, Math.min(b, a + 359.9)).map(n1).join(' ')}`;
  const lisse = p => p.map(([x, y], i) => { if (!i) return `M${n1(x)} ${n1(y)}`; const [u, v] = p[i - 1], m = (u + x) / 2; return `C${n1(m)} ${n1(v)} ${n1(m)} ${n1(y)} ${n1(x)} ${n1(y)}`; }).join('');
  // La pochette au centre du vinyle. Un vrai <img> : lui seul sait cacher notre adresse au service.
  const pochette = (cx, cy, r, src) => `<foreignObject x="${n1(cx - r)}" y="${n1(cy - r)}" width="${n1(r * 2)}" height="${n1(r * 2)}"><img src="${src.replace(/["&<]/g, c => `&#${c.charCodeAt()};`)}" alt="" referrerpolicy="no-referrer" style="display:block;width:100%;height:100%;object-fit:cover;border-radius:50%"></foreignObject>`;
  const mot = (x, y, t, c = G, s = 12, p = '') => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="middle" font-size="${s}" fill="${c}" ${p}>${String(t).replace(/[&<>]/g, '')}</text>`;

  // ——— Textes ———
  const toile = document.createElement('canvas').getContext('2d');
  let police = 'sans-serif';
  const large = (t, s, g, e = 0) => { toile.font = `${g} ${s}px ${police}`; return toile.measureText(t.replace(/\u202f/g, ' ')).width * 1.03 + e * s * t.length; };
  // Ce que chaque style change : graisses, espacement des grands chiffres, leurs tailles (petite, moyenne, grande carte).
  const T = {
    nuit: { id: 'nuit', titre: 700, gros: 700, corps: 400, nom: 700, serre: -.045, tailles: [36, 44, 52] },
    trait: { id: 'trait', titre: 400, gros: 200, corps: 300, nom: 300, serre: -.035, tailles: [42, 50, 68] },
    masse: { id: 'masse', titre: 700, gros: 700, corps: 700, nom: 700, serre: -.055, tailles: [54, 62, 92] },
  };
  const el = (tag, css, t) => { const n = document.createElement(tag); if (css) n.style.cssText = css; if (t !== undefined) n.textContent = t; return n; };
  const svg = (w, h, c) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('aria-hidden', 'true'); s.innerHTML = c; return s; };

  // ——— Graphiques : [style](x, y, w, h, donnée). La place reçue est toujours respectée. ———
  const D = {
    anneau: {
      nuit(x, y, w, h, { p }) { const r = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2, n = r < 34 ? 36 : 60, a = borne(p) * 360; return seq(n, i => { const on = i * 360 / n < a; return ray(cx, cy, r * (on ? .75 : .84), r * .96, i * 360 / n, on ? K : L, on ? r * .044 : r * .022); }) + ray(cx, cy, r * .67, r, a, R, r * .05); },
      trait(x, y, w, h, { p }) { const r = Math.min(w, h) / 2 - 5, cx = x + w / 2, cy = y + h / 2, a = borne(p) * 360; return vide(cx, cy, r, L, 1) + (a > 1 ? pa(arc(cx, cy, r, 0, a), K, 1.8) : '') + ci(...pol(cx, cy, r, a), 5, R); },
    },
    regle: {
      nuit(x, y, w, h, { p }) { const n = Math.max(10, Math.floor(w / 4)), b = y + Math.min(h, h / 2 + 18), H = Math.min(28, h - 6), k = Math.round(borne(p) * n); return seq(n + 1, i => ln(x + i * w / n, b, x + i * w / n, b - (i % 10 ? H * .5 : H), i <= k ? K : L, i % 10 ? 1.3 : 2)) + ln(x + k * w / n, b - H - 4, x + k * w / n, b + 2, R, 2.5); },
      trait(x, y, w, h, { p }) { const c = y + h / 2, a = x + 5 + borne(p) * (w - 10); return ln(x, c, x + w, c, L, 1) + ln(x, c, a, c, K, 1.8) + ci(a, c, 5, R); },
    },
    barres: {
      nuit(x, y, w, h, { v, i: ici, noms }) { const b = y + h - (noms ? 18 : 2), pas = w / v.length, l = Math.min(26, pas * .68), max = Math.max(...v, 1), n = Math.max(3, Math.floor((b - y) / 7)); return v.map((m, i) => { const X = x + (i + .5) * pas - l / 2; return (m ? seq(Math.max(1, Math.round(m / max * n)), k => ln(X, b - 1.5 - k * 7, X + l, b - 1.5 - k * 7, i === ici ? R : K, 3)) : ln(X, b - 1.5, X + l, b - 1.5, L, 3)) + (noms ? mot(X + l / 2, y + h - 1, noms[i], i === ici ? R : G, 12, i === ici ? 'font-weight="700"' : '') : ''); }).join(''); },
      trait(x, y, w, h, { v, i: ici, noms }) { const b = y + h - (noms ? 22 : 6), max = Math.max(...v, 1), p = v.map((m, i) => [x + 5 + i * (w - 10) / Math.max(1, v.length - 1), b - m / max * (b - y - 6)]); return ln(x, b, x + w, b, L, 1) + p.map(([a, c]) => ln(a, b, a, c, L, 1)).join('') + pa(lisse(p), K, 1.6) + (p[ici] ? ci(...p[ici], 5, R) : '') + (noms ? p.map(([a], i) => mot(a, y + h - 2, noms[i], i === ici ? K : G)).join('') : ''); },
      masse(x, y, w, h, { v, i: ici, noms }) { const pas = (w + 2) / v.length, max = Math.max(...v, 1), pied = noms ? 26 : 8; return v.map((m, i) => { const H = m ? pied + m / max * (h - pied) : 5, X = x + i * pas; return re(X, y + h - H, pas - 2, H, m ? i === ici ? R : K : F) + (noms ? mot(X + pas / 2 - 1, y + h - (m ? 9 : 14), noms[i], m ? i === ici ? 'var(--sur-r)' : P : G, 13, 'font-weight="700"') : ''); }).join(''); },
    },
    pile: {
      nuit(x, y, w, h, { n }) { const l = Math.min(w - 16, h * 1.7), H = Math.min(h - 16, l * .62), a = x + (w - l - 14) / 2, b = y + (h - H - 14) / 2; return (n ? [[14, 0], [7, 7], [0, 14]] : [[7, 7]]).map(([u, v], i, t) => re(a + u, b + v, l, H, P, `stroke="${n ? K : L}" stroke-width="1.5"`) + (i === t.length - 1 ? ln(a + u, b + v + H * .24, a + u + l, b + v + H * .24, n ? R : L, 1.6) + (H > 34 ? [.46, .64, .82].map(q => ln(a + u + 1, b + v + H * q, a + u + l - 1, b + v + H * q, F, 1.4)).join('') : '') : '')).join(''); },
      trait(x, y, w, h, { n }) { const k = Math.max(1, Math.min(18, n)), H = Math.min(h * .72, w * .36), l = H * .68, cx = x + w / 2, y0 = y + (h - H) * .35, piv = y0 + H * 1.9, a = Math.min(34, k * 2.4); return seq(k, i => re(cx - l / 2, y0, l, H, P, `rx="4" transform="rotate(${n1(k > 1 ? -a + i * 2 * a / (k - 1) : 0)} ${n1(cx)} ${n1(piv)})" stroke="${n ? i === k - 1 ? R : K : L}" stroke-width="1"`)); },
      masse(x, y, w, h, { n }) { const a = w / 9, b = h / 6; return n ? re(x + 2 * a, y, w - 2 * a, h, F) + re(x + a, y + b, w - 2 * a, h - b, G) + re(x, y + 2 * b, w - 2 * a, h - 2 * b, K) + re(x, y + 2 * b, w - 2 * a, Math.max(6, b * .7), R) : re(x, y + 2 * b, w, h - 2 * b, F); },
    },
    horloge: {
      nuit(x, y, w, h, { h: H, m, s }) { const r = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2; return seq(60, i => ray(cx, cy, r * (i % 5 ? .93 : .78), r, i * 6, K, r * (i % 5 ? .018 : .06))) + ray(cx, cy, -r * .18, r * .56, H % 12 * 30 + m / 2, K, r * .1) + ray(cx, cy, -r * .18, r * .86, m * 6, K, r * .07) + ray(cx, cy, -r * .24, r * .62, s * 6, R, 2) + ci(...pol(cx, cy, r * .62, s * 6), r * .076, R) + ci(cx, cy, r * .05, R); },
      trait(x, y, w, h, { h: H, m, s }) { const r = Math.min(w, h) / 2 - 5, cx = x + w / 2, cy = y + h / 2; return vide(cx, cy, r, L, 1) + seq(4, i => ray(cx, cy, r * .88, r, i * 90, K, 1.2)) + ray(cx, cy, 0, r * .52, H % 12 * 30 + m / 2, K, 2) + ray(cx, cy, 0, r * .8, m * 6, K, 1.2) + ci(...pol(cx, cy, r, s * 6), 4.5, R) + ci(cx, cy, 2.5, K); },
      masse(x, y, w, h, { h: H, m, s }) { const r = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2; return ray(cx, cy, -r * .16, r * .52, H % 12 * 30 + m / 2, K, r * .2) + ray(cx, cy, -r * .16, r * .88, m * 6, K, r * .14) + ray(cx, cy, -r * .16, r * .88, s * 6, R, r * .05) + ci(cx, cy, r * .08, R); },
    },
    vagues: {
      nuit(x, y, w, h) { const n = Math.max(5, Math.min(12, Math.floor(h / 9))); return seq(n, k => { const b = y + 8 + k * (h - 10) / n; let d = ''; for (let a = 0; a <= w; a += 6) d += `${a ? 'L' : 'M'}${n1(x + a)} ${n1(b + Math.sin(a / 30 + k * .55) * (6 - k * .3) + Math.sin(a / 13 + k) * 1.2)}`; return pa(d, K, n1(.7 + k * 3.6 / n)); }); },
      trait(x, y, w, h) { const c = y + h / 2, A = Math.min(16, h * .3), f = a => c - A * Math.sin(a / Math.max(60, w) * 4 * Math.PI), d = (u, v) => { let s = ''; for (let a = u; a <= v; a += 3) s += `${s ? 'L' : 'M'}${n1(x + a)} ${n1(f(a))}`; return s; }; const q = w * .3; return pa(d(q, w), L, 1) + pa(d(0, q), K, 1.6) + ci(x + q, f(q), 5, R); },
      masse(x, y, w, h) { let d = `M${x} ${y + h}`; for (let a = 0; a < w; a += 4) d += `L${n1(x + a)} ${n1(y + 10 + 7 * Math.sin(Math.min(1, a / w) * Math.max(2, Math.round(w / 90)) * Math.PI))}`; return pa(`${d}L${x + w} ${n1(y + 10)}L${x + w} ${y + h}Z`, 'none', 0, K); },
    },
    livres: {
      nuit(x, y, w, h, { n, on }) { const k = Math.max(3, Math.min(9, n, Math.floor(w / 26))), b = y + h - 4, pas = Math.min(w / k, 58), x0 = x + (w - pas * k) / 2, ici = on ? Math.floor(k / 2) : -1; return seq(k, i => { const l = pas * [.86, .72, .64, .94, .68, .9, .6][i % 7], H = (h - 14) * [.82, .93, .76, 1, .8, .88, .72][i % 7], X = x0 + i * pas, f = i === ici ? K : i % 3 === 1 ? F : P; return re(X, b - H, l, H, f, `stroke="${on ? K : L}" stroke-width="1.5"`) + (H > 40 ? ln(X, b - H + 12, X + l, b - H + 12, i === ici ? P : on ? K : L, 1.2) + ln(X, b - 12, X + l, b - 12, i === ici ? P : on ? K : L, 1.2) : '') + (i === ici ? pa(`M${n1(X + l * .62)} ${n1(b - H - 5)}v${n1(H * .22)}l${n1(l * .11)} -5 ${n1(l * .11)} 5v${n1(-H * .22)}Z`, 'none', 0, R) : ''); }) + re(x, b, w, 3.5, on ? K : L); },
      trait(x, y, w, h, { n, on }) { const k = Math.max(3, Math.min(8, n)), r = Math.min(w, h) / 2 - 5, cx = x + w / 2, cy = y + h / 2; return seq(k, i => vide(cx, cy, r * (1 - i * .8 / k), on && i < k / 2 ? K : L, on && i < k / 2 ? 1.4 : 1)) + (on ? ci(...pol(cx, cy, r, 125), 5, R) : ''); },
      masse(x, y, w, h, { n, on }) { const k = Math.max(3, Math.min(9, n)), pas = (w + 2) / k, ici = Math.floor(k / 2); return seq(k, i => re(x + i * pas, y + h * [.18, .07, .24, 0, .2, .12, .28][i % 7], pas - 2, h * (1 - [.18, .07, .24, 0, .2, .12, .28][i % 7]), on ? i === ici ? R : K : F)); },
    },
    souffle: {
      nuit(x, y, w, h, { on }) { const r = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2; return `<g class="${on ? 'c-souffle' : ''}" style="transform-origin:${n1(cx)}px ${n1(cy)}px">${[[1, .92, 90, L, 1.1], [.84, .74, 68, G, 1.5], [.66, .5, 46, K, r * .026]].map(([a, b, n, c, e]) => seq(n, i => ray(cx, cy, r * b, r * a, i * 360 / n, c, e))).join('')}</g>` + (on ? ray(cx, cy, r * .48, r, 126, R, 3) : ''); },
      trait(x, y, w, h, { on }) { const r = Math.min(w, h) / 2 - 5, cx = x + w / 2, cy = y + h / 2; return `<g class="${on ? 'c-souffle' : ''}" style="transform-origin:${n1(cx)}px ${n1(cy)}px">${seq(6, i => vide(cx, cy, r * (1 - i * .1), i ? L : K, i ? 1 : 1.6))}</g>` + ci(...pol(cx, cy, r, 60), 5, R); },
      masse(x, y, w, h, { on }) { const r = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2; return `<g class="${on ? 'c-souffle' : ''}" style="transform-origin:${n1(cx)}px ${n1(cy)}px">${ci(cx, cy, r, F)}${ci(cx, cy, r * .72, K)}</g>` + ci(cx, cy, r * .14, R); },
    },
    pas: {
      nuit(x, y, w, h, { k, n }) { const c = Math.max(1, n), e = w / c, l = Math.max(2, Math.min(9, e * .5)), H = Math.min(h, 44), b = y + (h + H) / 2; return c > w / 4 ? D.regle.nuit(x, y, w, h, { p: k / c }) : seq(c, i => ln(x + (i + .5) * e, b, x + (i + .5) * e, b - H, i < k ? i === k - 1 ? R : K : L, l)); },
      trait(x, y, w, h, { k, n }) { const c = Math.max(1, n), m = y + h / 2, r = Math.min(7, w / c * .32), X = i => (c > 1 ? x + r + 1 + i * (w - 2 * r - 2) / (c - 1) : x + w / 2); return c > w / 9 ? D.regle.trait(x, y, w, h, { p: k / c }) : ln(X(0), m, X(c - 1), m, L, 1) + (k > 1 ? ln(X(0), m, X(Math.min(k, c) - 1), m, K, 1.4) : '') + seq(c, i => ci(X(i), m, r, i < k ? i === k - 1 ? R : K : P, i < k ? '' : `stroke="${L}" stroke-width="1.2"`)); },
    },
    courbe: {
      nuit(x, y, w, h, { v, n }) { const e = w / n, b = y + h - 2; return seq(n, i => { const H = i < v.length ? Math.max(3, borne(v[i]) * (h - 8)) : 5; return ln(x + (i + .5) * e, b, x + (i + .5) * e, b - H, i === v.length - 1 ? R : i < v.length ? K : L, Math.max(1.4, Math.min(4, e * .45))); }) + ln(x, b + 1, x + w, b + 1, L, 1); },
      trait(x, y, w, h, { v, n }) { const b = y + h - 6, X = i => x + 5 + i * (w - 10) / n, Y = c => b - borne(c) * (h - 14), p = [[X(0), Y(v.haut ?? 1)], ...v.map((c, i) => [X(i + 1), Y(c)])], d = p.at(-1); return ln(x, b, x + w, b, L, 1) + pa(p.map((q, i) => `${i ? 'L' : 'M'}${q.map(n1).join(' ')}`).join(''), K, 1.6) + ln(...d, X(n), b, L, 1, 'stroke-dasharray="2 5"') + ci(...d, 5, R); },
      masse(x, y, w, h, { v, n }) { const saut = Math.max(1, Math.ceil(n / Math.max(6, Math.floor(w / 12)))), c = Math.ceil(n / saut), e = (w + 1.5) / c; return seq(c, i => { const j = Math.min(n - 1, i * saut + saut - 1), auj = v.length - 1 <= j && v.length - 1 > j - saut, q = auj ? v.at(-1) : v[j]; const H = auj || j < v.length ? Math.max(4, borne(q) * h) : 5; return re(x + i * e, y + h - H, e - 1.5, H, auj ? R : j < v.length ? K : F); }); },
    },
    frise: {
      nuit(x, y, w, h, { j, dus, n }) { const b = y + Math.min(h - 2, h / 2 + 22), H = Math.min(44, h - 8), X = d => x + 2 + d / n * (w - 4); return seq(n + 1, d => ln(X(d), b, X(d), b - (d % 7 ? H * .28 : H * .45), L, 1.2)) + dus.map(d => ln(X(d), b, X(d), b - H * .75, K, 4)).join('') + ln(X(j), b, X(j), b - H, R, 5); },
      trait(x, y, w, h, { j, dus, n }) { const c = y + h / 2, X = d => x + 8 + d / n * (w - 16); return ln(x, c, x + w, c, L, 1) + dus.map(d => ci(X(d), c, 5, P, `stroke="${K}" stroke-width="1.2"`)).join('') + ci(X(j), c, 7, R); },
      masse(x, y, w, h, { j, dus, dow }) { const l = Math.max(2, Math.min(5, Math.floor(h / 22))), a = (w + 2) / 7, b = (h + 2) / l; return seq(l * 7, i => re(x + i % 7 * a, y + Math.floor(i / 7) * b, a - 2, b - 2, i - dow === j ? R : dus.includes(i - dow) ? K : F)); },
    },
    onde: {
      nuit(x, y, w, h, { on }) { const n = Math.max(7, Math.floor(w / 6)), c = y + h / 2; return seq(n, i => { const v = Math.max(3, h * .48 * Math.max(0, Math.sin(Math.PI * i / (n - 1))) ** .8 * (.35 + .65 * Math.abs(Math.sin(i * 2.1 + .6)))); return ln(x + 1 + i * (w - 2) / (n - 1), c - v, x + 1 + i * (w - 2) / (n - 1), c + v, on ? K : L, 2.4); }) + (on ? ln(x + w / 2, y, x + w / 2, y + h, R, 2.5) : ''); },
      trait(x, y, w, h, { on }) { const c = y + h / 2; let d = ''; for (let a = 0; a <= w; a += 2) d += `${a ? 'L' : 'M'}${n1(x + a)} ${n1(c + h * .46 * Math.sin(Math.PI * a / w) * Math.sin(a * .21))}`; return pa(d, on ? K : L, 1.4) + ci(x + w / 2, c + h * .46 * Math.sin(w / 2 * .21), 5, R); },
      masse(x, y, w, h, { on }) { const n = Math.max(5, Math.floor(w / 18)), e = (w + 3) / n, c = y + h / 2; return seq(n, i => { const v = Math.max(6, h * .5 * Math.sin(Math.PI * (i + .5) / n) * (.4 + .6 * Math.abs(Math.sin(i * 2.1 + .6)))); return re(x + i * e, c - v, e - 3, 2 * v, on ? i === Math.floor(n / 2) ? R : K : F); }); },
    },
    sillons: {
      nuit(x, y, w, h, { src } = {}) { const r = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2; return ci(cx, cy, r, K) + [.92, .84, .76, .68, .6, .52].map(q => vide(cx, cy, r * q, G, 1)).join('') + (src ? pochette(cx, cy, r * .5, src) : ci(cx, cy, r * .34, R)) + ci(cx, cy, r * .05, P); },
      trait(x, y, w, h, { src } = {}) { const r = Math.min(w, h) / 2 - 5, cx = x + w / 2, cy = y + h / 2; return [1, .84, .68, .52].map((q, i) => vide(cx, cy, r * q, i ? L : K, i ? 1 : 1.4)).join('') + (src ? pochette(cx, cy, r * .5, src) : '') + ci(cx, cy, 5, R); },
      masse(x, y, w, h, { src } = {}) { const r = Math.min(w, h) / 2, cx = x + w / 2, cy = y + h / 2; return ci(cx, cy, r, K) + (src ? pochette(cx, cy, r * .6, src) : ci(cx, cy, r * .4, R)) + ci(cx, cy, r * .08, P); },
    },
    // Regarder au loin : des lettres de plus en plus petites, comme chez l'ophtalmo ; en Trait fin, l'horizon.
    loin: {
      nuit(x, y, w, h) { const cx = x + w / 2, u = Math.min(h / 102, w / 110); return ['R', 'EG', 'ARD', 'ERLOIN'].map((t, i) => mot(cx, y + u * [42, 68, 87, 99][i], [...t].join(' '), i === 3 ? R : K, n1(u * [52, 27, 17, 10][i]), 'font-weight="700"')).join(''); },
      trait(x, y, w, h) { const c = y + h * .72, r = Math.min(w / 2, h * .62) - 5, cx = x + w / 2; return pa(`M${n1(cx - r)} ${n1(c)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(cx + r)} ${n1(c)}`, K, 1.4) + seq(4, i => ln(x + i * w * .09, c + i * h * .08, x + w - i * w * .09, c + i * h * .08, i ? L : K, 1)) + ci(cx, c - r, 5, R); },
    },
    noeuds: {
      nuit(x, y, w, h) { const a = [[.5, .12], [.16, .5], [.5, .5], [.84, .5], [.32, .9], [.68, .9]].map(([u, v]) => [x + u * w, y + v * h]), s = Math.min(9, h * .1); return [[0, 1], [0, 2], [0, 3], [2, 4], [2, 5]].map(([i, j]) => ln(...a[i], ...a[j], K, 1.5)).join('') + a.map(([u, v], i) => re(u - s * 1.7, v - s, s * 3.4, s * 2, i ? P : R, `stroke="${i ? K : R}" stroke-width="1.5"`)).join(''); },
      trait(x, y, w, h) { const a = [[.5, .12], [.16, .5], [.5, .5], [.84, .5], [.32, .9], [.68, .9]].map(([u, v]) => [x + u * w, y + v * h]); return [[0, 1], [0, 2], [0, 3], [2, 4], [2, 5]].map(([i, j]) => ln(...a[i], ...a[j], L, 1)).join('') + a.map(([u, v], i) => ci(u, v, 5, i ? P : R, i ? `stroke="${K}" stroke-width="1.2"` : '')).join(''); },
      masse(x, y, w, h) { const a = (h - 4) / 3; return re(x, y, w, a, R) + seq(3, i => re(x + i * (w + 2) / 3, y + a + 2, (w + 2) / 3 - 2, a, K)) + seq(2, i => re(x + i * (w + 2) / 2, y + 2 * a + 4, (w + 2) / 2 - 2, a, F)); },
    },
    tangram: {
      nuit(x, y, w, h, s, id = 'nuit') {
        const q = s.m.polys.flat(), X = q.map(a => a[0]), Y = q.map(a => a[1]), x0 = Math.min(...X), y0 = Math.min(...Y), l = Math.max(...X) - x0, H = Math.max(...Y) - y0, u = Math.min((w - 4) / l, (h - 4) / H), ox = x + (w - l * u) / 2, oy = y + (h - H * u) / 2;
        const pts = p => { const cx = p.reduce((a, b) => a + b[0], 0) / p.length, cy = p.reduce((a, b) => a + b[1], 0) / p.length; return p.map(([a, b]) => `${n1(ox + (cx + (a - cx) * .94 - x0) * u)},${n1(oy + (cy + (b - cy) * .94 - y0) * u)}`).join(' '); };
        const f = (p, fond, c, e) => `<polygon points="${pts(p)}" fill="${fond}" stroke="${c}" stroke-width="${e}" stroke-linejoin="round"/>`;
        return s.vides.map(p => f(p, id === 'masse' ? F : 'none', id === 'masse' ? F : L, 1)).join('') + s.posees.map((q, i) => (id === 'trait' ? f(q.p, 'none', i ? K : R, 1.4) : f(q.p, i ? id === 'nuit' && i % 3 === 1 ? G : K : R, K, 0))).join('');
      },
      trait: (...a) => D.tangram.nuit(...a, 'trait'), masse: (...a) => D.tangram.nuit(...a, 'masse'),
    },
    // Rangées : un nom, puis des jours cochés (habitudes) ou une part (dépenses).
    rangs: {
      nuit(x, y, w, h, d, id = 'nuit') { const { l, e, n } = d, X0 = x + d.nom, W = w - d.nom; return l.map((r, i) => { const c = y + (i + .5) * e; if (r.q !== undefined) { const k = Math.max(1, Math.round(r.q * W / 6)); return id === 'trait' ? ln(X0, c, X0 + W, c, L, 1) + ln(X0, c, X0 + Math.max(5, r.q * (W - 5)), c, K, 1.8) + ci(X0 + Math.max(5, r.q * (W - 5)), c, 4.5, i ? K : R) : id === 'masse' ? re(X0, y + i * e, W * Math.max(.04, r.q), e - 2, i ? K : R) : seq(k, j => ln(X0 + 1.5 + j * 6, c - 7, X0 + 1.5 + j * 6, c + 7, i ? K : R, 3)); }
        const f = r.faits.slice(-n), p = W / n; return f.map((on, j) => { const a = X0 + (j + .5) * p, auj = j === n - 1; if (id === 'masse') return re(X0 + j * p, y + i * e, p - 2, e - 2, on ? auj ? R : K : F); if (id === 'trait') return (on && f[j + 1] ? ln(a, c, a + p, c, K, 1.2) : '') + (on ? ci(a, c, 4, auj ? R : K) : ci(a, c, 1.5, auj ? R : G)); return on ? ln(a + 2, c - 10, a - 2, c + 10, auj ? R : K, 3.4, 'stroke-linecap="round"') : ci(a, c + 7, 1.8, auj ? R : L); }).join(''); }).join(''); },
      trait: (...a) => D.rangs.nuit(...a, 'trait'), masse: (...a) => D.rangs.nuit(...a, 'masse'),
    },
  };
  // Bonjour : la journée de 0 h à 24 h.
  D.jour = {
    nuit(x, y, w, h, { p }) { const b = y + h - 18, H = Math.min(30, h - 26), n = 96, k = p * n; return seq(n + 1, i => { const X = x + i * w / n; return ln(X, b, X, b - (i % 24 ? i % 4 ? H * .3 : H * .6 : H), i <= k ? K : L, i % 24 ? 1.2 : 2); }) + ln(x + p * w, b - H - 8, x + p * w, b + 4, R, 2.5) + ci(x + p * w, b - H - 8, 4, R) + (w < 200 ? [0, 12, 24] : [0, 6, 12, 18, 24]).map((v, i) => `<text x="${n1(x + v * w / 24)}" y="${n1(y + h - 2)}" text-anchor="${v ? v < 24 ? 'middle' : 'end' : 'start'}" font-size="12" fill="${G}">${v} h</text>`).join(''); },
    trait(x, y, w, h, { p }) { const A = Math.min(46, h * .38), c = y + h / 2 + A * .1, f = a => c + A * Math.cos(a / w * 2 * Math.PI), d = (u, v) => { let s = ''; for (let a = u; a <= v; a += 3) s += `${s ? 'L' : 'M'}${n1(x + a)} ${n1(f(a))}`; return s; }; return ln(x, c + A * .3, x + w, c + A * .3, L, 1) + pa(d(p * w, w), L, 1) + pa(d(0, p * w), K, 1.5) + ci(x + p * w, f(p * w), 5, R); },
  };
  const des = f => ({ nuit: (...a) => f('nuit', ...a), trait: (...a) => f('trait', ...a), masse: (...a) => f('masse', ...a) });
  D.jardin = des((id, x, y, w, h, { k, n }) => {
    const e = w / n, b = y + h - 4;
    if (id === 'masse') return seq(n, i => { const H = i < k ? h * [.72, 1, .58, .86, .66, .94][i % 6] : 5; return re(x + i * (w + 2) / n, y + h - H, (w + 2) / n - 2, H, i < k ? i === k - 1 ? R : K : F); });
    return ln(x, b, x + w, b, id === 'trait' ? L : K, id === 'trait' ? 1 : 2) + seq(n, i => {
      const c = x + (i + .5) * e, H = Math.min(h - 14, e * 2.6) * [.72, 1, .6, .88, .7, .94][i % 6], f = Math.min(e * .34, H * .3), ici = i === k - 1;
      if (i >= k) return ln(c, b, c, b - 7, L, id === 'trait' ? 1 : 3);
      if (id === 'trait') return ln(c, b, c, b - H, K, 1.2) + pa(`M${n1(c)} ${n1(b - H * .45)}q${n1(f)} ${n1(-f * .2)} ${n1(f)} ${n1(-f)}M${n1(c)} ${n1(b - H * .3)}q${n1(-f)} ${n1(-f * .2)} ${n1(-f)} ${n1(-f)}`, K, 1.2) + ci(c, b - H, 4.5, ici ? R : P, ici ? '' : `stroke="${K}" stroke-width="1.2"`);
      return ln(c, b, c, b - H, K, 3) + [.35, .58, .81].map(q => ln(c, b - H * q, c + f, b - H * q - f * .8, K, 2.4) + ln(c, b - H * q, c - f, b - H * q - f * .8, K, 2.4)).join('') + ln(c, b - H, c, b - H - 6, ici ? R : K, 3);
    });
  });
  // Le mois en cases : plus la case est haute, plus la journée a coûté ; la plus chère est rouge.
  D.mois = des((id, x, y, w, h, { j, fin, dow, max, gi }) => {
    const l = Math.ceil((dow + j.length) / 7), a = (w + 2) / 7, b = (h + 2) / l;
    return j.map((v, i) => {
      const X = x + (dow + i) % 7 * a, Y = y + Math.floor((dow + i) / 7) * b, q = v ? Math.max(.2, v / max) : 0, c = i === gi && v ? R : K;
      if (id === 'trait') { const r = Math.min(a, b) * .42; return i >= fin && !v ? ci(X + a / 2, Y + b / 2, 1.2, L) : vide(X + a / 2, Y + b / 2, Math.max(1.6, r * Math.max(.3, q)), v ? c : L, 1.2) + (c === R ? ci(X + a / 2, Y + b / 2, r * .45, R) : ''); }
      return re(X, Y, a - 2, b - 2, F) + (v ? re(X, Y + (b - 2) * (1 - q), a - 2, (b - 2) * q, c) : '');
    }).join('');
  });
  D.de = des((id, x, y, w, h) => {
    const c = Math.min(w, h, 190), a = x + (w - c) / 2, b = y + (h - c) / 2, u = c / 3;
    if (id === 'masse') return seq(9, i => re(x + i % 3 * (w + 2) / 3, y + Math.floor(i / 3) * (h + 2) / 3, (w + 2) / 3 - 2, (h + 2) / 3 - 2, i === 4 ? R : i % 2 ? F : K));
    return re(a + 1, b + 1, c - 2, c - 2, 'none', `rx="${id === 'trait' ? c * .18 : c * .06}" stroke="${K}" stroke-width="${id === 'trait' ? 1.2 : 2}"`) + [0, 2, 4, 6, 8].map(i => { const X = a + c / 2 + (i % 3 - 1) * u * .82, Y = b + c / 2 + (Math.floor(i / 3) - 1) * u * .82; return id === 'trait' ? ci(X, Y, u * .16, i === 4 ? R : 'none', i === 4 ? '' : `stroke="${K}" stroke-width="1.2"`) : ci(X, Y, u * .23, i === 4 ? R : K); }).join('');
  });
  // Fenêtre d'ambiance : la pluie penche, la forêt se dresse, la cheminée ondule.
  D.fenetre = des((id, x, y, w, h, { scene }) => {
    const n = Math.max(6, Math.floor(w / (id === 'masse' ? 20 : 11))), e = w / n, haut = i => .35 + .6 * Math.abs(Math.sin(i * 2.3 + .7)), ici = Math.floor(n * .62);
    return seq(n, i => {
      const c = i === ici ? R : i % 3 === 1 ? id === 'masse' ? F : L : K, X = x + (i + .5) * e, H = haut(i) * h, l = id === 'trait' ? 1.2 : id === 'masse' ? e - 2 : 3;
      if (scene === 'Forêt') return id === 'masse' ? re(X - e / 2, y + h - H, l, H, c) : ln(X, y + h, X, y + h - H, c, l) + (id === 'trait' && i === ici ? ci(X, y + h - H + 5, 5, R) : '');
      if (scene === 'Cheminée') { const q = Math.sin(Math.PI * (i + .5) / n) * H; return id === 'masse' ? re(X - e / 2, y + h - Math.max(5, q), l, Math.max(5, q), c) : pa(`M${n1(X)} ${n1(y + h)}q${n1(e * .5)} ${n1(-q / 4)} 0 ${n1(-q / 2)}t0 ${n1(-q / 2)}`, c, l); }
      const Y = y + (h - H * .5) * ((i * .37) % 1); return id === 'masse' ? re(X - e / 2, Y, l, H * .5, c) : ln(X + e * .4, Y, X - e * .4, Y + H * .5, c, l, 'stroke-linecap="round"');
    });
  });
  D.mosaique = des((id, x, y, w, h, { ok }) => {
    const n = ok.length, c = Math.ceil(Math.sqrt(n * (id === 'masse' ? 1 : 1.2))), l = Math.ceil(n / c), t = Math.min(w / c, h / l), a = id === 'masse' ? w / c : t, b = id === 'masse' ? h / l : t, x0 = x + (w - a * c) / 2, y0 = y + (h - b * l) / 2, der = ok.lastIndexOf(true);
    return seq(n, i => { const X = x0 + i % c * a, Y = y0 + Math.floor(i / c) * b; return id === 'masse' ? re(X, Y, a - 2, b - 2, ok[i] ? i === der ? R : K : F) : re(X + 2, Y + 2, a - 5, b - 5, ok[i] ? id === 'trait' ? 'none' : i === der ? R : K : 'none', `stroke="${ok[i] ? i === der ? R : K : L}" stroke-width="${id === 'trait' ? 1.2 : 1.6}"`) + (id === 'trait' && i === der ? ci(X + a / 2 - .5, Y + b / 2 - .5, 5, R) : ''); });
  });
  D.assiette = des((id, x, y, w, h) => {
    const r = Math.min(h / 2 - 1, w / 2.9), cx = x + w / 2, cy = y + h / 2, a = r * 1.28, e = id === 'trait' ? 1.2 : 2.4;
    if (id === 'masse') return ci(cx, cy, r, K) + ci(cx, cy, r * .62, P) + ci(cx, cy, r * .3, R);
    return vide(cx, cy, r, K, e) + (id === 'trait' ? vide(cx, cy, r * .64, L, 1) + ci(...pol(cx, cy, r, 55), 5, R) : seq(48, i => ray(cx, cy, r * .62, r * .74, i * 7.5, L, 1.6)) + ci(cx, cy, r * .16, R))
      + ln(cx + a, cy - r * .8, cx + a, cy + r * .8, K, e) + ln(cx - a, cy - r * .3, cx - a, cy + r * .8, K, e) + [-1, 0, 1].map(k => ln(cx - a + k * r * .11, cy - r * .8, cx - a + k * r * .11, cy - r * .3, K, e)).join('') + ln(cx - a - r * .11, cy - r * .3, cx - a + r * .11, cy - r * .3, K, e);
  });
  const CARRE = new Set(['anneau', 'horloge', 'souffle', 'sillons', 'tangram', 'loin', 'de']);
  const PLEIN = new Set(['anneau', 'regle', 'pas', 'jour']); // Pleine masse : ces graphiques remplissent la carte

  // Une très grande carte est dessinée en plus petit puis agrandie d'un bloc : les textes et les boutons grandissent avec elle.
  function poser(t, f, w, h) {
    const z = Math.max(1, Math.min(w / 600, h / 380, 2)), n = composer(t, f, w / z, h / z);
    if (z > 1) n.style.cssText = `left:0;top:0;width:${w / z}px;height:${h / z}px;border-radius:0;transform:scale(${z});transform-origin:0 0`;
    return n;
  }

  // ——— Le moteur ———
  function composer(t, f, w, h) {
    const cs = getComputedStyle(document.documentElement);
    police = cs.getPropertyValue('--cl') || 'sans-serif';
    const racine = el('div', 'inset:0'), textes = [], pieces = [];
    racine.className = `c-carte${t.id === 'masse' && f.fond ? ` c-${f.fond}` : ''}`;
    let dessin = '';
    const m = w < 200 ? 15 : 18, petit = w < 250, grand = h >= 260, moyen = !petit && !grand;
    const [kind, data] = f.d ?? [];
    const trace = (k, ...a) => { dessin += (D[k][t.id] ?? D[k].nuit)(...a); };
    // Un texte sur une ligne ; trop long, il finit par « … ».
    const txt = (x, y, l, s, c, o = {}) => {
      if (!c || l < 8) return null;
      const n = el('div', `left:${n1(x)}px;top:${n1(y)}px;width:${n1(l)}px;height:${Math.ceil(s * 1.24) * (o.lignes ?? 1)}px;font-size:${s}px;line-height:${Math.ceil(s * 1.24)}px;font-weight:${o.g ?? t.corps};color:${o.c ?? K};text-align:${o.a ?? 'left'};letter-spacing:${o.e ?? 0}em`, c);
      if (o.lignes > 1) { n.className = 'c-l'; n.style.webkitLineClamp = o.lignes; }
      textes.push(n); return n;
    };
    const titre = (l = w - 2 * m, x = m, a) => txt(x, 13, l, 14, f.titre, { g: t.titre, a });
    const tailleGros = (l, max, mini = 18) => { if (!f.gros) return 0; let s = max; while (s > mini && large(f.gros, s, t.gros, t.serre) + (f.unite ? large(f.unite, s * .42, 500) + 5 : 0) + 3 > l) s--; return s; };
    const H = s => Math.ceil(s * 1.24);
    // Le chiffre : y est le bas de ses chiffres (la ligne de texte descend un peu plus bas).
    const gros = (x, bas, l, s, a) => { if (!f.gros || l < 20) return; const n = txt(x, bas - H(s) + s * .24, l, s, f.gros, { g: t.gros, e: t.serre, a }); if (n) { n.classList.add('c-gros'); if (f.unite) n.append(el('small', `font-size:${Math.round(s * .42)}px`, f.unite)); } };
    const sous = (x, y, l, o = {}) => { if (!f.sous) return false; const tient = large(f.sous, 13, 400) + 2 <= l; if (!tient && o.sinon) return false; return !!txt(x, y, l, 13, f.sous, { g: 400, c: G, ...o }); };
    const lBouton = f.action ? Math.max(44, Math.ceil(large(f.action.t, 14, 700)) + 36) : 0;
    const bouton = (x, y, l) => { const b = el('button', `left:${n1(x)}px;top:${n1(y)}px;width:${n1(Math.min(lBouton, l))}px`, f.action.t); b.type = 'button'; b.className = 'c-go'; b.disabled = !!f.action.off; if (f.action.nom) b.ariaLabel = f.action.nom; b.addEventListener('click', f.action.fn); pieces.push(b); };
    // La liste : des cases à cocher (les vraies), ou de simples lignes.
    const liste = (x, y, l, H0) => {
      const pas = t.id === 'masse' ? 32 : 30, n = Math.min(f.liste.length, Math.max(1, Math.floor((H0 + 4) / pas)));
      const e = Math.min(t.id === 'masse' ? 56 : 38, H0 / n);
      f.liste.slice(0, n).forEach((r, i) => {
        const b = el(r.fn ? 'button' : 'div', `left:${n1(x)}px;top:${n1(y + i * e)}px;width:${n1(l)}px;height:${n1(Math.min(e, t.id === 'masse' ? e - 2 : 44))}px`);
        if (r.fn) { b.type = 'button'; b.ariaLabel = `${folvaLocale === 'fr-FR' ? 'Cocher' : 'Tick'} « ${r.t} »`; b.addEventListener('click', r.fn); }
        b.className = `c-rang${r.ok ? ' c-ok' : ''}${r.nue ? ' c-nue' : ''}`;
        b.append(el('i'), el('span', '', r.t), ...(r.h ? [el('small', '', r.h)] : []));
        pieces.push(b);
      });
    };
    const rangs = (x, y, l, H0, bord) => {
      const n = Math.min(f.rangs.length, Math.max(1, Math.floor(H0 / (t.id === 'masse' ? 30 : 26)))), e = Math.min(t.id === 'masse' ? 90 : 44, H0 / n), r = f.rangs.slice(0, n), montant = r[0].v !== undefined;
      const nom = Math.min(l * (montant ? 1 : .5), Math.max(...r.map(q => large(q.t, 14, t.corps) + (q.v ? large(q.v, 14, 700) + 12 : 0))) + 14);
      r.forEach((q, i) => { const Y = y + (i + .5) * e - 9, lv = q.v ? large(q.v, 14, 700) + 4 : 0; txt(x, Y, nom - 14 - (lv ? lv + 6 : 0), 14, q.t); if (q.v) txt(x + nom - 12 - lv, Y, lv, 14, q.v, { g: 700, a: 'right' }); });
      if (l - nom >= 30) trace('rangs', x, y, l + (bord ?? 0), e * n, { l: r, e, nom, n: Math.max(3, Math.min(14, Math.floor((l + (bord ?? 0) - nom) / (petit ? 11 : 14)))) });
    };
    const tuiles = (x, y, l, H0) => {
      const bord = t.id === 'masse', g = bord ? 2 : 8, k = f.tuiles.length;
      let c = 1; for (let i = 1; i <= k; i++) { const T0 = Math.min((l + g) / i - g, (H0 + g) / Math.ceil(k / i) - g), T1 = Math.min((l + g) / c - g, (H0 + g) / Math.ceil(k / c) - g); if (T0 > T1) c = i; }
      const L0 = (l + g) / c - g, H1 = (H0 + g) / Math.ceil(k / c) - g, T0 = Math.min(L0, H1), lc = bord ? L0 : Math.min(L0, T0 * 1.5), hc = bord ? H1 : Math.min(H1, 110);
      f.tuiles.forEach((q, i) => {
        const b = el(q.href ? 'a' : 'button', `left:${n1(x + i % c * (bord ? L0 + g : (l - lc) / Math.max(1, c - 1) > lc + 40 ? lc + 40 : c > 1 ? (l - lc) / (c - 1) : 0))}px;top:${n1(y + Math.floor(i / c) * (hc + g))}px;width:${n1(lc)}px;height:${n1(hc)}px`);
        if (q.href) Object.assign(b, { href: q.href, target: '_blank', rel: 'noopener noreferrer' }); else { b.type = 'button'; b.addEventListener('click', q.fn); if (q.on !== undefined) b.setAttribute('aria-pressed', String(q.on)); }
        b.ariaLabel = q.t; b.className = 'c-tuile';
        if (q.ico) { const s = svg(24, 24, `<g fill="none" stroke="currentColor" stroke-width="${t.id === 'trait' ? 1.2 : 2}" stroke-linecap="round" stroke-linejoin="round">${q.ico}</g>`); b.append(s); } else b.append(el('b', `font-size:${Math.round(Math.min(26, hc * .42))}px`, q.l));
        if (hc >= 62 && lc >= 46) b.append(el('span', '', q.court ?? q.t));
        pieces.push(b);
      });
    };
    // Les échéances (abonnements) : la frise en haut, puis un prélèvement par ligne, avec sa date et son prix.
    const echeances = (x, y, l, H0) => {
      const masse = t.id === 'masse', tete = masse ? Math.min(150, H0 * .46) : Math.min(64, H0 * .3), y0 = y + tete + (masse ? 2 : 12), place = H0 - (y0 - y);
      const n = Math.min(f.echeances.length, Math.max(1, Math.floor(place / 28))), e = Math.min(masse ? 60 : 38, place / n), r = f.echeances.slice(0, n), g = masse ? m : 0, x1 = x + g + (masse ? 0 : 18), x2 = x + l - g;
      const lp = Math.max(...r.map(q => large(q.v, 14, 700))) + 4, ld = Math.max(...r.map(q => large(q.d, 13, 400))) + 4;
      trace(kind, x, y, l, tete, data);
      r.forEach((q, i) => {
        const Y = y0 + i * e, c = Y + e / 2, on = masse && !i, encre = on ? 'var(--sur-r)' : K;
        if (masse) dessin += re(x, Y, l, e - 2, on ? R : F);
        else dessin += (i ? ln(x, Y, x + l, Y, L, 1) : '') + (t.id === 'trait' ? ci(x + 6, c, 4.5, i ? P : R, i ? `stroke="${K}" stroke-width="1.2"` : '') : ln(x + 3, c - 8, x + 3, c + 8, i ? K : R, 4));
        txt(x1, c - 10, x2 - lp - ld - 24 - x1, 14, q.t, { c: encre });
        txt(x2 - lp - 12 - ld, c - 9, ld, 13, q.d, { g: 400, c: on ? encre : G, a: 'right' });
        txt(x2 - lp, c - 10, lp, 14, q.v, { g: 700, a: 'right', c: encre });
      });
    };
    const zone = (x, y, l, H0, bord) => { // la grande place : liste, rangées, tuiles, image ou graphique
      if (l < 24 || H0 < 18) return;
      if (f.echeances) return echeances(x, y, l, H0);
      if (f.liste?.length) return liste(x, y, l, H0);
      if (f.rangs?.length) return rangs(x, y, l, H0, bord);
      if (f.tuiles) return tuiles(x, y, l, H0);
      if (f.images) {
        const n = Math.min(f.images.length, Math.max(1, Math.round(l / Math.max(56, H0 * .8)))), g = t.id === 'masse' ? 2 : 8, e = (l + g) / n;
        return f.images.slice(0, n).forEach((im, i) => { const N = im(); N.classList.add('c-image'); N.style.cssText += `;left:${n1(x + i * e)}px;top:${n1(y)}px;width:${n1(e - g)}px;height:${n1(H0)}px;right:auto;bottom:auto`; pieces.push(N); });
      }
      if (kind) trace(kind, x, y, l, H0, data);
    };
    const plein = !!(f.liste?.length || f.rangs?.length || f.tuiles || f.images || kind);
    const paragraphe = (x, y, l, H0, s) => { const n = Math.max(1, Math.floor(H0 / H(s))); return txt(x, y, l, s, f.nom, { g: t.nom, lignes: n, e: -.015 }); };

    // Pleine masse, graphique qui remplit la carte : les textes changent de couleur là où l'aplat passe dessous.
    if (t.id === 'masse' && kind && PLEIN.has(kind)) {
      const p = borne(data.p ?? data.k / Math.max(1, data.n)), cote = !petit && kind !== 'anneau';
      const serre = f.action && petit, by = h - 13 - 44, bas = serre ? by - 12 : h - 15, lib = w - 2 * m - (f.action && !petit ? lBouton + 14 : 0);
      titre();
      if (f.gros) { const s = tailleGros(lib, Math.min(t.tailles[petit ? 0 : grand ? 2 : 1] * 1.1, bas - (f.sous ? 62 : 44))); gros(m, bas, lib, s); if (f.sous && bas - s - 24 > 32) sous(m, bas - s - 22, lib, { c: K }); }
      else if (f.nom) { paragraphe(m, 40, lib, bas - 40 - (f.sous ? 20 : 0), petit ? 19 : 26); sous(m, bas - 14, lib, { c: K }); }
      if (f.action) serre ? bouton(m, by, w - 2 * m) : bouton(w - m - lBouton, by, lBouton);
      const aplat = el('div', `inset:0;clip-path:inset(${cote ? `0 ${n1(100 - p * 100)}% 0 0` : `${n1(100 - p * 100)}% 0 0 0`})`); aplat.className = 'c-aplat'; aplat.setAttribute('aria-hidden', 'true');
      aplat.append(...textes.map(n => n.cloneNode(true)));
      racine.append(...textes, aplat, ...pieces);
      return racine;
    }

    if (f.centre) { // le chiffre au milieu du graphique
      const col = !petit && !grand && f.action, bas = f.action && (grand || (petit && h >= w + 40)) ? 60 : 0, marge = petit ? 13 : 16;
      const l = col ? Math.min(h - 2 * marge, w - 2 * m - Math.max(lBouton, 60) - 14) : w - 2 * marge, haut = grand && !petit ? 40 : marge, H0 = h - haut - marge - bas, c = Math.min(l, H0), x = col ? w - marge - c : (w - c) / 2, y = haut + (H0 - c) / 2;
      trace(kind, x, y, c, c, data);
      const s = tailleGros(c * .6, c * .27, 13), cy = y + c / 2;
      if (f.gros) { gros(x + c * .17, cy + s * .36 - (f.sous && c > 100 ? 5 : 0), c * .66, s, 'center'); if (f.sous && c > 100) sous(x + c * .2, cy + s * .42, c * .6, { a: 'center', sinon: 1 }); }
      if (col) { titre(w - c - 2 * m - marge); bouton(m, h - 16 - 44, lBouton); }
      else { if (grand && !petit) titre(); if (bas) bouton((w - lBouton) / 2 > m ? (w - Math.min(lBouton, w - 2 * m)) / 2 : m, h - 14 - 44, w - 2 * m); }
      racine.append(svg(w, h, dessin), ...textes, ...pieces);
      return racine;
    }

    if (t.id === 'masse') { // l'aplat va d'un bord à l'autre
      const bord = !['souffle', 'sillons', 'assiette', 'horloge', 'tangram', 'loin'].includes(kind);
      if (f.nom && !f.gros) {
        const pied = f.action ? 70 : f.sous ? 40 : 14, moitie = plein && !petit && !grand ? w * .46 : 0;
        titre(w - 2 * m - moitie);
        const dessous = plein && (grand || (petit && !f.action && h >= 170)), Hn = dessous ? Math.min(H(petit ? 19 : 30) * (petit && large(f.nom, 19, 700) < w - 2 * m ? 1 : 2), (h - 40 - pied) * .5) : h - 38 - pied;
        paragraphe(m, 36, w - 2 * m - moitie, Hn, petit ? 19 : grand ? 28 : 23);
        if (f.action) { bouton(m, h - 13 - 44, w - 2 * m - moitie); if (w - moitie - lBouton - 3 * m > 60) sous(m + lBouton + 14, h - 13 - 31, w - moitie - lBouton - 2 * m - 14); } else sous(m, h - 30, w - 2 * m - moitie);
        if (moitie) zone(w - moitie + 14, bord ? 0 : 14, moitie - 14 - (bord ? 0 : 14), h - (bord ? 0 : 28)); else if (dessous) zone(bord ? 0 : m, 44 + Hn, w - (bord ? 0 : 2 * m), h - 44 - Hn - pied);
      } else if (moyen && plein) {
        const s = f.gros ? tailleGros(w * .55, 48) : 0, lg = f.gros ? Math.min(w * .58, large(f.gros + (f.unite ?? ''), s, 700, t.serre) + 12) : 0;
        if (f.gros) { gros(m - 2, 14 + s * .84, lg + 6, s); titre(w - lg - 2 * m - 8, m + lg + 8, 'right'); sous(m + lg + 8, 33, w - lg - 2 * m - 8, { a: 'right' }); } else titre();
        const y = f.gros ? 66 : 42, lb = f.action ? lBouton + 2 * m - 4 : 0, listeOu = f.liste?.length || f.rangs?.length;
        zone(listeOu ? m : bord ? 0 : m, y, w - (listeOu ? 2 * m : bord ? 0 : 2 * m) - lb, h - y - (bord && !f.liste?.length ? 0 : 12), f.rangs ? m : 0);
        if (f.action) bouton(w - m - lBouton, h - 13 - 44, lBouton);
      } else {
        titre();
        const pied = f.action ? 68 : 0, l = w - 2 * m;
        if (!plein || (petit && !f.liste?.length && !f.rangs && !f.tuiles && !f.images && h - pied < 185)) { // rien que le chiffre, énorme
          const bas = h - pied - (pied ? 4 : 15), place = bas - 40 - (f.sous && l > 120 ? 20 : 0);
          if (f.gros) { const s = tailleGros(l, Math.min(place / .8, petit ? 128 : grand ? 220 : 120)); gros(m - s * .03, bas, l + 6, s); if (bas - s * .8 - 22 > 34) sous(m, 33, l, { c: f.fond ? K : G }); }
          else sous(m, 38, l);
        } else {
          const s = f.gros ? tailleGros(l * (petit ? 1 : .7), t.tailles[petit ? 0 : 2] * (petit ? .85 : 1)) : 0;
          let y = f.gros ? 40 + s * .84 + 14 : 44;
          if (f.gros) { gros(m - 2, 38 + s * .84, petit || f.echeances ? l + 4 : l * .72, s); if (f.echeances) sous(m + l * .5, 14, l * .5, { a: 'right', sinon: 1 }); else if (!petit) sous(m + l * .72, 16, l * .28, { a: 'right', sinon: 1 }); else if (f.nommer) sous(m, y - 6, l); }
          const listeOu = f.liste?.length || f.rangs?.length;
          if (petit && f.nommer) y += 22;
          zone(listeOu || !bord ? m : 0, y, listeOu || !bord ? l : w, h - y - (pied || (bord && !f.liste?.length ? 0 : 12)), f.rangs ? m : 0);
        }
        if (f.action) bouton(petit ? m : w - m - lBouton, h - 13 - 44, l);
      }
      racine.append(svg(w, h, dessin), ...textes, ...pieces);
      return racine;
    }

    // Nuit et Trait fin.
    const l = w - 2 * m, by = h - 15 - 44, max = t.tailles[petit ? 0 : grand ? 2 : 1];
    if (!f.gros && !f.nom && plein) { // rien à lire que la zone
      const lt = f.sous && !petit ? Math.min(l * .6, large(f.titre, 14, 700) + 12) : l; titre(lt); if (!petit) sous(m + lt, 14, l - lt, { a: 'right' });
      zone(m, 44, l, h - 44 - 16 - (f.action ? 54 : 0)); if (f.action) bouton(m, by, l);
    } else if (moyen) {
      const carre = CARRE.has(kind), min = Math.max(f.action ? lBouton : 0, 104);
      const droite = !plein ? 0 : carre ? Math.min(h - 32, l - min - 16) : f.liste?.length || f.rangs?.length ? Math.min(l - 112, Math.max(l * .66, 150)) : f.tuiles ? l - min - 12 : Math.min(l - min - 18, Math.max(l * .52, 130)), g = l - (droite ? droite + 18 : 0);
      const bas = droite && h >= 150 && large(f.titre, 14, 700) > g ? 28 : 0; // titre plus long que sa colonne : il prend toute la largeur, le dessin passe dessous
      titre(bas ? l : g);
      const s = f.gros ? tailleGros(g, max) : 0;
      if (f.nom) { const pied = f.action ? 70 : 38; paragraphe(m, 38, g, h - 38 - pied, 19); if (f.action) bouton(m, by, g); else sous(m, h - 32, g); }
      else if (f.action) { if (f.gros) gros(m, 38 + s * .84, g + 4, s); sous(m, f.gros ? 38 + s * .84 + 7 : 36, g); bouton(m, by, g); }
      else { gros(m, h - 18, g + 4, s); sous(m, f.gros ? h - 18 - s * .84 - 23 : 36, g); }
      if (droite) zone(w - m - droite, (carre ? 16 : 18) + bas, droite, h - (carre ? 32 : 34) - bas);
    } else {
      titre();
      if (f.nom) {
        const pied = f.action ? 70 : f.sous ? 38 : 16, n = petit ? 17 : 24, libre = h - 38 - pied, avec = plein && libre > (petit ? 120 : 160), Hn = avec ? H(n) * 2 : libre;
        if (avec) zone(m, 46, l, libre - Hn - 18);
        paragraphe(m, avec ? h - pied - Hn - 2 : 38, l, Hn, n);
        if (f.action) { bouton(m, by, l); if (l - lBouton - 14 > 70) sous(m + lBouton + 14, by + 14, l - lBouton - 14); } else sous(m, h - 32, l);
      } else if (petit) {
        const s = f.gros ? tailleGros(l, max) : 0;
        if (f.action) {
          const libre = by - 40, avec = plein && libre > s + 70;
          if (f.gros) gros(m, by - 14, l + 4, Math.min(s, libre - 12)); else sous(m, 36, l);
          if (avec) zone(m, 44, l, libre - s - 24);
          bouton(m, by, l);
        } else {
          const lg = f.gros ? large(f.gros + (f.unite ?? ''), s, t.gros, t.serre) + 12 : 0;
          gros(m, h - 17, l + 4, s);
          const nommer = f.nommer && h >= 150;
          if (nommer) sous(m, h - 17 - s * .84 - 24, l); else if (f.gros ? l - lg >= 40 : true) sous(m + lg, h - 17 - 14, l - lg, { a: f.gros ? 'right' : 'left', sinon: !!f.gros });
          zone(m, 44, l, h - 44 - 17 - (f.gros ? s * .84 : 14) - 14 - (nommer ? 18 : 0));
        }
      } else {
        const lib = l - (f.action ? lBouton + 16 : 0), s = f.gros ? tailleGros(lib, max) : 0, Hp = Math.max(f.action ? 44 : 0, s * .84 + (f.sous ? 24 : 0));
        gros(m, h - 20, lib + 4, s); sous(m, f.gros ? h - 20 - s * .84 - 24 : h - 34, lib);
        if (f.action) bouton(w - m - lBouton, by, lBouton);
        zone(m, 50, l, h - 50 - 20 - Hp - 18);
      }
    }
    racine.append(svg(w, h, dessin), ...textes, ...pieces);
    return racine;
  }

  // ——— Ce que chaque widget montre ———
  const vrai = (ctx, re) => [...ctx.body.querySelectorAll('button,input')].find(x => re.test(x.ariaLabel || x.textContent.trim() || ''));
  const items = (ctx, id) => (Array.isArray(ctx.peer(id)?.items) ? ctx.peer(id).items.filter(Boolean) : []);
  const pl = (n, un, des = `${un}s`) => (n > 1 ? des : un);
  const hm = m => { const v = Math.round(m); return v >= 60 ? `${Math.floor(v / 60)} h ${String(v % 60).padStart(2, '0')}` : `${v} min`; };
  const euros = c => `${(c / 100).toLocaleString(folvaLocale, { maximumFractionDigits: 0 })} €`;
  const ajout = (ctx, t = 'Ajouter') => ({ t, fn: () => ctx.open?.() });
  const PLUS = '<path d="M12 5v14M5 12h14"/>';
  const JOURS = () => Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(folvaLocale, { weekday: 'narrow' }));
  const FICHES = {
    minuteur: s => ({ titre: 'Focus', gros: s.temps, sous: `sur ${s.dur} min`, d: ['anneau', { p: s.part }], centre: true, action: s.go && { t: s.label, fn: () => s.go.click() } }),
    compte: (s, ctx) => (s ? { titre: 'Compte à rebours', gros: String(s.jours), unite: s.jours > 1 ? 'jours' : 'jour', sous: s.titre, d: ['frise', { j: 0, dus: [Math.min(s.jours, 60)], n: Math.max(7, Math.min(60, s.jours)), dow: 0 }], fond: 'rouge', seul: true } : { titre: 'Compte à rebours', sous: 'Aucune date', action: ajout(ctx) }),
    cahier: (s, ctx) => ({ titre: 'Cours', nom: s.vide ? 'Importe ton premier cours' : s.titre, sous: s.vide ? '' : s.meta, d: ['livres', { n: parseInt(s.meta, 10) || 6, on: !s.vide }], action: { t: s.vide ? 'Importer' : 'Reprendre', fn: () => (ctx.body.querySelector('.cahier-livre-open') ?? { click: () => ctx.open?.() }).click() } }),
    semaine: s => ({ titre: 'Temps de focus', gros: hm(s.total), sous: 'cette semaine', d: ['barres', { v: s.j, i: s.auj, noms: JOURS() }] }),
    taches: (s, ctx) => {
      const l = items(ctx, 'taches').filter(x => typeof x.text === 'string'), reste = l.filter(x => !x.done);
      const cocher = x => () => [...ctx.body.querySelectorAll('label')].find(n => n.textContent.trim() === x.text.trim())?.querySelector('input')?.click();
      return reste.length ? { titre: 'Tâches', gros: String(reste.length), sous: 'à faire', liste: reste.map(x => ({ t: x.text, fn: cocher(x) })), listeSeule: true } : { titre: 'Tâches', gros: l.length ? `${l.length}/${l.length}` : '0', sous: l.length ? 'tout est fait' : 'à faire', action: ajout(ctx) };
    },
    revisions: s => ({ titre: 'À revoir', gros: String(s.n), sous: pl(s.n, 'carte'), d: ['pile', { n: s.n }] }),
    cartes: s => ({ titre: 'Flashcards', gros: String(s.n), sous: pl(s.n, 'carte'), d: ['pile', { n: s.n }] }),
    habitudes: (s, ctx) => {
      const l = items(ctx, 'habitudes').filter(x => typeof x.name === 'string'), cle = i => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); return dayKey(d); };
      return l.length ? { titre: 'Habitudes', sous: '', rangs: l.map(x => ({ t: x.name, faits: Array.from({ length: 14 }, (_, i) => (x.days || []).includes(cle(13 - i))) })) } : { titre: 'Habitudes', gros: '0', sous: 'à suivre', action: ajout(ctx) };
    },
    notes: (s, ctx) => { const x = String(ctx.peer('notes')?.text ?? '').trim(); return x ? { titre: 'Notes', nom: x, fond: 'inverse' } : { titre: 'Notes', nom: 'Une idée ?', action: ajout(ctx, 'Écrire'), fond: 'inverse' }; },
    quiz: (s, ctx) => (s ? { titre: 'Quiz', gros: `${s.ok}/${s.tot}`, sous: 'dernier score', d: ['pas', { k: s.ok, n: s.tot }] } : { titre: 'Quiz', nom: 'Teste-toi sur tes cours', action: { t: 'Créer', nom: 'Créer un quiz', fn: () => ctx.open?.() } }),
    raccourcis: (s, ctx) => ({ titre: 'Raccourcis', tuiles: [...items(ctx, 'raccourcis').filter(l => /^https?:\/\//.test(l.url || '')).slice(0, 7).map(l => ({ t: l.label || l.url, l: (l.label || l.url).trim()[0]?.toUpperCase() || '?', href: l.url })), { t: 'Ajouter un raccourci', court: 'Ajouter', ico: PLUS, fn: () => ctx.open?.() }] }),
    respiration: (s, ctx, def) => ({ titre: 'Respiration', gros: s.on ? s.mot || 'Respire' : 'Prêt ?', sous: s.duree, d: ['souffle', { on: s.on }], action: { t: s.on ? 'Arrêter' : 'Commencer', fn: () => def.clic() }, petitSans: true }),
    ambiance: (s, ctx, def, ico) => ({ titre: 'Ambiance', tuiles: s.sons.map(x => ({ t: x.n, ico: ico[x.n], on: x.on, fn: () => x.i?.click() })) }),
    playlist: (s, ctx) => ({ titre: 'Playlist', nom: s.vide ? 'Ajoute ta musique' : s.titre || 'Ta playlist', d: ['sillons', { src: s.src }], ...(s.vide && { action: ajout(ctx) }) }),
    lecture: (s, ctx) => (s ? { titre: 'Lecture', gros: s.pages ? String(Math.round(s.page / s.pages * 100)) : `${s.page}`, unite: s.pages ? '%' : 'p.', sous: s.titre, d: ['regle', { p: s.pages ? s.page / s.pages : 0 }] } : { titre: 'Lecture', sous: 'Aucun livre', action: ajout(ctx) }),
    pause: () => ({ titre: 'Pause', gros: '20', unite: 's', sous: 'au loin', d: ['loin', {}] }),
    heure: () => { const d = new Date(); return { d: ['horloge', { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() }], centre: true, fond: 'inverse' }; },
    guide: s => ({ titre: 'Guide', gros: `${s.k}/${s.n}`, sous: s.titre.replace(/^\d+\s*/, ''), d: ['pas', { k: s.k, n: s.n }] }),
    schemas: s => ({ titre: 'Schémas', nom: s.meta || 'Dessine tes idées', d: ['noeuds', {}] }),
    aujourdhui: s => s && ({ titre: s.nom, gros: String(s.faire.length), unite: s.fait ? `/${s.faire.length + s.fait}` : '', sous: s.faire.length ? 'à faire' : s.fait ? 'tout est fait' : 'rien de prévu', listeSeule: true, liste: s.faire.map(x => ({ t: x.t, h: x.h, nue: !x.i, fn: x.i && !x.i.disabled ? () => x.i.click() : undefined })) }),
    courses: (s, ctx) => s && (s.l.length ? { titre: 'Courses', gros: String(s.n), unite: `/${s.l.length}`, sous: s.n ? 'à prendre' : 'tout est pris', listeSeule: true, liste: s.l.map(x => ({ t: x.n, ok: x.ok })) } : { titre: 'Courses', sous: 'Ta liste est vide', action: ajout(ctx) }),
    repas: (s, ctx) => s && ({ titre: 'Repas', nom: s.ici, sous: s.n ? `${s.n.toLocaleString(folvaLocale)} recettes` : '', d: ['assiette', {}], action: { t: s.tourne ? '…' : 'Tirer', nom: 'Tirer une recette au sort', off: s.tourne || !s.n, fn: () => { const b = () => ctx.body.querySelector('.repas-roulette .primary'); if (!b()) vrai(ctx, /^Surprends-moi$/)?.click(); b()?.click(); } } }),
    reste: (s, ctx) => s && (s.restes ? { titre: 'Reste à vivre', gros: `${s.gros} €`, sous: s.sous, d: ['courbe', { v: s.restes.slice(0, s.fin).map(c => c / s.budget), n: s.N }], action: { t: 'Dire', nom: 'Dire une dépense', fn: () => ctx.body.dire?.() } } : { titre: 'Reste à vivre', sous: 'Pose ton budget du mois', action: { t: 'Mon budget', fn: () => ctx.body.budget?.() } }),
    depenses: s => s && (s.cats.length ? { titre: 'Dépenses', gros: euros(s.total), sous: s.mois, rangs: s.cats.map(([t, c]) => ({ t, v: euros(c), q: c / s.cats[0][1] })) } : { titre: 'Dépenses', gros: '0 €', sous: 'Rien ce mois-ci' }),
    voix: (s, ctx) => s && ({ titre: 'Dire une dépense', ...(s.m ? { gros: s.m, sous: s.nom } : { sous: 'Appuie et parle' }), d: ['onde', { on: true }], action: { t: 'Dire', nom: 'Dire une dépense', fn: () => ctx.body.dire?.() } }),
    jours: s => s && ({ titre: 'Jour par jour', gros: euros(s.max), sous: s.max ? s.le : 'Rien ce mois-ci', d: ['mois', s] }),
    cagnotte: (s, ctx) => s && (s.l.length ? { titre: s.nom, gros: String(s.pct), unite: '%', sous: s.atteint ? 'but atteint' : s.date ? `le ${s.date}` : `${s.mis} sur ${s.but}`, d: ['anneau', { p: s.part }] } : { titre: 'Cagnotte', sous: 'Pose un but', action: { t: 'Créer', nom: 'Créer ma cagnotte', fn: () => ctx.body.creer?.() } }),
    dettes: (s, ctx) => s && (s.l.length ? { titre: 'On se doit', gros: `${s.net < 0 ? '−' : s.net ? '+' : ''}${euros(Math.abs(s.net))}`, sous: s.net > 0 ? 'pour toi' : s.net < 0 ? 'à rendre' : 'vous êtes quittes', rangs: s.l.map(x => ({ t: x.nom, v: `${x.cents < 0 ? '−' : '+'}${euros(Math.abs(x.cents))}`, q: Math.abs(x.cents) / Math.abs(s.l[0].cents) })) } : { titre: 'On se doit', sous: 'Personne ne te doit rien', action: { t: 'Ajouter', fn: () => ctx.body.ajouter?.() } }),
    abos: (s, ctx, def, ico, tout) => s && (s.un ? { titre: 'Abonnements', ...(tout ? { gros: s.an, unite: 'par an', sous: `${s.mois} par mois`, echeances: s.l.map(a => ({ t: a.nom, d: a.next <= s.auj ? 'à confirmer' : Q.dateCourte(a.next), v: Q.argent(a.cents, a.devise) })) } : { gros: s.j ? String(s.j) : '!', unite: s.j ? pl(s.j, 'jour') : '', sous: `${s.nom}, ${s.prix}`, nommer: true }), d: ['frise', { j: s.j, n: Math.max(28, s.j), dow: (new Date().getDay() + 6) % 7, dus: Q.prevision(s.l, Q.plus(s.auj, s.j + 1), Q.plus(s.auj, Math.max(28, s.j))).slice(0, 12).map(x => Q.ecart(s.auj, x.date)) }] } : { titre: 'Abonnements', sous: 'Aucun abonnement suivi', action: ajout(ctx) }),
    dictee: (s, ctx) => s && ({ titre: 'Dictée', nom: s.erreur || (s.ecoute ? s.live || 'Je t’écoute…' : s.texte || 'Parle, ton texte s’écrit tout seul'), d: ['onde', { on: s.ecoute || !!s.texte }], action: { t: s.ecoute ? 'Terminer' : 'Dicter', off: !s.pret, fn: () => ctx.body.querySelector('.dictee-pill button')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })) } }),
    ambiances: (l, ctx) => l && (l.length ? { titre: 'Mes ambiances', images: l.slice(0, 4).map(a => () => { const f = WALLPAPERS.find(x => x.id === a.wall)?.file, n = el('div', f ? `background:url("assets/${f}") center/cover` : `background:${G}`); return n; }), nomBas: l[0].name, action: { t: 'Appliquer', nom: `Appliquer : ${l[0].name}`, fn: () => [...ctx.body.querySelectorAll('button')].find(b => b.ariaLabel === `Appliquer : ${l[0].name}`)?.click() } } : { titre: 'Mes ambiances', sous: 'Garde ton fond et tes sons', action: ajout(ctx) }),
    inspiration: (s, ctx) => { const ph = [...ctx.body.querySelectorAll('.insp img')].filter(i => i.src).slice(0, 6); return ph.length ? { titre: 'Inspiration', images: ph.map(p => () => Object.assign(el('img'), { src: p.src, alt: '' })) } : { titre: 'Inspiration', sous: 'Tes photos ici', action: { t: 'Ajouter', nom: 'Ajouter une photo', fn: () => { const b = vrai(ctx, /Ajouter une photo/); if (b) b.click(); else ctx.open?.(); } } }; },
    jardin: s => ({ titre: 'Jardin', gros: `${s.plantes}/${s.places}`, sous: s.plantes ? 'plantes' : 'à planter', d: ['jardin', { k: s.plantes, n: s.places }] }),
    cinq: () => ({ titre: '5 minutes', gros: '5', unite: 'min', sous: 'une activité calme', d: ['de', {}] }),
    fenetre: s => ({ titre: 'Fenêtre', nom: s.scene, d: ['fenetre', s] }),
    puzzle: s => ({ titre: 'Puzzle', gros: `${s.bien}/${s.total}`, sous: 'pièces en place', d: ['mosaique', { ok: Array.from({ length: s.total }, (_, i) => i < s.bien) }] }),
    dessin: (s, ctx, def) => s && ({ titre: 'Dessin', sous: s.n ? `${s.n} ${pl(s.n, 'dessin')}` : 'à toi de jouer', images: [() => def.minimal(s, 400, 400).find(n => n.matches('.q-feuille'))] }),
    coloriage: (s, ctx, def) => s && ({ titre: 'Coloriage', sous: `${s.n} sur ${s.tout}`, images: [() => def.minimal(s, 400, 400).find(n => n.matches('.q-colo'))] }),
    tangram: s => s && ({ titre: 'Tangram', gros: `${s.posees.length}/7`, sous: s.m.name, d: ['tangram', s] }),
  };

  const autre = ctx => ({ titre: ctx.body.parentElement?.querySelector(':scope > .head h2')?.textContent.trim() ?? '', nom: ctx.meta?.textContent.trim() || ' ' });
  window.folvaClassic = {
    est: () => IDS.includes(style()),
    // Les nœuds de la carte, ou rien si le widget garde son propre dessin (l'agenda, qui prend juste nos couleurs).
    dessiner(type, def, ctx, s, w, h, ico) {
      if (type === 'agenda') return def.pixel(s, w, h);
      s = def.riche ? def.riche() : s;
      const f = FICHES[type]?.(s, ctx, def, ico, w >= 250 && h >= 300) || autre(ctx); // assez de place : tout montrer
      if (f.petitSans && w < 250 && h < 260) delete f.action; // la carte entière fait déjà office de bouton
      if (f.listeSeule && w < 250) { f.titre = `${f.titre} · ${f.gros}`; delete f.gros; delete f.unite; delete f.sous; }
      if (style() === 'masse' && f.seul && f.d) delete f.d;
      if (f.nomBas && h >= 230) f.sous = f.nomBas;
      return [poser(T[style()], f, w, h)];
    },
    bonjour({ nom, date, heure, taches, p }, w, h) {
      const f = style() === 'nuit' ? { titre: nom, gros: '', sous: date, d: ['jour', { p }] } : { titre: nom, gros: heure, sous: taches ? `${date} · ${taches}` : date, d: ['jour', { p }] };
      if (style() !== 'nuit' && !(style() === 'masse')) return [poser(T.trait, { ...f, gros: '', sous: `${date} · ${heure}` }, w, h)];
      if (style() === 'nuit') f.sous = `${date} · ${heure}`;
      return [poser(T[style()], f, w, h)];
    },
  };
})();
