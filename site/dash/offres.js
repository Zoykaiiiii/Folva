// Les trois offres : dernier écran du funnel (maquette/funnel-offres, validée par Damien le 24 déc. 2026) et cadenas du tableau (#paywall).
// PC (≥ 1024 px) : trois cartes côte à côte, qui se lèvent sous la souris. Téléphone : une seule ouverte, les boutons en bas.
// La mer de pixels vient de dash/mer.js, construit depuis la landing : cd prototype && npm run build:mer.
(() => {
  // Limites : PLANS de dashboard.html (vérifiées par tests/funnel.check.cjs). Pro n'annonce pas Zvi : il n'a que 10 messages d'essai.
  const OFFRES = {
    gratuit: { tag: 'Pour prendre le pli.', inclus: ['9 widgets de base', '1 chapitre de cours, 10 pages au plus', '3 cartes écrites par l’IA', '1 mode, 1 page de widgets'], palette: 3, eau: .36 },
    pro: { tag: 'Dépose ton cours, révise ce soir.', inclus: ['L’IA fait tes cartes, quiz et résumés', 'Les 42 widgets, Chill compris', 'Ton objectif de l’année, pixel par pixel', '5 chapitres, 6 modes, 4 pages par mode'], lancement: '9,99 € / mois à partir du 1er mars 2027.', palette: 0, eau: .5 },
    worker: { tag: 'Zvi s’occupe de ton tableau.', inclus: ['Demande à Zvi, il agit pour toi', 'Autant de cours que tu veux', '4 fois plus d’IA que Pro', 'Chapitres jusqu’à 300 pages'], lancement: 'Avant le 1er mars 2027 : ton prix à vie.', palette: 2, eau: .62 },
  };
  const NOTION = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z"/></svg>';
  const APPLIS = [['Notion', NOTION], ['Google Agenda', '<img alt="" src="landing/logos/google-agenda.png">'], ['Outlook', '<img alt="" src="landing/logos/outlook.svg">'], ['Drive', '<img alt="" src="landing/logos/google-drive.png">']];
  // Zvi content (prototype/chat/zvi-dessins.ts, « original content »).
  const ZVI = ['.....vv', '.....vv', '.....s', 'x..xxxxxx..x', 'xxxxxxxxxxxx', '.xxxxxxxxxx', '.xxkxxxxkxx', '.xkxkxxkxkx', '.xxxxxxxxxx', '.xxxwwwwxxx', '.xxxwwwwxxx', '..xxwwwwxx', '..ss....ss', '.', '...gggggg'];
  const COUL = { k: '#1b1b1d', v: '#ffd43b', g: '#a3a6ae', x: '#7be495', s: '#3fb765', w: '#d9f8e1' };
  const el = (tag, cls = '', html = '') => { const n = document.createElement(tag); n.className = cls; n.innerHTML = html; return n; };
  const euros = (c, locale) => (c / 100).toLocaleString(locale, { style: 'currency', currency: 'EUR', minimumFractionDigits: c ? 2 : 0 });
  const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { creerMer, animer, houle, freine, doux } = window.folvaMer;

  function mer(boite, { palette, eau }, rang, grand) {
    const surfe = rang === 2, toile = el('canvas'), carte = boite.closest('.of-carte'), cs = grand ? 11 : 8;
    const zvi = el('canvas', 'of-zvi'), g = zvi.getContext('2d');
    if (surfe) {
      zvi.width = 12; zvi.height = ZVI.length;
      ZVI.forEach((l, y) => [...l].forEach((k, x) => { if (COUL[k]) { g.fillStyle = COUL[k]; g.fillRect(x, y, 1, 1); } }));
      zvi.style.width = `${12 * (grand ? 4 : 3)}px`;
      boite.append(zvi);
    }
    boite.append(toile);
    const m = creerMer(toile), fixe = calme();
    let l = 0, h = 0, monte = -.15 * rang, leve = 0;
    const image = (t, dt) => {
      if (!l) return;
      monte = fixe ? 1 : Math.min(1, monte + dt / 1.2);
      leve += ((grand && carte.matches(':hover') ? 1 : 0) - leve) * Math.min(1, dt * 6);
      const e = freine(Math.max(0, monte)), T = t + rang * 7;
      const crete = x => e * Math.min(h * eau, h - (surfe && grand ? 56 : 0)) + houle(x / cs + rang * 9, T) * cs * .5 - (1 - e) * 50 + leve * 16;
      m.peindre(T, dt, crete, palette);
      if (surfe) { const x = l * (.5 + .22 * Math.sin(t * .45)); zvi.style.transform = `translate(${x}px,${h - crete(x) + 4 + (1 - e) * 120}px) translate(-50%,-100%)`; }
    };
    const ro = new ResizeObserver(() => { l = boite.clientWidth; h = boite.clientHeight; if (l && h) m.taille(l, h, cs); if (fixe) image(1, 1); });
    ro.observe(boite);
    const arreter = animer(boite, image);
    return () => { ro.disconnect(); arreter(); };
  }

  // L'offre est déjà payée (ou Whop va la confirmer) : on montre la sienne, sans rien vendre.
  function dejaPris({ plans, abonne, entrer }) {
    const o = OFFRES[abonne], ecran = el('div', 'of of-pris', `<div class="of-haut"><div><h1 class="fn-q" tabindex="-1">${abonne ? `Tu as ${plans[abonne].nom}.` : 'Ton paiement arrive.'}</h1>
      <p class="fn-sous">${abonne ? 'Ton offre est active et ton tableau est prêt.' : 'On attend la confirmation de Whop. Ça prend quelques secondes.'}</p></div></div><div class="of-cartes"></div><div class="of-bas"></div>`);
    let fermer = () => {};
    if (abonne) {
      const c = el('article', 'of-carte voulue', `<span class="of-tete"><h2>${plans[abonne].nom} <i>Ton offre</i></h2></span><span class="of-tag">${o.tag}</span><ul class="of-liste">${o.inclus.map(x => `<li>${x}</li>`).join('')}</ul><span class="of-mer" aria-hidden="true"></span>`);
      c.dataset.offre = abonne;
      ecran.querySelector('.of-cartes').append(c);
      fermer = mer(c.lastChild, o, Object.keys(OFFRES).indexOf(abonne), matchMedia('(min-width:1024px)').matches);
    }
    const b = el('button', 'fn-btn', abonne ? 'Ouvrir mon Folva' : 'Entrer sans attendre');
    b.type = 'button';
    b.onclick = () => entrer(b, abonne || 'gratuit');
    ecran.querySelector('.of-bas').append(b);
    return { ecran, fermer };
  }

  // plans : PLANS du tableau ; ouvert : la vente est ouverte ; payer(bouton, offre, annuel, note) ouvre Whop ; entrer(bouton, offre) continue.
  // abonne : l'offre déjà payée ; attente : payée, pas encore confirmée. Rend { ecran, fermer }.
  // Depuis le tableau : actuel, l'offre du compte ; vise, celle mise en avant ; locale, pour écrire les prix.
  window.folvaOffres = ({ plans, ouvert, payer, entrer, abonne, attente, actuel, vise = 'pro', locale = 'fr-FR' }) => {
    if (abonne || attente) return dejaPris({ plans, abonne, entrer });
    const pc = matchMedia('(min-width:1024px)');
    const prix = c => euros(c, locale), paye = actuel && actuel !== 'gratuit';
    let annuel = true, choix = vise, arrets = [];
    const ecran = el('div', 'of', `<div class="of-haut"><div><h1 class="fn-q" tabindex="-1">Tu pars avec quelle offre&nbsp;?</h1><p class="fn-sous">Ton tableau est prêt dans les trois cas.${ouvert ? '' : ' Pro et Worker ouvrent bientôt.'}</p></div>
      <div class="of-rythme" role="group" aria-label="Paiement"><button type="button">Annuel <b>−20&nbsp;%</b></button><button type="button">Mensuel</button></div></div>
      <div class="of-cartes"></div><div class="of-bas"></div><p class="of-note" role="status">${ouvert ? 'Pro et Worker : abonnement renouvelé chaque mois ou chaque année, jusqu’à ce que tu résilies. Paiement par Whop. <a href="legal.html#cgv" target="_blank" rel="noopener">Conditions de vente</a>' : 'Prix TTC. Rien n’est débité aujourd’hui.'}</p>`);
    const zone = ecran.querySelector('.of-cartes'), bas = ecran.querySelector('.of-bas'), note = ecran.querySelector('.of-note');
    const rythme = [...ecran.querySelectorAll('.of-rythme button')];
    const arreter = () => { for (const f of arrets) f(); arrets = []; };
    const bouton = (texte, plein, action) => { const b = el('button', `fn-btn${plein ? '' : ' clair'}`, texte); b.type = 'button'; b.onclick = action ? () => action(b) : null; b.disabled = !action; return b; };
    const prendre = (id, plein, detail = '') => id === 'gratuit' ? bouton('Continuer en gratuit', plein, b => entrer(b, 'gratuit'))
      : ouvert ? bouton(`Prendre ${plans[id].nom}${detail}`, plein, b => payer(b, id, annuel, note)) : bouton('Bientôt disponible', false);
    const parAn = id => Math.round(plans[id].prix * .96) * 10; // 12 mois à -20 %, au dixième d'euro

    function dessiner() {
      arreter();
      const grand = pc.matches;
      zone.replaceChildren(); bas.replaceChildren();
      rythme.forEach((b, k) => b.setAttribute('aria-pressed', String(annuel === !k)));
      Object.entries(OFFRES).forEach(([id, o], k) => {
        const plan = plans[id], deplie = grand || id === choix, titre = grand ? 'h2' : 'b';
        const c = el(grand ? 'article' : 'button', `of-carte${id === (paye ? actuel : 'pro') ? ' voulue' : ''}`);
        c.dataset.offre = id;
        c.innerHTML = `<span class="of-tete"><${titre}>${plan.nom}${paye ? (id === actuel ? ' <i>Ton offre</i>' : '') : id === 'pro' ? ' <i>Recommandé</i>' : ''}</${titre}><span class="of-prix">${prix(plan.prix && annuel ? Math.round(parAn(id) / 12) : plan.prix)}<small>${plan.prix ? '/ mois' : 'pour toujours'}</small></span></span>
          <span class="of-total">${!plan.prix ? '' : annuel ? `${prix(parAn(id))} TTC, une fois par an` : 'TTC, chaque mois'}</span><span class="of-tag">${o.tag}</span>`;
        if (grand && !paye) c.append(prendre(id, ouvert ? id === vise : id === 'gratuit'));
        if (deplie) {
          // Sur téléphone la carte est un bouton : que des span dedans.
          const [ul, li] = grand ? ['ul', 'li'] : ['span', 'span'];
          c.append(el(ul, 'of-liste', o.inclus.map(x => `<${li}>${x}</${li}>`).join('')));
          if (id === 'worker') c.append(el('span', 'of-applis', `<b>Branché à tes applis</b><span>${APPLIS.map(([nom, i]) => `<span><i>${i}</i>${nom}</span>`).join('')}</span>`));
          if (o.lancement) c.append(el('span', 'of-lancement', o.lancement));
          const boite = el('span', 'of-mer');
          boite.setAttribute('aria-hidden', 'true');
          c.append(boite);
        }
        if (!grand) {
          c.type = 'button';
          c.setAttribute('aria-pressed', String(deplie));
          c.onclick = () => { if (choix === id) return; choix = id; dessiner(); zone.children[k].focus({ preventScroll: true }); };
        }
        zone.append(c);
        if (deplie) arrets.push(mer(c.lastChild, o, k, grand));
      });
      if (!grand && !paye) {
        if (ouvert && choix !== 'gratuit') bas.append(prendre(choix, true, ` · ${annuel ? `${prix(parAn(choix))} / an` : `${prix(plans[choix].prix)} / mois`}`));
        bas.append(prendre('gratuit', choix === 'gratuit' || !ouvert));
      }
    }
    rythme.forEach((b, k) => { b.onclick = () => { if (annuel === !k) return; annuel = !k; dessiner(); }; });
    pc.addEventListener('change', dessiner);
    dessiner();
    return { ecran, fermer: () => { arreter(); pc.removeEventListener('change', dessiner); } };
  };

  // Le choix fait, l'eau de l'offre remplit l'écran et le prénom s'affiche dessus.
  window.folvaOffres.noyer = (root, id, texte) => {
    const n = el('div', 'of-noyade', `<canvas aria-hidden="true"></canvas><h1 tabindex="-1">${texte}</h1>`), grand = innerWidth >= 1024, cs = grand ? 20 : 13;
    root.append(n);
    const m = creerMer(n.firstChild), fixe = calme();
    m.taille(innerWidth, innerHeight, cs);
    let e = 0;
    animer(n, (t, dt) => {
      e = fixe ? 1 : Math.min(1, e + dt / 1.3);
      m.peindre(t, dt, x => doux(e) * (innerHeight + 90) + houle(x / cs, t) * cs - 20, OFFRES[id].palette);
      if (e > .8) n.classList.add('dit');
    });
    n.lastChild.focus({ preventScroll: true });
  };
})();
