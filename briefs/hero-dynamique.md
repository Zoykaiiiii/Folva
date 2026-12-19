# Brief DA — Partie 1 de la landing Folva : hero dynamique (v2)

Date : 18 déc. 2026. Auteur : Claude (directeur artistique). Builder : Codex ou une autre session.

**On refait tout : la vidéo du tableau ET l'animation du haut de page.** La v1 (`video/hero-lp/`) est abandonnée, car son fond d'écran flou est jugé nul par Damien.

**Obligatoire : charger le skill `motion-design` avant d'écrire une seule ligne**, et suivre sa checklist en 8 étapes pour chaque animation. Chaque choix de durée, de courbe ou de décalage doit pouvoir se justifier par une règle du skill. Si une valeur de ce brief contredit le skill, le skill gagne, et tu le signales.

À lire avant : `prototype/app/[lang]/page.tsx` (section `.fz-hero`), `prototype/app/[lang]/accueil.css` (lignes 52 à 67 et 150 à 165), et `video/hero-lp/capture.cjs` + `render.cjs` (à réutiliser comme outils, pas comme design).

---

## 0. Décision de fond (validée par Damien le 18 déc. 2026)

**Fond blanc uni `#fff`, widgets du dashboard en mode sombre et en verre givré, comme dans le vrai produit.**
- Pas d'image de fond. Le tableau se fond dans la landing blanche.
- Sur du blanc uni, le flou n'a rien à montrer : le verre se lit par sa **matière** (panneau sombre translucide, bord lumineux d'un pixel, reflet en haut).
- Le **vrai flou se voit quand quelque chose passe par-dessus** : la bulle de Zvi (elle aussi en verre) glisse sur le widget Tâches, et on voit le contenu du widget flouté à travers. C'est le moment « waouh » du verre, et il sert le récit.
- Valeurs du verre : **reprendre exactement les variables CSS du verre sombre du dashboard** (fond, flou, saturation, bord, ombre intérieure). Ne rien inventer. Si le dashboard n'a pas de verre sombre, le signaler avant de continuer.

---

## 1. Les 3 piliers (skill motion-design)

| Pilier | Réponse |
|---|---|
| **Émotion** | Élégance calme. « C'est sérieux, c'est beau, ça m'organise. » |
| **Récit** | Mise en place : le tableau se compose. Action : Zvi ajoute une tâche, puis on passe en mode Chill. Résolution : le tableau respire, puis la boucle repart. |
| **Savoir-faire** | Les widgets ont un poids (ombre en retard, légère anticipation). Rien ne flotte sans raison. |

**Personnalité : Premium, pour toute la partie 1.** Aucune autre.
- Courbe signature (80 % des mouvements) : `cubic-bezier(0.4, 0, 0.2, 1)`.
- Entrées : `cubic-bezier(0.05, 0.7, 0.1, 1)`. Sorties : `cubic-bezier(0.3, 0, 1, 1)`.
- Trois durées seulement : **rapide 150 ms** (appui, retour), **standard 450 ms** (widgets, textes), **lente 900 ms** (cadre, révélations).
- Une seule façon d'entrer : monter de 20 px, opacité de 0 à 1, échelle de 0,98 à 1.
- Dépassement (rebond) : 0 %. Jamais.

---

## 2. La vidéo du tableau (à refaire de zéro)

Format : 1600 × 1000 (16:10), 30 images/s, 10 s, 300 images, **boucle parfaite** (l'image 299 est identique à l'image 0).

### Matière première
- Recapturer le vrai dashboard de démo **en mode sombre** avec `capture.cjs`.
- Capturer seulement le **contenu** de chaque widget (textes, icônes, chiffres) **sur fond transparent** (`omitBackground: true` dans Playwright), sans le panneau de verre.
- Le panneau de verre est **redessiné en CSS dans `film.html`**, avec les variables du dashboard (`backdrop-filter` marche dans le rendu Chromium de `render.cjs`). Un verre capturé en image ne floute plus rien quand la bulle passe dessus.
- La bulle de Zvi est aussi un panneau de verre CSS, posé au-dessus du widget Tâches pendant la scène Zvi : son flou doit montrer les lignes du widget en dessous.
- Si le dashboard ne permet pas de cacher le fond d'écran, cacher l'élément du fond par CSS pendant la capture. Ne jamais détourer à la main.
- Widgets Study : vol, minuteur, tâches, semaine. Widgets Chill : respiration, ambiance, lecture, playlist (les mêmes que la v1).

