// L'embarquement du Vol de focus (maquette validée par Damien le 22 déc. 2026) : on déchire son billet, on choisit sa place,
// puis « Bon vol ». Script de module, mais il se sert des outils du tableau (dashboard.html) : el, button, ROUTES, durationLabel, renzviT…
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const attendre = ms => new Promise(r => setTimeout(r, ms));
const renoncer = fin => button('ghost fb-stay', 'Ne pas partir', () => fin(null));
// L'avion de ligne vu du dessus, nez vers la droite, 68 de long sur 62 d'envergure. Dessiné une fois, puis tamponné.
const both = f => { const p = new Path2D(); for (const m of [1, -1]) { const q = new Path2D(f(1)); p.addPath(q, new DOMMatrix([1, 0, 0, m, 0, 0])); } return p; };
const JET = {
  wing: both(() => 'M11 2.6L-8.2 28.6Q-9.6 30.8-12.2 31L-13.4 30.6Q-12.9 28.6-11.6 26.4L-5.2 11.6L-7.4 2.6Z'), flap: both(() => 'M-6.1 4.4L-4 11.4L-10.4 26.2L-11.5 26L-5.6 11.6L-7.3 4.6Z'),
  motor: both(() => 'M11.2 9.2Q12.4 10.9 11.2 12.6L4.6 12.9Q2.4 12 1.4 10.9Q2.4 9.8 4.6 8.9Z'), lip: both(() => 'M11.2 9.2Q12.4 10.9 11.2 12.6L10 12.65V9.15Z'),
  tail: both(() => 'M-23.6 1.8L-31.4 10.8Q-32.4 11.9-34 11.9L-34.6 11.5L-31.6 1.4Z'),
  body: new Path2D('M34 0C33.4-1.7 30.4-3.2 26-3.4L-14-3.4C-22-3.2-30-1.6-34.6-.5Q-35.4 0-34.6 .5C-30 1.6-22 3.2-14 3.4L26 3.4C30.4 3.2 33.4 1.7 34 0Z'),
  fin: new Path2D('M-20.5 0L-26-.75L-36.4-.5V.5L-26 .75Z'), glass: new Path2D('M31.5-1.55Q32.5 0 31.5 1.55L29.9 2.1Q30.7 0 29.9-2.1Z'),
};
export function jet(px, mode) {
  const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(80 * px), height: Math.ceil(72 * px) }), g = c.getContext('2d'); g.setTransform(px, 0, 0, px, 40 * px, 36 * px);
  const fill = (p, f) => { g.fillStyle = f; g.fill(p); };
  if (mode === 'ombre') { g.filter = `blur(${1.6 * px}px)`; for (const k of ['wing', 'motor', 'tail', 'body']) fill(JET[k], '#02040a'); return c; }
  const noir = mode === 'noir', grad = (y, ...cs) => { const q = g.createLinearGradient(0, -y, 0, y); cs.forEach((v, i) => q.addColorStop(i / (cs.length - 1), v)); return q; };
  const aile = noir ? '#17191e' : grad(31, '#aab6cd', '#e4eaf4', '#f6f8fc', '#d3dbe9', '#93a0ba');
  fill(JET.motor, noir ? '#3a3e47' : grad(13, '#f1f4f9', '#8d99b1', '#8d99b1', '#c3ccdc')); fill(JET.lip, noir ? '#6a6f7b' : '#5d6881');
  fill(JET.wing, aile); fill(JET.flap, noir ? '#2c3038' : 'rgba(92,106,136,.45)'); fill(JET.tail, aile);
  if (!noir) { g.save(); g.clip(JET.wing); g.filter = `blur(${px}px)`; g.translate(-1, 1.6); fill(JET.body, 'rgba(30,40,66,.55)'); g.restore(); }
  fill(JET.body, noir ? '#0b0c0f' : grad(3.4, '#b4bfd4', '#ffffff', '#ffffff', '#e6ebf4', '#8f9cb6')); fill(JET.fin, noir ? '#4a4f5a' : '#8592ad'); fill(JET.glass, noir ? '#ffffff' : '#141c30');
  if (!noir) { g.fillStyle = '#ffcf7a'; for (let x = 25; x > -19; x -= 1.7) for (const y of [-2.75, 2.35]) g.fillRect(x, y, .8, .4); }
  return c;
}
// Étape 1 : le billet sort de l'imprimante, on règle la durée, puis on tire le talon jusqu'à ce qu'il cède.
// Le bouton « Déchirer le billet » le fait d'un geste. Renvoie la durée choisie, ou null si on renonce.
export function dechirer(board, ticket) {
  return new Promise(resolve => {
    const b = new Billet(board, ticket, v => { b.stop(); board.hidden = true; board.replaceChildren(); resolve(v); });
  });
}
class Billet {
  constructor(board, { minutes }, fin) {
    this.board = board; this.minutes = minutes; this.fin = fin; this.p = this.v = this.target = 0; this.mode = 'idle'; this.bits = [];
    const route = this.route(), bloc = (a, b) => { const d = el('div'); d.append(a, b); return d; };
    this.code = el('div', 'fb-code', route.code); this.ville = el('div', 'fb-small', route.city); this.shown = this.aim = route.code;
    const ligne = el('div', 'fb-line');
    ligne.innerHTML = '<svg aria-hidden="true" width="24" height="24" viewBox="-12 -12 24 24"><rect x="-14" y="-6" width="28" height="12" fill="#fff"/><path d="M11 0C11-1.2 9-1.8 7-1.8H3L-2-10H-4.5L-2-1.8H-7L-9-4.5H-10.5L-9.5 0L-10.5 4.5H-9L-7 1.8H-2L-4.5 10H-2L3 1.8H7C9 1.8 11 1.2 11 0Z"/></svg>';
    this.plane = ligne.firstChild;
    const trajet = el('div', 'fb-route'); trajet.append(bloc(el('div', 'fb-code', 'PAR'), el('div', 'fb-small', 'Paris')), ligne, bloc(this.code, this.ville));
    this.champs = el('dl', 'fb-fields'); this.body = el('div', 'fb-body'); this.body.append(trajet, this.champs);
    this.stub = el('canvas', 'fb-stub'); this.stub.ariaHidden = 'true';
    this.ticket = el('div', 'fb-ticket'); this.ticket.append(this.body, this.stub);
    this.duree = el('output'); const nom = el('span', '', 'Durée du vol'); nom.append(this.duree);
    const curseur = Object.assign(el('input'), { type: 'range', min: MIN_FLIGHT, max: MAX_FLIGHT, step: 5, value: minutes, ariaLabel: 'Durée du vol, en minutes' });
    const reglage = el('label', 'fb-time'); reglage.append(nom, curseur);
    this.controls = el('div', 'fb-controls'); this.controls.append(reglage, button('primary', 'Déchirer le billet', () => this.tear()));
    const scene = el('div', 'fb-scene'); scene.append(this.ticket);
    board.className = 'boarding-step fb-tear'; board.replaceChildren(renoncer(v => { if (this.mode !== 'fall') fin(v); }), scene, this.controls); board.hidden = false;
    fillRange(curseur);
    curseur.oninput = () => { if (this.mode === 'fall') return; this.minutes = Number(curseur.value); curseur.setAttribute('aria-valuetext', durationLabel(this.minutes)); this.ecrire(); this.flip(this.route().code); this.art = null; };
    curseur.setAttribute('aria-valuetext', durationLabel(minutes));
    this.police = getComputedStyle(board).fontFamily; this.g = this.stub.getContext('2d'); this.ecrire();
    this.ro = new ResizeObserver(() => { this.dim = null; this.art = null; }); this.ro.observe(board);
    this.heure = setInterval(() => this.ecrire(), 15000);
    this.stub.onpointerdown = e => { if (this.mode !== 'idle' || e.button !== 0) return; e.preventDefault(); this.mode = 'drag'; this.from = [e.clientX, e.clientY]; try { this.stub.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } };
    this.stub.onpointermove = e => { if (this.mode === 'drag') this.target = Math.max(0, Math.min(1, ((e.clientX - this.from[0]) + (e.clientY - this.from[1]) * .8) / (this.size().s ? 130 : 210))); };
    // Un petit coup ne suffit pas : sous la moitié, le papier revient en place.
    this.stub.onpointerup = this.stub.onpointercancel = () => { if (this.mode !== 'drag') return; if (this.target > .5) this.mode = 'auto'; else { this.mode = 'idle'; this.target = 0; } };
    this.enter();
    this.last = performance.now();
    const tick = now => { this.raf = requestAnimationFrame(tick); 
      // Le temps vrai, par petits pas : sur une machine lente la déchirure saute des images mais dure pareil.
      let reste = Math.max(0, Math.min(1, (now - this.last) / 1000)); this.last = now;
      const dt = reste; for (; reste > 0; reste -= .03) this.bouge(Math.min(.03, reste));
      this.dessine(dt, now);
    };
    this.raf = requestAnimationFrame(tick);
    this.controls.querySelector('button').focus({ preventScroll: true });
  }
  stop() { cancelAnimationFrame(this.raf); clearInterval(this.flap); clearInterval(this.heure); this.ro.disconnect(); }
  route() { return ROUTES.find(r => this.minutes <= r.upTo); }
  size() {
    if (this.dim) return this.dim;
    const w = this.board.clientWidth, cote = w >= 600 && this.board.clientHeight < 560, s = w < 600 || cote, W = Math.min(780, w - (cote ? 320 : 28)), H = s ? 208 : 288, SW = Math.round(W * (s ? .27 : .25));
    this.board.classList.toggle('small', s); this.board.classList.toggle('side', cote);
    this.ticket.style.width = `${W}px`; this.ticket.style.height = `${H}px`; this.body.style.width = `${W - SW}px`;
    return this.dim = { s, W, H, SW };
  }
  ecrire() {
    const m = this.minutes, now = Date.now(), t = d => new Date(d).toLocaleTimeString(document.documentElement.lang || 'fr', { hour: '2-digit', minute: '2-digit' });
    this.duree.textContent = durationLabel(m); this.ville.textContent = this.route().city;
    this.champs.replaceChildren(...[['Départ', t(now)], ['Arrivée', t(now + m * 60000)], ['Durée', durationLabel(m)]].map(([k, v]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); return d; }));
  }
  // Le billet sort comme d'une imprimante : trois poussées, puis il se pose.
  enter() {
    if (calme()) return;
    const y = v => ({ transform: `translateY(${v}px) rotateX(${v / -14}deg)` });
    this.ticket.animate([{ ...y(-560), offset: 0 }, { ...y(-370), offset: .24 }, { ...y(-360), offset: .34 }, { ...y(-180), offset: .54 }, { ...y(-172), offset: .64 }, { ...y(10), offset: .9 }, { ...y(0), offset: 1 }], { duration: 1500, easing: 'ease-in-out' });
    this.controls.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 1150, fill: 'backwards', easing: 'cubic-bezier(.2,0,0,1)' });
  }
  // Panneau d'aéroport : les lettres défilent puis se calent une par une.
  flip(code) {
    if (code === this.aim) return; this.aim = code; clearInterval(this.flap);
    if (calme()) { this.code.textContent = code; return; }
    let n = 0;
    this.flap = setInterval(() => {
      n++;
      this.code.textContent = [...code].map((c, i) => n > 4 + i * 4 ? c : 'ABCDEFGHIJKLMNOPRSTUVY'[Math.floor(Math.random() * 22)]).join('');
      if (n > 13) clearInterval(this.flap);
    }, 38);
  }
  paint() {
    const { H, SW, s } = this.size(), r = 2, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = SW * r; c.height = H * r; g.scale(r, r);
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, SW, H, [0, 18, 18, 0]); g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (let y = 6; y < H; y += 12) { g.beginPath(); g.arc(0, y, 3, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    const x = s ? 14 : 30;
    g.fillStyle = '#0b0c0f'; g.font = `700 ${s ? 24 : 40}px ${this.police}`; g.fillText(this.route().code, x, s ? 46 : 74);
    g.fillStyle = '#5b5e66'; g.font = `500 14px ${this.police}`; g.fillText(durationLabel(this.minutes), x, s ? 68 : 100);
    // Le code du billet, en pixels, toujours le même pour une même durée.
    const cell = s ? 7 : 11, N = Math.floor((SW - x * 2) / cell); let seed = this.minutes * 7 + 3;
    g.fillStyle = '#0b0c0f';
    const rows = s ? 9 : 10, top = H - (s ? 18 : 30) - rows * cell;
    for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { seed = (seed * 1103 + 12345) % 65521; if (seed % 100 < 52) g.fillRect(x + i * cell, top + j * cell, cell - 1.5, cell - 1.5); }
    this.art = c;
  }
  // La déchirure descend le long des trous ; au-dessus, le papier se courbe et s'écarte.
  bend(y) { const { H, s } = this.size(), cut = this.p * H * 1.02, d = Math.max(0, cut - y); return Math.pow(d / H, 1.5) * (s ? 46 : 84) * (.55 + this.p * .45); }
  bouge(dt) {
    const { H } = this.size();
    if (this.mode !== 'fall') {
      if (this.mode === 'auto') this.target = Math.min(1, this.target + dt * (.35 + this.target * 2.1));
      this.v += ((this.target - this.p) * 260 - this.v * 26) * dt; const before = this.p; this.p = Math.max(0, Math.min(1, this.p + this.v * dt));
      if (this.p > before && Math.floor(this.p * H / 12) > Math.floor(before * H / 12)) for (let i = 0; i < 2; i++) this.bits.push({ x: 0, y: this.p * H, vx: (Math.random() - .3) * 90, vy: -40 - Math.random() * 70, a: 1 });
      if (this.p > .985) this.release();
    } else { const f = this.f; f.vy += 1900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.w * dt; f.w += .5 * dt; }
  }
  dessine(dt, now) {
    const { W, H, SW } = this.size(), cv = this.stub, g = this.g;
    if (!calme()) { const L = this.plane.parentNode.clientWidth - 24, k = (now / 3600) % 1, e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; this.plane.style.transform = `translateX(${L * e}px)`; this.plane.style.opacity = Math.min(1, k * 8, (1 - k) * 8); }
    if (!g) return; // dessin impossible : le bouton suffit pour embarquer
    if (!this.art) this.paint();
    const M = 420, r = Math.min(2, devicePixelRatio || 1), cw = SW + M * 2, ch = H + 700, w = Math.round(cw * r), h = Math.round(ch * r);
    if (cv.width !== w || cv.height !== h || this.pose !== W) { this.pose = W; cv.width = w; cv.height = h; Object.assign(cv.style, { width: `${cw}px`, height: `${ch}px`, left: `${W - SW - M}px`, top: '-60px' }); }
    cv.style.clipPath = this.p > .002 || this.mode === 'fall' ? 'none' : `inset(60px ${M}px ${ch - H - 60}px ${M}px)`;
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, cw, ch); g.save(); g.translate(M, 60);
    if (this.mode === 'fall') { g.translate(this.f.x + SW / 2, this.f.y + H / 2); g.rotate(this.f.r); g.translate(-SW / 2, -H / 2); g.drawImage(this.loose ??= this.curl(document.createElement('canvas')), 0, -20, SW + 160, H + 40); } else this.rows(g);
    g.restore();
    g.fillStyle = '#fff';
    this.bits = this.bits.filter(b => (b.a -= dt * 1.6) > 0);
    for (const b of this.bits) { b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = b.a; g.fillRect(M + b.x, 60 + b.y, 3, 3); }
    g.globalAlpha = 1;
  }
  rows(g) { const { H, SW } = this.size(); for (let y = 0; y < H; y++) { const d = this.bend(y); g.drawImage(this.art, 0, y * 2, SW * 2, 3, d, y - d * .1, SW, 1.6); } }
  // Une fois détaché, le talon garde sa courbe : on le fige en une seule image.
  curl(c) { const { H, SW } = this.size(), g = c.getContext('2d'); c.width = (SW + 160) * 2; c.height = (H + 40) * 2; g.scale(2, 2); g.translate(0, 20); this.rows(g); return c; }
  release() {
    if (this.mode === 'fall') return;
    this.mode = 'fall'; this.f = { x: 0, y: 0, r: 0, vx: 130, vy: -190, w: .9 }; navigator.vibrate?.(30);
    for (const n of this.board.querySelectorAll('button,input')) n.disabled = true;
    if (calme()) return this.fin(this.minutes);
    this.controls.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(12px)' }], { duration: 260, fill: 'forwards' });
    this.body.animate([{ transform: 'none' }, { transform: 'rotate(-2.2deg) translateX(-14px)', offset: .3 }, { transform: 'rotate(-2deg) translateX(-14px)', offset: .5 }, { transform: 'translateY(-720px) rotate(-7deg)' }], { duration: 1150, fill: 'forwards', easing: 'cubic-bezier(.3,0,1,1)' });
    setTimeout(() => this.fin(this.minutes), 1200);
  }
  tear() { if (calme()) return this.release(); if (this.mode === 'idle') { this.mode = 'auto'; this.target = .04; } }
}

