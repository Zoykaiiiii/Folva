// Canvas « Folva, ajouter un widget » (30 déc. 2026) : node gen.cjs <dossier> → <dossier>/project/*. Rien n'est codé dans le tableau.
// Quatre façons d'ajouter un widget, chacune sur ordinateur et sur téléphone, toutes à essayer.
const fs = require('fs'), path = require('path');
const R = path.join(process.argv[2], 'project'); fs.mkdirSync(R, { recursive: true });

// ---------- Icônes ----------
const ic = (d, t = 20, w = 1.75) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display: block; flex: none">${d}</svg>`;
const PLUS = '<path d="M12 5v14M5 12h14"></path>', OK = '<path d="M5 12.500l4.500 4.500L19 7.500"></path>', LOUPE = '<circle cx="11" cy="11" r="6.500"></circle><path d="M16 16l4 4"></path>';
const MICRO = '<rect x="9" y="3.500" width="6" height="11" rx="3"></rect><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"></path>', CROIX = '<path d="M6 6l12 12M18 6L6 18"></path>';
const LOGO = '<svg width="22" height="22" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" style="display: block"><rect x="6" y="12" width="88" height="19" rx="9.500"></rect><rect x="6" y="40.500" width="60.500" height="19" rx="9.500"></rect><rect x="6" y="69" width="33" height="19" rx="9.500"></rect></svg>';
const F = "font-family: 'Inter', system-ui, sans-serif";