### Les 3 couches
- **Principale** : les widgets, la bulle de Zvi, le bouton de mode.
- **Secondaire** : l'ombre de chaque widget arrive **50 ms après** lui (`0 24px 48px -24px rgb(0 0 0 / .35)`) ; le widget Tâches se soulève à l'échelle 1,02 quand la ligne arrive ; le reflet du verre glisse d'un cheveu (8 px) quand un widget entre, comme une lumière qui accroche ; le bouton de mode s'enfonce à 0,97 avant le changement.
- **Ambiance** (pas de dégradé, pas de couleur) : les secondes du minuteur défilent pour de vrai, les barres de l'avatar de Zvi respirent (cycle de 2 s, courbe sinus), l'ombre sous le tableau respire très doucement (opacité ±4 %, cycle de 10 s). Tous les cycles divisent 10 s, donc la boucle ne saute pas.

### Découpage (en secondes ; le builder convertit en images)

| Temps | Moment | Mouvement |
|---|---|---|
| 0,0 – 0,4 | Blanc pur | Rien. Le calme avant. |
| 0,4 – 0,85 | Barre du haut | Entrée standard (450 ms). |
| 0,8 – 1,9 | 4 widgets Study | Entrée standard, **décalage de 200 ms**, jamais plus de 2 widgets en mouvement en même temps (règle du 1/3). |
| 1,9 – 2,6 | Pause | Seule l'ambiance vit. Le regard se pose. |
| 2,6 – 5,0 | Zvi | Les barres de l'avatar accélèrent (anticipation, 150 ms). La bulle entre par le bas à droite (450 ms). La demande s'écrit : « Ajoute « Réviser le chapitre 5 » à mes tâches ». Envoi. Le widget Tâches se soulève et la ligne glisse en place (450 ms). La bulle sort (sortie à 70 % de l'entrée, environ 300 ms). |
| 5,0 – 5,4 | Pause | Ambiance seule. |
| 5,4 – 7,4 | Passage en Chill | Le bouton s'enfonce (150 ms). Les widgets Study sortent (300 ms, décalage 60 ms, ils accélèrent en partant). Les widgets Chill entrent (450 ms, décalage 200 ms). Le libellé du bouton passe de « Study » à « Chill » : l'ancien s'efface, puis le nouveau arrive, jamais les deux superposés. |
| 7,4 – 9,3 | Résolution | Tableau Chill immobile. Ambiance seule. |
| 9,3 – 10,0 | Retour | Tout sort ensemble en 400 ms (sortie, sans décalage), puis blanc pur. La boucle repart. |

### Règles dures pour la vidéo
- Aucun déplacement de plus de 1/3 de l'image sans étape intermédiaire.
- Aucun mouvement sur une courbe linéaire (sauf les secondes du minuteur).
- Ne jamais compter sur l'opacité seule pour un changement important : toujours avec un déplacement ou une échelle.
- Tout est calculé à partir du numéro d'image (`render(f)` donne toujours la même image), comme dans la v1.
- Export : H.264, environ 1,5 Mo, plus une version 1280 px de large pour le mobile. Le poster est **l'image 60** (les widgets déjà posés), pas l'image 0 (blanche), en webp.

---

## 3. Le haut de page (autour de la vidéo)

Ce qu'on garde : tous les textes (`TXT.fr` et `TXT.en`), le blanc, l'encre noire, Mona pour le `h1`, le cadre 16:10 de largeur `min(1252px, 100% - 48px)` et de rayon 16 px.
**Ce qu'on retire** : le flou du bas du cadre (`::before` et `::after`). Sur un tableau blanc et noir net, il salit.

### A. Entrée au chargement (ordre : le héros d'abord, la règle du skill)

| Élément | Délai | Durée | Mouvement |
|---|---|---|---|
| `h1`, ligne par ligne, dans un masque | 0 ms, puis +120 ms par ligne | 900 ms (lente) | chaque ligne monte depuis `translateY(100%)` |
| Pastille news | 240 ms | 450 ms | entrée standard |
| `lead` | 300 ms | 450 ms | entrée standard |
| Boutons | 360 ms | 450 ms | entrée standard |
| Cadre | 480 ms | 900 ms | monte de 40 px et garde son inclinaison (voir B) |

- Le total des décalages reste sous 500 ms (règle du skill). C'est le cas : 480 ms.
- Les lignes du `h1` sont coupées à la main (`<span>`), le texte reste lisible par un lecteur d'écran.
- La vidéo démarre seulement à la fin de l'entrée du cadre (`play()` sur `animationend`). Sinon on rate le début du récit.

### B. Le cadre se redresse au défilement

| | Au chargement | Quand le cadre arrive en haut de l'écran |
|---|---|---|
| `transform` | `perspective(1600px) rotateX(14deg) scale(.94)` | `perspective(1600px) rotateX(0) scale(1)` |
| Ombre (secondaire) | `0 40px 80px -40px rgb(0 0 0 / .25)` | `0 20px 40px -24px rgb(0 0 0 / .12)` |

- Animations CSS liées au défilement : `animation-timeline: view()`, `animation-range: entry 0% cover 45%`, `transform-origin: 50% 100%`.
- **Courbe `cubic-bezier(0.4, 0, 0.2, 1)`, pas linéaire** (règle critique du skill).
- Sous `@supports not (animation-timeline: view())` : cadre droit, rien d'autre. Pas de JavaScript de secours.
- Interdit : bloquer ou détourner le défilement.

### C. Le texte recule quand on descend
`.fz-intro` passe de l'opacité 1 à 0,35 et monte de 32 px entre 0 et 30 % du défilement du hero. C'est un contre-mouvement : il recule pendant que le cadre avance. Il ne disparaît jamais complètement.

---

## 4. Mobile (moins de 900 px)

- Pas d'inclinaison 3D, pas de recul du texte. Seulement l'entrée au chargement.
- Vidéo 1280 px. Le `h1` garde `clamp(1.875rem, 10vw, 4rem)`.

## 5. Accessibilité

- `prefers-reduced-motion: reduce` : aucune animation, et la vidéo ne se lance pas (le poster seul s'affiche).
- La vidéo a `aria-hidden="true"`. L'`alt` actuel devient un texte masqué à côté.
- **Bouton pause** obligatoire (vidéo qui tourne seule plus de 5 s, WCAG 2.2.2) : rond de 32 px en bas à droite du cadre, fond noir à 70 %, icône blanche, nom accessible « Mettre en pause » / « Pause ». Il est atteignable au clavier.

## 6. Interdits

- Dégradés, halos, taches de couleur, particules, grain, curseur personnalisé, effet qui suit la souris.
- Rebond, ressort, élastique (personnalité Premium = 0 % de dépassement).
- Texte du `h1` qui s'écrit lettre par lettre.
- Plus d'une personnalité de mouvement dans la partie 1.
- Ajouter une bibliothèque d'animation. CSS natif pour la page ; `film.html` + Playwright pour la vidéo.
- Tout décalage de mise en page (CLS > 0).

## 7. Validation (Damien coche ou refuse)

1. La vidéo seule, regardée 3 fois de suite : aucun saut à la boucle, aucun widget qui flotte, aucun moment vide hors des pauses prévues.
2. Le builder joint la **checklist en 8 étapes du skill remplie** pour la vidéo et pour la page.
3. Le poster s'affiche en moins de 1,5 s sur une 4G simulée, puis la vidéo démarre sans saut.
4. Le cadre se redresse sur Chrome et Safari 18, et il est droit et propre sur Firefox.
5. Sur iPhone : la vidéo boucle sans plein écran forcé, le cadre n'est pas incliné.
6. « Réduire les animations » activé sur le Mac : plus rien ne bouge.
7. Lighthouse mobile : Performance ≥ 90, CLS = 0.
8. Aucune couleur nouvelle sur la page : seule la couleur des widgets vient du produit.
9. Quand la bulle de Zvi passe sur le widget Tâches, on voit nettement le flou du verre. Sur le reste, les widgets se lisent comme du verre sombre, pas comme des cartes grises plates.

## 8. Fichiers touchés

- `video/hero-lp-v2/` (nouveau dossier) : `capture.cjs`, `film.html`, `render.cjs`, la vidéo et le poster. Ne pas écraser la v1.
- `prototype/app/[lang]/page.tsx` : section `.fz-hero` uniquement.
- `prototype/app/[lang]/accueil.css` : règles du hero.
- `prototype/components/landing/HeroFilm.tsx` (nouveau, client) : vidéo, poster, bouton pause, démarrage après l'entrée.

Ordre de livraison : **1) la vidéo seule en MP4 → validation de Damien → 2) l'intégration dans la page.** Pas de commit sans « commit push » de Damien.