// Étape 2 : l'avion vu de haut. On touche une place, la ceinture se boucle, on plonge vers le hublot de sa rangée.
// Renvoie { seat, x, y } (x, y : le hublot à l'écran), ou null si on renonce.
export function asseoir(board) {
  return new Promise(resolve => {
    const cam = el('div', 'fb-cam'), titre = el('h2', '', 'Choisis ta place'), hull = el('div', 'fb-hull'), grille = el('div', 'fb-rows');
    titre.id = 'seats-title'; grille.setAttribute('role', 'group'); grille.setAttribute('aria-labelledby', 'seats-title');
    hull.innerHTML = '<svg aria-hidden="true" width="356" height="600" viewBox="0 0 356 600"><path d="M-6 330L-420 470V540L-6 470ZM362 330L776 470V540L362 470Z" fill="#14161b"/><path d="M0 230C0 90 90 0 178 0S356 90 356 230V1100H0Z" fill="#1b1e24"/><path d="M122 62C140 46 160 40 178 40S216 46 234 62L224 84C196 76 160 76 132 84Z" fill="#0b0c0f"/></svg>';
    const hublots = {};
    let pris = false;
    const fin = v => { if (v && pris) return; pris = true; ro.disconnect(); if (!v) { board.hidden = true; board.replaceChildren(); } resolve(v); };
    for (let r = 1; r <= 6; r++) {
      for (const c of ['L', 'R']) { const w = hublots[r + c] = el('span', `fb-window ${c}`); w.style.top = `${95 + r * 72}px`; hull.append(w); }
      const rang = el('div', 'fb-row');
      for (const l of ['A', 'C', '', 'D', 'F']) {
        if (!l) { rang.append(el('span')); continue; }
        const nom = r + l, b = button('seat', '', () => choisir(b, nom, hublots[r + ('AC'.includes(l) ? 'L' : 'R')]));
        b.ariaLabel = `Place ${nom}${l === 'A' || l === 'F' ? ', côté hublot' : ''}`; b.setAttribute('aria-pressed', 'false');
        for (const c of ['back', 'cushion', 'belt l', 'belt r', 'buckle']) b.append(el('i', c));
        rang.append(b);
      }
      grille.append(rang);
    }
    hull.append(grille); cam.append(titre, hull);
    const sortir = renoncer(v => { if (!pris) fin(v); });
    async function choisir(b, seat, hublot) {
      if (pris) return; pris = true;
      b.setAttribute('aria-pressed', 'true'); grille.classList.add('chosen'); hublot.classList.add('lit'); sortir.disabled = true;
      await attendre(calme() ? 300 : 1250);
      const a = hublot.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2;
      cam.style.transformOrigin = `${x}px ${y}px`;
      if (!calme()) cam.animate([{ transform: 'scale(1)' }, { transform: 'scale(16)' }], { duration: 1150, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' });
      ro.disconnect(); resolve({ seat, x, y });
    }
    const ro = new ResizeObserver(() => { hull.style.zoom = Math.min(1, (board.clientHeight - 100) / 600); }); ro.observe(board);
    board.className = 'boarding-step'; board.replaceChildren(sortir, cam); board.hidden = false;
    if (!calme()) {
      // L'avion arrive par l'avant, puis les dossiers se redressent rangée après rangée.
      const out = 'cubic-bezier(.05,.7,.1,1)';
      hull.animate([{ transform: 'translateY(150px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, easing: out });
      titre.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 250, fill: 'backwards', easing: out });
      [...grille.children].forEach((r, i) => [...r.children].forEach((s, j) => s.animate([{ transform: 'perspective(300px) rotateX(-78deg)', opacity: 0 }, { transform: 'perspective(300px) rotateX(9deg)', opacity: 1, offset: .7 }, { transform: 'perspective(300px) rotateX(0deg)', opacity: 1 }], { duration: 520, delay: 380 + i * 65 + j * 18, fill: 'backwards', easing: 'ease-out' })));
    }
    grille.querySelector('.seat').focus({ preventScroll: true });
  });
}

// Étape 3 : le blanc sort du hublot choisi, un avion noir passe et écrit « Bon vol ». Rend l'écran blanc, encore affiché.
export async function bonVol(box, { titre, trajet, x, y }) {
  const page = el('div', 'fb-hello'), h = el('h2', '', titre), p = el('p', '', trajet), cv = el('canvas');
  cv.ariaHidden = 'true'; page.setAttribute('role', 'status'); page.append(h, p, cv); box.append(page);
  if (calme()) { await attendre(900); return page; }
  page.animate([{ clipPath: `ellipse(7px 11px at ${x}px ${y}px)` }, { clipPath: `ellipse(2200px 3000px at ${x}px ${y}px)` }], { duration: 1250, easing: 'cubic-bezier(.75,0,.4,1)' });
  p.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 1700, fill: 'backwards', easing: 'cubic-bezier(.05,.7,.1,1)' });
  const g = cv.getContext('2d');
  if (g) {
    const t0 = performance.now() + 780, W = page.clientWidth, H = page.clientHeight, r = Math.min(2, devicePixelRatio || 1), cell = W < 600 ? 4 : 7, len = W < 600 ? 92 : 170, sprite = jet(len / 80 * r * 1.5, 'noir'), L = h.offsetLeft, T = h.offsetWidth, Y0 = h.offsetTop + h.offsetHeight * .45, bits = [];
    cv.width = W * r; cv.height = H * r; g.scale(r, r); h.style.clipPath = 'inset(-20% 100% -20% 0)'; let last = -99;
    const tick = now => {
      const k = Math.min(1, Math.max(0, (now - t0) / 1150)), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, X = -len + (W + len * 2) * (.35 * k + .65 * e), Y = Y0 - Math.sin(k * Math.PI) * 14;
      g.clearRect(0, 0, W, H); h.style.clipPath = `inset(-20% ${Math.max(0, 100 - (X - len * .3 - L) / T * 100)}% -20% 0)`;
      if (k < 1 && k > 0 && X - last > cell * 1.4) { last = X; for (let i = 0; i < 3; i++) bits.push([X - len * .42 - cell * i, Y + (Math.random() - .5) * len * .3, now]); }
      g.fillStyle = '#0b0c0f'; for (const b of bits) { const a = 1 - (now - b[2]) / 480; if (a > 0) { g.globalAlpha = a * .55; g.fillRect(Math.round(b[0] / cell) * cell, Math.round(b[1] / cell) * cell, cell - 1, cell - 1); } } g.globalAlpha = 1;
      g.drawImage(sprite, X - len / 2, Y - len * .45, len, len * .9);
      if (page.isConnected && now - t0 < 1750) requestAnimationFrame(tick); else { g.clearRect(0, 0, W, H); h.style.clipPath = 'none'; }
    };
    requestAnimationFrame(tick);
  }
  await attendre(2750);
  return page;
}