const page = (titre, w, h, corps, script) => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${titre}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400..800&display=swap">
<style>
body{margin:0}
a{color:#111}a:hover{color:#444}
button,input{font:inherit;color:inherit}button{cursor:pointer}
input::placeholder{color:#6b6b70;opacity:1}
:focus-visible{outline:3px solid #111;outline-offset:3px}
@keyframes pose{from{opacity:0;transform:scale(.72)}}
@keyframes monte{from{opacity:0;transform:translateY(14px)}}
.neuf{animation:pose .42s cubic-bezier(.22,1,.36,1)}
.monte{animation:monte .32s cubic-bezier(.22,1,.36,1)}
.glisse{transition:transform .5s cubic-bezier(.22,1,.36,1)}
.appui{transition:scale .16s}.appui:active{scale:.97}
.defile{scrollbar-width:none}.defile::-webkit-scrollbar{display:none}
@media (prefers-reduced-motion:reduce){.neuf,.monte{animation:none}.glisse,.appui{transition:none}}
</style>
</helmet>
${corps}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
${script}
</script>
</body>
</html>
`;

// ---------- Logique commune ----------
const logique = (mode, tel) => `class Component extends DCLogic {
constructor(p) {
super(p);
this.W = {
reste: ['Reste à vivre', 'Finance', 2, 1, 'argent budget mois euros finance'], depenses: ['Mes dépenses', 'Finance', 2, 1, 'argent budget euros finance achats'], abos: ['Mes abonnements', 'Finance', 2, 1, 'argent budget finance abonnement'],
cahier: ['Cours', 'Études', 2, 1, 'réviser étudier école examen pdf'], cartes: ['Flashcards', 'Études', 2, 1, 'réviser étudier école examen'], semaine: ['Temps de focus', 'Études', 2, 1, 'réviser travailler concentration'], vol: ['Marée de focus', 'Études', 2, 1, 'réviser travailler concentration'], minuteur: ['Minuteur focus', 'Études', 1, 1, 'réviser travailler concentration temps'],
objectif: ['Objectif de l’année', 'Quotidien', 2, 1, 'livres lire but habitude'], compte: ['Compte à rebours', 'Quotidien', 1, 1, 'examen vacances date'], habitudes: ['Habitudes', 'Quotidien', 2, 1, 'routine lire sport'], taches: ['Tâches', 'Quotidien', 2, 1, 'liste à faire'], notes: ['Notes', 'Quotidien', 2, 1, 'idée écrire'], agenda: ['Agenda', 'Quotidien', 2, 2, 'rendez-vous semaine'], heure: ['Heure', 'Quotidien', 1, 1, 'horloge'],
playlist: ['Playlist', 'Chill', 2, 1, 'musique spotify détendre calme'], lecture: ['Suivi de lecture', 'Chill', 2, 1, 'livre lire détendre calme'], ambiance: ['Ambiance sonore', 'Chill', 2, 1, 'pluie bruit musique dormir détendre calme'],
};
this.tel = ${tel};
this.cols = this.tel ? 2 : 6; this.rows = this.tel ? 30 : 4; this.c = this.tel ? 171 : 168; this.g = 16;
this.depart = this.tel ? ['heure', 'minuteur', 'taches', 'notes'] : ['heure', 'taches', 'minuteur', 'agenda', 'notes', 'habitudes'];
let poses = []; for (const id of this.depart) poses = this.ajouter(poses, id);
this.state = { ouvert: ${mode !== 'C'}, poses, cat: 'Tout', q: '${mode === 'B' ? 'budget' : ''}', mot: '', coin: ${mode === 'C' ? (tel ? "{ x: 0, y: 3 }" : "{ x: 2, y: 2 }") : 'null'}, avant: null };
}
libre(poses, x, y, w, h) { return x + w <= this.cols && y + h <= this.rows && !poses.some(p => x < p.x + p.w && p.x < x + w && y < p.y + p.h && p.y < y + h); }
ajouter(poses, id, coin) {
const [nom, , w, h] = this.W[id], a = (x, y) => [...poses, { id, nom, x, y, w, h, neuf: !!this.state }];
if (coin) for (const dx of [0, 1]) if (coin.x - dx >= 0 && dx < w && this.libre(poses, coin.x - dx, coin.y, w, h)) return a(coin.x - dx, coin.y);
for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) if (this.libre(poses, x, y, w, h)) return a(x, y);
return null;
}
poser(ids, coin) {
let poses = this.state.poses, mis = [];
for (const id of ids) { if (poses.some(p => p.id === id)) continue; const n = this.ajouter(poses, id, coin); if (n) { poses = n; mis.push(id); } }
const plein = !mis.length;
this.setState({ poses, avant: this.state.poses, mot: plein ? 'La page est pleine. Retire un widget pour en poser un autre.' : mis.length > 1 ? mis.length + ' widgets posés' : this.W[mis[0]][0] + ' est posé', coin: null });
return !plein;
}
retirer(id) { this.setState({ poses: this.state.poses.filter(p => p.id !== id), avant: this.state.poses, mot: this.W[id][0] + ' est retiré', coin: null }); }
renderVals() {
const s = this.state, pas = this.c + this.g, px = p => ({ l: p.x * pas, t: p.y * pas, w: p.w * pas - this.g, h: p.h * pas - this.g });
const pris = id => s.poses.some(p => p.id === id), plain = t => t.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
const carte = id => ({ id, nom: this.W[id][0], src: './img/' + id + '.png', pose: pris(id), libre: !pris(id), label: (pris(id) ? 'Retirer ' : 'Ajouter ') + this.W[id][0], clic: () => pris(id) ? this.retirer(id) : this.poser([id], s.coin), fond: pris(id) ? '#111' : '#fff', encre: pris(id) ? '#fff' : '#111' });
const tous = Object.keys(this.W), neufs = tous.filter(id => !this.depart.includes(id));
const q = plain(s.q.trim()), trouves = q ? tous.filter(id => plain(this.W[id].slice(0, 2).join(' ') + ' ' + this.W[id][4]).includes(q)) : neufs.slice(0, 3);
const bas = Math.max(...s.poses.map(p => p.y + p.h)), dernier = s.poses[s.poses.length - 1], vu = ${{ A: 236, B: 180, C: 640, D: 0 }[mode]};
const cases = [];
for (let y = 0; y < (this.tel ? bas + 1 : 4); y++) for (let x = 0; x < this.cols; x++) if (this.libre(s.poses, x, y, 1, 1)) cases.push({ ...px({ x, y, w: 1, h: 1 }), clic: () => this.setState({ coin: s.coin && s.coin.x === x && s.coin.y === y ? null : { x, y } }), label: 'Ajouter un widget ici, colonne ' + (x + 1) + ', rangée ' + (y + 1), fond: s.coin && s.coin.x === x && s.coin.y === y ? 'rgba(255,255,255,.96)' : 'rgba(255,255,255,.16)', encre: s.coin && s.coin.x === x && s.coin.y === y ? '#111' : '#fff' });
const tient = id => { if (!s.coin || pris(id)) return false; const [, , w, h] = this.W[id]; return [0, 1].some(dx => dx < w && s.coin.x - dx >= 0 && this.libre(s.poses, s.coin.x - dx, s.coin.y, w, h)); };
const bulleX = s.coin ? (s.coin.x < 3 ? (s.coin.x + 1) * pas : s.coin.x * pas - 376 - this.g) : 0, bulleY = s.coin ? Math.max(0, Math.min(this.rows * pas - this.g - 404, s.coin.y * pas - 118)) : 0;
const packs = [['Mon argent', 'Ton budget et tes dépenses', ['reste', 'depenses', 'abos']], ['Mes études', 'Tes cours, tes cartes, ton temps', ['cahier', 'cartes', 'semaine']], ['Ma routine', 'Tes buts et tes grandes dates', ['objectif', 'compte', 'vol']], ['Me détendre', 'Ta musique et tes livres', ['playlist', 'lecture', 'ambiance']]].map(([nom, desc, ids]) => {
const fait = ids.every(pris);
return { nom, desc, a: './img/' + ids[0] + '.png', b: './img/' + ids[1] + '.png', c: './img/' + ids[2] + '.png', fait, afaire: !fait, texte: fait ? 'Posés' : 'Ajouter les 3', fond: fait ? '#fff' : '#111', encre: fait ? '#111' : '#fff', clic: () => fait || this.poser(ids) };
});
return {
poses: s.poses.map(p => ({ ...px(p), src: './img/' + p.id + '.png', nom: p.nom, cls: p.neuf ? 'neuf' : '' })),
ouvert: s.ouvert, ferme: !s.ouvert, ouvrir: () => this.setState({ ouvert: true, mot: '' }), fermer: () => this.setState({ ouvert: false, mot: '' }),
cats: ['Tout', 'Finance', 'Études', 'Quotidien', 'Chill'].map(nom => ({ nom, actif: s.cat === nom, clic: () => this.setState({ cat: nom }), fond: s.cat === nom ? '#111' : '#ececee', encre: s.cat === nom ? '#fff' : '#111' })),
cartes: (s.cat === 'Tout' ? neufs : tous.filter(id => this.W[id][1] === s.cat)).map(carte),
bouge: this.tel ? 'translateY(' + (s.coin ? Math.min(0, 392 - (s.coin.y + 1) * pas) : s.ouvert ? Math.min(0, vu - (dernier.y + dernier.h) * pas + 16) : 0) + 'px)' : s.ouvert ? 'scale(.72)' : 'none',
q: s.q, ecrire: e => this.setState({ q: e.target.value, mot: '' }), valider: e => { if (e.key === 'Enter') { const id = trouves.find(i => !pris(i)); if (id) this.poser([id]); } },
trouves: trouves.slice(0, 3).map(carte), rien: !trouves.length, idees: ['budget', 'réviser', 'musique', 'habitude'].map(nom => ({ nom, clic: () => this.setState({ q: nom, mot: '' }), fond: s.q === nom ? '#111' : '#ececee', encre: s.q === nom ? '#fff' : '#111' })),
cases, bulle: !!s.coin, choix: neufs.filter(tient).slice(0, 4).map(carte), bulleX, bulleY, fermerBulle: () => this.setState({ coin: null }),
packs, mot: s.mot, aMot: !!s.mot, annulable: !!s.avant && !s.mot.startsWith('La page'), annuler: () => this.setState({ poses: s.avant, avant: null, mot: '' }),
};
}
}`;

// ---------- Morceaux ----------
const widgets = `<sc-for list="{{ poses }}" as="w" hint-placeholder-count="6"><div class="{{ w.cls }}" style="position: absolute; left: {{ w.l }}px; top: {{ w.t }}px; width: {{ w.w }}px; height: {{ w.h }}px"><img src="{{ w.src }}" alt="{{ w.nom }}" style="display: block; width: 100%; height: 100%"></div></sc-for>`;
const mot = (bas, cote = 'left: 16px; right: 16px; width: fit-content; margin: 0 auto') => `<sc-if value="{{ aMot }}" hint-placeholder-val="{{ false }}"><div role="status" style="position: absolute; ${cote}; bottom: ${bas}px; z-index: 9; display: flex; align-items: center; gap: 6px; min-height: 48px; padding: 0 8px 0 20px; box-sizing: border-box; border-radius: 24px; background: #111; color: #fff; font-size: 14px; line-height: 20px; font-weight: 500; white-space: nowrap; max-width: 360px"><span style="white-space: normal; padding: 6px 12px 6px 0">{{ mot }}</span><sc-if value="{{ annulable }}" hint-placeholder-val="{{ true }}"><button type="button" onClick="{{ annuler }}" style="height: 44px; padding: 0 14px; border: 0; background: none; color: #fff; font-weight: 600; text-decoration: underline; text-underline-offset: 3px">Annuler</button></sc-if></div></sc-if>`;
const badge = (v, t = 28) => `<span style="display: grid; place-items: center; width: ${t}px; height: ${t}px; flex: none; border-radius: 50%; background: {{ ${v}.fond }}; color: {{ ${v}.encre }}; box-shadow: 0 0 0 1px rgba(0,0,0,.12)"><sc-if value="{{ ${v}.libre }}" hint-placeholder-val="{{ true }}">${ic(PLUS, 16, 2.25)}</sc-if><sc-if value="{{ ${v}.pose }}" hint-placeholder-val="{{ false }}">${ic(OK, 16, 2.5)}</sc-if></span>`;
const tuile = (v, h) => `<button type="button" class="appui" onClick="{{ ${v}.clic }}" aria-label="{{ ${v}.label }}" aria-pressed="{{ ${v}.pose }}" style="display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 12px; border: 0; border-radius: 22px; background: #f0f0f2; text-align: left"><span style="display: flex; align-items: center; justify-content: center; width: 100%; height: ${h}px"><img src="{{ ${v}.src }}" alt="" style="display: block; max-width: 100%; max-height: 100%"></span><span style="display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%"><span style="min-width: 0; font-size: 14px; line-height: 18px; font-weight: 600">{{ ${v}.nom }}</span>${badge(v)}</span></button>`;
const rond = (nom, d, clic) => `<button type="button" aria-label="${nom}" onClick="{{ ${clic} }}" style="display: grid; place-items: center; width: 44px; height: 44px; flex: none; border: 0; border-radius: 50%; background: #ececee; color: #111">${ic(d)}</button>`;
const puces = l => `<div class="defile" style="display: flex; gap: 8px; flex: none; overflow-x: auto; padding: 2px 0"><sc-for list="{{ ${l} }}" as="k" hint-placeholder-count="4"><button type="button" onClick="{{ k.clic }}" style="height: 44px; flex: none; padding: 0 18px; border: 0; border-radius: 22px; background: {{ k.fond }}; color: {{ k.encre }}; font-size: 14px; font-weight: 600">{{ k.nom }}</button></sc-for></div>`;
const champ = (ph, micro) => `<label style="display: flex; align-items: center; gap: 12px; flex: none; height: ${micro ? 64 : 48}px; padding: 0 ${micro ? 10 : 18}px 0 ${micro ? 22 : 18}px; border-radius: ${micro ? 32 : 24}px; background: #f0f0f2">${ic(LOUPE, micro ? 24 : 20)}<input type="text" aria-label="Chercher un widget" placeholder="${ph}" value="{{ q }}" onInput="{{ ecrire }}" onKeyDown="{{ valider }}" style="flex: 1; min-width: 0; height: 44px; border: 0; background: none; outline: none; font-size: ${micro ? 20 : 16}px; font-weight: 500">${micro ? `<button type="button" aria-label="Le dire à voix haute" style="display: grid; place-items: center; width: 44px; height: 44px; flex: none; border: 0; border-radius: 50%; background: #111; color: #fff">${ic(MICRO)}</button>` : ''}</label>`;
const pack = (v, tel) => `<div style="display: flex; flex-direction: column; gap: ${tel ? 12 : 16}px; padding: ${tel ? 16 : 24}px; border-radius: 28px; background: #f0f0f2"><div style="position: relative; height: ${tel ? 104 : 156}px" aria-hidden="true"><img src="{{ ${v}.b }}" alt="" style="position: absolute; left: calc(50% - ${tel ? 139 : 213}px); top: ${tel ? 10 : 14}px; height: ${tel ? 76 : 116}px; transform: rotate(-7deg)"><img src="{{ ${v}.c }}" alt="" style="position: absolute; left: 50%; top: ${tel ? 10 : 14}px; height: ${tel ? 76 : 116}px; transform: translateX(-12%) rotate(7deg)"><img src="{{ ${v}.a }}" alt="" style="position: absolute; left: 50%; top: ${tel ? 14 : 20}px; height: ${tel ? 84 : 128}px; transform: translateX(-50%); filter: drop-shadow(0 8px 18px rgba(0,0,0,.18))"></div><div style="display: flex; align-items: center; justify-content: space-between; gap: 12px"><div style="min-width: 0"><h2 style="margin: 0; font-size: ${tel ? 17 : 20}px; line-height: 1.250; letter-spacing: -.02em">{{ ${v}.nom }}</h2><p style="margin: 2px 0 0; font-size: 14px; line-height: 19px; color: #55555a">{{ ${v}.desc }}</p></div><button type="button" class="appui" onClick="{{ ${v}.clic }}" style="height: 44px; flex: none; padding: 0 18px; border: 0; border-radius: 22px; background: {{ ${v}.fond }}; color: {{ ${v}.encre }}; font-size: 14px; font-weight: 600">{{ ${v}.texte }}</button></div></div>`;
const titre = (t, tel) => `<h1 style="margin: 0; font-size: ${tel ? 22 : 26}px; line-height: 1.200; letter-spacing: -.03em; font-weight: 700">${t}</h1>`;
const tete = (t, tel) => `<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex: none">${titre(t, tel)}${rond('Fermer', CROIX, 'fermer')}</div>`;
const cases = `<sc-for list="{{ cases }}" as="k" hint-placeholder-count="4"><button type="button" onClick="{{ k.clic }}" aria-label="{{ k.label }}" style="position: absolute; left: {{ k.l }}px; top: {{ k.t }}px; width: {{ k.w }}px; height: {{ k.h }}px; display: grid; place-items: center; border: 1.500px dashed rgba(255,255,255,.6); border-radius: 26px; background: {{ k.fond }}; color: {{ k.encre }}">${ic(PLUS, 28, 2)}</button></sc-for>`;
const dock = mode => `<div style="position: absolute; left: 24px; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 14px 8px; border-radius: 30px; background: rgba(255,255,255,.92); color: #111"><span style="display: grid; place-items: center; width: 44px; height: 44px">${LOGO}</span>${mode === 'C' ? '' : `<button type="button" aria-label="Ajouter un widget" onClick="{{ ouvrir }}" style="display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; background: #111; color: #fff">${ic(PLUS, 22, 2)}</button>`}</div>`;

// ---------- Ordinateur, 1440 × 860 ----------
const PC = (mode, dessus) => `<div style="${F}; position: relative; width: 1440px; height: 860px; overflow: hidden; color: #111; background: #0c2f66">
<img src="./img/lagune.jpg" alt="" style="position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover">
${dock(mode)}
<div class="glisse" style="position: absolute; left: ${mode === 'A' ? 112 : 176}px; top: 70px; width: 1088px; height: 720px; transform-origin: 0 50%; ${mode === 'A' ? 'transform: {{ bouge }}' : ''}">${widgets}${mode === 'C' ? cases + dessus : ''}</div>
${mode === 'C' ? mot(16) : dessus}
</div>`;
const BLANC = 'background: #fff; box-shadow: 0 24px 70px rgba(4,16,40,.34)';
const A = `<sc-if value="{{ ouvert }}" hint-placeholder-val="{{ true }}"><section class="monte" aria-label="Ajouter un widget" style="position: absolute; right: 24px; top: 24px; bottom: 24px; width: 472px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; padding: 28px 24px 0; border-radius: 36px; ${BLANC}">${tete('Touche pour ajouter')}${puces('cats')}<div class="defile" style="flex: 1; min-height: 0; overflow-y: auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-content: start; padding-bottom: 24px"><sc-for list="{{ cartes }}" as="c" hint-placeholder-count="8">${tuile('c', 88)}</sc-for></div></section></sc-if>${mot(24, 'left: 176px')}`;
const B = `<sc-if value="{{ ouvert }}" hint-placeholder-val="{{ true }}"><div style="position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: rgba(6,18,42,.36)"></div><section class="monte" aria-label="Ajouter un widget" style="position: absolute; left: 50%; top: 150px; width: 800px; margin-left: -400px; box-sizing: border-box; display: flex; flex-direction: column; gap: 18px; padding: 28px; border-radius: 40px; ${BLANC}">${tete('De quoi as-tu besoin ?')}${champ('budget, réviser, musique…', true)}${puces('idees')}<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; min-height: 168px"><sc-for list="{{ trouves }}" as="c" hint-placeholder-count="3">${tuile('c', 108)}</sc-for><sc-if value="{{ rien }}" hint-placeholder-val="{{ false }}"><p style="grid-column: 1 / -1; align-self: center; margin: 0; text-align: center; font-size: 16px; color: #55555a">Rien trouvé. Essaie un autre mot.</p></sc-if></div><p style="margin: 0; font-size: 14px; line-height: 20px; color: #55555a">Entrée pose le premier. Touche un widget pour poser celui que tu veux.</p></section></sc-if>${mot(32)}`;
const C = `<sc-if value="{{ bulle }}" hint-placeholder-val="{{ true }}"><section class="monte" aria-label="Choisir un widget pour cette place" style="position: absolute; left: {{ bulleX }}px; top: {{ bulleY }}px; z-index: 5; width: 376px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; padding: 20px; border-radius: 32px; ${BLANC}">${tete('Ici, tu mets quoi ?', true).replace("fermer }}", "fermerBulle }}")}<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px"><sc-for list="{{ choix }}" as="c" hint-placeholder-count="4">${tuile('c', 76)}</sc-for></div></section></sc-if>`;
const D = `<sc-if value="{{ ouvert }}" hint-placeholder-val="{{ true }}"><div style="position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: rgba(6,18,42,.36)"></div><section class="monte" aria-label="Ajouter des widgets" style="position: absolute; left: 50%; top: 84px; width: 960px; margin-left: -480px; box-sizing: border-box; display: flex; flex-direction: column; gap: 20px; padding: 28px; border-radius: 40px; ${BLANC}">${tete('Tu veux suivre quoi ?')}<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px"><sc-for list="{{ packs }}" as="k" hint-placeholder-count="4">${pack('k')}</sc-for></div></section></sc-if>${mot(24)}`;

// ---------- Téléphone, 390 × 844 ----------
const TEL = (mode, dessus) => `<div style="${F}; position: relative; width: 390px; height: 844px; overflow: hidden; color: #111; background: #0c2f66">
<img src="./img/lagune.jpg" alt="" style="position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover">
<div class="defile" style="position: absolute; left: 0; top: 0; right: 0; bottom: 0; overflow-y: auto"><div class="glisse" style="position: relative; margin: 24px 16px 0; width: 358px; height: 1500px; transform: {{ bouge }}">${widgets}${mode === 'C' ? cases : ''}</div></div>
${mode === 'C' ? '' : `<sc-if value="{{ ferme }}" hint-placeholder-val="{{ false }}"><button type="button" aria-label="Ajouter un widget" onClick="{{ ouvrir }}" style="position: absolute; left: 50%; bottom: 28px; margin-left: -32px; display: grid; place-items: center; width: 64px; height: 64px; border: 0; border-radius: 50%; background: #111; color: #fff; box-shadow: 0 10px 30px rgba(0,0,0,.35)">${ic(PLUS, 28, 2)}</button></sc-if>`}
${dessus}
</div>`;
const feuille = (haut, contenu, quand = 'ouvert') => `<sc-if value="{{ ${quand} }}" hint-placeholder-val="{{ true }}"><section class="monte" aria-label="Ajouter un widget" style="position: absolute; left: 0; right: 0; bottom: 0; ${haut}; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; padding: 20px 16px 0; border-radius: 32px 32px 0 0; ${BLANC}">${contenu}</section></sc-if>`;
const liste = (l, h, n) => `<div class="defile" style="flex: 1; min-height: 0; overflow-y: auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; align-content: start; padding-bottom: 88px"><sc-for list="{{ ${l} }}" as="c" hint-placeholder-count="${n}">${tuile('c', h)}</sc-for></div>`;
const At = feuille('height: 584px', tete('Touche pour ajouter', true) + puces('cats') + liste('cartes', 72, 6)) + mot(20);
const Bt = feuille('height: 640px', tete('De quoi as-tu besoin ?', true) + champ('budget, réviser…', true) + puces('idees') + liste('trouves', 72, 3)) + mot(20);
const Ct = feuille('height: 420px', tete('Ici, tu mets quoi ?', true).replace('fermer }}', 'fermerBulle }}') + liste('choix', 72, 4).replace('88px', '20px'), 'bulle') + mot(20);
const Dt = feuille('top: 24px', tete('Tu veux suivre quoi ?', true) + `<div class="defile" style="flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding-bottom: 88px"><sc-for list="{{ packs }}" as="k" hint-placeholder-count="4">${pack('k', true)}</sc-for></div>`) + mot(20);

// ---------- Planches ----------
const boards = {}, notes = {}, noms = { A: ['La galerie', A, At], B: ['Dis ce que tu veux', B, Bt], C: ['La place vide', C, Ct], D: ['Les packs', D, Dt] };
Object.entries(noms).forEach(([k, [nom, pc, tel]], i) => {
  const y = i * 1300, f = k === 'A' ? 'Main.dc.html' : `${k}-ordinateur.dc.html`, t = `${k}-telephone.dc.html`;
  fs.writeFileSync(path.join(R, f), page(`${k}. ${nom}, ordinateur`, 1440, 860, PC(k, pc), logique(k, false)));
  fs.writeFileSync(path.join(R, t), page(`${k}. ${nom}, téléphone`, 390, 844, TEL(k, tel), logique(k, true)));
  boards[f] = { x: 0, y, w: 1440, h: 860, title: `${k}. ${nom}, ordinateur`, is_interactive: true };
  boards[t] = { x: 1520, y, w: 390, h: 844, title: `${k}. ${nom}, téléphone`, is_interactive: true };
  notes[`t${k}`] = { x: 0, y: y - 250, text: `${k}. ${nom}`, kind: 'title1', maxW: 1910 };
});
fs.writeFileSync(path.join(R, 'canvas.json'), JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString() }, title: 'Folva, ajouter un widget', launch: { view: 'canvas' }, pages: [], boards, order: Object.keys(boards), notes, designSystems: [] }, null, 1));
