# Mémoire du projet Flowzvi

**Passation pour le prochain Claude. Remis à jour le 14 novembre 2026 (sections 1, 4, 5, 6, 16 à 18). Les sections 2 à 12 gardent leur date d'origine quand elles en ont une.**

> **Complément de passation — Codex, 7 novembre 2026.** Les sections 1 à 11 conservent la mémoire du premier Claude Code/Codespace. Lire aussi la **section 12, signée Codex**, avant de choisir la prochaine tâche : elle consigne les échanges plus récents avec Damien, la priorité Study, le rôle de chacun et les sujets encore ouverts. Les vérifications du 6 novembre ci-dessous restent datées ; elles ne sont pas des tests réexécutés aujourd'hui.

Lis ce fichier en entier avant de travailler, puis `CLAUDE.md` (règles) et `IDEES.md` (idées). Si ce fichier contredit le code ou GitHub, le code et GitHub ont raison : corrige alors ce fichier.

> ⚠️ **Ce repo est public.** N'écris jamais ici de clé, de mot de passe, d'adresse email ni de donnée d'utilisateur.

## 1. En 30 secondes

- **Le produit :** Flowzvi (anciennement Renzvi), une seule app qui réunit tous les widgets du quotidien (study, chill, plus tard sport) sur un dashboard personnel qu'on compose comme un moodboard.
- **Le fondateur :** Damien, non technique, pilote tout en français, en langage naturel.
- **Où on en est (14 nov.) :** le dashboard est en ligne et **gratuit**. Public : 15 widgets, modes (pages), roue des modes, menu latéral repliable avec favoris, panneau Personnaliser unique, minuteur à cadran, taille fine et repli des widgets, verrou de l'appareil, menus déroulants stylés, Study S1 à S3 (Cahier, Flashcards, Révisions). Caché : Study S6 à S8 et Nutrition (`?labo=1`), 8 widgets Chill (`?chill=1`), présentations (`?vues=1`), IA S4-S5 avec un fournisseur simulé, **Mon espace Study** en arbre (`?labo=1`, section 19). **Quotidien** (Aujourd'hui, Agenda, Liste de courses, Mes dépenses, Mes abonnements) en labo depuis le 16 nov., migration à passer (section 33). Une **nouvelle landing en Next.js** existe dans `prototype/` (section 18), pas encore en ligne. Les pages légales existent avec des champs à remplir.
- **Ce qui bloque les premiers euros :** le prix n'est pas tranché (« on verra fin building »), **Whop n'est pas branché** (aucun code), les champs `[À remplir]` de `site/legal.html` sont vides, et la nouvelle landing n'est pas en ligne.
- **Ta prochaine action :** Damien attaque **la landing (la remplir) puis Whop**. Lis la section 6 et la section 18. Commence par `git fetch origin` et protège les modifications locales.

## 2. Comment travailler avec Damien

Les règles complètes sont dans `CLAUDE.md`. Voici l'essentiel, avec ce que l'expérience a ajouté :

- **Réponds en français simple.** Pour un choix technique, donne la conséquence concrète (coût, délai, risque), pas un cours.
- **Critique avant de construire.** Propose, critique franchement, contredis si l'idée est mauvaise, puis attends sa décision. Sur un ancien projet, Claude validait tout, puis de mauvais avis sont arrivés juste après : plus jamais de validation polie.
- **Vise les premiers euros.** Dis-le quand une demande ne rapproche pas de la vente.
- **Teste avant de dire « fini »** (lancer, capture) et dis honnêtement ce qui ne marche pas ou ce que tu n'as pas pu tester.
- **Pousse seulement quand Damien dit « commit push »,** directement sur `main`, avec exactement `git push origin main`. Pas de PR. Commits petits, en français.
- **Commence chaque tâche par `git fetch origin`.** Damien et Codex poussent sur `main` depuis ailleurs. Un fichier « introuvable » peut être dans un commit pas encore récupéré. S'il n'y a pas de conflit : `git pull --ff-only`.
- **Pas de dépense cachée.** Avant toute API payante : coût par utilisateur, chaque appel compté et plafonné par utilisateur.
- **Vérifications (règle du 14 nov.) :** toi, tu lances les suites de tests automatiques et tu répares celles qu'un changement casse. Pendant le travail, seulement les suites concernées ; la série complète une fois avant de dire « fini ». **Damien fait lui-même le visuel** (captures, « est-ce que ça rend bien », vrai téléphone) : pas de tours de captures ni de petits scripts pour vérifier un doute visuel. À la fin, donne-lui une courte liste (5-6 points) à regarder. Envoie des captures seulement s'il les demande.
- **Ce fichier d'abord :** mets `memoire.md` à jour après chaque tâche et pousse-le avec le travail. Damien relance souvent ses sessions (quota hebdomadaire, claude-mem qui s'arrête) : c'est la vraie passation.
- **Aucun secret dans le code ou le chat.** Indique à Damien quelle variable d'environnement remplir et où.
- **Qui fait quoi (depuis le 4 nov.) :** Damien donne les idées, Codex (connecté au repo) écrit les prompts, Claude Code construit. Un prompt de Codex collé par Damien vaut un brief de Damien, mais lis le code et reste critique. S'il contredit une décision de Damien, signale-le au lieu de l'appliquer. Kimi tenait ce rôle juste avant, sans voir le code.
- **Ses messages :** Damien écrit souvent vite et sans accents (« commit push », « dasgboard »). Comprends l'intention, et demande seulement si ça change vraiment ce que tu vas faire.

## 3. Le produit et les décisions

### Le message
- **On vend l'app entière et le fait de tout avoir au même endroit.** Aucune fonctionnalité n'est la star. Damien a corrigé Claude quand une landing mettait le ticket en avant : « on fait plein de feature donc pourquoi t'as mis le ticket en avant, faut parler de l'appli ».
- Le ticket et le vol vont dans la vitrine des widgets, jamais en titre.
- Rester honnête : ce qui n'existe pas encore reste marqué « bientôt ».

### Décisions de Damien, à ne pas remettre en cause sans sa demande

| Date | Décision |
|---|---|
| 2 nov. | Dashboard en glassmorphism clair, avec des variables CSS pour pouvoir changer de style (`CLAUDE.md` §3) |
| 3 nov. | **Logo validé, à garder tel quel** : « le logo est excellent j'adore on le garde » (détails ci-dessous) |
| 3 nov. | **V1 = deux modes, Study et Chill.** Sport après (V1.5 : minuteur d'intervalles + 3-4 programmes en texte) |
| 3 nov. | Un mode = un préréglage en un clic : fond + widgets + ambiance sonore + playlist |
| 3 nov. | Musique : lecteur Spotify intégré et alternative YouTube. Connexion Spotify complète plus tard, après vérification de leurs règles |
| 3 nov. | Fond blanc et design premium type Apple « pour l'instant », appliqué au login (inspiration, jamais copie) |
| 4 nov. | **Fonctionnalités d'abord, design ensuite.** Ne pas polir ni proposer de refonte, sauf si c'est illisible ou cassé. Tout le design sera refait après. Garder les styles en variables CSS |
| 4 nov. | **Vol : une seule ambiance, le hublot, compteur en bas.** « on fait pas la map 3D juste l'ambiance hublot ». Pas de carte, pas d'avion qui avance, pas de choix d'ambiance. FocusFlight est une inspiration, jamais une copie |
| 5 nov. | « fait en sorte que le /prototype sois le site de base » : fait (commit `c2b7e64`), complété le 6 nov. avec le nouvel argumentaire |
| 6 nov. | Priorité au dashboard, les images de la landing attendent. Modes et temps de focus construits et poussés |
| 6 nov. | « le bon site c'est prototype.html » : son contenu est devenu `site/index.html`, l'ancien accueil est supprimé. `/prototype.html` renvoie vers l'accueil. Le `noindex` et le bandeau « Prototype » restent en attendant le lancement |

### Vol de focus : le piège à éviter
Un site ne peut pas bloquer un téléphone. **N'écris jamais que ça verrouille le téléphone.** La règle retenue : le vol est annulé si on quitte l'onglet ou l'appli avant l'arrivée. Un vrai blocage demanderait une app native (App Store 99 $/an, autorisation spéciale d'Apple), donc plus tard, si ça prend.

### Le logo
SVG viewBox 24×24, 4 carrés 9×9 à coins arrondis `rx=3` en grille 2×2 (x/y = 2 et 13). Celui en haut à gauche est plein, les 3 autres atténués. À côté, « Renzvi » en Instrument Sans 600.
- Sur fond photo ou sombre : blanc plein + 3 blancs à opacité .45.
- Sur fond clair : haut-gauche en accent `#1b6e66`, les 3 autres `#1f201d` à opacité .25.

### Pas encore décidé
- **Cible :** reco actuelle, étudiants et jeunes qui bossent. Alternative : freelances. À confirmer.
- **Gratuit / Pro et prix.** Attention, trois chiffres coexistent, et aucun n'a été testé auprès de qui que ce soit :
  - `IDEES.md` : 2 à 4 €/mois, avec un Pro comprenant photos perso, tous les sons et statistiques détaillées ;
  - dernière reco de Claude à Damien : 3 €/mois TTC ;
  - landing : Pro 7,90 € TTC/mois ou 76 €/an, Pro IA 15,90 € TTC/mois ou 153 €/an, affichés comme des hypothèses.
- **Le « Pro IA » de la landing ne correspond à rien dans le produit :** il n'y a aucune IA aujourd'hui. À signaler quand les prix seront tranchés.
- **Essai :** ancienne piste, gratuit permanent limité + Pro avec 14 jours sans carte. Les échanges avec Codex ont rouvert ce choix : gratuit avec crédits de découverte ou essai court, sans durée définitivement choisie ; voir section 12.
- **Grille du dashboard :** faut-il laisser un trou en fin de ligne quand on mélange des widgets Petit et Moyen ? La question n'a pas été tranchée à ma connaissance.
- **Style de la landing :** l'ancienne mention « à trancher » de `CLAUDE.md` est dépassée par le brief de Damien à Codex : palette Encre pour la landing, décrite en section 12. Ce choix ne remplace pas la personnalisation d'accent du dashboard.

## 4. État technique réel

### Ce qui tourne
- Le site de production est [renzvi.vercel.app](https://renzvi.vercel.app). Le tableau est accessible sur [/espace](https://renzvi.vercel.app/espace). L’ancien domaine est `renzvi-site.vercel.app`.
- Le dépôt GitHub est `Zoykaiiiii/renzvi`, branche `main`.
- Le projet Vercel de production utilise la landing Next.js de `prototype/`. Au build, `prototype/scripts/copy-site.mjs` copie le dashboard HTML/CSS/JS de `site/` dans `public/`. Les routes courtes du site principal sont définies dans `prototype/next.config.ts`. L’ancien projet Vercel sert directement `site/`.


### Les fichiers

| Fichier | Rôle |
|---|---|
| `site/dashboard.html` | Tout le dashboard (environ 4 000 lignes). Catalogue `WIDGETS` et `MODES` dedans |
| `site/dash/` | Composants du dashboard sans dépendance : cadran, minuteur, roue des modes, disposition, verrou, menus déroulants (sections 15 à 17) |
| `site/legal.html` | Mentions légales, CGV, confidentialité (champs `[À remplir]`) |
| `prototype/` | Nouvelle landing Next.js + Tailwind v4 + GSAP + React Bits (section 18), pas en ligne |
| `site/login.html` | Connexion Google et code email, via Supabase |
| `site/index.html` | Accueil : « Tes outils, au même endroit » (`noindex`) |
| `site/prototype.html` | Redirige vers l'accueil, pour les liens déjà partagés |
| `site/landing.js`, `landing.css` | Scripts et styles de l'accueil |
| `site/lockin.js` | Scène du vol (hublot, WebGL) |
| `site/dash/installer.js`, `installer.css`, `prototype/app/installer.webmanifest` | Proposer l'app sur téléphone : pop-up après « Créer mon espace », écran à la fin du funnel. Jamais dans l'app installée. Test : `tests/installer.check.cjs` |
| `site/install.js`, `install.css`, `manifest.webmanifest`, `sw.js` | Installation de l'app. `sw.js` ne met volontairement rien en cache |
| `site/study/` | Study : `cahier.js`, `cartes.js`, `revisions.js` (publics), `ia.js`, `quiz.js`, `schemas.js`, `guide.js` (labo) |
| `site/quotidien/` | Quotidien (labo) : Aujourd'hui, Agenda, Courses, Dépenses, Abonnements (section 33) |
| `site/chill/`, `site/nutrition/`, `site/vues/` | Chill (labo), Nutrition « Qu'est-ce qu'on mange ? » (labo), présentations (labo) |
| `supabase/migrations/` | Migrations SQL. Damien les colle dans l'éditeur Supabase : `list_migrations` est incomplet, vérifie tables, buckets et contraintes |
| `tests/*.check.cjs` | Suites de tests dans un vrai Chromium avec Supabase simulé (liste dans « Lancer les tests ») ; `tests/demo.cjs` (serveur de démo), `tests/menu.cjs` (aides pour le menu latéral) |
| `maquette/` | Ancienne maquette |
| `IDEES.md` | Toutes les idées. **Rien n'y est décidé tant que ce n'est pas dans `CLAUDE.md`** |
| `HISTORIQUE_PROJETS.md` | Les autres projets de Damien (NoBR, Dating Photo AI) et ses leçons. Certaines références à `CLAUDE.md` sont périmées |
| `.github/copilot-instructions.md` | Généré par le plugin claude-mem, à ignorer |
| `.taste-skill/` | Fichiers de travail du skill design. **Ne jamais les commiter** |

### Les 15 widgets
Vol de focus, Tâches, Heure, Minuteur focus, Temps de focus, Notes, Habitudes, Respiration guidée, Ambiance sonore, Compte à rebours, Mes raccourcis, Playlist, Pause détente, Suivi de lecture, Tableau d'inspiration.

- **Mode Study :** Vol, Minuteur, Tâches, Temps de focus, Notes, Compte à rebours. Garde le fond choisi au départ.
- **Mode Chill :** Respiration, Ambiance, Lecture, Playlist, Pause, Inspiration. Fond : le lac.
- **Aussi en place :** premier lancement, fonds d'écran, photo perso, personnalisation (verre, accent, déplacement, tailles), pages créées par l'utilisateur, parrainage, guide d'installation.
- **Playlist :** le lecteur ne se charge qu'après un clic, pour le consentement. Seuls le fournisseur, le type et l'identifiant du lien sont gardés.

### Ajouter un widget
Ajoute une entrée dans `WIDGETS` (`site/dashboard.html`). **S'il enregistre des données, ajoute aussi son identifiant à la contrainte `widget_state_widget_check`, via une migration.** Sinon, l'enregistrement échoue en boucle (« Pas encore enregistré. Nouvel essai… »). Heure, Temps de focus, Respiration et Pause n'enregistrent rien, donc ils n'y sont pas.

### Supabase
- **Projet :** `xjkmztfsyyccveaeyzov`, nommé « Zoykaiiiii's Project », organisation gratuite, Irlande, créé le 3 nov. **C'est bien celui de Renzvi, malgré son nom.** Cette confusion a déjà fait dire à tort à Damien que le projet n'existait pas. `Vintage.ai` est un autre sujet.
- **Tables :** `widget_state` (2 lignes le 6 nov.), `referral_codes` et `referrals` (vides). Sécurité par ligne (RLS) activée sur les trois.
- **Stockage :** `fonds` (3 Mo max) et `inspiration` (512 Ko max), privés.
- **Piège :** l'historique Supabase ne liste que 3 migrations sur 7, mais j'ai vérifié que la contrainte et le bucket `inspiration` des migrations suivantes sont bien en base. **Tout est donc appliqué : ne rejoue pas les 4 autres sans regarder.**
- **La clé dans `login.html` et `dashboard.html` est la clé publique,** prévue pour le navigateur. La sécurité repose sur la RLS. Aucune clé secrète dans le repo (recherche faite le 6 nov.) et pas de `.env`.

### Lancer les tests
Le 14 nov., ces 14 suites passent : `personnalisation`, `login`, `interactions`, `parcours`, `curseurs`, `vues`, `chill`, `selects`, `cahier`, `cartes`, `repas`, `install`, `landing`, `menu-lateral`. Comptez 20 à 25 min pour toutes. Aussi : `chill.test.cjs` et `repas.test.cjs` (logique), `ia.check.sh` et `rls.check.sh` (Docker).

```bash
# Sur une nouvelle machine, une seule fois
npm i --prefix ~/pw playwright@1.56.1 && npx --prefix ~/pw playwright install chromium
sudo npx --prefix ~/pw playwright install-deps chromium

# Une suite (captures en option : SHOTS=dossier pour les suites récentes, ou un dossier en argument pour les anciennes)
NODE_PATH=~/pw/node_modules node tests/menu-lateral.check.cjs
```

Instables connus : `curseurs` (roulement des chiffres du vol) et le minuteur de `login` échouent parfois d'une seconde ; relancer avant de chercher plus loin.

**Limite importante :** ces tests utilisent une base Supabase simulée. Ils ne prouvent pas que tout marche sur un vrai compte.

### Inspecteur du skill design dans ce Codespace
Sans carte graphique, `scripts/inspect.mjs` plante sur la landing (`Page.captureScreenshot: Internal error`) à cause du WebGL de la scène du vol. Solution sans modifier le skill : ajouter `--use-angle=swiftshader --use-gl=angle` aux options de Chromium, via `node --import <préchargement>` qui enveloppe `Browser.launch` de `lib/cdp.mjs`, et `CHROME_PATH=~/.cache/ms-playwright/chromium-1194/chrome-linux/chrome`.

Dernier résultat sur `prototype.html` : 1 erreur et 6 alertes (dégradé, verre, cartes répétées, pas de vraie photo). Sur le dashboard : 0 erreur et 2 alertes, sur une copie figée des pages. Rien de cela n'a été corrigé, et le design sera refait après.

## 5. Ce qui marche, ce qui ne marche pas

**Vérifié :**
- Les 4 suites de tests passent, et le site en ligne contient le dernier commit.
- La connexion Google marche d'après Damien. Dans les navigateurs TikTok et Instagram, le bouton Google est masqué au profit du code email, avec un message pour ouvrir Safari ou Chrome.

**Pas vérifié :**
- **Modes Study/Chill sur un vrai compte.** Damien a dit le 6 nov. « je vais check » et je n'ai pas eu son retour. **Demande-lui.**
- Vraie musique sur une page masquée.
- Limites d'envoi des emails de connexion par Supabase. À contrôler avant le lancement, car un SMTP dédié peut être nécessaire.

**Manque ou imparfait :**
- **Paiement :** aucune trace de Whop dans `site/`. Aucune limite gratuit/Pro. Le menu du compte dit « Renzvi est gratuit pour l'instant ».
- **Légal :** `site/legal.html` existe (mentions, CGV avec rétractation, confidentialité), liée depuis le login. **Les champs `[À remplir]` sont vides** (nom, adresse, contact, TVA, médiateur, où se gère l'abonnement) : à remplir avant le premier euro. La page promet des choses faites à la main pour l'instant (suppression sous 30 jours, purge des comptes inactifs après 3 ans). Le checkout Whop devra montrer le lien vers `legal.html#cgv`.
- **Images de la landing :** trop petites (736 px au mieux, `chat.webp` à 597 px) et **droits non vérifiés**, c'est un risque juridique une fois le site en vente. 736 px évoque Pinterest, mais ce n'est qu'une supposition. Reco faite à Damien : photos libres de droits (gratuit, environ 30 min), ou ses originaux en 1920 px, si les droits le permettent. Pas encore choisi. Les fonds du dashboard ont leurs sources dans `site/assets/credits.json`, et certaines licences exigent de citer l'auteur.
- **Modes incomplets par rapport à la décision du 3 nov. (toujours vrai le 14 nov.) :** cliquer sur un mode ne lance ni son ni playlist. Un widget ne peut être que sur une page, donc Study n'a ni musique ni ambiance. Reco déjà donnée : pas de lancement automatique du son.
- **Pas de retour arrière** après « Installer Study et Chill ». Supprimer une page déplace ses widgets sur une page voisine.
- **Temps de focus :** seul le dernier jour déjà enregistré est repris, donc le total peut sembler bas au début.
- **Une seule photo perso par compte,** même si plusieurs pages l'utilisent.
- **Widgets vides de Chill :** ils laissent des blancs, surtout Lecture. Laissé tel quel, puisque le design sera refait.
- **`.taste-skill/` n'est pas ignoré :** il n'y a pas de `.gitignore`, donc n'utilise jamais `git add -A` ou `git add .`.

## 6. Prochaines étapes

**Mise à jour du 14 déc. : Whop réel branché, vente encore fermée (`WHOP_ON = false`).** Compte Whop `biz_JXN6HrDXTuvSCP` (Folva, logo F), produit `prod_3uV6dIu2urpiQ`, offres cachées Pro `plan_x3dLZsVlXohiV` (7,99 €) et Worker `plan_exjggY8OrV85d` (14,99 €), TVA incluse, devise locale activée. Whop est vendeur officiel et reverse la TVA de chaque pays. Ancienne offre à 9,95 € cachée, ancien webhook désactivé, nouveau webhook `hook_hECYSgXaAoMnk` actif vers la fonction `whop`. Secrets dans Supabase, fonction déployée, et les 6 migrations qui manquaient en prod sont appliquées (vérificateur : tout OK). Clés dans `supabase/.env` (jamais commité). Reste : retraits Whop (identité + RIB, `standard_payout` inactif), mentions légales (`site/legal.html`), test d'achat réel 7,99 € puis remboursement, puis `WHOP_ON = true`. La carte Whop est réservée aux entreprises américaines : pas pour Damien.

**Mise à jour du 15 nov. :** Damien branche **Whop lui-même** maintenant. Il réfléchit avec Codex au partage gratuit/Pro (aujourd'hui, le seul payant envisagé est Study). Ensuite : sa session de test de Study (fichier de test `.taste-skill/cours-test-biologie.txt`, non commité), puis brancher l'IA via Fal, puis l'import par photo des notes papier. Détails en section 19.

**Priorité de Damien au 14 nov. : remplir la landing (`prototype/`), puis brancher Whop.** Il a dit vouloir brancher Whop lui-même ; aide-le. Pour Whop : prix réglés **TVA incluse**, lien vers les CGV avant le paiement, et une limite gratuit/Pro qui n'existe pas encore dans le code (à décider avec lui). Aucune variable Whop n'est encore définie ; jamais de clé dans le code.

Ensuite, d'après ses messages : sa journée de test complète (vrai compte, vrai téléphone), puis la refonte du design.

**Ancien ordre, gardé pour l'historique :**

Ordre historique recommandé à Damien le 6 nov. **Pas encore validé par Damien à cette date.** Conservé pour la passation du premier Claude ; la nouvelle priorité exprimée ensuite est Study, voir section 12. Ne pas lancer Whop ou une nouvelle refonte à la place du lot demandé par Damien.

1. **Récupérer son retour** sur les modes testés sur son vrai compte, et corriger ce qui cloche.
2. **Lui faire trancher gratuit/Pro et le prix TTC.** Tout le reste en dépend. Reco : photos perso, tous les sons et statistiques détaillées en Pro, à 3 €/mois TTC. Sois clair que ce prix n'est pas testé.
3. **Brancher Whop,** avec les prix réglés **TVA incluse** (sinon la TVA s'ajoute au paiement), et les limites du gratuit. Vois l'expérience Whop dans `HISTORIQUE_PROJETS.md`.
4. **Écrire mentions légales et confidentialité.** Fais-les relire : un modèle ne remplace pas un avis juridique.
5. **Au lancement,** retirer le `noindex` et le bandeau « Prototype » de l'accueil.
6. **Remplacer les images de la landing** et mettre les prix affichés en cohérence avec sa décision.
7. **Après les premières ventes :** son et playlist par mode, carnet de voyages et choix de destination, hydratation, sport, fiches de révision, vol de groupe.
8. **Refonte du design :** prévue par Damien une fois les fonctionnalités finies. Reco : après le paiement, pas avant.

**Ancienne recommandation de Claude :** déconseiller les nouveaux widgets, calories/poids et fiches IA. **Actualisation Codex :** Damien veut maintenant préparer le parcours Study. Calories/poids restent reportés et les coûts IA doivent toujours être mesurés ; ne pas utiliser cette ancienne recommandation pour ignorer son nouveau brief.

## 7. Règles légales à ne jamais oublier

- Pas de fausses stats, faux avis, faux compteurs, faux prix barrés (loi française). Prix affichés **TTC**.
- RGPD : données privées par défaut, collecter le minimum.
- Respiration et bien-être : un outil de détente, **aucune promesse médicale**.
- Ne jamais copier un concurrent (liquidjournal.app et FocusFlight sont des inspirations, pas des modèles).

## 8. Les outils que le prochain Claude doit avoir

### Indispensables

| Outil | Pourquoi | Comment l'avoir |
|---|---|---|
| **`design-taste-frontend`** | **Obligatoire pour tout écran** (`CLAUDE.md` §3) | Déjà dans le repo (`.claude/skills/`), en v2. Source : `Leonxlnx/taste-skill`. Node 22+ et Chrome/Chromium requis. **Ne pas passer en 2.5 sans l'accord de Damien :** cette version retire la partie écrans d'app et dashboards et pèse 40 Mo |
| `security-and-hardening` | Connexion, données, paiement | Déjà dans le repo |
| `shipping-and-launch` | Avant le lancement | Déjà dans le repo |
| **Connecteur Supabase** | Lire la base et appliquer les migrations | À connecter sur claude.ai, avec le compte de Damien |
| **Playwright 1.56.1 + Chromium** | Lancer les tests et faire les captures | Voir « Lancer les tests » |
| **`gh` et accès GitHub** | Pousser sur `main` | Compte qui a accès à `Zoykaiiiii/renzvi` |

### Plugins installés dans ce Codespace

| Plugin | Version | Rôle | Installation |
|---|---|---|---|
| **claude-mem** | 15.10.1 | Mémoire entre les sessions | `npm i -g bun` (requis), puis `claude plugin marketplace add thedotmack/claude-mem` et `claude plugin install claude-mem@thedotmack` |
| **ponytail** | 5.3.3 | Faire la solution la plus simple, audits et revues | `claude plugin marketplace add DietrichGebert/ponytail` puis `claude plugin install ponytail@ponytail` |
| **caveman** | 4.0.1 | Réponses très courtes pour économiser des tokens. S'active seul à chaque session, se coupe avec « stop caveman » | `claude plugin marketplace add JuliusBrussee/caveman` puis `claude plugin install caveman@caveman` |
| **agent-skills** (Addy Osmani) | 0.6.15 | 25 skills d'ingénierie : specs, tests, débogage, revue, mise en ligne | `claude plugin marketplace add addyosmani/agent-skills` puis `claude plugin install agent-skills@addy-agent-skills` |
| design | 1.2.0 | Critique, accessibilité, textes d'interface | `claude plugin install design@anthropic-plugin-directory` |
| engineering | 1.2.0 | Revue, débogage, tests, déploiement | `claude plugin install engineering@anthropic-plugin-directory` |
| marketing | 1.2.0 | Contenu, SEO, campagnes | `claude plugin install marketing@anthropic-plugin-directory` |
| postiz | 2.0.25 | Programmer des posts sur les réseaux | `claude plugin install postiz@claude-plugins-official` |

**Optionnel :** skill `agent-reach` (lire des plateformes comme Reddit ou YouTube, installé dans `~/.agents/skills`, source non retrouvée).

**Connecteurs aussi présents, inutiles pour Renzvi aujourd'hui :** Claude Docs, Canva, Framer, ForgeGUI, Vibe Prospecting, Replit. **Attention, Replit et ForgeGUI peuvent coûter de l'argent :** passer par le connecteur Replit a déjà déclenché le mode Power payant sur un autre projet. Demande toujours avant. Similarweb ne se connectait pas le 6 nov.

### Variables et secrets
Aucune variable d'environnement n'est utilisée pour l'instant. Whop en demandera : ne les écris jamais dans le code. Indique à Damien leur nom et où les remplir.

## 9. Ce que ce fichier ne transporte pas

- **La mémoire de Claude reste dans le Codespace :** `~/.claude/projects/-workspaces-renzvi/memory/` et la base de claude-mem (`~/.claude-mem/`). Si le Codespace est supprimé, seul ce qui est dans le repo survit. Ce fichier en reprend l'essentiel. Le détail de chaque essai technique et l'historique des conversations ne s'y trouvent pas.
- **Les captures d'écran de travail** étaient dans un dossier temporaire : considère-les comme perdues.
- **Sur un autre compte Claude,** les plugins synchronisés et les connecteurs n'existeront pas : il faudra les réinstaller.
- **Note périmée dans claude-mem :** la tâche `landing-argumentaire` dit « non commité ». C'est faux depuis `e0a59e9`. D'autres notes parlent de « landing v3 » ou d'un dashboard « à trancher » : le dashboard blanc en verre existe depuis `ffd1453`, et l'accueil a été remplacé par `c2b7e64`.

## 10. Historique des commits importants

| Commit | Ce qui a changé |
|---|---|
| `b4c256b` | Modes Study et Chill, temps de focus de la semaine (dernier commit produit) |
| `e0a59e9` | Prototype : argumentaire « Tes outils, au même endroit » et nouveaux fonds |
| `c2b7e64` | Le prototype devient la page d'accueil |
| `f210e14` | Pages du dashboard : créer, renommer, supprimer |
| `f27fad3` | Personnalisation : verre, accent, déplacement, tailles |
| `e481af7` | Landing Encre et démonstration du vol |
| `7ba887f`, `02fd77e`, `ff5f75d` | Widgets détente, lecture, inspiration, playlist, ambiance |
| `2b0e8ab` | Installation de l'app : manifeste, icônes, guide animé |
| `04ae36e`, `c32aa9c` | Vol de focus : ticket déchiré et hublot |
| `f4d27ad`, `ffd1453` | Dashboard blanc en verre, widgets, fonds, parrainage |
| `79879bb` | Page de connexion |

## 11. Les autres projets de Damien

Détails dans `HISTORIQUE_PROJETS.md`. Ne les mélange pas avec Renzvi.

- **NoBR :** son projet en lancement au 2 nov., avec une règle de décision au 30 novembre.
- **Dating Photo AI :** en ligne.
- **SaaS « histoire → vidéo verticale » :** un autre projet, pour plus tard.

## 12. Passation Codex — échanges avec Damien jusqu'au 7 novembre 2026

**Auteur de cette section : Codex, assistant connecté au dépôt, chargé par Damien de compléter la mémoire du premier Claude.** Les faits de code s'appuient sur `main` au commit produit/documentation `3cb4997` et la mise à jour d'`IDEES.md` publiée dans `c0bd315`. Cette section est une transmission de contexte, pas le compte rendu d'une nouvelle implémentation Study.

### 12.1. Mon rôle et la répartition du travail

- **Damien** pilote le produit et tranche surtout le design et les usages. Il est non technique. Il souhaite des avis francs, y compris lorsqu'une idée est coûteuse ou prématurée ; pas de validation flatteuse ni de choix d'architecture à lui faire arbitrer sans raison.
- **Codex** lit le dépôt, vérifie `git status`/l'historique, analyse les propositions et les livraisons de Claude, structure les idées et rédige les prompts de réalisation. Il distingue faits vérifiés, hypothèses commerciales, recommandations et idées futures.
- **Claude Code** réalise les fonctionnalités, vérifie le code courant, teste et montre le résultat à Damien. Il garde son jugement technique ; un prompt n'est pas une invitation à appliquer aveuglément une hypothèse périmée.
- **Limite du rôle Codex :** ne pas modifier spontanément l'application en parallèle de Claude. Damien a explicitement demandé des exceptions : mise à jour de la documentation et intégration d'un ZIP livré par Claude. Cela ne donne pas une autorisation générale de développer tous les widgets du backlog.
- **Publication :** Damien a demandé les commits/pushs précédents. Cette autorisation n'est pas permanente : attendre un nouveau « commit push » pour publier une nouvelle tâche. Pousser directement sur `main`, sans PR, avec `git push origin main`, après les vérifications adaptées.
- Plusieurs assistants et comptes/environnements peuvent travailler sur ce repo. Toujours vérifier les changements distants ; ne pas écraser les fichiers, réinitialiser la branche ou importer aveuglément les copies d'un ZIP.

### 12.2. Ce que Codex a effectivement fait

- Lu et discuté le code avec Damien, préparé des prompts pour Claude Code local puis Claude Code cloud ; le Claude cloud ne possède pas automatiquement notre historique ou les fichiers locaux.
- Analysé les exports Refero/Notion fournis par Damien, puis les ZIP successifs du prototype. La palette bleue puis la palette prune ont été abandonnées au profit d'Encre.
- Ajouté les premières idées Codex à `IDEES.md`, publiées sur demande dans `7e65756`.
- Intégré le prototype Encre fourni en ZIP, avec ses fontes/images/scripts, sans écraser l'application déjà présente. Publication demandée par Damien : `e481af7`. À cette étape, le prototype était séparé de l'accueil.
- À cette intégration, vérifié localement les interactions à 320/390/768/1440 px, les ressources, les offres, le guide d'installation et le vol, avec animation complète/rejeu/fermeture à 390 et 1440 px. La suite d'installation passait. Ce résultat concernait cette version et un navigateur de test, pas tous les commits ultérieurs ni tous les vrais téléphones.
- Récupéré ensuite les réalisations de Claude : personnalisation, pages, modes, temps de focus et nouvel accueil. **Aujourd'hui `site/index.html` est l'accueil ; `site/prototype.html` redirige vers lui.** Ne pas revenir à l'ancien conseil consistant à ouvrir une landing séparée à `/prototype.html`.
- Actualisé `IDEES.md` au commit `c0bd315` : inventaire des 15 widgets et fonctions construites, statuts partiels, **35 prompts modifiables**, dont 10 lots Study. Vérifications documentaires faites ; aucune fonction Study construite et aucune suite applicative relancée pour ce changement documentaire.

### 12.3. Direction produit issue de notre conversation

- **Le moodboard reste l'écran principal.** Un grand cahier de cours peut cohabiter avec notes, minuteur, musique, ambiance et flashcards. La vision n'est pas une succession d'apps indépendantes à configurer.
- **Promesse : tous ses outils réunis.** La landing doit faire reconnaître la dispersion des notes, tâches, musique et outils de révision, puis montrer leur rassemblement. Une longue liste de widgets et une animation d'avion ne suffisent pas à expliquer la valeur de Renzvi.
- **Priorité actuelle : Study.** On ne cherche plus à multiplier des widgets qui demandent de tout retaper. Les données importées et les résultats des séances doivent alimenter les autres vues.
- Vision des grands usages : Études, Chill, Sport et Bien-être. Sport/Bien-être et les autres compositions possibles (Création, Projets, Quotidien, Voyage, Langues) sont des pistes futures, pas des modes déjà construits. Création a particulièrement plu à Damien. Il n'a pas demandé de les développer maintenant.
- La personnalisation demandée par Damien (verre plus lisible, accent, déplacement, Petit/Moyen/Grand) et les modes Study/Chill ont déjà une implémentation. Ne pas les remettre au début du backlog comme fonctions absentes.

### 12.4. Study : source unique, plusieurs outils

**Formulation retenue dans l'échange : « J'importe mon cours une fois, puis mes outils de révision se remplissent autour. »**

Le cahier conserve le document et ses chapitres. Depuis un chapitre ou un passage, on crée des cartes, textes à trous, résumés ou quiz. Une carte garde sa source pour revenir au cours. Les réponses alimentent les prochaines révisions et les difficultés, sans demander de recopier un cahier d'erreurs.

**Ordre proposé par Codex, documenté pour validation lot par lot dans `IDEES.md` :**

| Lot | Contenu | État actuel |
|---|---|---|
| S1 | Grand cahier, matières/chapitres, import texte et PDF textuel, lecture et sources privées | **En ligne le 9 nov.** (`10257b1`), migration appliquée. Test RLS entre deux comptes sur la vraie base pas encore fait |
| S2 | Flashcards et textes à trous liés aux passages, création/import simples sans API | **En ligne le 9 nov.** (`1469574`), migration passée par Damien. Test RLS entre deux comptes pas encore fait |
| S3 | Révisions du jour et répétition espacée | **Codé le 9 nov.** (`site/study/revisions.js`, FSRS via `site/vendor/ts-fsrs-5.4.2`, licence MIT ; migration `20261109000200_study_revisions.sql`, fonction `study_answer`). **En ligne le 9 nov.**, migration passée par Damien |
| S4 | Crédits et protection des appels IA, d'abord avec fournisseur simulé | **Codé le 9 nov.** Migration `20261109000300_ia_credits.sql` (portefeuilles, journal, travaux, grille de prix, budget global) et fonction serveur `supabase/functions/ia` avec fournisseur simulé. Tests : `tests/ia.check.sh` (Postgres et Deno dans Docker). **En ligne le 9 nov.** : SQL passé par Damien, fonction `ia` déployée (verify_jwt, version 1). Aucun fournisseur réel |
| S5 | Génération depuis le cours et explication d'un passage, résultats réutilisables | **Codé le 9 nov.** avec fournisseur simulé : `site/study/ia.js` (panneau IA du Cahier, Expliquer), `supabase/functions/ia/valider.ts` (format, citations vérifiées). Aucun modèle réel choisi ni testé |
| S6 | Quiz et retour automatique sur les erreurs | **Codé le 9 nov.**, widget `quiz` caché (`labo: true`, visible avec `?labo=1`), migration `20261109000400_study_quiz.sql` |
| S7 | Schémas masqués avec tirage aléatoire | **Codé le 9 nov.**, widget `schemas` caché, migration `20261109000500_study_schemas.sql` (bucket privé `schemas`) |
| S8 | Guide Study court, contextuel, facultatif ; à enrichir au fil des lots | **Codé le 9 nov.**, widget `guide` caché, migrations S6 à S8 passées par Damien le 9 nov. Design de tous les widgets à refaire en session dédiée |
| S9 | Photos/PDF scannés et gros imports, éventuellement 200 photos de plusieurs cahiers | Reporté |
| S10 | Écouter une synthèse audio | **Explicitement reporté par Damien** |

- **Schémas :** Damien veut une « roulette ». Tirer parmi des légendes/zones pertinentes déjà identifiées, révéler puis répondre Trouvé/À revoir. Première version sans IA : l'étudiant encadre les zones une fois. La détection automatique des légendes est une extension, pas une capacité acquise.
- **Guide :** simplifier le parcours avant d'ajouter des explications. Importer, choisir un chapitre et commencer une séance ; proposer les widgets nécessaires sans écraser le moodboard existant. Le guide d'installation PWA et le premier lancement déjà présents ne remplacent pas ce guide Study.
- **Cours numériques :** un PDF peut être du texte ou un scan. Commencer par texte/PDF textuel ; ne pas promettre que tous les PDF s'extraient parfaitement. Conserver l'original et signaler les passages illisibles ou incertains.
- **200 photos :** classement par cahier, contrôle qualité, essai sur quelques pages, estimation du coût, travaux par lots reprenables et bornés. Pas une seule requête géante ; ne pas lancer ce traitement payant dans S1.

### 12.5. Choix techniques proposés par Codex, à vérifier au moment du build

Damien a confié à Codex la préparation technique des prompts pour pouvoir se concentrer sur le design. Les choix suivants sont des recommandations de départ, **pas une architecture déjà installée** :

- Conserver le site HTML/CSS/JS et Supabase ; organiser Study en modules dédiés, sans migration globale vers Next.js.
- Tables Study et stockage privé pour cours, chapitres, documents versionnés, cartes, questions et tentatives. Ne pas charger un cours entier dans `widget_state`, limité à 64 Ko par ligne ; y conserver la petite configuration du widget.
- Identifiants et références stables vers les passages/pages sources. Contrôles d'accès par compte, pas de documents publics par défaut.
- Évaluer un lecteur/extracteur PDF maintenu tel que PDF.js pour le texte et la lecture, et une bibliothèque de répétition espacée maintenue telle que `ts-fsrs`. Vérifier versions, licences et intégration avant de les installer ; ce ne sont pas des dépendances présentes.
- Un moteur de cartes/questions partagé, plutôt qu'un backend différent pour chaque widget. Réutiliser les résultats au lieu de les régénérer à chaque ouverture.
- Pour les fonctions payantes : appels serveur authentifiés, par exemple avec les fonctions Supabase ; solde et réservations atomiques côté serveur, idempotence, dépenses et retries bornés. Ne jamais mettre une clé fournisseur dans le navigateur.
- Vérifier le code et les migrations réellement appliquées. Le code à écrire, les migrations créées, les migrations appliquées et un essai sur un vrai compte sont quatre états distincts.

### 12.6. IA, crédits et prix : propositions, pas décisions commerciales finales

- Damien souhaite que les plans puissent accéder aux mêmes widgets, avec des volumes d'IA différents. Un modèle de crédits l'intéresse. **Ni cette segmentation ni les limites ne sont implémentées.**
- Repères les plus récents discutés : Pro **7,90 € TTC/mois**, Pro IA **15,90 € TTC/mois**, palier supérieur à 30 € envisagé. Les propositions précédentes à 3 €, 4,90 €, 8,80 € ou 12,90 € ne sont pas les références les plus récentes.
- La landing affiche 76 € / 153 € TTC à l'année comme hypothèses. Damien a évoqué une remise annuelle de 50 % ; **ce n'est pas une remise validée par des coûts mesurés**. Codex recommande davantage de prudence et une comparaison de rentabilité, pas de maximiser seulement l'encaissement immédiat.
- Gratuit permanent avec crédits de découverte ou essai court : **toujours ouvert**. Codex a d'abord proposé sept jours, puis a explicitement corrigé cette recommandation trop catégorique. Aucun papier psychologique ne prouve que sept jours est optimal pour Renzvi.
- Recommandation actuelle de Codex : widgets classiques gratuits et découverte IA plafonnée, puis abonnement pour un usage régulier. C'est une hypothèse à tester, pas une décision de Damien à appliquer silencieusement.
- Mesurer la marge par visiteur et la rétention, pas seulement la conversion parmi les inscrits. L'effet du gratuit ou de la personnalisation ne prouve pas une conversion payante.
- L'objectif de Damien de « plus de 90 % de bénéfice » doit être clarifié : marge après coûts directs, bénéfice net et trésorerie annuelle ne sont pas équivalents. Inclure TVA applicable, paiement, IA et infrastructure avant de promettre une marge.
- Pour limiter les abus : email vérifié, petit crédit de découverte, limites serveur de fréquence/concurrence/taille et plafond global. Une IP partagée ne prouve pas un double compte. Aucun dispositif anti-abus ni paiement n'a été construit dans cet échange.

### 12.7. Ce qu'il ne faut pas supposer à propos des modèles IA

- Aucun fournisseur ni clé n'a été configuré pour Study.
- Damien a cité fal et « Haiku 5.5 ». **Ce nom et sa disponibilité n'ont pas été confirmés.** Une clé fal donne accès à son catalogue pris en charge, pas automatiquement à tous les modèles Anthropic.
- Gemini Flash-Lite a été proposé comme candidat économique à tester pour du texte. Codex n'a pas pu vérifier les tarifs actuels : les pages externes étaient bloquées par le réseau. Le repère historique cité pour Gemini 2.5 Flash-Lite n'est pas un devis actuel ni une preuve qu'il est le moins cher du marché.
- Vérifier le modèle exact, son tarif, les postes réellement facturés, la qualité sur des cours français et les conditions d'utilisation avant de choisir. Faire les coûts sur des générations représentatives, y compris échecs et nouvelles tentatives.
- Importer/extraire une fois peut éviter de relire les photos à chaque demande, mais une nouvelle génération continue à coûter. Lire un résultat déjà stocké, retourner les cartes et planifier les révisions n'exigent pas un nouvel appel IA.
- Une grosse génération rapide n'est pas forcément chère ; un document long, une entrée image ou des appels répétés avec tout l'historique peuvent l'être. Ne pas fixer les crédits sur le seul nombre de fichiers ou de cartes.
- Recherche produit : les documentations officielles d'Anki (répétition espacée, textes à trous, images masquées, imports, séances ciblées) et d'Obsidian Canvas ont pu être consultées. Les autres apps évoquées sont des repères à revérifier ; ne pas présenter notre échange comme un audit à jour de toutes leurs offres.

### 12.8. Design et limites de présentation à transmettre

- **Landing Encre validée par Damien :** papier `#f6f5f4`, blanc `#ffffff`, encre `#242424`, texte `#615d59`, lin `#eeeae4`, sable `#d9cdbd`, scène sombre `#151515`. Ne pas réintroduire la palette bleue ou prune précédente sans sa demande.
- Conserver les animations existantes lorsqu'il demande d'améliorer l'argumentaire. La séquence de vol montre une vue depuis le siège avec hublot/aile/ciel et mouvement au défilement ; elle ne remplace pas la promesse de réunir les outils.
- Damien a autorisé des visuels générés (images, illustrations, 3D, mockups) si les outils le permettent, sans dépense supplémentaire non autorisée et sans altérer le logo.
- Pour le prototype, il veut montrer l'expérience cible au présent plutôt qu'une accumulation de « bientôt ». Le compromis préparé par Codex est une mention globale lisible de prototype et des fonctions démontrées. Ne pas en déduire que ces fonctions existent dans le dashboard ni simuler un achat ou une génération réussie.
- Les avertissements sur les images de la section 5 restent à vérifier à partir des fichiers actuels : certaines images ont déjà été remplacées. Ne pas répéter aveuglément l'ancien inventaire de fonds. La publication du prototype ne vaut pas validation de leurs droits.

### 12.9. Prochaine reprise conseillée

1. Récupérer l'état courant de `main`, vérifier les changements locaux et le lot réellement demandé par Damien.
2. Lire le statut actuel et le prompt correspondant dans `IDEES.md`. Les cases cochées signifient « trouvé dans le code », pas « revérifié en production ».
3. Si Damien lance Study sans autre précision, recommander **S1 : cahier et import unique** comme première tâche isolée. Ne pas exécuter les 35 prompts d'un coup ni anticiper les photos/audio.
4. Prendre les décisions techniques courantes, expliquer leurs conséquences, et réserver à Damien les choix produit/design, les accès manquants et les coûts nécessitant son accord.
5. Tester le lot, rendre captures et limites ; attendre son retour et une nouvelle demande de publication. Mettre ensuite à jour le statut de l'idée réellement construite.

### 12.10. Environnements et accès : ne pas confondre les comptes

- Damien a alterné entre Claude Code dans Codespaces et Claude Code cloud, notamment à cause de quotas et d'une offre promotionnelle. Leurs outils, fichiers temporaires, historiques, crédits et accès ne sont pas automatiquement identiques. Ne pas promettre qu'un crédit réservé au Web finance l'utilisation de Claude dans un terminal.
- Une limite GitHub Codespaces, une limite hebdomadaire Claude et un budget d'API du futur produit sont trois sujets distincts. Un nouveau compte GitHub doit avoir les droits d'accès au dépôt ; la facturation applicable à son Codespace doit être vérifiée, notamment si une organisation paie.
- Garder le même dépôt évite de perdre la continuité de l'historique et de Vercel. Les changements non commités d'un ancien Codespace ne sont pas récupérés simplement en ouvrant le même dépôt ailleurs.
- Un nouvel assistant doit repartir des fichiers versionnés et des accès réellement disponibles. Ne pas lui demander de refaire toute la configuration ni d'installer tous les plugins historiques si sa tâche n'en a pas besoin.

**Signature : Codex — rôle de prompteur, analyste du dépôt et soutien produit de Damien.** Cette section est identifiable comme mon complément ; elle ne réattribue pas le travail ni les vérifications historiques du premier Claude.

## 13. Chantier Chill (labo) — Claude, 9 novembre 2026

**Caché du public.** Accès : `dashboard.html?chill=1` (gardé sur l'appareil, `?chill=0` pour sortir). Drapeau séparé de `?labo=1` (Study). Les 8 widgets Chill ont `labo: 'chill'` : absents du catalogue public, des modes, du premier lancement et de la landing. Bouton « Labo Chill » : liste des 15 fonctions, « Ajouter à la page » (vraie sauvegarde) et bac à sable (tailles Petit/Moyen/Grand, données vides/exemple/copie, chargement lent, erreurs de chargement/enregistrement/stockage ; rien n'est écrit sur le compte).

**Fichiers :** `site/chill/chill.js` (chargé partout : moteur audio unique `ChillSon` extrait du widget Ambiance, arrêt progressif, séances `chillRespiration`/`chillPause` réutilisées par les widgets publics, chargeur `chillLazy`, vue agrandie, envoi au tableau d'inspiration), puis chargés à la demande : `jardin.js`, `atelier.js` (dessin + coloriage), `jeux.js` (puzzle + tangram), `fenetre.js`, `ambiances.js` (préréglages + arrêt progressif), `cinq.js`, `labo.js`, `chill.css` (styles provisoires en variables).

**Les 15 :** 1-6 existantes (ambiance, playlist, respiration, pause, lecture, inspiration), comportement public inchangé (ambiance/respiration/pause passent par chill.js). 7 jardin, 8 dessin, 9 coloriage, 10 puzzle, 11 tangram (3 silhouettes vérifiées : carré, grand triangle, parallélogramme), 12 fenêtre, 13 mes ambiances, 14 arrêt progressif (capacité, dans « Mes ambiances »), 15 j'ai cinq minutes : développées en labo et testées automatiquement. Design à faire, intégration publique à faire pour 7-15.

**Sauvegarde :** petit état dans `widget_state` (`jardin`, `dessin`, `coloriage`, `puzzle`, `tangram`, `fenetre`, `ambiances`). Dessins en PNG dans le bucket privé `dessins` (12 max, 1,5 Mo, noms imposés). Local seulement : photo du puzzle (jamais envoyée), minuterie d'arrêt (`renzvi:sommeil`), dernière activité « cinq minutes ».

**Migration `20261109000800_chill_labo.sql` passée en ligne.** Vérifié le 10 nov. en lecture seule : le bucket `dessins` existe et `widget_state_widget_check` contient les widgets Chill. Note : Damien colle le SQL dans l'éditeur, donc `list_migrations` ne montre pas ces migrations. Il faut vérifier les tables, buckets et contraintes.

**Tests réellement lancés le 9 nov. :** `node tests/chill.test.cjs` (25 OK), `tests/chill.check.cjs` (Chromium, Supabase simulé, 2 passages OK), `tests/rls.check.sh` avec les cas Chill (RAPPORT OK, base jetable), `login` et `personnalisation` OK après le refactor. `install`, `landing`, `cahier`, `cartes` passaient au début de la session, pas relancés après.

**Limites connues :** croissance et arrosage du jardin vérifiés côté navigateur seulement (sans enjeu : pas de monnaie). Le bac à sable Ambiance partage le vrai moteur audio. Rien n'a été essayé sur un vrai téléphone ni un vrai compte. Prochaines étapes : passer la migration, essai réel, session design (illustrations, couleurs, présentation), puis intégration publique widget par widget.

## 14. Présentations de l'espace (labo) — Claude, 14 novembre 2026

**Caché du public.** Accès : `dashboard.html?vues=1` (gardé sur l'appareil, `?vues=0` pour sortir). Brief de Damien (via Codex) : plusieurs présentations des mêmes outils (grille, arbre, constellation, tableau libre, carnet, bureau à fenêtres, pièce illustrée, orbite de focus, parcours), livrées par lots. **Lot 1 fait : le socle commun et le Tableau libre.** Poussé (`945d56d`).

**Usage et présentation sont séparés.** Usage = la page (Study, Chill, pages perso) : onglets du rail. Présentation = sa disposition, choisie par page dans le sélecteur « Présentation » de l'en-tête. Exemple : Study en tableau libre, Chill en grille.

**Un seul état par outil.** Une présentation ne crée, ne copie et ne relance aucun widget. Elle ne déplace même pas les boîtes dans la page, car un iframe déplacé se recharge et la musique s'arrête. Elle change seulement leur place, avec des variables CSS (`--x`, `--y`, `--w`, `--z`) retirées en partant. Minuteur, lecteur et tâches continuent sans interruption (vérifié par test).

**Sauvegarde :** dans la ligne `ecran` de `widget_state`, sans migration. `screen.vues = { v: 1, page: { [pageId]: vueId }, places: { [vueId]: { [pageId]: { [widgetId]: { x, y, z } } } } }`. Validée au chargement par `cleanVues` : une autre version ou des valeurs abîmées font revenir la page à la grille. **Gardée même hors labo**, donc un enregistrement public n'efface rien. Limite : un futur `v: 2` serait effacé par un ancien onglet resté ouvert.

**Contrat d'une présentation** (`applyVue` dans `dashboard.html`) : un fichier `site/vues/<nom>.js` (+ `.css`) chargé à la demande, qui définit `window.vueXxx(ctx)` et rend `{ relayout(), leave() }`. `ctx` fournit `ids()`, `box(id)`, `title(id)`, `from` (place d'avant de chaque boîte, pour que rien ne saute), `places()`, `save(places)` et `say(texte)`. Pour ajouter une présentation : une entrée dans `VUES`, plus son fichier. En cas d'échec de chargement, la grille reste et un message s'affiche.

**Ouverture et fermeture réutilisables :** `zoom()` anime maintenant la boîte depuis sa place (`morph`, transformation seulement, interrompue proprement, rien en mouvement réduit). Le changement de présentation fait glisser chaque widget de son ancienne place à la nouvelle, seulement quand la personne clique, jamais au chargement. Ces deux animations s'appliquent aussi à la grille publique.

**Tableau libre :** glisser par l'en-tête ou la poignée (souris, doigt, stylet), flèches au clavier sur la poignée (16 px, Maj : 64 px), aimantation à 8 px, le widget touché passe devant. Au premier passage, chaque widget garde la place qu'il avait dans la grille. Sous 728 px, pas de placement libre : les widgets s'empilent dans l'ordre du tableau, avec une note.

**Widgets témoins testés :** Heure (simple), Tâches (éditable), Minuteur focus (minuterie), Playlist (iframe), Cahier (grand contenu). Les autres fonctionnent par construction (même boîte), mais n'ont pas été essayés un par un.

**Tests :** `tests/vues.check.cjs` (profil de démo `vues`) couvre choix par page, un seul exemplaire, minuteur et lecteur conservés, glisser souris et clavier, sauvegarde puis rechargement, retour à la grille, fermeture pendant l'animation, mouvement réduit, téléphone, panne de chargement et conservation hors labo. Le 14 nov., `vues`, `parcours`, `personnalisation`, `login`, `chill`, `cahier`, `cartes` et `install` passent. Rien n'a été essayé sur un vrai compte ni sur un vrai téléphone.

**Limites connues :** l'ouverture agrandie écrase un instant le contenu pendant le zoom (effet « app qui s'ouvre »). Le tableau ne s'élargit pas : les places sont en pixels, ramenées dans la largeur de l'écran. Les places des widgets retirés restent enregistrées, ce qui est sans effet. Prochains lots : les autres présentations, à choisir par Damien.

**Curseurs (14 nov., poussés avec `945d56d`) :** les curseurs natifs (réglages Flou/Opacité, volumes d'Ambiance) prennent le style « piste fine + bouton blanc à halo » demandé par Damien, en CSS (`input[type=range]`, remplissage par `fillRange`). Nouveau réglage **Zoom du fond** (40 à 100 %, `screen.look.fond`) dans Personnaliser > Fond, avec un curseur « en ligne » (`inlineSlider`) : sous 100 %, la photo est moins agrandie et une copie floue remplit les bords. La durée du vol est un **compteur à trois chiffres** (`minuteDial`, +/− à maintenir, flèches, Page haut/bas, Début/Fin). Les composants React/Tailwind/shadcn fournis par Damien n'ont pas été installés : le dashboard est en HTML/JS sans React, donc ils ont été refaits en JS natif, avec le même comportement. Test : `tests/curseurs.check.cjs`.

## 15. Interactions du dashboard — Claude, 14 novembre 2026

**Brief de Damien (via Codex) : barres de défilement, minuteur à cadran, roue des modes à l'appui long, création de modes, rail d'actions, taille et repli des widgets, verrou par code.** Tout est public (pas de drapeau labo). Poussé (`753bc38`). **Le rail d'actions de droite décrit ci-dessous a été retiré le 14 nov. au soir (section 17).**

**Les quatre composants fournis** (React Bits et un curseur shadcn/Radix) sont en React + Tailwind/motion ; le dashboard est en HTML/JS sans build. Ils ont été **réécrits en JS natif, sans dépendance**, dans `site/dash/` (attribution React Bits en tête de chaque fichier) :

| Fichier | Rôle |
|---|---|
| `dash/comet-dial.js` | Cadran CometDial (arc, perle, traînée selon la vitesse, élan, clavier). Le ressort de motion est remplacé par un petit intégrateur. Aucune horloge propre |
| `dash/minuteur.js` | Le widget Minuteur focus : moteur à heure de fin, préréglages + cadran + champs min/s synchronisés |
| `dash/option-wheel.js` | Roue OptionWheel (arc, flou, fondu, molette, glisser, flèches). Adaptée : options = vrais contenus, clic = choisir, Entrée = choisir |
| `dash/modes.js` | Appui long, roue des modes, fenêtre « Créer un mode », rail d'actions rapides |
| `dash/layout.js` | Taille fine (colonnes 3-12, hauteur 140-1200 px, crans de 8) et repli |
| `dash/code-slots.js` | Cases CodeSlots (champ invisible unique : clavier numérique, collage, retour arrière, flèches) |
| `dash/lock.js` | Verrou de l'appareil |
| `dash/dash.css` | Styles de tout ça, en variables du dashboard (clair/sombre, accent) |

**Pièce jointe A :** ce n'est **pas** un composant de barre de défilement, c'est le curseur `Slider` de shadcn/Radix (vertical, info-bulle). Le transformer en barre aurait détourné le défilement. Les barres sont donc stylées en CSS (`scrollbar-width`/`scrollbar-color`, et `::-webkit-scrollbar` pour Safari), avec le langage visuel du curseur (pouce rond, piste discrète). Défilement natif intact. Chrome/Edge/Safari : `::-webkit-scrollbar` (sans flèches, survol, pressé à l'accent) ; Firefox : la norme, sans état pressé. Les zones qui masquaient déjà leur barre (onglets, polices) la masquent toujours. Limites, lecteurs Spotify/YouTube et éléments du navigateur non stylables. Pas de gouttière réservée sur la page (`scrollbar-gutter`) : elle laissait une bande vide à droite du vol en plein écran. Conséquence : la page peut bouger d'une dizaine de pixels quand elle passe de « défile » à « ne défile pas » (Windows, barres classiques). Les widgets à hauteur fixe ont, eux, une gouttière stable.

**Minuteur :** données `minuteur = { length, dur (s), day, minutes, log, run }`. `run = { end }` en cours, `{ left }` en pause : une session **survit au rechargement** (ancienne limite levée). Si l'heure de fin passe pendant que la page est fermée, la session est comptée une fois au retour. Durée 0:10 à 180:00 ; minutes comptées = durée arrondie à la minute. Pendant une session, cadran, champs et préréglages sont bloqués avec « Remets à zéro pour changer la durée ». Sous 220 px de large, pas de cadran : le temps en grand et une barre.

**Modes :** un mode = une page (`screen.pages`), qui gagne `icon` et `accent` facultatifs (sans migration, ligne `ecran`). Appui long ~550 ms sur un endroit sûr (fond, cadre ou en-tête d'un widget), annulé si le doigt bouge de plus de 10 px, défilement, relâchement, sélection de texte. Jamais sur un bouton, un champ, les notes, un dessin, un lecteur, une poignée. Le relâchement ne choisit rien. Désactivé en mode Disposer (le glisser et les poignées ont la main). La roue s'ouvre **en plein écran**, centrée, fond flouté (demande de Damien du 14 nov.) ; un clic sur le fond ferme. Entrée animée : fondu du flou, titre puis modes qui glissent un à un (le mode actuel d'abord), la roue tourne jusqu'au mode actuel ; rien en mouvement réduit. Mêmes actions par le rail (« Changer de mode ») et au clavier. Max 6 modes (inchangé), donc pas de liste de débordement. **Créer un mode** : nom (unique), icône (10), couleur (8 ou celle de l'écran), départ vide ou même fond. **Pas de copie de disposition** : un widget n'existe qu'une fois et vit dans un seul mode ; copier dupliquerait ses données. « Nouvelle page » de Personnaliser garde sa création rapide (nom seul) ; même objet « page » au bout. La couleur choisie dans Réglages va au mode affiché s'il a la sienne.

**Rail d'actions** (à droite, à gauche si la barre est à droite) : Ajouter un widget (le catalogue existant), Changer de mode, Créer un mode, Disposer l'écran. Sous 1024 px : un seul bouton « Actions » en bas à droite.

**Disposition :** `screen.spans`, `screen.heights`, `screen.collapsed`, validés au chargement. Poignée en bas à droite en mode Disposer (Échap annule, flèches au clavier). Un préréglage Petit/Moyen/Grand efface la taille fine. Sous 728 px, rien de tout ça ne s'applique. « Réinitialiser la disposition » (Personnaliser > Page) remet tailles et repli sans toucher au contenu. Le déplacement existant gagne Échap pour annuler.

**Verrou :** un **écran de confidentialité sur cet appareil**, pas une sécurité du compte. Code à 6 chiffres, jamais stocké : `localStorage` garde un sel et une empreinte PBKDF2-SHA-256 (210 000 tours). Codes trop simples refusés. Se verrouille à l'ouverture, sur « Verrouiller maintenant », et en option après 5/15/30 min sans activité (ou au retour d'un onglet caché aussi longtemps). Verrouillé : tout le reste est `inert`, dialogues et roue fermés ; minuteur et sons continuent. 5 essais, puis attente de 30 s doublée à chaque erreur (15 min max). **Code oublié** = déconnexion ; la reconnexion retire le verrou de l'appareil, rien n'est effacé. **Limites assumées** : contournable par qui contrôle le navigateur (outils de développement, effacer le stockage), données non chiffrées, empreinte d'un code à 6 chiffres devinable hors ligne. Une vraie protection demanderait une vérification serveur et de bloquer l'accès aux données dans la RLS : non fait, à décider avec Damien. **Aucune migration.**

**Tests (14 nov.) :** `tests/interactions.check.cjs` (nouveau) couvre tout ce qui précède, captures avec `SHOTS=dossier`. Passent aussi : `login`, `personnalisation`, `vues`, `parcours`, `chill`, `cahier`, `cartes`, `install`, `landing`, `repas`. `curseurs` échoue une fois sur deux sur le roulement des chiffres du vol, comme avant ces changements (test instable connu). Rien essayé sur un vrai compte ni un vrai téléphone. Le rendu logiciel du Codespace est lent avec le flou plein écran de la roue : les tests attendent la fin des animations.

## 16. Menus déroulants — Claude, 14 novembre 2026

**Demande de Damien : plus de fenêtre blanche du navigateur avec surlignage bleu dans les menus déroulants.** Un seul composant, `site/dash/select.js` (+ styles `.dd-*` en fin de `dash/dash.css`), sans dépendance. Poussé (`3eee39c`).

- **Principe :** chaque `<select>` simple ajouté à la page est repéré automatiquement (observateur) et reçoit juste après lui un bouton `role=combobox` + une liste `role=listbox` (modèle WAI-ARIA « select-only combobox »). Le `<select>` natif reste la source de vérité, masqué (`.dd-native`, `aria-hidden`) : valeur, `onchange`, libellés, enregistrement et `selectOption` des tests marchent comme avant. Un `sel.value = …` du code met le bouton à jour. Sans le script, le menu natif reste.
- **Liste :** dans la couche du dessus (`popover`), donc jamais coupée par un widget ; ajoutée dans le `<dialog>` quand le menu en fait partie (sinon inerte). S'ouvre au-dessus s'il manque de place dessous, 320 px max puis défilement, suit le défilement et le redimensionnement, se ferme au clic dehors, Échap (sans fermer le dialogue), Tab, perte du focus.
- **Clavier :** flèches, Début/Fin, Page haut/bas, Entrée/Espace, saisie de lettres, Alt+flèche. Options désactivées sautées. Coche à l'accent sur l'option choisie, survol gris, focus clavier entouré à l'accent. Mouvement réduit : aucune animation.
- **Style d'un menu :** le bouton ne reprend pas la classe du `<select>` (les tests et le code qui cherchent `.cahier-pick` trouveraient deux éléments). Pour styler : `.ma-classe + .dd-trigger` ou `.parent :is(select,.dd-trigger)`. Un `<select>` qui doit rester natif : attribut `data-native`.
- **Menus concernés (10) :** page du widget (Disposer), verrou auto (menu du compte depuis le 14 nov., section 17), Cahier ×2, Flashcards, Révisions, Quiz, Schémas, Dessin, Repas ×3.
- **Tests :** `tests/selects.check.cjs` (nouveau, captures avec `SHOTS=dossier`) ; `tests/cahier.check.cjs` vérifie aussi le menu à groupes. Rien essayé sur un vrai iPhone ni sous Firefox/Safari.

## 17. Menu latéral unique et Personnaliser direct — Claude, 14 novembre 2026

**Brief de Damien (via Codex) : garder la barre de gauche, la rendre repliable, retirer la liste des modes, un seul parcours « Personnaliser », le compte sous le profil.** Poussé le 14 nov. (`5896964`).

**Le menu (`#bar`, `site/dashboard.html`)** : logo + bouton « Masquer le menu » / « Afficher le menu » (`#bar-toggle`, `aria-expanded`), « Ajouter un widget » (le catalogue existant), « Changer de mode » avec « Mode : X » dessous (ouvre la roue ; l'appui long marche toujours), Favoris, puis en bas « Personnaliser » et « Mon compte ». **La liste des modes (Mon écran, Study, Chill…) n'est plus affichée** ; les pages, leurs fonds et leurs widgets ne bougent pas.
- **Grand écran (≥ 1024 px), refait le 15 nov. à la demande de Damien (« ouverture automatique ») :** toujours une **pastille** au départ (logo + bouton, 60 × 110 px) ; l'écran garde une marge fixe (`--side` 84 px). Le menu complet (244 px, toute la hauteur) s'ouvre **par-dessus l'écran**, aucun widget ne bouge (vérifié par les tests). Plus de colonne épinglée ni de choix gardé (`renzvi:menu` est ignoré).
  - **Survol** (souris seulement, `(hover:hover) and (pointer:fine)`) : la pastille ou un **bord gauche de 12 px** (`#bar-edge`, ne recouvre aucun widget) ouvrent (`body.bar-peek`). Reste ouvert tant que la souris est sur le menu, sur le menu du compte, ou que le **focus clavier** est dedans ; se ferme 0,3 s après la sortie (pas de clignotement).
  - **Bouton « Masquer »** : ferme tout de suite ; le survol ne le rouvre pas tant que la souris n'est pas sortie de la place qu'occupait le menu. Choisir une action (Ajouter, Changer de mode, un favori, Personnaliser) ferme aussi le menu, sans ce blocage.
  - **Ouvert exprès** (clavier : Entrée sur le bouton ; ou toucher) : `body.drawer-open`, voile transparent qui avale le clic à côté (rien n'est activé dessous), Échap, focus rendu au bouton.
  - **Geste prioritaire** : bouton de souris enfoncé, glisser ou redimensionner un widget en cours = pas d'ouverture.
  - Animation 0,24 s (largeur, hauteur) ; le contenu est posé à sa largeur finale et découvert, rien ne se recompose. Aucune en mouvement réduit.
- **Tablette et téléphone** : une pastille en haut à gauche (logo + bouton) ; le menu s'ouvre en **tiroir** (voile, Échap, toucher à côté), le reste de l'écran est inerte pendant ce temps. Toujours fermé au chargement. L'ancienne rangée des modes en bas de l'écran est supprimée.
- **Supprimés** : le choix « Place de la barre » (gauche/haut/droite/bas) des Réglages, le rail d'actions de droite (`.qrail` dans `dash/modes.js`), le bouton « Réglages » séparé, « Ouvrir les réglages », le bandeau Personnaliser du bas et ses onglets téléphone.

**Favoris** : `screen.favoris` (ligne `ecran`, sans migration), liste d'identifiants de widgets, 8 au maximum, validée au chargement (inconnus et doublons oubliés). « Gérer » ouvre une fenêtre : ajouter, monter/descendre, retirer. Un favori **ne copie rien** : il change de mode si besoin, déplie le widget s'il est replié, le fait défiler, lui donne le focus et l'entoure un instant. Retirer un widget du catalogue le retire des favoris. La liste défile seule : Personnaliser et le compte restent visibles.

**Personnaliser** = le panneau de droite (`#settings`, titre « Personnaliser »), en quatre groupes : **Fond d'écran** (galerie, ta photo, zoom du fond), **Apparence** (thème clair/sombre, accent, polices, coins, espacement, verre ; pas de thème « système », il n'existait pas), **Disposition** (« Disposer les widgets » ferme le panneau et ouvre la petite barre « Disposer » du bas avec Terminer ; « Réinitialiser la disposition » demande maintenant confirmation et dit ce qui change), **Espace actuel** (mode affiché, « Créer un mode » = la même fenêtre que la roue, Renommer, Supprimer avec confirmation). La création rapide « nom seul » a disparu : un seul chemin de création. Enregistrement inchangé : automatique, curseurs enregistrés au lâcher, état honnête (« Enregistrement… », « Enregistré », « Pas encore enregistré. Nouvel essai… ») en haut du panneau.

**Compte** (`#menu`) : e-mail, abonnement, parrainage, installer l'app, **verrouillage de l'écran** (déplacé depuis les Réglages), revoir les premiers pas, déconnexion. Le raccourci « Thème, couleurs et polices » est retiré (c'est dans Personnaliser).

**Corrigé au passage** : avec 6 modes, la roue ne s'ouvrait plus du tout (erreur dans `dash/option-wheel.js`, deux classes passées d'un coup). Le panneau et le menu du compte respectent maintenant le mouvement réduit. La liste des menus déroulants (`dash/select.js`) se range dans un menu `popover` quand elle en fait partie (sinon un clic dedans fermait le menu).

**Tests** (15 nov.) : `tests/menu-lateral.check.cjs` sections 1, 1 bis et 1 ter (pastille, survol, passage au menu, bord gauche, Masquer sans réouverture, menu du compte, clavier, clic à côté, glisser jusqu'au bord). `showMenu` de `tests/menu.cjs` survole la pastille sur ordinateur. Avant : nouvelle suite `tests/menu-lateral.check.cjs` (captures avec `SHOTS=dossier`) ; aides communes dans `tests/menu.cjs` (ouvrir Personnaliser, Disposer, changer de mode par la roue au clavier, ouvrir le compte), utilisées par `personnalisation`, `login`, `interactions`, `parcours`, `curseurs`, `vues`, `chill`, `selects`. Rien essayé sur un vrai téléphone ni un vrai compte.

**Limites connues** : sur téléphone, changer de mode demande un geste de plus qu'avant (ouvrir le tiroir, puis la roue) ; l'appui long reste le raccourci. Sur grand écran, la colonne de 1100 px garde sa largeur max : replier le menu recentre l'écran plus qu'il ne l'élargit au-delà de 1 400 px.

## 18. Autres chantiers déjà poussés, jamais résumés ici (10-13 novembre 2026)

**Nouvelle landing (`prototype/`, `7f624f8`, puis `58497fb`, `d902501`).** Décision de Damien (12-13 nov.) : refaire **seulement la landing** en Next.js + Tailwind v4 + GSAP + React Bits ; le dashboard reste en HTML statique dans `site/`. Sa consigne : « Use GSAP for all motion on this site: scroll-driven sections, text reveals on scroll, a pinned hero, smooth scrolling. The bar is gsap.com/showcase. »
- `prototype/scripts/copy-site.mjs` copie `site/` dans `prototype/public/` avant le lancement et la construction (sans l'ancienne landing), donc `/dashboard`, `/login`, `/legal` gardent leurs adresses. Composants React Bits via `prototype/components.json`. Polices auto-hébergées (`next/font`).
- Aperçu : `cd prototype && npm run build && npx next start -p 3100`.
- **Blanc premium (17 nov., demande de Damien) — `prototype/` est la landing principale.** Nouveau héros (référence Hero10 de 21st.dev, `components/ui/hero-10.tsx`) : fond blanc, titre centré sur deux lignes en Georgia (Gelasio en secours sur Android/Linux, réglage limité au héros dans `.hero`, `app/globals.css`), phrase, bouton **bleu** « Créer mon espace » vers `/login.html` avec l'aimant (`components/Magnet.tsx`), puis trois cadres presque blancs en éventail, **vides**, à remplir dans `HERO_MEDIA` (`app/page.tsx`), image ou vidéo muette. Inclinaison des cadres en CSS (réduite sur téléphone). Héros non épinglé (carrés du logo retirés de `Motion.tsx`). **Toute la page** : palette neutre (`--color-paper` blanc, gris `lin`/`sable` neutres, `--color-accent` #2563eb, survol #1d4ed8, classe `.btn-accent` sur les boutons d'action), plus de fond de couleur derrière l'orbite ni les dashboards (cartes en thème clair), offres, FAQ et pied de page blancs avec contour fin. La barre de navigation est devenue une barre simple blanche sur toute la largeur (`components/Nav.tsx`) : logo, sections (celle en cours en bleu), Connexion, bouton bleu ; un filet fin apparaît au défilement. Damien prévoit de remplacer la première illustration par une animation motion design du dashboard. Test : `tests/hero.check.cjs`.
- **`lp-v1/`** : copie de la landing avec le même héros en version beige (avant le passage au blanc). Doublon à supprimer quand Damien confirme.
- **Mise en ligne :** dans Vercel, passer le dossier racine (Root Directory) de `site` à `prototype`. Pas encore fait.
- Ouvert : il devait envoyer une image de référence pour la barre de navigation ; le vol (ticket) est retiré de cette landing seulement, portée jamais confirmée ; les illustrations sont des emplacements vides (`Slot` dans `prototype/components/Bits.tsx`) ; la phrase aux polices changeantes montre des polices qui ne sont pas toutes dans le choix de Personnaliser ; pas de bouton « Installer l'app » ; jamais essayée sur un vrai téléphone ni dans TikTok/Instagram. Son avis du 13 nov. : « pas mal ».

**Pages légales (`1bbdb5c`)** : voir section 5. Police Hanken Grotesk hébergée sur le site (`1f030d2`) : plus d'appel à Google Fonts depuis le dashboard et le login.

**Connexion (`9e0ac6b`)** : panneau photo et formulaire sombre, Instrument Serif italique hébergée.

**Nutrition en labo (`9d5020f`, `6f56027`)** : widget `repas` « Qu'est-ce qu'on mange ? » (`?labo=1`), onglets Surprends-moi, Avec mon frigo, Chercher, Gardées. 1 020 recettes de fr.wikibooks (CC BY-SA 4.0), importées par `outils/recettes_wikibooks.py` dans `site/nutrition/recettes.json` ; chaque fiche garde le lien vers la source et la licence (obligatoire). Allergènes inconnus, c'est écrit sur chaque fiche. Migration `20261110000000_nutrition_repas.sql` passée en ligne. Un journal alimentaire ferait mentir la page de confidentialité (« pas de données de santé »). Ne pas commiter `outils/__pycache__`.

**Refonte du dashboard (`5972f54`, `2cc6b9f`, `f8757de`, `a680c0b`)** : catalogue avec aperçu et exemples, premiers pas, vue agrandie, états vides en pointillés, Réglages (thème, accents, polices, verre). La « barre flottante » de `a680c0b` a été remplacée par le menu latéral (section 17, `5896964`).

## 19. Mon espace Study (Arbre) et décisions IA — Claude, 14-15 novembre 2026

**Widget `etude` « Mon espace Study »** (`labo: true`, visible avec `?labo=1`) : prévu pour le Pro, caché tant que l'abonnement n'existe pas. Fichiers : `site/study/etude.js` (le hub plein écran : chapitres, flashcards associées, notes, lecture de l'extrait, dock avec minuteur), `site/study/arbre.js` (l'arbre dessiné depuis les vrais cours : une grosse branche par matière, un libellé par chapitre, déplacement, zoom, « Voir tout », clavier), `site/study/etude.css`. Le dock pilote le minuteur existant via `window.renzviMinuteurLive` (`site/dash/minuteur.js`) : pas de second minuteur. `dashboard.html` passe aussi `peer` et `savePeer` aux widgets.
- **Base** : migration `20261114000000_study_liens.sql`, tables `study_links` (chapitre relié à un paquet de flashcards, par référence, aucune carte copiée) et `study_notes` (une note par chapitre). **Passée en ligne par Damien le 15 nov.**, vérifiée : RLS active, 3 et 4 règles. Tests RLS ajoutés dans `tests/rls.check.sql`. Sans la migration, le widget marche en mode dégradé (testé).
- **Tests** : `NODE_PATH=~/pw/node_modules node tests/arbre.check.cjs`. Le 15 nov. : arbre, menu latéral, interactions, Cahier, Flashcards, vues, menus déroulants, personnalisation, parcours et Chill passent tous.
- **Jamais essayé par Damien** : ni Study en entier (Cahier, Flashcards, Révisions), ni l'arbre, ni sur téléphone. C'est le prochain test.

**IA : décisions et faits du 15 nov.**
- Damien a du crédit sur **Fal**. Fal donne accès aux modèles de texte (Claude, GPT, Gemini) via `openrouter/router`, et à la vision via `openrouter/router/vision`. La variante « sans entraînement sur les données » (`any-llm/enterprise`) est abandonnée chez Fal : le cours passe par Fal, OpenRouter et le fabricant du modèle, à écrire dans la page confidentialité.
- Aujourd'hui `supabase/functions/ia/fournisseur.ts` n'a que le fournisseur `simule` : une clé seule ne sert à rien. À faire : un fournisseur `fal` (environ une demi-journée), secrets Supabase `FAL_KEY` et `IA_FOURNISSEUR=fal` remplis par Damien, jamais dans le chat. Vérifier prix et modèles sur Fal avant, avec un coût par utilisateur.
- **Cours numérique (PDF avec texte, .txt, copier-coller) : pas d'IA**, le Cahier lit et découpe déjà. **Notes papier (photo, scan) : IA vision obligatoire**, l'OCR gratuit est mauvais sur l'écriture manuscrite. Reco Claude : c'est sans doute l'argument de vente n°1 de Study, à mettre en Pro avec un plafond de pages par mois et un petit crédit d'essai.
- **Ordre recommandé** : test de Study sans IA, puis Fal, puis import photo. Ne pas mélanger, sinon on ne sait pas d'où vient une panne.
- **Gratuit/Pro (hypothèse de Claude, non tranchée)** : gratuit = dashboard, widgets, import numérique, flashcards à la main, révisions ; Pro = import photo, cartes par l'IA, espace Study en arbre, plus de cours. Le payant doit se voir dans le gratuit (cadenas et aperçu), sans faux compteurs ni faux prix barrés.


## 20. Vol de focus interactif — Claude, 15 novembre 2026

**Décision de Damien (avec Codex) : le Vol de focus passera en Pro**, à retravailler. Pas encore de limite gratuit/Pro dans le code : le vol reste public pour l'instant.

**Fait le 15 nov. (`site/dashboard.html`), deuxième version après son retour (image de référence d'une appli de focus : inspiration, pas copie)** :
- Déroulé : « Déchirer et décoller » → plein écran → **on déchire le billet soi-même** (`tearTicket` : tirer le talon vers la droite ou le bas ; un petit coup ne suffit pas, le papier revient ; le bouton « Déchirer le billet » le fait d'un geste pour le clavier) → **la cabine en perspective** (`boardCabin` : nez au loin, 2 + 2 places A C | D F, numéro de rangée dans l'allée, place choisie qui s'allume, caméra qui glisse jusqu'à la rangée) avec **le même compteur à 3 chiffres** que le widget pour la durée (la destination suit) → « Décoller » : plongée vers la place, puis le hublot. « Ne pas partir » sur les deux écrans. La durée choisie dans la cabine revient dans le widget.
- **Hublot plus grand** : `--hublot-size` 88vw (téléphone), presque toute la hauteur (écran large).
- **Paysages au sol retirés** (Damien n'aimait pas) : seulement la mer de nuages, qui défile vite (vitesse ×4,5, 30 images/s). **Ambiance selon l'heure du départ** (`AMBIANCES`, `ambianceNow`) : matin (5-9 h), jour (9-17 h), coucher de soleil (17-21 h), nuit avec étoiles et lune (21-5 h). Le choix de l'ambiance par l'utilisateur n'existe pas.
- `site/lockin.js` (landing) garde son ancienne copie du vol, non modifiée.
- Tests : `tests/login.check.cjs` (déchirure à la souris, demi-déchirure qui revient, places, compteur de la cabine, durée renvoyée au widget, « Ne pas partir »).

**Reporté à la demande de Damien** : travailler avec le vol sur un deuxième écran ou quitter la page sans perdre le vol (aujourd'hui, sortir du plein écran ou de l'onglet annule le vol au bout de 10 s). À trancher avec lui : un réglage « mode deuxième écran » qui ne surveille pas le plein écran.

**Idées validées pour le Pro, pas construites** : fonds d'écran vidéo et GIF (à la Discord), avec taille plafonnée, pause en « réduire les animations », réglage de flou. La **constellation** (2e présentation de l'espace Study) vient après le test de l'arbre ; redemander son image de référence à Damien.

## 21. Vue agrandie et disposition — Claude, 15 novembre 2026

**Brief de Damien (rédigé avec Codex) : vue agrandie pleine page, puis disposition en pages horizontales à la iPhone (appui long, cases, glisser entre pages).** Découpé en lots, validé par Damien : lot 1 maintenant, en public ; lots 2 et 3 en labo ; lot 4 = passage en public après son test.

**Lot 1 (fait et poussé le 15 nov.) :**
- **Causes trouvées** : (1) la hauteur réglée à la poignée (`--h`, `site/dash/dash.css`) s'appliquait aussi à la vue agrandie, d'où un Flashcards agrandi tout plat ; (2) la vue agrandie faisait 920 px de large au plus et ne recomposait aucun contenu (horloge minuscule dans un grand cadre) ; (3) en mode Disposer, la barre d'outils (Avant, Après, tailles, Page) était **dans** le widget et l'agrandissait de 70 à 155 px, donc après « Terminer » le widget semblait rétrécir ; (4) en agrandissant, le widget quittait la grille, la page raccourcissait et le navigateur remontait.
- **Vue agrandie** (`site/dash/agrandi.css`, `zoom()` dans `dashboard.html`) : tout l'espace de l'appli (16 px de marge, bord à bord sur téléphone avec les zones sûres), pas le plein écran du navigateur. Bouton « Retour au tableau » (focus dessus à l'ouverture, retour du focus sur le bouton d'agrandissement), Échap (sauf si un menu du widget l'a déjà pris), menu et autres widgets inactifs. Un emplacement vide (`.zoom-holder`) garde la place du widget dans la grille : rien ne bouge derrière, on revient au même endroit. Le widget agrandi est un conteneur `size` : son contenu se compose avec la vraie largeur et la vraie hauteur. Compositions : Heure (grande au centre), Minuteur (grand cadran, réglages à côté), Notes (éditeur 17 px), Respiration, Temps de focus (barres hautes), états vides à taille humaine ; les listes restent une colonne centrée de 960 px au plus. Un widget replié s'ouvre en entier. Rien n'est recréé : un minuteur continue (même moteur), un texte tapé en grand est le même.
- **Grandes vues propres** : Dessin, Coloriage, Jardin (`chillAgrandir`, `site/chill/chill.css`) prennent aussi tout l'espace, bouton « Retour au tableau ». Le Cahier ouvert n'est plus écrasé par la hauteur enregistrée.
- **Disposer** : la barre d'édition flotte par-dessus le contenu, sous le titre : la taille vue en disposant est celle qui reste.
- **Barre d'édition compacte** : en mode Disposer, l'en-tête du widget ne garde que la poignée et un bouton « Options » ; Avant/Après, tailles et Page s'ouvrent dans un panneau flottant (un seul ouvert à la fois, Échap ou clic dehors le ferme). Avant, la barre cachait la case à cocher des Tâches. À la souris : poignée et bouton de 32 px ; au doigt ils gardent 44 px. Les tests ouvrent le panneau avec `options(page, titre)` de `tests/menu.cjs`.
- **Poussé le 15 nov.** (lots 1 et 2 + barre compacte). Toutes les suites passent. **Corrigé ensuite (15 nov.)** : le widget « Mes ambiances » (Chill labo) ne se chargeait plus depuis 8a610db : le vol avait ajouté une constante globale `AMBIANCES` dans `dashboard.html`, même nom que dans `site/chill/ambiances.js` (« Identifier 'AMBIANCES' has already been declared »). Celle du vol s'appelle maintenant `VOL_CIELS`. Aucun autre nom global en double entre `dashboard.html` et `site/**/*.js` (vérifié). Leçon : un test rouge « déjà rouge avant » peut cacher une vraie panne, le regarder tout de suite.
- Tests : `tests/agrandi.check.cjs` (parcours A, B, G du brief, téléphone, repli, Échap, défilement gardé).

**Lot 2 (fait et poussé le 15 nov.) : présentation « Pages »** (labo `?vues=1`, choix « Pages » dans le sélecteur Présentation de l'en-tête ; c'est une présentation comme le Tableau libre, pas un nouveau drapeau).
- Fichiers : `site/vues/pages.js`, `site/vues/pages.css`. Contrat des présentations : aucun widget recréé ni déplacé dans la page, seules des propriétés de style (grid-column/row en ligne, variables `--pg-*`), toutes retirées par `leave()`.
- Modèle : un mode (Study, Chill…) = un usage ; ses pages rangent ses widgets. Chaque page = grille de **12 colonnes × 6 rangées** qui tient dans l'écran (plus de défilement vertical ; le contenu d'un widget défile à l'intérieur). Enregistré dans `ecran.vues.places.pages[mode] = { n, d: { id: { p, c, r, w, h } } }` (page, colonne, rangée, largeur, hauteur en cases), vérifié par `cleanVues`. Conversion : un widget sans place prend la première place libre (taille = préréglage Petit/Moyen/Grand ou largeur réglée à la poignée) ; une place valide ne bouge jamais ; pages vides retirées.
- Navigation : défilement horizontal natif aimanté (doigt, pavé tactile), points en bas (« Aller à la page N », flèches au clavier, version compacte « Page 2 sur 12 » au-delà de 9 pages). La molette verticale ne tourne pas les pages. Une colonne vide de largeur nulle termine la grille pour que la dernière page s'aligne.
- Édition : **appui long 500 ms** (tolérance 8 px) sur le cadre, l'en-tête ou le vide d'un widget (jamais un bouton, champ, dessin, lecteur, curseur) ; le widget suit le doigt sans relâcher. « Disposer les widgets » (Personnaliser) ouvre la même édition. Barre en haut « Terminer » ; Échap, ou toucher le fond, termine. Pendant l'édition le contenu des widgets ne répond plus, des cases discrètes apparaissent, deux poignées par widget (déplacer, taille). Place visée montrée en pointillés ; **occupée = rouge « Place occupée », refusée, rien n'est déplacé d'office ni enregistré**. Taille à la poignée, aimantée aux cases, minimums par widget (`MIN` dans pages.js), le contenu suit en direct. Clavier : flèches (case), Maj + flèches ou poignée de taille (taille), « Place occupée » / « Bord de la page » annoncés. Enregistrement seulement quand un geste est validé.
- Appui long : sur un widget → édition ; sur le fond (y compris une case vide) → roue des modes (`site/dash/modes.js` ignore les widgets en Pages). Jamais les deux.
- Téléphone (< 728 px) : disposition **dérivée** de l'ordinateur (un widget par rangée, toute la largeur, page après page), points et balayage, **pas d'édition** (message). Disposition propre au téléphone = lot 3.
- Vue agrandie dans Pages : marche (pas d'emplacement vide ajouté, points et barre inactifs derrière).
- Tests : `tests/pages.check.cjs` (parcours C, G, I, J du brief, place refusée, clavier, rechargement, panne d'enregistrement, téléphone).
- Limites connues : au doigt, si le doigt bouge un peu pendant l'appui long, la page peut commencer à défiler et l'appui est annulé (il faut rester immobile 0,5 s) ; on ne glisse pas encore un widget vers une autre page (lot 3) ; la conversion range les widgets dans l'ordre, sans chercher la disposition la plus compacte.

**Lots suivants (à faire, en labo)** :
- Lot 3 : glisser vers une autre page par le bord (attente ~600 ms), page provisoire à droite jetée si on annule, « Déplacer vers une page », disposition séparée téléphone, rotation.
- Défilement vertical : Damien n'a pas tranché ; le lot 2 suit son brief (chaque page tient dans l'écran). À lui confirmer à son test.

## 22. Chat du dashboard (labo) — Claude, 15 novembre 2026

**Demande de Damien :** intégrer « à la lettre » le composant React fourni (`PromptInputBox`, prompt shadcn/Tailwind/TypeScript), avec un petit bouton à personnage (comme l'assistant de Notion) qui ouvre le chat.
- **Où est le composant** : `prototype/components/ui/ai-prompt-box.tsx` (copié tel quel ; dossier `components/ui` créé, c'est là que la CLI shadcn installe ses composants, alias `ui` de `components.json`) et sa démo `prototype/components/ui/demo.tsx`. **Seul changement** : `className?: string` ajouté au type `PromptInputActionProps` (sans lui, `next build` échoue au contrôle des types). Dépendances ajoutées à `prototype/` : `lucide-react`, `framer-motion`, `@radix-ui/react-dialog`, `@radix-ui/react-tooltip` ; pour construire : `esbuild`, `@tailwindcss/cli`, `tw-animate-css` (classes `animate-in` du composant).
- **Le dashboard n'est pas en React** : le chat est un **îlot** construit depuis `prototype/chat/` (`ChatIA.tsx` = personnage + panneau ; `chat.css` = Tailwind limité à l'îlot, sans remise à zéro générale) par `cd prototype && node scripts/build-chat.mjs`, qui écrit `site/dash/chat-ia.js` (≈ 153 Ko compressés : React, framer-motion, Radix) et `site/dash/chat-ia.css` (couches `@layer` retirées, sinon les styles du dashboard passaient devant). **À refaire après chaque changement de `prototype/chat/` ou du composant.** Chargé à la demande, **seulement avec `?labo=1`**.
- **Aucun assistant branché** : un message envoyé reste dans le fil avec « L'assistant n'est pas encore branché : ton message n'est parti nulle part. » Rien d'inventé, rien de payé. Brancher un vrai service = une fonction serveur (Fal, crédits plafonnés par personne), puis remplacer `onSend` dans `ChatIA.tsx`.
- **Limites du composant tel quel** (gardées puisque demandé « à la lettre ») : bulles d'aide en anglais (« Upload image », « Send message », « Voice message ») et textes « Search the web… », « Think deeply… », « Create on canvas… » ; boutons Search/Think/Canvas qui ne font que préfixer le message ; micro factice (aucun enregistrement, envoie « [Voice message - N seconds] ») ; il injecte dans toute la page `*:focus-visible{outline-offset:0 !important}` (contours de focus collés aux boutons du dashboard en labo).
- Comportement : personnage en bas à droite (52 px), panneau au-dessus (400 × 600 px max) ; téléphone : feuille pleine largeur qui suit le clavier (`visualViewport`), fond figé. Fermer garde conversation, brouillon et position de lecture. Échap ou « Réduire le chat » ferme, focus rendu au personnage. Caché pendant le verrou, Disposer, Pages en édition, la vue agrandie et le tiroir du menu. La roue des modes ignore l'appui long sur le chat (`site/dash/modes.js`).
- Tests : `tests/chat.check.cjs` (captures avec `SHOTS=dossier`).
- **Symbole de l'assistant (16 nov., demande de Damien)** : le visage au trait est remplacé par la grille du logo Renzvi dont le carré en bas à droite devient une étincelle (`Personnage` dans `prototype/chat/ChatIA.tsx`, bundle reconstruit).
- **17 nov. (demande de Damien)** : le symbole devient le personnage **LiveOrb** (`prototype/components/ui/live-orb.tsx`, composant fourni ; deux chaînes cassées par un retour à la ligne réparées ; `prototype/lib/utils.ts` ajouté pour `cn`). **Boutons factices retirés** de `ai-prompt-box.tsx` (Search, Think, Canvas, micro) : restent trombone et Envoyer (inactif sans message), textes en français, couleurs via les variables `--chat-*`. **« Personnaliser le chat »** (en-tête) : style Verre (défaut, suit le verre, le thème, l'accent et les coins du dashboard) ou Nuit ; personnage Irisé, Couleur du thème, Blanc ou Noir. Gardé dans `localStorage` (`renzvi:chat`) seulement, pas dans le compte.

## 23. Présentation « Constellations » de l'espace Study (labo) — Claude, 15 novembre 2026

**Brief de Damien : cinq présentations Pro des mêmes cours (Constellations, Arbre, Archipel, Carnet, Bibliothèque), mêmes données, une par lot.** Lot fait : **Constellations**. Les trois autres ne sont pas commencées.
- **Fichiers** : `site/study/constellations.js` (le ciel), styles dans `site/study/etude.css`, enregistrée dans `VUES` de `site/study/etude.js` (onglet « Constellations » de l'en-tête de l'espace). Même contrat que l'Arbre (`window.etudeVues[id](ctx)` → `update`, `reveal`, `leave`). Aucune nouvelle table, aucune donnée nouvelle : cours, chapitres, paquets (`study_links`), notes (`study_notes`), révisions (FSRS, `study_answer`) existants.
- **Le ciel** : une matière = une région (deux par rangée, emplacements fixes dans l'ordre du premier cours), un cours = une constellation dont les étoiles sont ses chapitres reliés **dans l'ordre du cours** (seul lien réel connu ; aucun trait entre cours différents). Placement déterministe (identifiant du cours + rang du chapitre) : ajouter un chapitre ajoute une étoile au bout, rien d'autre ne bouge (testé). Étoiles décoratives dans un canevas derrière (jamais cliquables), fond de nuit plein et collines sombres, pas de vidéo. Étoiles de contenu = boutons, cible de 44 px à l'écran quel que soit le zoom. Noms posés du côté libre (droite, gauche, dessus, dessous) ; sans place libre, le nom n'apparaît qu'au survol, au focus ou à la sélection. Dense (> 24 chapitres) : les cours se replient (une étoile « N chapitres ») ; de loin (< 55 %), les noms de chapitres se masquent. Nom d'une matière = la cadrer ; nom d'un cours = le replier/déplier ; « Voir tout le ciel », zoom, glisser, pincer, molette ; recherche et vue Liste communes.
- **Thème** : toujours de nuit (`data-etude-vue=constellations` sur le widget). Les feuilles (Lire, Réviser, Notes) restent sur papier.
- **Panneau du chapitre (commun à l'Arbre)** : fil d'Ariane, titre, « Chapitre N sur M » (+ « ta lecture s'est arrêtée ici » si la position du Cahier y est), fermer, onglets **Lire** (extrait, « Lire le chapitre » / « Reprendre la lecture »), **Notes** (la note lue dans le panneau, « Écrire / Modifier la note »), **Réviser** (« Flashcards du chapitre : N cartes · M à revoir », « Réviser mes cartes », paquets associés, « + Associer un paquet »). Onglet gardé sur l'appareil.
- **Entraînement libre** (nouveau, `site/study/revisions.js`, `data.libre`) : « S'entraîner sans changer le planning » montre les cartes du paquet sans les noter ; **rien n'est envoyé à la base**, c'est écrit à l'écran. La révision planifiée reste « Réviser mes cartes ».
- **Cadrage propre à chaque présentation** (`prefs.views` dans `renzvi:etude`, l'ancien `view` devient celui de l'Arbre) : passer Arbre ↔ Constellations ne mélange plus les zooms.
- **Pro** : comme l'Arbre, labo seulement (`?labo=1`) ; aucun droit Pro n'existe encore dans le code (Whop pas branché). À brancher : montrer les présentations Pro aux abonnés, garder Liste (et le Cahier, les Flashcards) pour tous si l'abonnement s'arrête.
- **Tests** : `tests/constellations.check.cjs` ; base commune extraite dans `tests/etude-harness.cjs` (utilisée aussi par `tests/arbre.check.cjs`, adapté aux onglets). `tests/curseurs.check.cjs` attend maintenant la fin réelle du roulement des chiffres (il échouait sur cette machine, paysage du vol rendu sans carte graphique, sans bug visible).
- **Limites** : pas de compte à rebours dans le dock (il n'existe pas ailleurs) ; les liens entre chapitres de cours différents n'existent pas dans les données, donc pas dessinés ; jamais essayé sur un vrai téléphone ni par Damien.

## 24. Plans d'abonnement (sans paiement) — Claude, 15 novembre 2026

**Décision de Damien (15 nov.) : deux plans payants, Pro 9,99 € et Worker 17,99 € TTC par mois. « Pour l'instant, créer que les plans. »** Le prix de Worker reste à justifier par de vraies fonctions ; le partage des fonctions entre Gratuit, Pro et Worker n'est pas décidé.
- **Migration `supabase/migrations/20261115000000_abonnements.sql`** — **passée en ligne par Damien le 15 nov.** :
  - `plans` : `gratuit` (0), `pro` (999 centimes), `worker` (1799 centimes), **TTC**, mensuels ; `whop_plan_id` vide (à remplir quand Whop sera branché). Lecture pour les comptes connectés, aucune écriture.
  - `abonnements` : une ligne par compte payant (`plan`, `statut` actif/essai/annule/expire, `fin`, `source` manuel/whop, `whop_membership_id`). Le navigateur lit **seulement sa ligne** et ne peut **rien écrire** : seul le serveur (plus tard le webhook Whop, clé de service) écrit. Pas de ligne = Gratuit.
  - `renzvi_plan()` : le plan en vigueur du compte connecté (un abonnement résilié vaut jusqu'à sa fin).
  - Testé par `tests/rls.check.sh` (Docker) : RAPPORT OK (personne ne se donne un plan, ne change un prix, ne lit l'abonnement d'un autre).
- **App** : « Mon compte » affiche le plan (« Pro · 9,99 € TTC par mois · résilié, actif jusqu'au … »). Sans la migration ou en panne : « Gratuit ». **Rien n'est verrouillé par le plan** (labo inchangé).
- **Mis à jour le 16 nov. : cadenas et paywall, voir section 32.** Serveur de démo et `tests/menu-lateral.check.cjs` (5 bis) couvrent l'affichage.
- **Pas fait** : paiement Whop, prix annuels, page de choix d'un plan, réservation de fonctions à un plan.
- **Migration nutrition reconstituée** : `20261110000000_nutrition_repas.sql` ne contenait qu'un « s » (commité vide le 10 nov., la vraie avait été passée à la main en ligne), ce qui cassait `tests/rls.check.sh`. Reconstituée (ajout de `repas` aux widgets autorisés). **Vérifiée par Damien le 15 nov. sur la base en ligne : mêmes 26 widgets, même ordre.** Ne pas la repasser en ligne.

## 25. Widget « Dictée » (labo) — Claude, 15 novembre 2026

**Demande de Damien : « fais-moi le widget où tu peux parler », avec le composant VoicePill de React Bits.** Choix de Damien : dictée dans une note (nouveau widget), reconnaissance vocale gratuite du navigateur.
- **Composant** : `prototype/components/voice-pill/VoicePill.jsx` et `.css`, copiés tels quels (seul changement : « Cancel » → « Annuler », le libellé visible). Construit par `cd prototype && node scripts/build-dictee.mjs` vers `site/dash/voice-pill.js` (≈ 73 Ko compressés, React compris) et `site/dash/voice-pill.css`, chargés seulement par le widget. **À refaire après chaque changement du composant ou de `prototype/dictee/`.**
- **Widget** `dictee` (`labo: true`, `site/dash/dictee.js`, `site/dash/dictee.css`) : appuyer sur le micro (appui court = l'écoute reste ouverte, appui long = s'arrête au relâché), parler ; le texte provisoire s'affiche en italique, puis rejoint la note à la fin. Glisser vers la gauche pendant l'appui annule (rien n'est ajouté). Espace/Entrée lancent et arrêtent, Échap termine. Note modifiable à la main, enregistrée comme le widget Notes (15 000 caractères).
- **Reconnaissance** : Web Speech API en `fr-FR`, gratuite. Chrome/Edge/Safari ; **pas Firefox** ni certains navigateurs intégrés (le widget le dit, la note reste utilisable). Sur Chrome et Edge, l'audio part chez Google ou Microsoft : c'est écrit dans le widget, **à ajouter à la page confidentialité** avant une sortie publique. Aucune voix n'est enregistrée, seulement le texte.
- **Limites** : la forme d'onde est simulée (`reactive: 'simulated'`), pas le vrai niveau du micro (éviter deux accès au micro en même temps, surtout sur iPhone) ; couleurs lues au chargement (changer de thème demande de recharger pour le bouton) ; jamais essayé avec une vraie voix (un navigateur de test n'entend rien : `tests/dictee.check.cjs` remplace la reconnaissance par une fausse).
- **Base** : `supabase/migrations/20261115000100_dictee.sql` ajoute `dictee` aux widgets autorisés (**appliquée par Damien le 16 nov.**). `tests/rls.check.sql` : 27 widgets.

## 26. Carnet : vue agrandie du Cahier (labo) — Claude, 15-16 novembre 2026

**« Agrandir » sur le Cahier ouvre un carnet plein écran, bord à bord** (`site/study/carnet.js`, `site/study/carnet.css`, branché par `site/study/cahier.js`) : onglets Cours / Mes notes / Révisions, chapitres à gauche, notes et signets à droite, recherche, surligner (4 couleurs), souligner, note liée à un passage, signets, « Reprendre ma lecture », révision d'un paquet du cours par-dessus le carnet. Réduire rend le widget compact tel qu'il était.
- **Base** : `supabase/migrations/20261115000200_study_annotations.sql` (table `study_annotations`, par utilisateur, RLS) — **appliquée par Damien le 16 nov.**
- **Corrigé le 16 nov.** : un signet et le retour sur l'onglet Cours remettent la ligne en haut (avant : décalée, au tiers de l'écran) ; première ouverture de Révisions qui plantait (restait sur « Mes notes ») ; Échap ne fermait plus la révision après une réponse (Échap est maintenant écouté sur toute la page pendant que le Cahier est agrandi) ; panneaux qui ne se repliaient pas quand l'écran rétrécit.
- **Tests** : `tests/carnet.check.cjs` (tous les parcours passent) ; `tests/cahier.check.cjs` mis à jour (le carnet a son propre champ de recherche ; le Cahier agrandi prend tout l'écran).
- **Pas fait** : jamais essayé sur un vrai téléphone ni avec un vrai compte.

## 27. Carte du compte avec SpotlightCard — Claude, 16 novembre 2026

**Demande de Damien : refaire le menu « Mon compte » en carte de profil (référence : carte sombre de React Bits), avec le composant SpotlightCard.** Pas encore commité.
- **SpotlightCard sans React** : le dashboard n'a pas React ; le charger pour une carte coûtait ~70 Ko à chaque visite. `site/dash/spotlight.js` reprend le composant à l'identique (mêmes réglages, valeurs par défaut, calculs et écouteurs), emballé en `spotlightCard(élément, réglages)` → `{ update, destroy }`. `site/dash/spotlight.css` = le CSS fourni, copié tel quel. La lumière est posée à l'ouverture de la carte (thème clair/sombre et accent du moment) et retirée 0,4 s après la fermeture : aucun écouteur ne tourne carte fermée. Réglages : intensité 0,12, rayon 220, bord 0,5, proximité 60.
- **Carte** (`#menu` dans `site/dashboard.html`) : avatar rond (photo du compte Google si `avatar_url`/`picture` en https, sinon initiales), vrai nom (sinon « Mon compte », rien d'inventé), adresse, badge du plan réel ; puis lignes repliables, une ouverte à la fois : Abonnement, Parrainage (nombre de filleuls dans la ligne), Installer l'app (ou « Application installée sur cet appareil »), Verrouillage de l'écran (« Activé » / « Désactivé » dans la ligne ; une phrase courte, les limites et le code oublié derrière « Limites et code oublié »), Revoir les premiers pas ; « Se déconnecter » en bas, discret. En-tête et déconnexion fixes, seule la liste défile. Rouverte, la carte repart repliée.
- **Toucher ou cliquer à côté** ferme la carte sans actionner ce qui est dessous (le clic est avalé, le suivant passe).
- **Tests** : `tests/compte.check.cjs` (nouveau) ; aide `acctSection(page, 'Parrainage')` dans `tests/menu.cjs` ; `login`, `menu-lateral`, `selects`, `interactions` déplient la section avant d'y cliquer.
- **Limites** : le lint du skill design signale l'ombre et les dégradés de SpotlightCard (c'est l'effet demandé) ; pas de gestion d'abonnement (rien n'existe) ; avatar photo jamais vu avec un vrai compte Google.

## 28. Vol de focus : boutons lisibles et retour en douceur après annulation — Claude, 16 novembre 2026

**Demande de Damien (capture : « Déchirer le billet » presque invisible).** Pas encore commité.
- **Cause** : `#flight .primary` prenait l'encre du thème (`--ink`) sur un bouton blanc ; en thème sombre, l'encre est claire → blanc sur blanc. « Décoller » désactivé était en plus à 45 % d'opacité par une règle **globale** de `site/study/cahier.css` (`.ghost:disabled,.primary:disabled{opacity:.45}`, ligne 9) qui touche tous les boutons du site. **Non corrigée hors du vol** : à revoir pendant la refonte.
- **Correction** : le vol a ses propres couleurs de boutons (`--flight-btn`, `--flight-btn-ink`, `--flight-off`, `--flight-off-ink`… sur `#flight`), le billet garde celles du thème. Désactivé = fond gris + texte lisible (≥ 4,5:1), jamais de transparence. Survol des boutons et des +/− du compteur visible sur fond sombre.
- **Annulation** (manuelle ou après 10 s hors du vol) : « Vol annulé » s'affiche, la scène s'efface en reculant (350 ms, nuages figés pendant le fondu), le dashboard intact réapparaît (rien de recréé : mode, page, widgets ; défilement remis ; focus sur « Déchirer et décoller »). Le widget dit « Vol annulé. Il ne compte pas dans ta journée. » (ou « tu l'as quitté plus de 10 secondes »), effacé au prochain départ. Plus de bouton « Fermer » après une annulation ; l'atterrissage garde son écran et son bouton. Onglet caché ou mouvement réduit : retour immédiat. Une seule fin par vol (clics répétés sans effet). « Ne pas partir » et « Fermer » utilisent le même retour en douceur.
- **Inchangé** : règles d'annulation (deux clics en 3 s, 10 s de grâce), comptage des minutes, vol de la landing (`site/lockin.js`).
- **Tests** : `tests/vol-retour.check.cjs` (nouveau : contraste, annulation, clics répétés, contexte, onglet caché, téléphone, mouvement réduit) ; `tests/login.check.cjs` mis à jour (plus de clic sur « Fermer » après une annulation). Sans carte graphique, le navigateur de test met ~5 s à redessiner le dashboard givré après le fondu : **à vérifier sur un vrai téléphone**.

## 29. Hublot creusé, vu de biais — Claude, 16 novembre 2026

**Demande de Damien (référence : capture d'une autre appli de focus, inspiration seulement)** : hublot creusé avec de la profondeur, vu avec un angle, l'heure toujours sur le hublot. Poussé le 16 nov. (`ba06458`).
- **Construit en vraie 3D CSS, sans image** : alcôve moulée dans la paroi (`.hublot-well::before`), cadre crème devant (`.hublot-frame`, anneau masqué), tunnel = 20 anneaux empilés en profondeur (`.hublot-depth i`, de plus en plus clairs vers la vitre), vitre au fond (`.hublot-view`, le paysage WebGL ne change pas). Réglages sur `#flight` : `--tilt` (angle de vue), `--persp`, `--depth`, `--rim`. L'heure (`#flight-clock`, toujours dans le panneau accessible) reprend le même angle pour rester posée sur la vitre.
- Hublot plus petit qu'avant pour laisser voir l'alcôve : `--hublot-size` 58vw (téléphone), 46vw / hauteur × 0,58 (écran large). Heure à 0,2 × la largeur.
- **Store interactif** (fait le 16 nov.) : `.hublot-shade` est un curseur accessible (`role=slider`, « Store du hublot ») ; on le glisse à la souris ou au doigt jusqu'à fermer le hublot (8 % à 100 %), ou au clavier (flèches 5 %, Page 25 %, Début ouvert, Fin fermé). Position gardée sur l'appareil (`localStorage` `renzvi:store`). Store sous l'heure (> 50 %) : l'heure passe en sombre (`.on-shade`). En 3D, les boîtes du hublot sont devant la vitre : `.hublot-well` ne prend pas les clics, seul le store. `#flight-window` n'est plus `aria-hidden` (le store doit être atteignable) ; le décor l'est.
- **Pas fait** : texture photo (option B, déconseillée : jure avec les nuages dessinés) ; la lumière du tunnel ne baisse pas quand le store est fermé.
- Tests : `tests/login.check.cjs` vérifie que l'heure est sur la vitre et à peu près au milieu (avant : au pixel près au centre de l'écran).

## 30. Mes polices : importer sa propre police — Claude, 16 novembre 2026

**Demande de Damien** : importer ses polices dans Personnaliser → Typographie, aperçu avant d'appliquer, gestion simple. Pas encore commité. **Migration écrite, pas appliquée.**
- **Où** : nouveau groupe « Typographie » du panneau Personnaliser (police des titres, police du texte, Mes polices). Chaque carrousel commence par une carte « + Ta police » (demande de Damien) qui ouvre l'import déjà ciblé sur les titres ou le texte ; le bouton « Importer une police » vise « Tout ».
- **Parcours** : choisir un fichier → vérifié sur place (extension, 3 Mo max, contenu réellement une police, lu par le navigateur, lettres a-z présentes) → aperçu dans le panneau et en direct sur l'écran derrière, choix « Appliquer à : Tout / Titres / Texte » → « Appliquer » envoie le fichier puis enregistre ; « Annuler » ou fermer le panneau remet la police d'avant. Rien n'est enregistré avant « Appliquer ».
- **Gestion** : liste avec « Active · Titres et texte », Renommer, Retirer (confirmation ; police active retirée → police par défaut), « Police par défaut ». Même fichier deux fois → pas de doublon (empreinte SHA-256), on retombe sur l'existante. 10 polices au plus.
- **Honnêteté sur les graisses** : lues dans le fichier (TTF, OTF, WOFF) : axe variable `wght`, sinon graisse unique (OS/2), italique (OS/2, `head`, axes `ital`/`slnt`). WOFF2 compressé en Brotli : non lisible dans le navigateur → l'aperçu le dit. Caractères absents (é, œ, €…) mesurés et listés.
- **Stockage** : bucket privé `polices` (`supabase/migrations/20261116000000_polices.sql`), fichiers `<compte>/1` à `<compte>/10`, 3 Mo, types `font/woff2|woff|ttf|otf`. Liste et choix dans la ligne `ecran` de `widget_state` (`screen.polices`, `look.titre`/`look.texte` = `p-<empreinte>`) : pas de nouvelle table, aucune adresse temporaire enregistrée. Au démarrage, seules les polices utilisées sont téléchargées ; police système derrière en attendant ou en cas d'échec (message « n'a pas pu se charger »).
- **Gardé intact** : le nom « Renzvi » et tout le panneau Personnaliser restent dans la police de l'interface (`--marque`) : une police illisible ne peut pas cacher « Annuler » ni « Police par défaut ». Carnet (serif à lui), chat IA (mono), `<code>` inchangés. Landing non touchée. Plans d'abonnement non touchés.
- **Code** : `site/dash/polices.js` (lecture du fichier, chargement, couverture, textes) ; reste dans `site/dashboard.html` (bloc « Mes polices »).
- **Tests** : `tests/polices.check.cjs` (nouveau) ; `tests/rls.check.sql` (polices : 10 max, noms imposés, B ne lit/écrit/supprime rien chez A) → RAPPORT OK ; `parcours`, `menu-lateral`, `personnalisation` mis à jour (groupe Typographie, carte « + »).
- **Limites** : pas de cache local (la police active est retéléchargée à chaque visite, quelques centaines de Ko) ; une famille = un fichier (Regular et Bold importés séparément font deux entrées) ; le fichier d'une police retirée peut rester si sa suppression échoue (écrasé à la prochaine importation) ; jamais essayé sur iPhone (le sélecteur de fichiers iOS peut griser .ttf/.otf selon l'app d'origine).

## 31. Pages dans chaque mode (iPhone) — Claude, 16 novembre 2026

**Demande de Damien** : des pages de disposition à l'intérieur de chaque mode, comme l'écran d'accueil d'un téléphone, et emmener un widget d'une page à l'autre en le glissant. **Pour tout le monde.** Pas encore commité.
- **Choix (validé par Damien)** : on complète la présentation « Pages » qui existait en labo (section 21, lot 2) au lieu de créer un deuxième système. Mode = Study, Chill, perso (`screen.pages`, inchangé) ; pages = rangement des widgets **dans** un mode (`ecran.vues.places.pages[mode] = { n, t, d }`, `t` = noms, vide = « Page N »). La roue change toujours de mode, jamais de page.
- **Pour tout le monde** : `VUE_DEFAUT = 'pages'` dans `dashboard.html`. Le sélecteur « Présentation » reste en labo. Secours par appareil : `localStorage renzvi:vue-defaut = grille` remet l'ancienne grille (aussi utilisé par les anciens tests).
- **Comptes existants** : rien à migrer en base. Au premier affichage, chaque mode range ses widgets dans l'ordre sur la page 1, avec la taille déjà choisie ; ce qui ne tient pas dans un écran (12 colonnes × 6 rangées) passe sur la page 2, 3… Contenus, identifiants, minuteurs en cours : intacts (aucun widget recréé).
- **Ce qui marche** :
  - Points en bas (un par page du mode, clic, flèches au clavier depuis les points), balayage au doigt (défilement natif aimanté, les gestes des dessins/jeux/champs restent à eux), dernière page vue retenue par mode et par appareil (`renzvi:pg:<mode>`).
  - « + » à droite des points = **Ajouter une page** (aussi dans Personnaliser → Espace actuel → Pages de ce mode, avec Renommer et Supprimer). 12 pages max par mode.
  - Page vide : message « Page N est vide » + « Ajouter un widget » (le catalogue ajoute sur cette page, et le dit : « Sera ajouté sur « Page 3 » »).
  - Supprimer une page : confirmation qui dit où vont les widgets (page d'avant, la suivante pour la première ; s'il manque de la place, la suite va sur la page d'après). Rien n'est perdu. Jamais la dernière page.
  - Édition (appui long 0,5 s sur un widget, ou « Disposer les widgets ») : glisser sur les cases avec aperçu de la place (rouge si occupée, refusée), poignée de taille, clavier (flèches, Maj + flèches). « Terminer » garde tout.
  - **Entre les pages** : tenir le widget contre le bord droit ou gauche ~0,65 s = une page de plus (encore un instant = encore une page) ; le widget reste dans la main ; au-delà de la dernière, une **page provisoire** (point en pointillés) gardée seulement si on y pose le widget. Ramener le widget vers le milieu annule l'attente. Échap annule : retour à la page et à la place de départ, aucune page orpheline.
  - Sans glisser : liste « Page » de chaque widget en édition, **invisible** (Damien ne veut pas la voir) ; elle apparaît seulement quand on y arrive au clavier (Tab), pour le clavier et les lecteurs d'écran.
  - Pendant un glisser, ni le menu latéral ni la roue ne s'ouvrent (vérifié).
  - Téléphone : chaque page garde ses widgets, empilés sur toute la largeur (la page peut défiler en hauteur), points collés en bas de l'écran. **Pas d'édition sur téléphone** (message : écran plus large).
- **Fichiers** : `site/vues/pages.js`, `site/vues/pages.css`, `site/dashboard.html` (`VUE_DEFAUT`, `drawLayoutPages`, `askDeleteLayoutPage`, `cleanVues` garde `t`).
- **Tests** : `tests/pages-mode.check.cjs` (nouveau, dans l'ordre du brief, `VIDEO=dossier` pour la vidéo) ; `tests/pages.check.cjs` adapté (téléphone : mêmes pages que l'ordinateur). La démo (`tests/demo.cjs`) reste en grille sauf avec `?pages=1` ; les tests à serveur propre posent `renzvi:vue-defaut = grille` : **les anciens tests vérifient la grille, plus ce que voient les gens**. Vidéo et captures : `.taste-skill/pages/` (non commité).
- **Limites** : pas d'édition au doigt sur téléphone ; « Réinitialiser la disposition » remet toutes les pages du mode à zéro (rangement automatique) ; un ancien onglet resté ouvert avec l'ancienne version peut réécrire les places sans les noms de pages ; jamais essayé sur un vrai téléphone ni dans TikTok/Instagram ; la grille 12 × 6 tient dans l'écran, donc un mode chargé (Study : 9 widgets) démarre sur 2 pages.

## 32. Plans affichés, cadenas et paywall ; adresse /espace — Claude, 16 novembre 2026

**Décisions de Damien (16 nov., réponses à mes propositions)** : Gratuit garde les widgets de base ; **cadenas sur l'IA, Quiz, Schémas, Mon espace Study, Dictée, les 8 widgets Chill et Mes polices** ; Worker se justifie par **plus d'IA** (4× Pro, PDF jusqu'à 300 pages contre 60, chat IA sur tous les cours) ; Worker reste à **17,99 €** ; `dashboard.html` devient **/espace**. Les plans ne vont pas sur la landing pour l'instant.
- **Refait le 28 déc. 2026** : `#paywall` affiche les cartes du funnel et de `/tarifs` (`window.folvaOffres`, `site/dash/offres.js`), toujours sur fond blanc ; PixelCard supprimée. La ligne suivante décrit l'ancienne version.
- **Paywall** (`#paywall` dans `site/dashboard.html`) : trois cartes Gratuit / Pro / Worker, prix TTC lus dans la table `plans` (repli : `PLANS` dans le code), chacune sur une **PixelCard** (React Bits, `site/dash/pixelcard.js` + `.css`, adaptée sans React comme SpotlightCard ; posée à l'ouverture, retirée à la fermeture ; la carte Pro prend l'accent). Ouvert par le badge du plan dans la carte du compte (« Gratuit » est un bouton), par « Voir les plans » dans Abonnement, et par chaque cadenas (« Quiz fait partie de Pro »).
- **Paiement pas branché** : « Choisir Pro » répond « Le paiement n'est pas encore ouvert : rien n'est débité. » Whop reste à faire (`whop_plan_id` vide).
- **Cadenas** : `PAYANT` (liste des widgets) et `verrou(raison)` dans `dashboard.html` ; `window.renzviVerrou` pour le Cahier (bouton IA et « Expliquer »). Les widgets payants sont maintenant **visibles par tous dans le catalogue** avec un badge « Pro » ; l'aperçu marche, le bouton devient « Débloquer avec Pro ». Ils ne sont dans aucun mode par défaut (sauf labo). **Le labo (`?labo=1`, `?chill=1`) ouvre tout**, pour les essais. Le plan est lu au démarrage (`loadPlan`).
- **Limite importante** : les cadenas sont **seulement dans le navigateur** (contournables). L'IA est déjà protégée côté serveur par les crédits ; avant d'ouvrir le paiement, il faut que le serveur vérifie `renzvi_plan()` pour l'IA et que les quotas Pro/Worker (4×, 60/300 pages) existent vraiment : **aujourd'hui ils ne sont appliqués nulle part**, la page des plans les annonce.
- **Adresse /espace** : `site/vercel.json` redirige `/dashboard.html` et `/dashboard` vers `/espace` (redirection temporaire, la requête `?labo=1` suit) et sert `dashboard.html` sous `/espace`. Le fichier garde son nom (tests, liens internes, connexion Google inchangés). **Jamais essayé sur Vercel** (pas possible en local) : à vérifier juste après la mise en ligne ; en cas de panne, retirer les blocs `redirects` et `rewrites`.
- **Liste « Page » des widgets en édition** : cachée (demande de Damien), voir section 31.
- **Tests** : `tests/paywall.check.cjs` (nouveau : badge → plans, PixelCard posée/retirée, cadenas du catalogue, Mes polices, compte Pro sans cadenas) ; `tests/polices.check.cjs` utilise des comptes Pro.
- **État au 16 nov. au soir : poussé sur demande de Damien (« commit push pour l'instant ») AVANT d'avoir relancé 4 suites.** Corrections faites mais non revérifiées : `onPage()` ignore les widgets payants non affichés (cause probable de l'erreur Dictée), `cartes` passe le quiz en compte Gratuit, `chill` attend les widgets Chill au catalogue avec cadenas. **À relancer en premier la prochaine fois** : `chill`, `dictee`, `cartes`, `parcours`. Problèmes vus avant ces corrections :
  - `chill.check.cjs:132` : le catalogue public ne trouve plus « Respiration guidée »/« Ambiance sonore » comme attendu (les widgets Chill payants changent la liste ou l'ordre).
  - `dictee.check.cjs:150` : erreur de page « Cannot read properties of undefined (reading 'edit') », sans doute un widget payant gardé à l'écran mais non monté (`mount` renvoie tôt), que le code de disposition attend.
  - `cartes.check.cjs:725` : « caché sur le site public » (un widget labo est maintenant visible avec cadenas) : assertion à adapter.
  - `parcours.check.cjs:86` : délai dépassé, à regarder.
  - Corrigés : `arbre`, `login` (le faux serveur prenait `renzvi_plan` pour un parrainage), `paywall`, `polices`, catégories du catalogue (les widgets payants vont dans Study, Chill ou Quotidien, plus dans « En préparation »).

## 33. Quotidien : Aujourd'hui, Agenda, Liste de courses, Mes dépenses, Mes abonnements (labo) — Claude, 16 novembre 2026

**Brief de Codex collé par Damien** : cinq outils de tous les jours dans la catégorie « Quotidien », sans IA ni service payant, avec un partage Gratuit/Pro. **Poussé le 16 nov. sur demande de Damien (« commit push »), avant la fin de la série complète.**
- **Tests (16 nov., série complète finie)** : toutes les suites passent, dont `chill`, `dictee`, `cartes`, `parcours` et `personnalisation` qui échouaient avant (test `personnalisation` corrigé : il visait le premier élément du catalogue contenant « Notes », c'est maintenant « Mon espace Study »). `constellations` échoue parfois **sous charge** (plusieurs suites en même temps) sur « déplié : aucun chevauchement » ; seule, elle passe 4 fois sur 4. Le bouton d'échéance de Tâches s'appelle « Mettre une échéance à « … » » (« Ajouter… » gênait les tests qui cherchent le bouton « Ajouter »).
- **Écart assumé avec le brief** : le brief voulait les outils dans le catalogue public. Règle de Damien du 9 nov. : un nouveau widget sort **caché** (`labo: true`) jusqu'à la session design. Ils sont donc visibles seulement avec `?labo=1`, rangés dans « Quotidien » (nouveau champ `cat` d'un widget, lu par `categoryOf`). Pour les montrer à tous : retirer `labo: true` des cinq entrées (bloc « Quotidien » de `site/dashboard.html`), **après** avoir passé la migration.
- **Fichiers** : `site/quotidien/core.js` (chargé d'avance : dates, heures, montants, récurrences, prévisions, fenêtres `qFiche`/`qConfirmer`), `aujourdhui.js`, `agenda.js`, `courses.js`, `depenses.js`, `abos.js` (chargés à la demande par `chillLazy`), `quotidien.css`.
- **Où sont les données** :
  - `widget_state`, lignes `aujourdhui` (ordre des sections), `agenda` (400 rendez-vous max), `courses` (200 articles, 12 listes), `depenses` (budgets), `abos` (60 abonnements). Mêmes enregistrement, nouvel essai et message « Pas encore enregistré » que les autres widgets.
  - **Table `depenses`** (une ligne par dépense, sans limite de 64 Ko) : montants en **centimes entiers**, devise par ligne (EUR, USD, GBP, CHF, CAD), jamais additionnées entre elles. Index unique `(user_id, abonnement_id, echeance)` : **une échéance d'abonnement ne peut être payée qu'une fois**, même avec deux clics ou deux onglets. RLS par compte, 20 000 dépenses max (déclencheur `study_quota`).
- **Migration `supabase/migrations/20261116000100_quotidien.sql` : écrite, testée sur une base jetable (`tests/rls.check.sh` → RAPPORT OK), PAS appliquée en ligne.** ⚠️ Tant qu'elle n'est pas passée, ne pas ajouter ces widgets en labo sur un vrai compte : l'enregistrement part en un seul envoi groupé, donc une ligne refusée (`agenda`, `courses`…) fait échouer **aussi les autres widgets** en boucle (« Pas encore enregistré »).
- **Réutilisé, pas recopié** :
  - Aujourd'hui lit Tâches, Habitudes, Agenda, Compte à rebours et Mes abonnements par `peer()` et écrit par `savePeer()` : cocher une tâche ici coche **la même tâche** (même identifiant). Nouvel événement `renzvi:donnees` (envoyé à chaque enregistrement, `detail.from` = qui a écrit) : Tâches, Habitudes et les cinq outils se redessinent quand un autre widget change leurs données.
  - **Tâches a maintenant une échéance facultative** (`due`, AAAA-MM-JJ) : pastille « Aujourd'hui », « En retard · 12 nov. », « Jeu. 19 nov. », ou petite icône calendrier au survol pour en mettre une.
  - Recette (« Qu'est-ce qu'on mange ? », labo) → bouton « Ajouter les ingrédients (manquants) à ma liste de courses » : une ligne par ingrédient, texte de la recette gardé, quantité lue si possible, **jamais fusionnée** ; un deuxième clic n'ajoute rien (`src: recette:<id>:<n>`).
  - Nouvel événement `renzvi:ouvrir` (`site/dashboard.html`) : « Ouvrir » depuis Aujourd'hui va au widget (autre mode ou autre page compris, par `goFav`), et l'agrandit si demandé. S'il n'est pas sur l'écran : proposition de l'ajouter, rien sans clic.
- **Heures** : heures « murales » de l'appareil (un rendez-vous à 14:00 reste à 14:00). Jours additionnés en UTC à midi : aucun jour sauté au changement d'heure (testé à Paris, New York, Auckland). Une fin avant le début = le lendemain (« Dès 22 h 00 », « Jusqu'à 02 h 00 »). Répétition mensuelle le 31 : les mois sans 31 sont sautés ; abonnement mensuel le 31 : dernier jour des mois courts, puis retour au 31.
- **Gratuit / Pro (cadenas dans le navigateur seulement, comme section 32)** : Pro = répétitions et modèles (Agenda), sections et « Demain » (Aujourd'hui), listes enregistrées (Courses), budgets, comparaison et répartition (Dépenses), prévision et filtres (Abonnements). **Repasser en Gratuit ne supprime rien** : rendez-vous répétés, listes et budgets restent affichés ou gardés. Les cinq widgets eux-mêmes sont gratuits.
- **Essayer Gratuit et Pro dans le labo** : `?labo=1&plan=gratuit` ou `&plan=pro` (gardé sur l'appareil, `&plan=0` pour l'enlever). Sans effet hors du labo. Avant, le labo ouvrait tout et on ne pouvait pas voir l'état Gratuit. Nouvel événement `renzvi:plan` quand le plan Pro arrive après le chargement.
- **Mes abonnements, ce qui est promis** : une échéance arrivée n'est jamais marquée payée seule. « Payé : l'ajouter à mes dépenses » crée **une** dépense liée (catégorie Abonnements) puis passe à l'échéance suivante ; « Pas payé, passer » avance sans dépense. Trois chiffres séparés dans la vue agrandie : payé ce mois-ci (vraies dépenses), encore prévu ce mois-ci, équivalent mensuel (estimation). Le lien de gestion ouvre seulement le site du service (« Renzvi ne résilie rien à ta place »).
- **Pas fait / limites** : aucun rappel ni notification (rien n'est promis) ; pas de synchro Google/Apple ; pas de partage de liste entre comptes ; pas de conversion de devises ; si deux appareils modifient en même temps la même ligne `widget_state`, le dernier gagne (limite déjà connue du dashboard) ; rien d'essayé sur un vrai compte ni un vrai téléphone ; design non travaillé (session design à venir). Le paiement Whop n'existe toujours pas : rien n'est débité.
- **Corrigé en route** : `qFiche` (fenêtres du Quotidien) ne dépend plus de l'événement `close` : avec deux fenêtres empilées (confirmation par-dessus une fiche), Chromium ne le livrait pas toujours, et la confirmation ne répondait pas.
- **Tests** : `tests/quotidien.test.cjs` (logique : dates, changements d'heure, récurrences, montants, prévisions, articles ; `node tests/quotidien.test.cjs`) ; `tests/quotidien.check.cjs` (12 parcours dans Chromium, dans l'ordre du brief ; `SHOTS=dossier` pour les captures) ; `tests/rls.check.sql` (dépenses : A crée et modifie, B ne lit/modifie/supprime rien, même échéance refusée deux fois, montant 0, devise inconnue). Le serveur de démo simule la table `depenses` (`b.depenses`, `b.panneDepenses`). Captures : `.taste-skill/quotidien/` (non commité).

## 34. Animations de sortie, atelier de dessin (fond, bouton Agrandir) — Claude, 16 novembre 2026

**Demande de Damien** : « quand on sort d'un widget, c'est sec » ; pouvoir changer le fond de l'atelier de dessin ; un bouton direct pour agrandir. Poussé sur main le 17 nov.
- **Ouverture et sortie animées** :
  - grandes fenêtres (`chillAgrandir` : dessin, coloriage, puzzle, tangram, fiche recette…) et fiches du Quotidien (`qFiche`) : `chillAnimer` dans `site/chill/chill.js`. La fenêtre sort de la place du widget et y retourne en rétrécissant, le voile se fond. `close()` attend la fin de la sortie (300 ms) ; Échap passe par la même sortie.
  - Cahier → carnet : glisse depuis la place du widget dans les deux sens (`expand` dans `site/study/cahier.js`).
  - Vue agrandie des autres widgets : le voile se fond à l'entrée et à la sortie (`zoom` dans `dashboard.html`).
  - Rien ne bouge en « mouvement réduit ».
- **Atelier de dessin** :
  - bouton Agrandir dans l'en-tête, à la place habituelle (`atelierBoutonTete`, aussi pour le Coloriage) ; l'ancien bouton du bas est retiré ;
  - fond de feuille : couleur (blanc, crème, kraft, ardoise) et motif (uni, quadrillé, lignes, points), gardé avec chaque dessin (`items[].fond`) ; le dernier choix sert aux nouveaux dessins (`fond` dans la ligne `dessin`).
- **Changement technique** : la feuille de dessin est transparente, le fond est peint dessous. La gomme efface jusqu'au fond (`destination-out`). Export PNG et « Ajouter à l'inspiration » utilisent `surface.flat()` (dessin + fond). **Les dessins enregistrés avant gardent leur blanc dans l'image** : changer leur fond ne se voit pas.
- **Corrigé** : un rendez-vous créé vers 23 h avait une fin bloquée à 23 h 55 ; la fin passe maintenant au lendemain.
- **Tests** : `chill`, `quotidien`, `cahier`, `carnet`, `agrandi`, `repas`, `interactions`, `pages-mode`, `vues` passent. Ajustés : le pixel du dessin est lu tel qu'on le voit (sur la feuille blanche) ; les tests attendent la fin des glissements.
- **Pas fait** : sur fond ardoise, l'encre noire par défaut ne se voit pas (choisir le blanc) ; jamais essayé sur un vrai téléphone.

## 35. Mon espace Study posé sur le fond d'écran, aperçu réel dans le widget — Claude, 16 novembre 2026

**Brief de Damien (avec image de concept : « aperçu dans le widget » → « arbre ouvert sur mon fond »).** Poussé sur main le 17 nov. Toujours en labo (`etude` est un widget payant, `?labo=1` ou compte Pro).
- **Causes trouvées** :
  - `.widget.etude-open` posait un fond de papier plein (`--et-ground`) ;
  - les Constellations forçaient un ciel de nuit (`#0d1016`), un canevas d'étoiles décoratives et des collines : le fond d'écran de la personne n'apparaissait jamais ;
  - un seul cours donnait un tronc épais, une seule branche et des brindilles courtes empilées d'un côté ; le cadrage plafonnait à 100 % ;
  - un clic ne cadrait pas : l'arbre recentrait seulement un chapitre sorti de la vue, avec des marges fixes (`W - 380`) au lieu de la vraie place du panneau ;
  - le widget fermé n'était que du texte.
- **Widget fermé** (`etude.js`, `drawApercu`) : l'aperçu est **le même code de dessin** que la scène (`arbre.js` / `constellations.js` en mode `ctx.apercu` : sans caméra, sans geste, libellés non cliquables, recadré quand le widget change de taille, noms gardés à une taille lisible). Choix Arbre / Constellations dans le widget, résumé « 1 cours · 4 chapitres » (paquets seulement s'il y en a), « Ouvrir mon espace ». Compte vide : un arbuste au trait + « Aucun cours pour l'instant » + « Importer un premier cours ». L'aperçu est retiré pendant que la scène est ouverte (jamais deux dessins en même temps).
- **Scène** : fond transparent sur le fond d'écran de la page (même calque `#wall`, rien de rechargé) ; les autres widgets et le bonjour sont cachés (`.etude-cache`) et inactifs, jamais retirés ; la pastille du menu reste visible. « Retour au tableau » (ex-« Fermer ») : fondu, puis même page, même taille de widget, focus rendu. Pas de plein écran du navigateur.
- **Encre selon le fond** (`contraste()`) : une vignette 24×24 du fond est lue à l'ouverture → `data-contraste="sombre"` (encre crème, panneau verre sombre) ou `"clair"` (encre presque noire). Fond blanc ou photo illisible (autre domaine sans CORS) : le thème décide. Voile léger (`--et-scrim`) et petit appui derrière chaque nom ; les feuilles (lire, réviser, notes) restent sur papier.
- **Arbre** (`arbre.js` réécrit, même contrat) : un seul cours = l'arbre entier (tronc effilé, un chapitre par branche en alternant les côtés, feuilles et brindilles décoratives, racines qui partent du tronc, matière et cours au pied) ; plusieurs cours = même disposition qu'avant, branches nées dans le tronc. Noms sur deux lignes quand il y a de la place, une ligne quand c'est serré (titre complet en infobulle et dans le panneau).
- **Caméra** (les deux présentations) : la place libre est **mesurée** par l'espace (`room()` : sans barre, panneau, dock, zoom, pastille) ; cliquer un chapitre ou une étoile s'approche (zoom visé fixe : re-cliquer ne zoome pas plus) et le pose au milieu de cette place, donc à côté du panneau (au-dessus sur téléphone) ; cliquer une matière ou un cours **cadre son groupe** (et le déplie) ; un petit bouton à côté du nom replie (« Replier Histoire »). « Vue d'ensemble », +/−, glisser, pincer, molette : inchangés.
- **Constellations** : plus aucun ciel ajouté ; étoiles, traits et auréoles à l'encre de la scène.
- **Téléphone** : la barre passe sous la pastille du menu ; dock et zoom au-dessus du panneau, à sa hauteur réelle (`--et-sheet`).
- **Tests** : `tests/etude-scene.check.cjs` (nouveau, `SHOTS=dossier` : 8 captures + vidéo du parcours) ; `arbre` et `constellations` adaptés (repli par le petit bouton ; plus de ciel ni de fond plein) ; `paywall`, `parcours`, `agrandi` passent. Captures et vidéo : `.taste-skill/etude-scene/` (non commité).
- **Limites** : la pastille du menu est visible mais **inactive** pendant la scène (l'ouvrir pourrait changer de mode sous la scène) ; transition d'ouverture = fondu léger, pas un vrai passage de l'aperçu à la scène ; aucun fond animé n'existe encore dans l'appli, donc rien à tester de ce côté ; photo perso servie sans CORS → contraste selon le thème ; libellés loin du chapitre choisi peuvent sortir de l'écran après un zoom (« Vue d'ensemble » les ramène) ; jamais essayé sur un vrai téléphone.

## 36. Constellations comme la maquette, retirer un widget, carnet en verre — Claude, 16 novembre 2026

**Deux briefs de Damien (constellation « aperçu → ciel ouvert », et carnet en verre + import + corbeille).** Fait en 3 lots sur 4. Poussé sur main le 17 nov.
- **Lot 1, Constellations** (`constellations.js`, `etude.css`) : peu de chapitres (≤ 14) → la constellation s'étale (`spread` ×2,2 pour une matière, ×1,35 pour plusieurs), étoiles avec cœur, halo, éclat et quatre rayons fins (distinctes des étoiles d'un fond étoilé), anneau + capsule fine autour du nom du chapitre choisi, noms en serif 19 px, matière en italique **sous** sa constellation. Aperçu du widget : seuls le chapitre choisi et la matière sont nommés.
- **Lot 2, Retirer un widget** (`vues/pages.js`, `vues/pages.css`, `dashboard.html`, `dash/dash.css`) : en édition, une **corbeille** remplace la poignée en pointillés (qui reste pour le clavier, visible seulement au Tab ; on déplace en glissant le widget). « Retirer de la page » : fondu + léger rétrécissement (220 ms, rien en mouvement réduit), le contenu reste en base, notice « … retiré de la page · Annuler » (8 s, retenue au survol et au focus). Annuler remet le widget à sa **place d'avant** si elle est libre (`placeAgain`), sinon à la première place libre ; plusieurs retraits s'annulent un par un. Aussi dans l'ancienne grille (bouton corbeille de la barre d'édition). Test : `tests/retrait.check.cjs`.
- **Lot 3, Carnet en verre** (`carnet.js`, `carnet.css`, `cahier.js`, `etude.js`) :
  - le carnet est une **fenêtre posée sur le tableau** (marges de 10 à 48 px, 1 520 px au plus, coins de 22 px), plus une page pleine ; téléphone : plein écran.
  - **« Personnaliser »** : Papier / **Verre** (par défaut, verre fumé chaud, opacité 40-96 %, flou 0-40 px) / Sombre ; police du cours (Éditoriale = Source Serif 4, ou sans empattement), taille 15-24 px, interligne serré/normal/aéré, Réinitialiser. Aperçu direct, **gardé sur l'appareil** (`localStorage renzvi:carnet-look`), limité au carnet. Surlignages adoucis sur les surfaces foncées.
  - **Depuis l'espace Study**, « Ouvrir le cahier » ouvre directement le carnet au chapitre choisi ; son bouton dit « Retour à la constellation » / « Retour à l'arbre » et ramène à l'espace dans le même état (chapitre, cadrage).
- **Pas fait (lot 4 et reste du brief carnet)** : le nouvel import en 3 étapes (Source / Aperçu / Ouvrir, avec aperçu du vrai document et choix de l'apparence) ; « Copier » dans la barre de sélection ; aperçu « livre ouvert » dans le widget Cahier compact ; réglage d'apparence au niveau du compte (aujourd'hui : par appareil) ; Source Serif 4 n'a que le regular (l'italique est simulé par le navigateur).
- **Tests** : `constellations`, `arbre`, `etude-scene`, `carnet`, `cahier`, `pages-mode`, `pages`, `interactions`, `retrait` passent. Tests adaptés : carnet en fenêtre (plus pleine page), verre par défaut, « Ouvrir le cahier » au lieu de « Lire le chapitre ». Captures : `.taste-skill/etude-scene/`, `.taste-skill/retrait/`, `.taste-skill/carnet-verre/` (non commité).
- **17 nov., avant le push** : les 35 suites relancées. Deux tests corrigés, pas le site : `personnalisation` (prenait la règle `@supports` du carnet au lieu de celle du fond) et `quotidien` (attend la fin de la sortie animée de la fiche avant de vérifier l'enregistrement). `quotidien.check` reste un peu instable sur le Codespace (1 échec sur 8 passages, sortie animée lente) ; `chill` (Fenêtre d'ambiance) a échoué une fois dans la série complète, passe seul.

## 37. Cahier fermé en « livre ouvert », carnet retravaillé — Claude, 17 novembre 2026

- **Widget Cahier fermé = un livre ouvert** (`cahier.js`, `cahier.css`) : page de gauche = titre du cours, matière, début du chapitre et un surlignage ; page de droite = « Mes notes » (notes et surlignages relus après chaque passage dans le carnet). Bouton « Ouvrir le cahier » ; compte vide : livre à lignes + « Importer un cours ». Le lecteur reste dans la page, caché, pour le carnet (position de lecture gardée). Petit widget : une seule page.
- **Carnet** (`carnet.js`, `carnet.css`) : titre de chapitre affiché seulement dans le carnet, barre de sélection corrigée, retour au signet exact, menus « Chapitres / Gérer ce cours », boutons icônes avec nom accessible sur téléphone, surface verre à 0,97. Polices ajoutées : vrai italique Source Serif 4 (famille « Source Serif 4 Italique », sous-titres du carnet seulement) et Caveat (notes manuscrites).
- « Revoir dans le cours » ouvre le carnet avant de surligner ; « Faire un schéma de cette page » referme le carnet pour montrer le widget Schémas.
- **Bug corrigé** : depuis l'espace Study, « Importer un premier cours » ouvrait le livre vide au lieu du formulaire d'import (`data.importer` passé par `etude.js`).
- **Tests** : `carnet`, `cahier`, `cartes` (×2), `constellations`, `etude-scene`, `arbre`, `agrandi`, `personnalisation` passent. Tests adaptés au livre (on ouvre le carnet avant de sélectionner). `cartes` reste parfois instable à l'étape « dessiner une zone » (ligne ~877), déjà le cas avant ce travail.
- **Icônes des widgets** : 3 pistes maquettées (`.taste-skill/icones/`, non commité). Damien choisit **A, trait fin**, à mettre dans le **catalogue** et dans l'**état vide** des widgets (grande icône + bouton d'action). À construire.

## 38. Icônes des widgets, accents du carnet, arbre qui grandit, cours de test — Claude, 17 novembre 2026

- **Icônes « trait fin »** (`site/dash/icones.js`, 37 widgets) : devant chaque widget du catalogue, et en grand au-dessus de chaque état vide (`.empty`) par un masque CSS posé par `iconeVide` dans `mount` et l'aperçu (aucun widget modifié). Pas encore de bouton d'action dans les états vides (plusieurs widgets ont déjà leur champ ou bouton juste au-dessus). Maquettes : `.taste-skill/icones/`.
- **Carnet** : curseurs comme « Verre des widgets » (nom et valeur, puis la barre ; plus de fond de champ derrière), **couleur d'accent** au choix dans « Personnaliser » (teinte foncée sur Papier, claire sur Verre/Sombre ; `look.accent`, sur l'appareil).
- **Arbre** (`arbre.js`, `etude.css`) : tronc et feuillage suivent le nombre de chapitres (`maturity`, plein vers 60) ; un cours jamais vu sur l'appareil pousse en animation (`renzvi:arbre-connus` dans localStorage ; première visite : rien ne pousse ; rien en mouvement réduit).
- **Cours de test** : `exemples/cours-wikipedia/` (10 articles Wikipédia CC BY-SA, 4 matières, 87 chapitres détectés). Constat : avec 10 cours, Constellations replie tout (10 étoiles isolées) et l'arbre devient très large et plat → à retravailler.
- Tests : `menu-lateral` échoue aussi sur main avant ce travail (« un clic à côté ferme ») ; `constellations` (dense, chevauchement) instable, passe en relance.

- **Ensuite (même jour)** : accents **Noir** et **Blanc** ajoutés ; surface Papier : **couleur du papier** au choix (Crème, Blanc, Gris, Sable, Rose, Vert d'eau, Bleu ciel ; `look.papier`). **Arbre vertical** à plusieurs cours : chaque matière est une branche courte qui monte (~52°), ses cours s'échelonnent dessus, les matières se superposent de chaque côté sans se croiser ; le tronc monte jusqu'à la cime. Avec 10 cours : plus haut que large, aucun nom ne se chevauche (captures `.taste-skill/arbre-pousse/`). Reste : la branche passe parfois derrière un nom de cours (pastille semi-transparente).

## 39. Pages : widgets coupés sur les bords — Claude, 17 novembre 2026
- **Signalé par Damien** (capture) : au repos, la page affichée montrait un bout de la page d'avant à gauche, et les widgets de droite étaient coupés.
- **Cause trouvée** : `site/vues/pages.js` plaçait la page `p` à `p × largeur du tableau`. Le navigateur arrondit chaque colonne au 1/64 de pixel, donc les vraies pages ne tombaient pas pile sur ces positions (un fil de la page voisine visible au bord). Et rien ne recalait la page si l'aimantation s'arrêtait entre deux pages (geste au pavé tactile lâché, défilement doux coupé).
- **Correction** : la position d'une page est lue sur son repère (`.pg-snap`), la page en cours est la plus proche ; à la fin d'un défilement (`scrollend`, sinon 160 ms sans défilement), la page est recalée pile dans le cadre (sauf pendant un glisser). Largeur des colonnes arrondie au 1/64 de pixel supérieur.
- **Pas reproduit ici** : le décalage exact de 52 px de sa capture. Mesuré sans souci : clics sur les points, molette ou pavé tactile, redimensionnement (1000 à 1920 px), changement de mode, rechargement, tablette 820 px, téléphone 390 px.
- **Tests** : pages, pages-mode, vues, retrait, interactions, cartes, paywall passent. `parcours` et `menu-lateral` échouent **déjà sans ce changement** (vérifié avec la version d'avant) : à réparer à part.
- **À vérifier par Damien** : le même écran que sa capture (mode à 4 pages, fond sombre), glisser au pavé tactile entre les pages, puis attendre. Si ça recoupe : noter le navigateur et le geste.
- Poussé sur main le 17 nov.

## 40. Fond d'écran en vidéo (Pro) — Claude, 17 novembre 2026
- **Demande de Damien** : fonds animés. Choix : import de sa propre vidéo (pas de GIF : 5-20 Mo, 256 couleurs, flou du verre recalculé à chaque image).
- **Ce qui marche** : Personnaliser → Fond → tuile « Ta vidéo » (cadenas Pro, comme les polices ; ligne ajoutée dans la liste du plan Pro). MP4, WebM ou MOV, 20 Mo max, envoyée telle quelle. Avant l'envoi, le navigateur vérifie qu'il sait la lire (une vidéo d'iPhone en HEVC ne passe pas partout). Lecture en boucle, sans son, plein écran derrière le verre ; pause quand l'onglet est caché ; figée sur la première image si animations réduites. Supprimée du stockage quand plus aucun mode ne l'utilise (comme la photo).
- **Stockage** : bucket privé `fonds-video`, un fichier `<compte>/fond`. Migration `supabase/migrations/20261117000000_fond_video.sql` **PAS ENCORE APPLIQUÉE** : sans elle, l'envoi échoue (« L'envoi n'a pas abouti »). Le plan Pro n'est vérifié que dans l'interface, pas par la base.
- **Limites connues** : le zoom du fond ne s'applique pas à une vidéo (curseur grisé) ; les aperçus du catalogue montrent le fond uni au lieu de la vidéo ; les métadonnées de la vidéo (lieu GPS d'un iPhone) ne sont pas retirées (fichier privé, lisible par la personne seule).
- **Poussé sur main le 17 nov.** Suites polices, personnalisation, paywall, cartes, chill, carnet, compte, quotidien repassées après le changement du serveur de démo : OK.
- **Tests** : `tests/fond-video.check.cjs` (gratuit → plans ; refus type/poids/illisible ; envoi, boucle, rechargement, onglet caché, suppression ; animations réduites), 4 passages sur 4. Le serveur de démo (`tests/demo.cjs`) garde maintenant seulement le fichier d'un envoi multipart, comme le vrai Supabase.

## 41. Prochaine reprise : assistant « Zvi » (Worker) et limite de cours — Claude, 17 novembre 2026
- **Demandé par Damien** : Gratuit = nombre de cours limité, dans le Cahier seulement ; Pro = cours « illimités ». Worker = assistant IA **Zvi** qui agit dans le dashboard (ajouter une note ou une tâche, ouvrir un cours, changer de mode…).
- **Éléments fournis** : boîte de chat (`prototype/components/ui/ai-prompt-box.tsx`, déjà intégrée) ; trois petits points pendant que l'IA réfléchit (composant `MessageLoading`, collé dans le chat le 17 nov., pas encore intégré) ; image de référence d'un personnage rond avec des yeux qui clignent (variantes simple ou WebGL).
- **Réponses attendues avant de coder** : nombre de cours en Gratuit (5 proposé) ; modèle de Zvi (Claude Haiku 5.5 recommandé, environ 0,1 centime par message, contre 2,4 centimes pour Sonnet 5.5 : Worker est à 17,99 € TTC) ; personnage simple ou WebGL ; SQL du fond vidéo (`20261117000000_fond_video.sql`) appliqué ou non.
- **À lui rappeler** : écrire « illimité » alors qu'il existe une limite technique est une pratique trompeuse (je propose 500 cours, avec « usage raisonnable » dans les CGV). Zvi demandera une clé `ANTHROPIC_API_KEY` dans les secrets Supabase (jamais dans le chat), une vérification du plan Worker côté serveur et un plafond de messages par personne.

## 42. Ouvertures depuis le menu latéral — Codex, 21 novembre 2026

- Les Favoris suivent l’identifiant du widget jusqu’au mode et à la page enregistrés. Dans un même mode, seules la page de départ et la page d’arrivée glissent. Le contour apparaît après le défilement, puis le widget garde le focus. Sur mobile, la sélection replie le tiroir pour dégager le tableau. En mouvement réduit, le contour est statique.
- Le catalogue et la gestion des Favoris ont une entrée courte avec fondu du voile. Le catalogue anime uniquement l’aperçu lors d’une nouvelle sélection. Depuis Aujourd’hui, la fiche d’un rendez-vous attend l’ouverture de l’Agenda agrandi.
- Les parcours clavier, souris et tactiles sont couverts par `tests/sidebar-openings.check.cjs`. La variable `VIDEO` permet d’enregistrer un passage entre deux pages.

## 43. Whop Sandbox — Codex, 21 novembre 2026

- Pro peut être testé depuis un aperçu configuré avec un Supabase séparé. La fonction `whop` lie le checkout au compte authentifié. Un paiement Whop signé et rattaché au checkout ouvre Pro dans `abonnements`. Une annulation programmée conserve l’accès jusqu’à l’échéance.
- Le guide [supabase/whop.md](supabase/whop.md) détaille les variables et le parcours Sandbox. Vérifié avec deux comptes Auth sur Supabase local et des notifications Whop simulées signées. Le compte vendeur Whop Sandbox reste à vérifier avec ses accès.

## 44. Langue de l’interface — Codex, 21 novembre 2026

- Un sélecteur partagé entre l’accueil, la connexion, le tableau et les pages légales mémorise la langue dans le navigateur. Il utilise l’API Translator du navigateur, avec 39 choix selon les modèles disponibles. Le français reste la langue source. Sur un navigateur sans cette API, le sélecteur indique la traduction de page du navigateur.
- Les valeurs saisies et le texte des cours dans le lecteur restent en place. Les tests navigateur utilisent un modèle simulé et vérifient aussi les libellés ajoutés dynamiquement au tableau.

## 45. Corrections des actions de Zvi — Codex, 30 novembre 2026

- Pendant une écriture de Zvi, Notes passe temporairement en lecture seule dans l’onglet qui lance l’action. Si un autre onglet a enregistré entre-temps, Zvi affiche la dernière version disponible et propose de réessayer.
- Fermer le chat pendant une action garde son résultat et ses commandes de reprise ou d’annulation dans le fil. Une question de clarification s’affiche aussi quand aucune action n’est possible.
- Le chat mesure jusqu’à 350 × 460 px sur ordinateur et suit la fenêtre visible sur mobile. Tant que le fil est vide, Zvi tire une phrase d’accueil différente à chaque ouverture.

## 46. Accueil du dashboard et verrou du compte — Codex, 30 novembre 2026

- Le dashboard salue selon l’heure locale. En entrant depuis la vitrine, la navigation remplace l’entrée de vitrine et laisse le bouton Retour fonctionner vers la page précédente.
- Le verrou de l’écran et son délai d’inactivité suivent le compte. Le premier déverrouillage avec un ancien code local le transfère vers Supabase si le compte n’a pas encore de code. Pour un code oublié, la réinitialisation exige une nouvelle connexion dans les 15 minutes.
- La migration `20261130102443_verrou_compte.sql` est appliquée en production. Le verrou protège l’affichage, tandis que l’authentification et les règles Supabase protègent les données.

## 47. Nom public Flowzvi — Codex, 30 novembre 2026

- Flowzvi remplace Renzvi dans les interfaces, la landing, les tarifs, les pages légales et le manifeste. Zvi garde son nom d’assistant.
- L’URL, le projet Supabase, les clés de stockage, les événements internes et l’identifiant de l’app installée restent les mêmes pour préserver les liens, les sessions et les préférences.

## 48. Pagination du dashboard — 30 novembre 2026

- La capture de référence est `maquette/Image ChatGPT 30 nov. 2026, 12_54_59.png` sur `origin/main`. Pendant le passage, le Tableau d’inspiration et le Compte à rebours étaient coupés au bord gauche de la grille, Mon espace Study au bord droit. La grille `.board[data-vue=pages]` portait elle-même le défilement et masquait le rendu au-delà de sa largeur centrale. Le §39 décrit l’ancien problème d’alignement au repos.
- Correction dans le dépôt local. Une fenêtre de défilement dédiée, `.pg-viewport`, atteint les bords de l’écran. La grille garde ses marges et ses colonnes. La distance entre deux pages tient compte des deux marges et correspond à une largeur d’écran. Les cartes et leurs ombres traversent les marges. À l’arrêt, seule la page active occupe la grille, sans débordement horizontal du document. [Structure du dashboard](site/dashboard.html) · [Styles des pages](site/vues/pages.css) · [Calcul et interactions](site/vues/pages.js)
- Vers la page suivante, les cartes sortent à gauche et entrent par la droite. Le sens s’inverse au retour. Un clic sur un point anime le passage en 230 ms. Le swipe suit le doigt et s’aligne sur la page. Le fond, l’en-tête et la pagination restent en place. Le widget tenu reste sous le pointeur, au-dessus des cartes, et son dépôt s’enregistre sur la page d’arrivée. La réduction des animations aligne directement la page.
- Vérifications du correctif dans Chromium, sur ordinateur et en émulation tactile mobile, barre latérale ouverte et repliée, aller et retour. La suite couvre aussi deux changements rapides, le redimensionnement, la réduction des animations et le dépôt entre pages à la souris. Les suites pages, pages-mode, pages-touch, sidebar-openings, vues et dashboard-mobile ont aussi été exécutées. La variable `VIDEO` de la suite dédiée enregistre l’aller-retour dans `renzvi-slide-widgets.webm`. [Test du slide](tests/pages-slide.check.cjs)

## 49. Catégories des widgets et piste américaine — 30 novembre 2026

- Damien souhaite réunir études, travail et vie quotidienne dans un espace où une information saisie une fois sert à la prochaine action. Dans le premier parcours proposé, un étudiant dont l’horaire de travail change déplace sa révision et retrouve l’exercice au moment prévu.
- Dans le classement proposé, **Quotidien** regroupe « Ma semaine a changé », « Dossier prêt à envoyer », « Avant la prochaine paie » et « Préparer le départ ». **Study** accueille « Reprendre ici », réutilisable au travail. Trois nouvelles rubriques sont envisagées pour le catalogue. **Travail & projets** accueillerait « En attente de », **Nutrition** les « Dîners de la semaine » et **Sport** « Ma séance de sport ». Les huit usages restent au stade des idées.
- Le positionnement envisagé est international, avec un premier pilote en anglais auprès d’étudiants salariés aux États-Unis. Les critères proposés sont le temps gagné face à l’outil habituel, le retour spontané et le paiement réel. La recherche, les usages existants en labo, la comparaison avec Notion et les seuils du pilote sont consignés dans le [carnet d’idées](IDEES.md#huit-usages-à-tester).

## 50. Maquettes par mode et retour sur les cours illustrés — 30 novembre 2026

- Damien veut que changer de mode ouvre une activité, sur le modèle des Constellations où une étoile mène à un chapitre. Le [brief de maquette](maquette/FONCTIONNALITES-ET-MODES.md) inventorie les 37 widgets du dépôt, leurs accès, les fonctions communes et six parcours à dessiner.
- Damien et un ami rapportent que l’import de cours fonctionne bien et signalent les images intégrées aux documents comme difficulté. Le fichier essayé n’a pas été fourni. Le Cahier conserve l’original du PDF et lit son texte. Schémas sait déjà rendre une page complète. L’accès à la page illustrée pendant la lecture et l’import DOCX sont deux pistes distinctes, documentées dans le brief.

## 51. Minutes de focus à l’arrêt — Codex, 9 décembre 2026

- « Remettre » sur le Minuteur focus enregistre la durée écoulée à la seconde, pauses exclues. Un vol annulé crédite aussi le temps écoulé jusqu’à la sortie ou à l’annulation, sans ajouter de vol réussi. Les deux alimentent le widget Temps de focus et son historique, qui affichent le résultat à la minute près, par exemple « 9 h 17 min ».

## 52. Décisions et pièges du 9 décembre 2026 — Claude

- **Prix de lancement (proposé, à confirmer par Damien)** : Pro 7,99 € puis 9,99 €, Worker 14,99 € puis 19,99 € TTC/mois. Aujourd'hui trois jeux de prix coexistent : base `plans` (9,99 / 17,99), `/tarifs` de la landing (7,99 / 15,99), anciennes notes. À aligner partout avant d'afficher. **Pas de prix barré** : rien n'a été vendu à 9,99 €, donc un « ~~9,99~~ 7,99 » est illégal (Code de la consommation, L112-1-1). Formulations légales : « Prix de lancement », date de passage au prix normal, ou « prix bloqué pour les premiers abonnés ».
- **Lecture Gmail en pause.** `gmail.readonly` est un scope **restreint** : sans validation Google, 100 utilisateurs max et écran « appli non validée ». Comme les extraits passent par le serveur et Gemini (`prototype/courrier/lecture-zvi.ts`), l'audit annuel CASA est obligatoire (environ 540 $/an au minimum chez TAC Security, tarif 2024 à reconfirmer). Décision de Damien : pas d'audit avant les premières ventes. Garder le code, réserver la lecture aux testeurs, afficher « bientôt ». Envoi (`gmail.send`, sensible) et Drive (`drive.file`) ne demandent pas d'audit. Piège : une appli Google en mode « Test » fait expirer la connexion tous les 7 jours.
- **À vérifier** : Zvi utilise-t-il l'API Gemini gratuite ? Si oui, les données envoyées peuvent servir à Google, ce qui est inacceptable pour des mails d'utilisateurs.
- **Intégrations sans audit à prioriser** : lien d'emploi du temps .ics (Pronote, ADE, Hyperplanning ; l'export dépend de l'établissement), puis Google Calendar, Notion, Google Tasks, import Anki/Quizlet. Alternative aux mails sans audit : une adresse de transfert vers Zvi (demande le domaine). Outlook : pas d'audit payant, mais vérification de l'éditeur et beaucoup de facs bloquent le consentement.
- **Logos d'intégrations** sur le plan Worker : oui, seulement pour ce qui marche vraiment, selon les guides de marque, sans laisser croire à un partenariat.
- **Écran Google « continuer vers xjkmztfsyyccveaeyzov.supabase.co »** : à corriger **quand Damien aura le domaine**. Reco : bouton Google sur le site avec `signInWithIdToken` de Supabase (gratuit), plutôt que le domaine perso Supabase (payant). Le domaine (environ 10 €/an) est aussi requis pour toute validation Google.
- **Skill `cook` installé** dans `.claude/skills/cook/` (avec `skills-lock.json`), pas encore commité. Il vise des sessions très longues sans questions : les règles de `CLAUDE.md` (push sur demande, pas de faux chiffres) restent prioritaires.

## 53. Nouvelle landing « Blanc premium » (9 décembre 2026) — Claude

- **Première version rejetée** (bordeaux sur gris, « One motif ») : Damien veut un blanc premium neutre façon Framer/Apple, parce que la page montre des captures du tableau et qu'un site coloré autour jure avec elles.
- **Version actuelle** : `prototype/app/page.tsx` + `app/landing.css` + `components/landing/`. Valeurs du brief Codex : fond blanc et `#F5F5F7`, encre `#1D1D1F`, secondaire `#626267`, bleu `#0066CC` pour le focus seulement, Inter seule (400/500/600), rayons 8 (boutons), 16 (vignettes), 20 (grands visuels et panneaux), 100 (choix en pilule), aucune ombre. Tout est dans les variables en tête de `landing.css`. Le marketplace décrit dans ce brief n'est **pas** construit (pas d'utilisateurs ni de créateurs pour l'instant).
- **Sections** : barre ; héros centré « Tes cours deviennent tes révisions. » puis le tableau en grand ; étapes d'un cours (la scène reste fixe, l'image suit l'étape lue) ; Focus en grille de quatre aperçus ; Zvi en bandes avec interrupteurs ; choix du fond (pilules, l'image change) ; tableau des prix (Gratuit 0 €, Pro 7,99 €, Worker 14,99 €, contenu repris de `PLANS` et `CAHIER_LIMITS`) ; questions (liste à gauche, réponse en grand à droite) ; phrase à trou qui préremplit l'email de connexion ; pied de page en tuiles.
- **Images = emplacements** : Damien fournit lui-même les illustrations. Chaque image est un fichier de `site/landing/` (copié dans `public/landing/` au build) : `hero-tableau.webp` (2400 × 1500), `etape-importer|lire|cartes|reviser.webp` (1200 × 900), `focus-minuteur|vol|taches|compte.webp` (1200 × 900), `fond-cafe|clair|constellations|photo.webp` (2400 × 1500). Fichier absent : la page montre un cadre gris avec le nom et la taille attendus (`components/landing/Visuel.tsx`). Il faut reconstruire après avoir déposé un fichier. Les vraies captures prises le 9 déc. sont dans `prototype/assets/landing/` (non commitées, plus utilisées).
- **Supprimé** : ancien héros, orbite, CardSwap, Magnet, Motion (GSAP), Nav, FontCycle, polices inutilisées ; `gsap` et `@gsap/react` retirés des dépendances.
- **Prix alignés** à 7,99 € (Pro) et 14,99 € (Worker) TTC : landing, `/tarifs`, repli `PLANS` du tableau, serveur de démo, tests. Migration `20261209180000_prix_lancement.sql` **à appliquer par Damien**, après avoir réglé la variante Whop de Pro à 7,99 €. « Cours illimités » pour Worker est vrai (`CAHIER_LIMITS.worker = Infinity`).
- **Tests** : `tests/hero.check.cjs` vérifie la landing en production (port 3100) à 1440/768/390 : titre sur deux lignes au plus, appel visible, pas de débordement, étape courante, choix du fond au clavier, interrupteurs, une seule réponse, prix visible, email prérempli, mouvement réduit. OK le 9 déc. `paywall` et `menu-lateral` OK.
- **Inspecteur du skill** : il tourne maintenant. Ses échecs restants viennent des emplacements vides (moins de quatre images, grands cadres vides) et de la bannière cookies qui couvre du texte pendant ses captures. À relancer quand les images seront posées.
- **État des suites au 9 déc.** (lancées une par une) : 16 échouent, surtout des tests restés en retard sur les changements de Codex : `cahier`, `carnet`, `cartes`, `chill`, `compte`, `entrance`, `etude-scene`, `interactions`, `language`, `login`, `parcours`, `personnalisation`, `quotidien`, `repas`, `selects`, `vues`. `zvi-outils` et `zvi-gmail` demandent Supabase local (Docker).
- **Non tranché** : prix normal après le lancement (9,99 € et 19,99 € évoqués), affiché nulle part ; Worker à 14,99 € à confirmer par Damien.

## 54. Accueil refait de zéro, brique par brique (9 décembre 2026, soir) — Claude

- Damien rejette « Tes cours deviennent tes révisions » : **Flowzvi est un outil tout-en-un façon Notion**. Titre retenu : « Tout ton quotidien, sur un seul écran. »
- On repart de zéro avec le skill `cook`, **une structure à la fois**. Brique 1 = le premier écran seulement, d'après la page d'accueil Framer (fiche Refero : https://styles.refero.design/style/242db326-a6f3-482a-b12e-5e7f8af94981). État du run dans `cook/` (BRIEF, ROUNDS, refs, captures).
- `prototype/app/page.tsx` + `app/accueil.css` : barre, annonce « Prix de lancement : Pro à 7,99 € par mois → », titre, phrase, boutons pilule « Créer mon espace » et « Voir les tarifs », bande d'aperçus coupée par le bas. Sombre (#000) ou clair (#fff) selon le navigateur. Mona Sans 500 (titres) + Inter. Les sections de la version « Blanc premium » (section 53) sont retirées de la page.
- **Hero façon Notion (10 déc. 2026, remplace le mur d'aperçus animé)** : à la demande de Damien (« une hero type Notion c'est mieux », en gardant le style noir et blanc). Relevé sur notion.com à 1440px : sous les boutons (56px), une seule grande capture du tableau, 1252 × 783, rayon 16px, centrée, qui dépasse du premier écran. Fichier : `site/landing/hero-tableau.webp` en 2504 × 1566 (vide pour l'instant ; idéalement des widgets posés sur un fond, comme la fenêtre d'appli sur fond d'écran chez Notion). Les `mur-*.webp` et la parallaxe ne servent plus.
- Brique suivante prévue par Damien : présentation de Zvi qui apparaît au défilement, avec une animation de fond.
- Maquette du premier écran (sombre et clair, cadres d'images où déposer les tiens) : https://claude.ai/artifact/PePxWJFU98hgeyFLARp61A (privée, à Damien). Damien valide le premier écran le 9 déc. au soir ; suite demain.
- **Brique 2 (10 déc. 2026, Claude, en local sur Mac)** : deuxième partie de l'accueil = copie de la partie 2 de la preview Refero de Framer (vidéo de 6 à 13 s), mesurée au pixel (suivi du défilement image par image) et ramenée à 1440px. Titre « Organise, révise, et concentre-toi. » (Mona Sans 500, jusqu'à 56px). Liste de 4 éléments (Zvi, Widgets, Study, Focus ; Zvi en premier comme « AI » chez Framer) séparés par des filets, collée à 154px du haut, titres 24px, élément replié 70px, description 16px sur toute la largeur (valeurs Framer à 1600px ; contenu passé de 1100 à 1200px, barre comprise). À droite, 4 images 1260 × 788 (écart 78px) qui débordent de l'écran à droite et défilent normalement (pas d'empilement : la liste seule reste collée, mesuré). L'élément dont l'image a passé 55 % de la hauteur de l'écran s'allume (`components/landing/TourActif.tsx`). Sur téléphone : texte au-dessus de chaque image, sans liste collante. Images vides : `site/landing/tour-zvi|widgets|study|focus.webp` en 2520 × 1576. Filets de la liste hors règle « hairline » du skill (demande de Damien). Textes de Claude, à valider. Non commité.
- **Brique 3 (10 déc. 2026, Claude, en local)** : idée de Damien à la place des cartes façon Framer : le logo Flowzvi au centre, relié par des traits courbes aux intégrations. Titre « Tout en un, sans changer d'appli. ». Seulement les intégrations qui marchent (règle §52) : Google Drive, Gmail (envoi), Spotify, YouTube ; logos monochromes tirés de simple-icons 16.40 (CC0), tracés copiés dans `page.tsx`. Sur ordinateur, 2 logos à gauche et 2 à droite (cadre 1200 × 560) ; sur téléphone, 2 au-dessus et 2 en dessous (360 × 520). Un point clair parcourt chaque trait vers le centre (coupé si le mouvement est réduit). Ajouter une intégration : une ligne dans `INTEGRATIONS` + un trait dans `TRAITS_ORDI` et `TRAITS_TEL`.
- **Fiche Refero extraite** : `maquette/refero-framer/` (DESIGN.md en français, `variables.css`, `tokens.json`). La page framer.com actuelle diffère de la fiche (héros à gauche avec une vidéo) : la brique 2 suit la page réelle.

## 55. Marché de lancement : les États-Unis — Damien, 10 décembre 2026

- **Décision de Damien (10 déc.)** : le lancement ne vise pas la France mais **les États-Unis** (suite de la piste américaine, §49). À ne pas oublier : la landing, les prix et les textes sont encore en français et en euros TTC ; il faudra une version anglaise, des prix en dollars et vérifier les règles américaines (taxe de vente selon l'État, mentions légales) avant de vendre.
- **18 déc. 2026, Damien : « on lance en international »** (remplace « les États-Unis » ci-dessus). Prix affichés en euros dans les deux langues (`/tarifs`, `currency="EUR"`). SEO : robots.txt et sitemap.xml en ligne, sitemap envoyé à Google Search Console ; la landing reste en `noindex` tant que Damien n'a pas validé les prix.
- **Intégrations** (schéma de la partie 3) : disponibles = Google Drive, Spotify ; bientôt = Google Agenda, Notion, Outlook, emploi du temps (.ics) ; Gmail en bêta (lecture restreinte, audit CASA). Pas de Pronote ni de YouTube sur la landing. **10 déc., Damien : logos officiels en couleur et plus de mention « Bientôt »** (Drive, Agenda, Gmail : serveur de marque Google ; Outlook : CDN Microsoft ; dans `site/landing/logos/` ; Spotify en vert #1ED760 ; Notion noir sur blanc). **Agenda, Notion, Outlook et l'emploi du temps doivent être codés avant la mise en ligne**, sinon la page promet ce qui n'existe pas (publicité trompeuse, en France comme aux USA). Gmail reste « Bêta », sous le logo, trait droit. Vérifier les règles de marque de chaque logo avant publication. Pour les USA, l'import .ics couvre aussi les agendas de Canvas et Blackboard ; Quizlet et Google Classroom sont à étudier plus tard.
- **Nom du produit (10 déc. 2026)** : Damien trouve « Flowzvi » mauvais pour le marché américain et cherche un nom court, minimaliste, un peu futuriste. Écartés : Lumo (Proton), Kairo (applis concurrentes du même nom), Ovira (marque déposée), Oxelo (Decathlon), Loft (marque de vêtements US). **Choix de Damien : Kaevo** (`kaevo.app` libre le 10 déc. ; aucune marque KAEVO trouvée dans les bases publiques, USPTO pas consulté directement). Attention : une appli « KAEVO – It begins with me » existe sur l'App Store depuis le 4 nov. 2026 (développeur italien seul, santé et habitudes, 0 avis) ; noms proches : Kevo (serrure connectée Kwikset), Keevo. Liste complète des 100 noms testés : `maquette/noms-produit.md`. Tous les `.com` de 4 à 6 lettres testés sont pris.
- **Nouveau nom et nouveau logo (10 déc. 2026, Claude, en local)** : « Flowzvi » remplacé par **Kaevo** partout où le nom s'affiche (167 occurrences : landing, tableau, connexion, pages légales, manifeste, prompt de Zvi, tests). Les identifiants techniques en minuscules (`flowzvi:…` dans le stockage, classes CSS, balises meta) et les variables d'environnement en majuscules sont **gardés** pour ne pas casser les comptes existants. **Logo** : remplace celui du 3 nov. (4 carrés), à la demande de Damien (« un logo comme Notion ») : une boîte en volume noir et blanc avec un K à empattements, original (pas une copie de Notion). Source : `site/icons/kaevo.svg` et `Logo` dans `prototype/components/Bits.tsx` ; icônes de l'appli régénérées dans `site/icons/`. L'animation d'arrivée du tableau fait maintenant monter, rebondir et se poser le logo entier (avant : un carré qui sautait). Tests mis à jour : `entrance`, `courrier`. Suites relancées OK : hero, cookies, install, menu-lateral, courrier, verre-poli, vol-retour, landing, entrance ; `login` échouait déjà avant.

## 56. Nouveau nom : Folva — Damien, 11 décembre 2026

- **Décision de Damien (11 déc.)** : Kaevo et Sirnel abandonnés, le produit s'appelle **Folva** (« FOL-va », style Figma). Vérifié le 11 déc. : folva.app libre ; folva.com en vente 2 999 $ sur Afternic ; aucune marque FOLVA à l'USPTO ; TMview : FOLVA seulement en Norvège (vêtements) et en Suisse (cosmétique), rien en logiciel ; aucune app Folva sur l'App Store. Détail : `maquette/noms-produit.md`.
- **Remplacement (Claude, en local)** : « Kaevo » remplacé par « Folva » partout où le nom s'affiche ; « Flowzvi » visible restant (lp-v1, README, CLAUDE.md, IDEES.md) aussi. Identifiants techniques `flowzvi:…` et variables `FLOWZVI_*` **gardés** (même raison qu'au §55).
- **Logo** : même boîte noir et blanc, la lettre K devient un F à empattements. Source : `site/icons/folva.svg` et `Logo` dans `prototype/components/Bits.tsx` ; icônes de l'appli régénérées.
- **À faire par Damien** : acheter folva.app (et folva.com plus tard), déposer la marque USPTO classes 9 et 42, réserver les pseudos.

## 57. Démo de Zvi dans la partie 2 de l'accueil (11 décembre 2026, Claude, en local)

- **Brief collé par Damien (Codex)** : gros plan de Zvi blanc, puis démo d'une seule action jusqu'au widget Tâches. **Même jour, Damien : Zvi devient la dernière section de l'accueil** (`.fz-s4`, titre « Demande, Zvi s'en occupe. ») ; la partie 2 n'a plus que Widgets, Study et Focus.
- **Choix : démo codée, pas une vidéo** (aucune vidéo de Zvi n'existe et pas d'outil vidéo sur le Mac). `prototype/components/landing/ZviDemo.tsx` + `zvi-demo.css`. Toute la chronologie est en CSS : apparition 600 ms (+12 px, 94 → 100 %), gros plan 1 s, réduction 400 ms jusqu'à l'avatar du chat (vérifié à 1 px près), frappe de « Ajoute “Relire le chapitre 4” à mes tâches », confirmation de Zvi, caméra vers Tâches, nouvelle ligne, dernier plan tenu 2,3 s.
- **Zvi** : visage CSS aux proportions de `live-orb.tsx` (corps #FFFFFF, yeux #171717, contour 1 px #CCCCCC), pas le WebGL. Diamètre = 2/3 du petit côté.
- **Lecture** : une fois quand le cadre est visible à 60 %, Pause/Lecture, « Revoir » à la fin. Mouvement réduit : gros plan fixe + « Lire la démo ». Téléphone (< 600 px) : cadre 4:5, cadrages serrés (textes ≈ 15 px à 390 px), commande en haut à droite.
- **Piège** : sur ordinateur, les images de la partie 2 débordent volontairement à droite de l'écran ; la démo cadre donc sur la partie visible (`--vis`).
- `tests/hero.check.cjs` accepte le 4:5 du cadre Zvi sur téléphone. Accueil OK.
- **Scène noire (11 déc., Damien)** : la section Zvi est noire sur toute la largeur, quel que soit le thème ; Zvi blanc entre en scène (700 ms, monte de 36 px, 90 → 100 %, apparaît en fondu), sans contour sur le noir ; chat et tâches restent des cartes blanches sur fond presque noir. La démo démarre quand Zvi est entier à l'écran.
- **Flou du premier écran (11 déc., Damien, d'après la preview Refero de Framer, 3-5 s)** : le bas de la capture du hero (`.fz-hero-img`, 46 % de sa hauteur) a un flou progressif (4 px puis 14 px) qui se fond dans le fond de page. Peu visible tant que `hero-tableau.webp` est vide.

## 58. Intégrations qui défilent (11 décembre 2026, Claude, en local)

- Partie 3 : trois rangées de logos qui défilent de gauche à droite (38-46 s par tour), Folva fixe au centre ; au survol, le logo grossit (×1,45) sans arrêter le défilement. Mouvement réduit : immobile.
- Logos qui défilent : Google Drive, Google Agenda, Notion, Spotify, Emploi du temps, Outlook (YouTube retiré à la demande de Damien). **Agenda, Notion, Outlook et l'emploi du temps ne sont pas encore codés : Damien les construit cette semaine (11 déc.) ; à faire avant la mise en ligne.**
- À côté de Gmail (bêta), une ligne « Bientôt : Google Classroom, Google Meet, Canva et Todoist » (Canva l'outil de design, sans logo pour l'instant ; intégration possible via la Connect API de Canva, validation Canva pour un usage public) avec leurs logos (tracés Simple Icons, couleurs officielles). Champ `bientot` dans `INTEGRATIONS` (`prototype/app/page.tsx`).
- **Logos Google (11 déc.)** : essai des nouvelles icônes Google 2026 (Agenda, Drive, Gmail), puis **retour aux anciens logos à la demande de Damien**. Google Classroom : logo officiel en couleurs (serveur de marque Google, `classroom_96dp.png`).

## 59. Bandeau cookies compact (12 décembre 2026, Claude, en local)

- **Demande de Damien** : le bandeau était toujours blanc et trop gros. Il devient un petit rectangle (bas gauche, 560 px max, rayon 10 px, ≈ 58 px de haut sur ordinateur, ≈ 94 px sur téléphone) : une phrase courte + « Gérer », « Refuser », « Accepter » (Refuser et Accepter de même taille : refuser doit rester aussi simple qu'accepter). « Gérer » ouvre le détail (320 px).
- **Thème** : sur l'accueil et les tarifs (pages Next, `data-theme-systeme` sur `<html>` dans `prototype/app/layout.tsx`), il suit le thème du navigateur. Dans le tableau, il suit toujours le thème choisi dans l'appli (`data-theme=dark`).
- Fichiers : `prototype/components/ui/cookie-consent.tsx`, `prototype/cookies/styles.css`, puis `npm run build:cookies` (dans `prototype/`). Tests `cookies` et `minuteur-noir-mat` mis à jour (nouveaux noms de boutons) et OK.

## 60. Nouveau logo « Pile » (12 décembre 2026, Claude, en local)

- **Choix de Damien** parmi 10 logos minimalistes (planche : `maquette/logos-folva.html`) : **Pile**, trois barres arrondies de plus en plus courtes, alignées à gauche (un F sans tige, et une liste de tâches). Remplace la boîte en volume avec le F à empattements.
- Tracé (carré 100 × 100) : barres x = 6, hauteur 19, rayon 9,5, largeurs 88 / 60,5 / 33, en y = 12 / 40,5 / 69. Couleur = celle du texte (`currentColor`) : noir sur clair, blanc sur sombre.
- Remplacé dans : `Logo` de `prototype/components/Bits.tsx` (landing Next, et module courrier reconstruit avec `npm run build:courrier`), `site/{dashboard,login,legal,index}.html`, `site/dash/lock.js`, `site/icons/folva.svg`. Connexion : la tuile blanche du logo passe le logo en noir (`.mark i`).
- **Icônes de l'appli** régénérées (`site/icons/*.png`) : fond noir, barres blanches ; carré plein pour iPhone et pour l'icône « maskable », carré arrondi sinon.
- **Ressemblance** : la forme est très proche de l'icône « trier » courante (Material Icons « sort »). Aucune marque connue trouvée avec ce dessin, mais une forme aussi simple sera difficile à protéger seule : déposer la marque avec le nom (logo + « Folva »).
- Tests : courrier, install, hero, landing, cookies, entrance OK. Seuil d'`entrance` sur téléphone abaissé de 190 à 170 px (bloc logo + nom à 178 px pour 320 px d’écran : « Folva » est plus étroit que « Kaevo »).

## 61. Nouvelle partie Zvi de l'accueil (12 décembre 2026, Claude, en local)

- **Idée de Damien** : Zvi très grand, blanc, sur fond noir, qui « entre en scène » ; en dessous, une démo façon vidéo de motion design (on lui parle, il agit dans le tableau) ; puis ce que sait faire l'assistant. Pas de démo où le visiteur tape librement (coût de l'IA, abus).
- Maquette réglable d'abord : artefact « Folva — partie Zvi » (https://claude.ai/artifact/9v4EHRmZWU9SeFxgtDY243, privé), puis passage sur la landing à la demande de Damien.
- `prototype/components/landing/ZviScene.tsx` + `zvi-scene.css` remplacent `ZviDemo.tsx` / `zvi-demo.css` (supprimés). Trois blocs dans `.fz-s4` : (1) projecteur, Zvi (40 % de la largeur, 240 à 560 px ; 70 % sur téléphone, 240 px minimum) qui monte, se pose, flotte et cligne, « Voici Zvi. » ; (2) démo en boucle quand le cadre est visible à 45 % : 4 demandes (tâche, focus 25 min avec vrai décompte, partiel à l'agenda, résumé dans les notes), le widget concerné s'allume ; Pause/Lecture et 4 repères ; (3) six capacités, toutes réelles (`supabase/functions/ia/outils-zvi.ts`) + Gmail en bêta.
- Mouvement réduit : pas d'animation, démo montrée dans son état final.
- Limite connue : sur téléphone, le chat et les widgets sont l'un sous l'autre, on ne voit pas les deux en même temps.
- `tests/hero.check.cjs` vérifie maintenant : dernière section, fond noir, Zvi rond ≥ 240 px, démo dans l'écran, 6 capacités. hero + landing OK.
- **Pistes d'intro (12 déc., carte blanche de Damien)** : dans le même artefact, 3 maquettes d'intro 1440 × 900 qui simulent le défilement (lecture auto + curseur « Défilement ») : A « Ton assistant IA. » se remplit lettre à lettre puis Zvi monte et ouvre les yeux ; B le point final du titre grossit et devient Zvi ; C Zvi, petit, écrit « Salut, moi c'est Zvi. Ton assistant IA. » puis grandit et la barre de demande apparaît. Avis de Claude : dire « assistant IA » avant de montrer Zvi seul (un rond avec des yeux ne s'explique pas tout seul). En attente du choix de Damien.
- **Piste B retenue et mise sur la landing (12 déc., Damien)**, Zvi un peu plus petit. `IntroPoint` dans `ZviScene.tsx` : bloc `.zs-intro` haut de 260 % d'écran, scène collée ; au défilement, le point de « Ton assistant IA » grossit jusqu'à Zvi (disque de `clamp(200px, min(44svh, 32vw), 400px)`, `min(62vw, 40svh)` sur téléphone), le texte part en flou, Zvi ouvre les yeux, puis « Bonjour. Moi, c'est Zvi. ». Mouvement réduit : Zvi affiché directement. Seuil du test hero : Zvi ≥ 190 px.
- **Intro finale (12 déc., Damien) : début de la piste A + fin de la piste B.** `IntroZvi` (remplace `IntroPoint`) : « Ton assistant IA. » se remplit lettre à lettre au défilement (0 à 34 %), le titre monte et s'efface pendant que Zvi monte du bas jusqu'au centre (38 à 70 %), Zvi ouvre les yeux (72 à 84 %), puis « Bonjour. Moi, c'est Zvi. Ton assistant dans Folva. ». Titre `clamp(36px, 10vw, 150px)`.
- **Pistes pour la démo (12 déc., Damien veut plus grand et plus fort que la démo actuelle)** : 3 maquettes 1440 × 900 en boucle dans l'artefact (colonne de droite) : 1 « la caméra suit Zvi » (tableau large, barre de demande flottante, zoom ×1,55 sur le widget modifié) ; 2 « Zvi au centre » (Zvi 240 px, 4 widgets autour reliés par des traits, une étincelle part de Zvi vers le widget, ses yeux regardent la cible) ; 3 « keynote » (demande tapée en 60 px à gauche, un seul widget en grand à droite, barres de progression façon stories). En attente du choix de Damien ; l'intro actuelle (A + fin de B) est gardée.
- **Démo 3 « keynote » retenue et mise sur la landing (12 déc., Damien).** Dans `ZviScene.tsx`, la démo chat + 4 widgets est remplacée : 4 barres de progression façon stories, « 01 / 04 · Tu demandes », demande tapée en Mona Sans jusqu'à 60 px à gauche, Zvi (56 px) qui réfléchit puis répond, un seul widget en grand à droite (sous le texte en dessous de 900 px) qui change et s'entoure d'un anneau blanc. 6,5 s par demande, boucle, lecture quand le cadre est visible à 45 %, Pause et 4 repères. Piège corrigé : le premier horodatage de `requestAnimationFrame` peut précéder `performance.now()` (pas de temps négatif → demande n° -1 → plantage).

## 62. Langue selon le navigateur (12 déc. 2026, Claude, en local)

- **Demande de Damien** : site dans la langue du navigateur. Choix : **anglais + français**, landing + dashboard.
- **Bandeau cookies (12 déc., Damien : « comme avant, juste petit, pas rectangle »)** : retour à la carte d'origine (titre avec icône, texte, « Tout accepter » / « Tout refuser » côte à côte, « Gérer les cookies » dessous), largeur 300 px, textes 12-14 px, boutons 32 px. Suit toujours le thème du navigateur.
- **Landing (accueil, tarifs, bandeau cookies) : vraie traduction anglaise.** Pages déplacées dans `prototype/app/[lang]/` (`/fr`, `/en`, construites d'avance). `prototype/proxy.ts` lit l'en-tête `Accept-Language` sur `/` et `/tarifs` : français si le navigateur le préfère à l'anglais, sinon anglais (lancement US) ; l'adresse reste `/`. Textes dans des objets `TXT = { fr, en }` en haut de `app/[lang]/page.tsx`, `app/[lang]/tarifs/page.tsx`, `components/landing/ZviScene.tsx` ; bandeau cookies : `C` dans `components/ui/cookie-consent.tsx` (suit `<html lang>`, puis `npm run build:cookies`). **Toute nouvelle phrase de la landing doit être écrite dans les deux langues.**
- Prix toujours en euros TTC dans la version anglaise (pas de prix en dollars décidé). Pages légales et connexion restent en français.
- **Dashboard : pas de traduction écrite à la main** (≈ 2,4 Mo de code en français). `site/dash/language.js` (traduction par le navigateur, §44) prend maintenant la langue du navigateur s'il n'y a pas de choix enregistré, et la langue source de la page (`en` ou `fr`). Ne marche que sur Chrome récent avec l'API Translator et un modèle déjà téléchargé ; ailleurs, le tableau reste en français.
- Tests : `hero.check.cjs` force `locale: 'fr-FR'` et vérifie en plus la version anglaise (en-US, de-DE : accueil, Zvi, tarifs, bandeau cookies). `next build` passe.

## 63. Tarifs intégrés et tableau de comparaison (12 déc. 2026, Claude, en local)

- **Demande de Damien** : que « Tarifs » ne donne plus l'impression d'aller sur un autre site, et un tableau de comparaison Gratuit / Pro / Worker en bas.
- `/tarifs` prend l'habillage de l'accueil : même barre du haut (`components/landing/EnTete.tsx`, partagée, liens Next : pas de rechargement), mêmes polices (`components/landing/polices.ts`), mêmes couleurs et thème. Le lien « Retour à l'accueil » est retiré.
- `components/landing/Comparaison.tsx` : tableau en 3 groupes (Ton tableau, Study, IA), en-tête des offres collé sous la barre au défilement. **Seulement ce que les offres annoncent déjà** (`PLANS` de `site/dashboard.html`, `CAHIER_LIMITS` de `site/study/cahier.js`). Rappel : les quotas 60/300 pages et « 4 fois Pro » ne sont toujours appliqués nulle part (§ paywall).
- Cartes : « Monthly / Annual / Billed… » traduits en français ; badge « Most Popular » remplacé par « Recommandé » / « Recommended » (aucun abonné : « le plus populaire » serait faux).
- `tests/hero.check.cjs` vérifie la barre commune et le tableau en anglais. `next build` passe.
- **Suite (12 déc.)** : la page ramait (fond d'étoiles d'origine : 150 étoiles animées recalculées à chaque mouvement de souris) → fond retiré, flou des cartes retiré. **Annuel affiché par défaut**, le bouton « Mensuel » repasse au mensuel. Plus de « Facturé chaque… » sur l'offre gratuite.

## 64. Page « À venir » (12 déc. 2026, Claude, en local)

- **Demande de Damien** : les prochaines fonctions de Folva sur une page à part, avec un composant de 21st.dev.
- Composant choisi : « Radial Orbital Timeline » (Jatin Yadav, MIT). **Code verrouillé sur 21st.dev** (compte avec déblocages) : réécrit d'après l'aperçu dans `components/landing/Orbite.tsx`. Folva au centre, 8 fonctions en orbite (rotation en CSS pure, 90 s le tour, pas de rendu React par image) ; un clic arrête la rotation et ouvre la fiche avec les fonctions liées. Pas de dates ni de jauges : seulement « En préparation » (Agenda connecté, Notion : Damien les construit) ou « À l'étude » (Zvi proactif, Marketplace, Boîte à idées, Sport et bien-être, Photos de cours, Plus d'intégrations). Textes de Claude, à valider.
- `app/[lang]/bientot/` (FR/EN), lien « À venir » / « Coming soon » dans la barre commune, `/bientot` ajouté au `proxy.ts`. `tests/hero.check.cjs` vérifie la page en anglais (8 fonctions, rotation, fiche).
- Piège vu : lancer `next build` pendant que `next dev` tourne peut faire servir d'anciennes pages au serveur de dev → le relancer.

## 65. FAQ et appel final de l'accueil (12 déc. 2026, Claude, en local)

- **Demande de Damien** : FAQ et CTA à la fin de la landing, composants de 21st.dev.
- `components/landing/Fin.tsx`, après la partie Zvi. FAQ d'après « Dual Column FAQ » (shadcn sur 21st.dev, source publique nusaiba.dev `faqs-4`) : surtitre, titre, 8 questions en deux colonnes (première moitié à gauche pour garder l'ordre sur téléphone), accordéon natif `<details>` sans JavaScript. Appel final d'après « Call To Action » de Tailark : titre, phrase, « Créer mon espace » + « Voir les tarifs ». Pas de champ email (pas de collecte).
- **Chaque réponse est vérifiée** : confidentialité = `site/legal.html` (privé, pas de pub ni revente, données en UE, tout effaçable) ; offres = `PLANS` du dashboard ; Zvi = Worker ; intégrations = Drive et Spotify dispo, Gmail bêta, Agenda/Outlook/emploi du temps/Notion en préparation. ⚠️ La grappe de logos plus haut sur l'accueil montre toujours Agenda, Notion, Outlook comme s'ils marchaient (§ intégrations) : incohérent avec la FAQ tant qu'ils ne sont pas codés.
- `tests/hero.check.cjs` : après Zvi viennent la FAQ puis l'appel final (dernier), 8 questions qui s'ouvrent.

## 66. Lot 1 : import d'agendas par lien .ics (14 déc. 2026, Claude, Codespace)

- **Décision de Damien (14 déc.)** : lancement dans une semaine ; Agenda, Outlook et emploi du temps branchés **par lien .ics** (lecture seule), pas par connexion OAuth Google/Microsoft (validation Google, blocages des facs). Notion = lot 2, synchro d'une base de tâches dans les deux sens. Damien s'occupe de Whop.
- **Fonction serveur `supabase/functions/agenda/`** (`handler.ts` + `index.ts`, parseur `npm:ical.js@2.2.1`, MPL-2.0) : vérifie la session Supabase, n'accepte que des liens https publics (webcal:// converti, pas d'IP ni de nom local, chaque redirection revérifiée, 5 Mo max, 10 s), déplie répétitions, exceptions et annulations sur la période demandée, convertit dans le fuseau de l'appareil. Rien n'est stocké côté serveur. `verify_jwt = false` dans `supabase/config.toml` (elle vérifie elle-même). Secret à régler : `AGENDA_ORIGINS` (origines du tableau séparées par des virgules ; défaut `https://renzvi.vercel.app`). **Pas encore déployée.**
- **Widget Agenda** (`site/quotidien/agenda.js`) : vue agrandie → « Agendas importés » : « Importer un agenda » (lien + nom facultatif + où trouver le lien chez Google, Outlook, Apple, école), « Actualiser », « Retirer ». 3 agendas max, 400 rendez-vous importés, de J-3 à J+45 (la ligne `agenda` est limitée à 64 Ko). Mise à jour automatique à l'ouverture si plus de 6 h. Données dans la ligne `agenda` : `sources` (le lien secret, privé par RLS) et `importes` (champ `src`), à côté de `events`. Un rendez-vous importé s'ouvre en lecture seule.
- `Q.evenementsAgenda(d)` (`site/quotidien/core.js`) réunit saisis + importés : utilisé par Aujourd'hui et le briefing de Zvi. Zvi ne modifie pas les rendez-vous importés.
- ⚠️ **Le widget Agenda est encore en labo** (`labo: true` dans `site/dashboard.html`) : invisible pour les vrais utilisateurs. À rendre public avant de promettre l'intégration sur la landing.
- Tests : `node --test tests/agenda-ics.check.ts` (analyse .ics, liens refusés, session, redirection) et `NODE_PATH=~/pw/node_modules node tests/agenda-import.check.cjs` (navigateur) OK. `quotidien` : étapes 1 à 10 OK, l'étape 11 échouait déjà avant (attente du widget Tâches). `zvi-dashboard` OK. `ical.js` ajouté en devDependency de `prototype/` pour les tests.
- **Suite (14 déc., Damien)** : .ics pour le lancement ; passer Google Agenda et Outlook en connexion API dès que les validations le permettent (Google : validation de l'écran de consentement, domaine requis ; Microsoft : éditeur vérifié). Drive n'affiche pas d'écran « appli non validée » car il utilise `drive.file` (seulement les fichiers choisis par l'utilisateur), une autorisation non sensible ; l'agenda n'a pas d'équivalent pour lire les rendez-vous existants.

## 67. Lot 2 : Tâches ↔ Notion, dans les deux sens (14 déc. 2026, Claude, Codespace)

- **Fonction `supabase/functions/notion/`** (`handler.ts` + `index.ts`) : connexion OAuth Notion (intégration publique, pas d'audit), jeton chiffré AES-GCM dans `renzvi_internal.notion_connections` (migration `20261214120000_notion_connexions.sql`, **à appliquer**), avec la base choisie et les pages déjà vues (`connus`). Actions : `etat`, `start`, `finish`, `bases`, `choisir`, `sync`, `disconnect`. API Notion version `2022-06-28`.
- **Fusion** (`fusionner`) : chaque tâche liée garde `notion: { p: page, v: dernière modif Notion, h: empreinte texte/fait/échéance }`. Changée dans Folva → envoyée à Notion ; sinon changée dans Notion → reprise. Nouvelle d'un côté → créée de l'autre. Supprimée dans Folva (page déjà vue) → archivée dans Notion ; supprimée dans Notion → retirée de Folva (sauf si modifiée dans Folva entre-temps). 30 écritures Notion max par synchro (la suite à la suivante), 100 tâches max.
- **Base Notion** : il faut une colonne titre ; une case à cocher, sinon un statut (groupes « Complete » / « To-do »), et une date sont reprises si présentes.
- **Tableau** : seulement la liste Tâches principale (`instance === 'taches'`). Bas du widget : « Relier à Notion » → Notion → `site/notion-retour.html` → choix de la base → synchro. Ensuite : synchro à l'ouverture, 3 s après chaque changement (y compris depuis Aujourd'hui ou Zvi), au retour sur l'onglet après 2 min ; « Synchroniser », « Délier » (les tâches restent, liens retirés). Client : `site/dash/notion.js` ; état « relié » gardé dans `localStorage` (`flowzvi:notion:<user>`).
- **Limite connue** : deux onglets qui synchronisent au même instant peuvent créer une page en double (commentaire `shortcut:` dans le handler).
- **Pas de restriction d'offre** (Gmail est réservé à Worker) : à trancher par Damien.
- **À faire par Damien** : créer l'intégration publique sur notion.so/profile/integrations (capacités : lire, modifier, insérer du contenu ; redirection `https://renzvi.vercel.app/notion-retour.html`) ; secrets Supabase `NOTION_CLIENT_ID`, `NOTION_CLIENT_SECRET`, `NOTION_ENCRYPTION_KEY` (32 octets en base64), et `NOTION_REDIRECT_URI` si le domaine change ; appliquer la migration ; déployer `notion` et `agenda`.
- Tests : `node --test tests/notion.check.ts` (4 OK) et `NODE_PATH=~/pw/node_modules node tests/notion-taches.check.cjs` OK. Relancées OK : agenda-import, zvi-dashboard, widgets-par-espace, paywall, menu-lateral, modeles-widgets, quotidien (1 à 10 ; le 11 échouait avant).
- **14 déc., Damien** : le widget Agenda **reste en labo** pour l'instant (pas rendu public).

## 68. Règle d'or, skill humanizer, langues (14 déc. 2026, Claude, Codespace)

- **Règle d'or de Damien** : chaque nouvelle session commence par une phrase de motivation tirée au hasard. Hook `SessionStart` dans `.claude/settings.json`, phrases dans `.claude/citations.txt` (une par ligne), règle dans `CLAUDE.md` §1.
- **Skill `humanizer`** (blader/humanizer, MIT, v5.0.0, relu avant installation : uniquement des consignes d'écriture) dans `.claude/skills/humanizer/`. Écrit pour l'anglais : en garder les principes pour les autres langues.
- **Lancement international (14 déc., Damien)** : traduire en vrai les parties publiques du tableau + la landing en anglais, français, espagnol, allemand, italien (estimation Claude : ≈ 2 jours d'extraction des textes, puis 1-2 h par langue). Pages légales en français et anglais seulement. Le travail non poussé du PC principal de Damien doit arriver avant de toucher aux mêmes fichiers.
- `supabase/verifier-migrations.sql` : requête en lecture seule à coller dans l'éditeur SQL Supabase ; chaque « MANQUE » = migration récente à appliquer.

## 69. Pied de page en pixels (12 déc. 2026, Claude, en local)

- **Demande de Damien** : pied de page moins simple, « sous forme pixel » ; et « les CGV etc. ».
- `components/landing/PiedDePage.tsx` (accueil, tarifs, à venir) : marque + phrase, colonnes Produit / Compte / Légal (liens vers les sections de `site/legal.html` : mentions, CGV, rétractation, confidentialité, cookies), « © 2026 Folva ». En bas, `PixelFond.tsx` : canvas, « Folva » dessiné en pixels sur 92 % de la largeur + poussière de pixels, scintillement à ~24 images/s **seulement quand le pied est visible** (aucune tâche longue mesurée) ; mouvement réduit : image fixe ; couleur = `--ink` (suit le thème).
- **CGV, mentions, confidentialité existent déjà** dans `site/legal.html` (rédigées le 9 déc.). Restent les champs `[À remplir]` que seul Damien peut fournir : prénom et nom, adresse postale, adresse de contact, médiateur de la consommation (obligatoire en France, payant), statut TVA (franchise ou non), où gérer l'abonnement (Whop). Page légale en français seulement.

## 70. Gratuit limité à 2 pages par mode, intégrations dans la carte Worker (12 déc. 2026, Claude, en local)

- **Décisions de Damien** : convertir sans trop limiter, « on est là pour A/B tester ». Gratuit = **2 pages de widgets par mode** (4 par page, donc 8 widgets) ; Pro et Worker = 12 pages. Le mode Study par défaut passe à 8 widgets hors labo (`semaine` retiré des widgets de départ, toujours dans le catalogue).
- Code : `GRATUIT_PAGES`/`PAR_PAGE` dans `site/dashboard.html` (ajout d'un 9e widget dans un mode → offres « Un 9e widget dans un mode fait partie de Pro ») ; `plafond()` dans `site/vues/pages.js` (« + » et glisser vers une nouvelle page bloqués au-delà, « Une 3e page… »). **Les pages et widgets déjà là restent** : la limite joue seulement à l'ajout. Labo : tout ouvert. Cadenas côté navigateur seulement, comme les autres.
- Carte Worker de /tarifs : logos de toutes les intégrations (`components/landing/integrations.tsx`, partagé avec l'accueil), « Gmail : bêta, sur demande ». **Damien code Agenda, Notion, Outlook, emploi du temps, Classroom, Meet, Canva, Todoist cette semaine** : tant que ce n'est pas fait, la carte les montre comme inclus.
- Tarifs, tableau de comparaison et FAQ mis à jour (2 pages en Gratuit). `tests/pages-mode.check.cjs` : compte Pro par défaut + contrôle Gratuit (le « + » ouvre les offres, aucune page ajoutée). `interactions` échouait déjà avant.
- **Proposé, pas tranché** : essai complet de 7 jours à l'inscription (Zvi compris), puis retour en Gratuit. Zvi reste Worker pour l'instant.
- ⚠️ **Fusion du 17 déc.** : Whop n'a que des offres **mensuelles**, alors que /tarifs affiche l'annuel par défaut (6,39 € / 11,99 €). Créer les offres annuelles dans Whop ou retirer l'annuel avant d'ouvrir la vente (`WHOP_ON`). Et le widget Agenda est encore en labo alors que la carte Worker et l'accueil le montrent.

## 71. Page de connexion : panneau animé à droite (17 déc. 2026, Claude, en local)

- **Demande de Damien** : panneau visuel passé à droite (formulaire à gauche), photo du lac retirée. Fin du titre « même endroit » dans la même police que le reste, en gris (plus de serif italique sur cette page). Premier essai en cartes animées refusé ; Damien veut le **style pixel du pied de page**, une idée propre à Folva, à 30 images/s.
- `site/dash/auth-pixels.js` (version finale du 17 déc. au soir, après plusieurs essais refusés : icônes et mots, tableaux en couleur, logo qui se forme seul) : **simple, voulu par Damien**. Cases de 4 px. Au milieu, le logo et « Folva » en pixels, jamais figés : ils ondulent en continu et s'éparpillent puis se reforment à chaque nouvelle phrase. En bas, quatre phrases tapées lettre par lettre avec un curseur, puis effacées : « Le dashboard de ton quotidien », « Tous tes outils, au même endroit », « Révise. Cours. Lis. », « Une vie mieux rangée » (version anglaise si la langue choisie dans le sélecteur, ou à défaut celle du navigateur, n'est pas le français ; suit l'événement `renzvi:language`). Poussière de pixels en fond. Arrêt si onglet caché ; mouvement réduit : tout fixe ; téléphone (≤ 860 px) : pas de canvas, la promesse HTML reste visible (sur grand écran elle est réservée aux lecteurs d'écran).
- `site/login.html` : **mode clair** selon le réglage de l'appareil (`prefers-color-scheme`), pixels presque noirs sur panneau gris clair. Logo en haut **sans carré blanc** : trois traits à la couleur du texte, comme sur la landing (Damien : « juste trois traits blancs si c'est en noir et inversement »). Vidéos de contrôle dans `video/` (non commitées).
- `tests/login.check.cjs` : Study de départ = 8 widgets (au lieu de 9) et 14 widgets enregistrés (au lieu de 15), suite au § 70. L'assertion ligne 288 (« Déjà là » visible dans Study) échouait déjà sur `3c4c961`, avant la fusion.

## 72. Domaine folva.app en ligne (17 déc. 2026, Claude, avec Damien)

- **folva.app acheté par Damien chez Cloudflare.** Vercel (projet `renzvi`) : `folva.app` = adresse principale (Production), `www.folva.app` → 308 vers `folva.app`. Cloudflare DNS : `CNAME @` et `CNAME www` → `d462efd356b69487.vercel-dns-017.com`, **DNS only** (nuage gris, sinon Vercel ne peut pas émettre le certificat). Vérifié : https://folva.app répond 200 avec certificat valide, www redirige. `renzvi.vercel.app` marche toujours.
- **Supabase Auth → URL Configuration** : Site URL = `https://folva.app` ; adresses de retour autorisées = `https://renzvi.vercel.app/**` (gardée pour la transition) + `https://folva.app/**`. Connexion Google non testée de bout en bout.
- **Gmail → folva.app** : Google Cloud (projet `renzvi-513713`, client Web `495513568882-…`) : origine `https://folva.app` et retour `https://folva.app/gmail-retour.html` **ajoutés** (anciens gardés). Code passé à folva.app (`data-origin` dans `site/dashboard.html`, retour dans `supabase/functions/gmail/index.ts`), `courrier` OK. **Ordre à respecter** : redéployer `gmail` sur Supabase *puis* pousser le site, sinon le retour Gmail part sur l'ancienne adresse. Après ça, Gmail ne marche plus que sur folva.app.
- Notion/Agenda : `NOTION_REDIRECT_URI=https://folva.app/notion-retour.html` et `AGENDA_ORIGINS=https://folva.app,https://renzvi.vercel.app` au déploiement. Plus tard : rediriger `renzvi.vercel.app` vers `folva.app`, retirer `robots noindex` au lancement, emails @folva.app (MX/SPF/DKIM/DMARC absents).

## 73. Audit du 19-20 déc. 2026 : Drive, Agenda, Notion (Claude, en local)

- **Import PDF Drive** : le code marche, mais les meta `flowzvi-drive-*` sont vides sur folva.app (le projet Vercel `renzvi` n'a **aucune** variable d'environnement). À faire par Damien : dans Google Cloud `renzvi-513713`, activer Google Picker API + Google Drive API, créer une clé API limitée à `https://folva.app/*`, ajouter `drive.file` à l'écran de consentement ; puis Vercel → `FLOWZVI_DRIVE_CLIENT_ID`, `FLOWZVI_DRIVE_API_KEY`, `FLOWZVI_DRIVE_PROJECT_NUMBER`, et redéployer.
- **Agenda .ics** : la fonction `agenda` n'était pas déployée (404). Déployée le 20 déc. (v1) ; origines par défaut = `https://folva.app,https://renzvi.vercel.app` (plus besoin du secret `AGENDA_ORIGINS`). Vérifié : 204 pour folva.app, 403 pour une autre origine, 401 sans vraie session. Pas encore testé avec un vrai compte. Le widget Agenda reste en labo.
- **Notion** : secrets posés dans Supabase le 20 déc. (la fonction répond 401 avec un faux jeton, donc la config est lue). Avant : secrets vides (503). `NOTION_ENCRYPTION_KEY` générée dans `supabase/.env` (non commité) ; Damien doit créer l'intégration publique Notion (redirection `https://folva.app/notion-retour.html`) et coller `NOTION_CLIENT_ID`, `NOTION_CLIENT_SECRET`, `NOTION_ENCRYPTION_KEY` dans Supabase → Edge Functions → Secrets.
- **Tests** (19 déc., Mac, 4 en parallèle) : 24 suites OK sur 57. Beaucoup attendent l'ancienne interface (Personnaliser, vue Pages, landing) : à remettre à jour. `polices` et `hero` dépendent de la machine (police Linux, serveur Next sur le port 3100). Agenda et Notion : 4 suites OK le 20 déc.

## 74. Design universel des intégrations (20 déc. 2026, Claude, en local)

- **Demande de Damien** : un design unique et « stylé » pour toutes les intégrations. Planche validée (« code tout c'est magnifique ») : https://claude.ai/artifact/MjirAH9eEtRYUV1pMSnRfW
- **`site/dash/integration.js` + `integration.css`** (`window.folvaInteg`) : `logo(service)` (tuile blanche), `pastille({ service, etat })` avec 6 états (`off` bouton noir « Relier X → », `action`, `connexion`, `ok` point vert + « À jour · il y a N min » + bouton synchro + menu ⋯, `synchro`, `erreur` fond orangé + « Réessayer »), `fenetre()` (étape 1 : logos Folva ⇄ service, ce qu'il peut / ne fera jamais, « Continuer vers… »), `choisir()` (étape 2 : options en cartes radio), `centre()` (groupe « Intégrations » de Personnaliser). Couleurs = variables du widget ; réglages Pixel / Glow / Minimal Dark en bas du CSS.
- **Branché** : Tâches ↔ Notion (pastille, fenêtre avant la redirection, choix de base en cartes, « Délier » et « Changer de base » dans le menu ⋯) ; Agenda (pastille en bas du widget compact quand des agendas sont importés, logo Google/Outlook selon le lien, erreur si un lien est illisible ; logo devant chaque agenda importé) ; Cahier (boutons « Choisir un PDF » et « Importer depuis Google Drive » en pastilles) ; Personnaliser → **Intégrations** : Notion (Relié/Non relié), Agenda et Outlook (« Par lien .ics » en labo, sinon « Bientôt »), Drive (« Prêt » seulement si les 3 meta Drive sont remplies, sinon « Bientôt »), Gmail (Bêta, sur demande), Spotify (« Par lien », ouvre la Playlist). États honnêtes : rien n'est montré comme relié s'il ne l'est pas.
- Tests mis à jour : `notion-taches` (nouveau parcours), `cahier` (logo Drive 18 px dans la tuile). Dans le thème Pixel/Glow/Minimal, la face compacte du widget cache la pastille : elle apparaît dans le widget ouvert (pas vérifié en capture).

## 75. Notes ↔ une page Notion (20 déc. 2026, Claude, en local)

- **Demande de Damien** : relier les pages Notion dans Notes (pendant qu'une autre session fait le funnel).
- **Fonction `notion`** : nouvelles actions `pages` (pages partagées, sans les lignes de base) et `note` (`page`, `text`, `h`). Une ligne de la note = un bloc texte de la page (paragraphe, titres, puces, à cocher, citation, encadré). **Folva ne modifie ni ne supprime jamais** les images, sous-pages, tableaux, ni les blocs qui ont des enfants. Diff ligne à ligne (plus longue sous-suite commune) : une ligne changée = une écriture ; 60 écritures max par synchro, la suite à la suivante. Règle : changée dans Folva → part vers Notion ; sinon Notion fait foi. **Première liaison : rien ne se perd** (texte de la page, ligne vide, puis la note de Folva, écrits des deux côtés). Page > 15 000 caractères ou > 500 blocs : refusée (« Page trop longue »).
- `finish` garde maintenant la base des Tâches si on relie de nouveau le même espace (pour partager une page de plus sans casser Tâches).
- **Tableau** : note principale seulement (`instance === 'notes'`). Pastille « Relier Notion » sous la note ; déjà connecté → choix de la page direct ; sinon fenêtre propre aux notes puis Notion. Le retour OAuth va au widget qui l'a demandé (`pour` dans `notion-retour.html`). Le lien est gardé dans les données du widget (`notion: { p, nom, h }`), donc suit sur tous les appareils. Menu ⋯ : Synchroniser, Changer de page, Délier.
- Limite connue : insérer une ligne tout en haut d'une page dont le premier bloc est gardé décale ce bloc d'un cran (API Notion 2022-06-28 sans insertion en tête).
- Tests : `node --test tests/notion.check.ts` (7 OK, dont 300 diffs au hasard) ; `NODE_PATH=~/pw/node_modules node tests/notion-notes.check.cjs` OK ; `notion-taches` OK.
- **À faire** : redéployer la fonction `notion` sur Supabase avant de pousser le site. Pas testé avec un vrai compte Notion (intégration publique pas encore créée par Damien).
- **Drive branché (20 déc., suite)** : Damien a créé la clé API (limitée à `https://folva.app/*`, Picker + Drive) et l'a mise dans Vercel (`FLOWZVI_DRIVE_API_KEY`, sensible). Claude a ajouté `FLOWZVI_DRIVE_CLIENT_ID` (client Gmail `495513568882-…`) et `FLOWZVI_DRIVE_PROJECT_NUMBER` (`495513568882`), puis redéployé : les 3 meta sont remplies sur folva.app. Import pas encore testé avec un vrai compte ; scope `drive.file` à vérifier sur l'écran de consentement.

## 76. Connexion Outlook (20 déc. 2026, Claude, en local, pas encore déployé)
- Fonction `supabase/functions/outlook` (OAuth Microsoft `common`, PKCE, jeton de renouvellement chiffré AES-GCM dans `renzvi_internal.outlook_connections`, migration `20261220190000_outlook_connexions.sql`). Actions `start/finish/restore/disconnect`, comme Gmail. Microsoft fait tourner le jeton de renouvellement : le nouveau est gardé.
- Droits : agenda `Calendars.Read` (lecture seule pour l'instant, tous abonnements) ; mails `Mail.Read Mail.Send` réservés à Worker (vérifié à chaque renouvellement, rien n'est effacé si l'abonnement baisse).
- Agenda : bouton « Connecter Outlook » ; Outlook devient une source d'url `outlook:` lue dans Graph (`/me/calendarView`) par le navigateur, mise à jour toutes les 15 min. « Retirer » délie le compte. Retour : `outlook-retour.html`. Client : `site/dash/outlook.js`.
- **En attente (choix de Damien, 20 déc.) : l'Agenda Outlook sort d'abord, Mail ensuite.** Mail Outlook est codé mais éteint : `MAIL_OUTLOOK` dans `site/dashboard.html` (vrai seulement avec `?mailoutlook=1`, pour le test). Une fois ouvert : Mail (Courrier) avec Outlook, ouvert à tous les Worker ; Gmail reste en bêta (bouton « Utiliser Gmail (bêta) », et les comptes déjà reliés gardent Gmail). `prototype/components/ui/outlook-mail.ts` traduit les appels façon Gmail de Courrier en Microsoft Graph et rend le format Gmail : une ligne = un message, ouvrir = toute la conversation, envoi en MIME par `/me/sendMail`, images intégrées des pièces jointes, tâche avec le lien Outlook du message. Lecture et envoi viennent ensemble chez Microsoft (`Mail.Read Mail.Send`). « Déconnecter Outlook » coupe Mail ET Agenda (une seule connexion). Outlook injoignable (fonction pas déployée ou secrets absents) : Mail reste sur Gmail comme avant.
- Pas fait : Zvi (« Résume mes mails », briefing) lit encore Gmail seulement ; dossiers « catégories » Gmail vides avec Outlook.
- À faire par Damien : appli dans Microsoft Entra (comptes pro/école et personnels, redirection `https://folva.app/outlook-retour.html`), puis secrets Supabase `OUTLOOK_CLIENT_ID`, `OUTLOOK_CLIENT_SECRET`, `OUTLOOK_ENCRYPTION_KEY` (`openssl rand -base64 32`).
- Tests : `node --test tests/outlook.check.ts`, `NODE_PATH=~/pw/node_modules node tests/agenda-outlook.check.cjs`, `NODE_PATH=~/pw/node_modules node tests/courrier-outlook.check.cjs`. Après une modif de Courrier : `cd prototype && npm run build:courrier`.

## 77. Notes : Ma note + pages Notion affichées comme dans Notion (21 déc. 2026, Claude, en local)
- **Demande de Damien** : la page dans Folva n'était pas la même que dans Notion (texte brut). Canvas validé : https://claude.ai/artifact/2suYrWoEBFp2KS6U7bDwoj (planche « Intérieur du widget Notes »).
- **Remplace la section 75** (une note = une page, synchro ligne à ligne). Ma note reste dans Folva seulement ; chaque page Notion s'affiche entière : couverture, icône, encadrés, titres, listes, cases, blocs repliables, images, tableaux, sommaire, sous-pages. Schémas (mermaid), bases, vidéos, fichiers : lien « Ouvrir dans Notion ».
- **Vue agrandie** : colonne à gauche (Ma note, section Notion avec logo, pages et sous-pages de la page ouverte, « + Ajouter une page », état). Fermé, le widget montre toujours une fiche Notion dès qu'il y en a une (décision du 23 déc., plus bas), sinon Ma note. Données du widget : `text`, `pages [{p, nom}]`, `ouverte`, `apercu {nom, lignes}` (montré tant que la page n'est pas lue). L'ancien `notion: {p,nom,h}` est repris dans `pages`.
- **Modifier** : chaque bloc de texte est modifiable sur place (gras, italique, liens gardés) et part seul vers Notion 0,9 s après (action `bloc`). Entrée = ligne neuve dessous (`ajouter`), Retour arrière sur une ligne vide = supprimée (`supprimer`). Mentions et équations : affichées, pas modifiables (elles seraient perdues). Pendant qu'on écrit, une relecture ne remplace pas la page.
- **Fonction `notion`** : nouvelles actions `lire` (page + enfants sur 3 niveaux, par lots de 3 appels, max 60 appels / 800 blocs → sinon « longue »), `bloc`, `ajouter`, `supprimer`. Liens `javascript:` refusés. L'action `note` reste (plus utilisée par le site). Images Notion : adresses signées valables 1 h, relues à chaque ouverture ; la page est gardée en cache local (`flowzvi:notes-page:<user>:<page>`).
- Fichiers : `site/dash/notes-notion.js`, `site/dash/notes-notion.css` ; `dashboard.html` n'a plus qu'un appel.
- Tests : `node --test tests/notion.check.ts` (9 OK) ; `NODE_PATH=~/pw/node_modules node tests/notion-notes.check.cjs` OK (réécrit) ; agrandi, dictée, notion-taches OK. `dashboard-mobile`, `parcours`, `retrait` échouent déjà avant ce changement.
- Fonction `notion` à jour en ligne : version 4, déployée le 21 déc. avec son dernier commit (vérifié le 23 déc.). Si elle change, la déployer AVANT de pousser le site (sinon « Notion ne répond pas »).
- **Images Notion d'un coup (30 déc. 2026, demande de Damien, en ligne)** : dans `notes-notion.js`, l'image déjà chargée est gardée tant que c'est le même fichier (Notion change la signature à chaque lecture, tout était retéléchargé), une adresse périmée n'est plus demandée, la taille est gardée avec la page (place réservée), et en grand toutes partent ensemble et apparaissent ensemble (4 s au plus, puis une par une). Couvertures Unsplash demandées en 1600 px. Limite : les fichiers Notion arrivent en taille d'origine, Notion ne donne pas de version réduite. Test : `NODE_PATH=~/pw/node_modules node tests/notion-images.check.cjs`.
- **Décidé par Damien le 23 déc. 2026 : fermé, Notes montre toujours une fiche Notion** dès qu'une page est liée, à toutes les tailles, dans tous les styles, sur tous les plans. Si Ma note était ouverte en dernier, la carte reprend la dernière fiche ouverte (sinon la dernière ajoutée) ; Ma note reste à un clic, dans la colonne. Si Notion ne répond pas, la carte montre le titre et les lignes gardées avec le widget. Le lien « Ouvrir le widget Notes » de Zvi ouvre directement Ma note, puisque c'est là qu'il écrit.
  - **Comment** : dans Glass, Pixel, Glow et Minimal Dark, la face de Notes ne s'efface plus, elle montre une copie de la vraie page (`vraie` dans `FACES.notes`, `themes.js`). La carte garde donc la taille, la place et la prise des autres widgets : avant, elle grossissait et partait en page 2 quand la page était pleine. Petites hauteurs : `@container fiche` dans `notes-notion.css` (icône à côté du titre, puis plus de couverture).
  - **Illustratif** : la carte Notes fermée était toujours vide, une face cachée masquait le contenu. Réglé dans `illustratif.css`.
  - **Exception voulue** : une carte repliée à la main dans les anciens styles reste repliée.
  - **En ligne depuis le 23 déc. 2026.**
  - **Le voir en local** : `node tests/demo.cjs 4174`, puis `/dashboard.html?profil=fiches&pages=1` (faux Notion, plan Gratuit).
  - **Mesuré** : 142 cartes sur 294 coupées ou vides avant, 0 sur 546 après (8 styles, 13 écrans de 320×568 à 2560×1440, avec et sans couverture). `tests/notion-notes.check.cjs` vérifie la petite carte dans 5 styles, plan Gratuit, avec Notion qui répond puis en panne. Vérifié en ligne le 23 déc. sur folva.app avec une vraie page Notion (Glass, ordinateur). Pas testé sur un vrai téléphone, ni dans Safari.
  - **Piège pour les captures Playwright** : passer `caret: 'initial'` à `page.screenshot`. Sinon Playwright modifie les textes de la page juste avant la photo, la copie de la fiche se refait et sa couverture manque sur l'image.

## 78. Zvi en pixels, personnalisable (21-22 déc. 2026, Claude, poussé sur main)
- **Demande de Damien** : Zvi en couleur, au choix original (lutin vert), chat, chien ou dauphin, avec des réactions propres à chaque animal, et qui parle tout seul de ce qu'il y a à faire. Canvas validé : planche « Zvi en couleur » (artefact `04baf06b-0d5c-4387-aee6-665223d15e9e`).
- **Remplace** le rond (LiveOrb) dans le tableau : bouton en bas à droite, chat, réponses. `components/ui/live-orb.tsx` n'est plus utilisé par le chat. Landing : voir section 79.
- Dessins : `prototype/chat/zvi-dessins.ts` (case par case) ; affichage : `prototype/chat/zvi.tsx` ; mouvements : `prototype/chat/zvi.css` (partagé avec la landing). Après une modif : `cd prototype && node scripts/build-chat.mjs`.
- Réglages dans « Personnaliser le chat » : forme, 7 couleurs, nom, messages oui/non. Gardés sur le compte (`ecran.zvi`).
- Messages : `site/dash/zvi-rappels.js`, phrases écrites d'avance, zéro IA. 3 par jour et par appareil, trois heures entre deux (sauf un événement dans l'heure et la fin d'une session), jamais pendant le minuteur (Zvi dort).
- Bulle animée (22 déc., `prototype/chat/bulle.tsx`) : sort de Zvi, trois pixels d'attente, texte lettre par lettre (CSS Highlight, texte d'un coup sur vieux navigateurs), bouche qui bouge, puis les boutons.
- Vie au repos (22 déc., poussé sur main) : avant, Zvi clignait seulement des yeux. Maintenant chaque forme joue sa boucle (`VIE` dans `zvi.tsx`) : l'original respire, saute et fait coucou ; le chat balance la queue et se lèche la patte ; le chien remue la queue, tire la langue et bondit ; le dauphin nage, plonge et saute. Seulement avec `vivant` (bouton du tableau, accueil du chat, choix du personnage), donc pas sur la landing. Immobile si mouvement réduit.
- Sommeil (22 déc., poussé sur main) : deux minutes sans souris, clavier ni doigt (`SOMMEIL` dans `ChatIA.tsx`) et Zvi s'endort ; chaque animal a son sommeil, le dauphin flotte. Le moindre geste le réveille. Pas de message spontané pendant qu'il dort : il attend le retour.
- Rappels révisions et notes (22 déc., poussé sur main) : cartes à revoir (matière laissée 5 jours ou plus d'abord), note laissée de côté (à 3, 6, 9 et 12 jours). Ordre : événement, retard, échéance, révisions, tâches, note. Seulement tableau ouvert : pas de notification. Phrases : `site/dash/zvi-phrases.js`, 100 validées par Damien le 22 déc. (25 par personnage) : un accueil par jour selon le moment, une phrase « pour rien » par jour maximum s'il n'a rien d'utile à dire. Elles s'ajoutent aux 3 rappels. L'accueil est suivi de 15 min de silence, sauf événement proche ou fin de session.
- Accès inchangé : Zvi reste réservé à Worker (et au labo). Ouvrir l'original et ses messages à tous, et les animaux à Pro : proposé, **pas tranché**.
- Tests : `node tests/zvi-rappels.test.cjs` ; `NODE_PATH=~/pw/node_modules node tests/zvi-idle.check.cjs` ; `chat.check.cjs` (sensible à la charge de la machine : à lancer seul). `zvi-dashboard`, `personnalisation`, `dashboard-mobile`, `parcours` échouaient déjà avant.

## 79. Landing : la partie Zvi refaite (22 déc. 2026, Claude, poussé sur main)
- **Choix de Damien** sur la planche « Landing : la partie Zvi » du canvas (artefact `04baf06b-0d5c-4387-aee6-665223d15e9e`) : intro A + démo 1, avec les cartes animées. Zvi n'est plus en grand écran.
- `prototype/components/landing/ZviScene.tsx` + `zvi-scene.css`. Intro : le défilement remplit le titre puis choisit le mot, Zvi y va saut par saut (positions mesurées sur les lettres : `sauts` dans `TXT`, à refaire si le titre change). Démo : chien = tâche, chat = minuteur, dauphin = agenda, original = notes. Cartes : un personnage sort de derrière chacune, une seule fois.
- Une ligne sous les cartes dit que Zvi et ses personnages font partie de Worker : à changer si l'accès s'ouvre.
- Maquettes et films : `maquette/zvi-landing/` (`node film.cjs planche|film`).
- `tests/hero.check.cjs` : parties Zvi et fond blanc mises à jour, mais il échoue encore sur des attentes d'avant la landing pixels (3 onglets au lieu de 4, FAQ juste après Zvi).

## 80. Landing : les pixels bougent (22 déc. 2026, Claude)
- **Demande de Damien** : garder les composants tels quels, ajouter seulement le mouvement.
- `prototype/components/landing/PixelVif.tsx` : canvas qui relit les motifs `site/landing/pixels/*.svg`. Les pixels sautent de case en case autour de leur place (1 case, 3 pour les noirs et les verts), donc le dessin ne se défait pas. Une vague de clarté passe sur les gris ; les bandes apparaissent rangée par rangée. Arrêt hors écran. Mouvement réduit ou sans JavaScript : version fixe d'avant.
- Badge, flèche du bouton et étiquettes : animations CSS en bas de `pixels.css`.
- Test : `tests/landing-pixels.check.cjs` (landing lancée sur le port 3210).
- **Bloque la validation de la landing** : 4 images absentes, cadres gris visibles en production : `tour-widgets|study|focus|perso.webp` (2520 × 1576), à déposer dans `site/landing/`. L'image du haut est remplacée par la vidéo (section 81).

## 81. Landing : vidéo du vrai dashboard en haut de page (22 déc. 2026, Claude ; validée par Damien le jour même)
- **Choix de Damien** : pas le tableau HTML du thème Pixel (`HeroTableau.tsx`, `hero-tableau.css`, `tableau-dessins.ts`, `tests/landing-hero.check.cjs`, `site/landing/fond-lagune.webp` : supprimés le 22 déc. 2026), mais le vrai dashboard en Glass, version « dynamique » ralentie, avec le nouveau Vol de focus.
- **Sur la landing : `accueil`, 35 s** (consigne de Damien, 22 déc. 2026 ; validée). Entre les deux essais d'avant : `courte` était « trop dynamique », `calme` (45 s, cadre fixe façon Notion) « trop lent ».
- Déroulé de `accueil` : ouverture en pixels, tableau entier une seconde, **zoom sur le rappel de Zvi** (le seul zoom), note ouverte et complétée, les trois tâches cochées (5/5), menu des modes, Chill, ambiance sonore (Pluie puis Feu, rien d'allumé au départ), retour en Study en pixels (sans remontrer le menu), « Décoller », billet déchiré, place 3A, « Bon vol, Léa. », cabine, vue extérieure, fondu vers le blanc pour que la boucle reparte proprement.
- Gardées à côté, dans `video/hero-lp-v4/sorties/` : `dynamique` (42,4 s, pour les réseaux), `courte` (24,7 s) et `calme` (45,2 s).
- Déroulé de la longue : ouverture en pixels sans le logo ni le mot Folva (demande de Damien ; l'entrée du produit garde son logo), rappel de Zvi, note écrite, tâche cochée, passage en Chill puis retour en Study, « Décoller », billet déchiré, place 3A, « Bon vol, Léa. », cabine deux secondes, « Changer de vue », puis vue extérieure jusqu'à la fin (demande de Damien). Le minuteur est coupé pour la durée.
- Film : `video/hero-lp-v4/film.cjs accueil|calme|courte|dynamique` (sur la carte graphique du Mac, environ 5 min ; ajouter `apercu` pour une planche chronométrée en 40 s), sortie dans `video/hero-lp-v4/sorties/`. Le roulage et le trajet sont accélérés dans le film, pas dans le produit. Chaque animation du produit est jouée image par image depuis son début : `accueil` et `calme` n'ont ni saut ni image figée (vérifié en comparant toutes les images deux à deux) ; `dynamique` et `courte`, filmées avant ce réglage, en ont. À refilmer si Zvi, les widgets ou le vol changent.
- Page : `HeroVideo.tsx` + `hero-video.css`. Fichiers `site/landing/hero-dynamique.mp4` (4,6 Mo), `-mobile.mp4` (1,5 Mo), `.webp` (image fixe tirée du film). Boucle muette, bouton Pause, pause hors écran ; image fixe en mouvement réduit ou sans JavaScript.
- La page anglaise montre la vidéo en français.
- **Limite sur téléphone** : à 390 px de large, la vidéo d'ordinateur est trop petite pour être lue. Notion montre là un cadre presque carré avec l'interface agrandie. Proposé à Damien : une version filmée sur l'écran téléphone de l'appli.
- **Défauts du produit vus en filmant, pas corrigés** (confirmés en temps réel, neutralisés dans le film seulement) : respiration guidée en Glass (le cercle ne bouge pas et le mot reste « Respire », alors que la carte dit « Suis le cercle ») ; voile du menu des modes retiré d'un coup (`mw-veil` sert à l'entrée et à la sortie, `site/dash/dash.css`) ; copie du tableau posée 8 px trop bas pendant les pixels (`figer()`, `site/dash/pixel-mode.js`).
- Test : `tests/landing-video.check.cjs` (avec Chrome).

## 82. Vol de focus refait (22 déc. 2026, Claude, poussé sur main)
- **Validé par Damien sur canvas** (https://claude.ai/artifact/MM6G4fhSVXixiWKXaR2mCw), puis codé. Remplace les sections 20, 28 et 29 pour l'apparence ; les règles (10 s de grâce, arrêt en deux clics, minutes gardées, reprise) ne changent pas.
- Ordre : billet à déchirer (la durée se règle dessus) → plan des sièges (toucher une place fait partir, plus de bouton « Décoller ») → « Bon vol, prénom. » → transition pixels du changement de mode → cabine. « Changer de vue » passe à la carte de nuit et revient.
- Fichiers : `site/dash/vol-embarquement.js` (billet, places, Bon vol, dessin de l'avion), `vol-cabine.js` (hublot WebGL, `voler(t, total)` calcule tout le vol, changement de vue), `vol-nuit.js` (carte de nuit), `vol.css`. Chargés seulement au départ. `startFlight` (`dashboard.html`) garde minuteur, plein écran, historique et reprise.
- Décollage et atterrissage en temps réel, montée et descente de 24 à 75 s, la croisière prend le reste ; le jour se lève vers la moitié. Zvi et un rechargement vont droit à la cabine.
- `folvaPixelMode` accepte un 3e et un 4e argument (`racine`, `dessine`) pour jouer dans le vol en plein écran.
- Sans WebGL : photo de la cabine et compteur. Mouvement réduit : images fixes, sans transition. Le store se tire toujours sur la vitre.
- **Plus utilisés, pas supprimés (à décider)** : `site/dash/vol-3d.js`, `outils/vol-modele.cjs`, et dans `site/assets/vol/` : `cabine.glb`, `cote`, `nuages`, `paroi`, `piste`, `piste-defilante`, `vitre`.
- **Droits** : `cabine.webp`, `aile.webp`, `pluie.webp` sont à Damien (confirmé le 22 déc. 2026). La carte est dessinée à la main, sans données extérieures.
- Tests : `vol-cabine`, `vol-retour` et la partie vol de `login` passent. `login` complet s'arrête avant le vol (9 widgets Study au lieu de 8), `language` et `dashboard-mobile` échouent aussi : mêmes erreurs sur la version commitée. Pas testé : Safari, vrai téléphone, `zvi-outils` (demande une base Supabase locale).

## 83. Widget « Objectif de l'année » (23 déc. 2026, Claude, en ligne)
- **Demande de Damien**, puis canvas validé avec ces mots : « juste code tt le canvas quoi ». Canvas : https://claude.ai/artifact/4Qswzzk2Dfcwb1xVBEjm7N
- **Migration appliquée sur la base en ligne le 23 déc. 2026**, avec l'accord de Damien, avant de pousser le site : `supabase/migrations/20261223120000_objectif.sql` (nom `objectif` dans Supabase). Elle ajoute seulement ce widget à la liste acceptée. Vérifié avant et après : mêmes lignes, mêmes comptes, mêmes règles d'accès. Ligne ajoutée dans `supabase/verifier-migrations.sql`.
- **Règles** : un objectif par widget, 1 en Gratuit, 3 en Pro et Worker, tous modes confondus (`OBJECTIFS_MAX`, `objectifsPoses()` dans `dashboard.html`). On en suit plusieurs en ajoutant le widget plusieurs fois. Le verrou est dans le navigateur, comme les autres. Un compte revenu en Gratuit garde les objectifs déjà posés.
- L'année commence le jour où l'objectif est choisi, pas le 1er janvier. Un jour sans avancer reste neutre, jamais rouge. Huit types, dont « Autre » avec un titre libre (30 lettres au plus ; toujours écrit avec `textContent`).
- Le bouton avance de 1, ou d'un montant rond pour l'argent (+20 € vers 1 000 €). « Autre nombre » accepte un nombre négatif (« Retirer », aucune case allumée). « Annuler » : le dernier geste, le jour même. « Changer » : même type = l'avancée reste ; autre type = une nouvelle année. « J'ai lu » (livres) : la case du jour s'allume plus clair, sans compter un livre. Une fois le livre du jour compté, ce bouton laisse sa place à « Annuler » dans la vue ouverte : la rangée ne tient pas à quatre boutons en toutes lettres.
- **Zvi** : sept jours sans case allumée, une seule fois par semaine et par objectif, phrases écrites d'avance (0 €). Ouvert à tous les comptes : avec le chat, dans sa bulle ; sans le chat (Gratuit, Pro), `objectifZvi` le fait passer 30 s. Le réglage « messages : non » le coupe aussi.
- **Fichiers** : `site/dash/objectif.js` (données, géométrie, gestes), `site/dash/objectif.css` (couleurs `--o-*` par thème). Chargé d'avance, pas à la demande : sinon la petite taille est perdue (`vues/pages.js`). Données d'un widget : `{ v, cle, titre?, N, n, debut, jours, peu, fini?, avant? }`.
- Quand on range le tableau (appui long), les boutons de la carte sont coupés : aucun +1 par erreur.
- La carte s'adapte à la place : petit portable et tablette montrent une demi-année, une carte étroite met le bouton sous le chiffre.
- **Pas fait** : deux petits widgets côte à côte sur téléphone (la grille du téléphone met tout en pleine largeur) ; la page des prix de la landing ne parle pas des objectifs ; Zvi ne sait pas ajouter ni déplacer ce widget quand on le lui demande (liste `connus` de `20261130132738_zvi_outils.sql`).
- **Tests** : `tests/objectif.test.cjs` (données) et `tests/objectif.check.cjs` (vrai Chromium, huit groupes, environ une minute ; un seul groupe : `node tests/objectif.check.cjs telephone`) passent. Avec ce widget, toutes les suites du projet qui passaient avant passent encore, dont `modeles` (38 widgets, trois apparences), `chat`, `vol-cabine` et `fond-video`.
- **Tests périmés, à réparer à part** : 24 suites échouent **déjà sans ce widget**, à la même ligne (version d'avant relancée pour comparer) : `selects`, `interactions`, `chill`, `repas`, `illustratif`, `vues`, `pages-slide`, `pages-touch`, `pixel-mode`, `personnalisation`, `retrait`, `language`, `login`, `cahier`, `cartes`, `cookies`, `menu-lateral`, `zvi-dashboard`, `parcours`, `dashboard-mobile`, `polices`, `etude-scene`, `carnet`, `quotidien`. Pour `quotidien`, deux lignes suffisent : l'échéance suivante se compare à `date(0)` et non `day(0)` (étape 5), et l'étape 11 attend le contenu d'un widget fermé, désormais caché. Une fois corrigées dans une copie, ses douze étapes passent.
- **Lancer les suites sur ce Mac** : deux à la fois au plus, capot ouvert. Au-delà, la mémoire sature et des délais dépassés ressemblent à de vrais échecs. Avec la vraie carte graphique (`--use-angle=metal --enable-gpu --ignore-gpu-blocklist` à la place de `swiftshader`), elles vont environ trois fois plus vite.
- **Les 15 widgets du canvas** (question de Damien, 23 déc.) : ils tiennent dans le vrai tableau et remplissent exactement une page, dans les quatre thèmes, à 1440, 1366 et 1280 px de large. Le nombre de widgets n'est pas limité, seule la place compte. Le 16e va en page 2 en Pro et ouvre les plans en Gratuit (une page par mode).
- **Pas testé** : Safari, vrai téléphone, `rls.check.sh` (demande une base Supabase locale).

## 84. Landing allégée en pixels, Zvi réparé, funnel PC (23 déc. 2026, Claude ; validé par Damien le jour même, mis en ligne le 24 déc.)
- **Retour de Damien** : beaucoup trop de pixels sur la landing et ils sont statiques ; la partie Zvi est buggée au défilement ; sur PC, le funnel est un rectangle de téléphone.
- **Pixels** : remplace la section 80. Retirés : les côtés du haut et de la partie Zvi, la bande sous la vidéo, la trame de points, les coins des cadres, les étiquettes, le badge, la barre d'onglet, les + de la FAQ. Restent la vidéo, les deux bandes autour de la partie noire (`PixelVif.tsx`, une vague dessinée en continu, sans motif à charger), le « Folva » du pied de page, le point des titres et la flèche du bouton. Les motifs `site/landing/pixels/*.svg` ne servent plus : retirés.
- **Zvi** (`ZviScene.tsx`) : à la fin de chaque saut il revenait une image à son ancienne place, car React posait la nouvelle trop tard. Corrigé. « Bonjour » attend qu'il soit arrivé, la scène est plus courte (260vh au lieu de 360), le titre se lit dès le début, et la démo s'arrête hors écran.
- **Funnel, PC à partir de 1024 px** : la question à gauche, le tableau en direct à droite (`vue()` dans `funnel.js`). Il suit le rôle, les objectifs, l'exam, le thème et le fond. `apercu(réponses)` dans `dashboard.html` donne la disposition sans rien enregistrer. En dessous de 1024 px, l'écran du téléphone ne change pas.
- **Tests** : `landing-pixels` (bandes et sauts de Zvi), `landing-video`, `funnel` (1024, 1280, 1440 px et téléphone) et `entrance` passent. `login`, `parcours` et `chill` échouent à la même ligne sans ces changements. Pas testé : Safari, vrai téléphone.

## 85. Cours et Flashcards : intérieurs refaits (23 déc. 2026, Claude ; poussé le jour même à la demande de Damien)
- **Demande de Damien** : retirer la constellation des cours, refaire seulement l'intérieur du widget, et faire de vraies flashcards avec surlignage. Canvas corrigé puis codé (« corrige sa alors et apres tu code »). Canvas (privé) : https://claude.ai/artifact/2JiujfDNNM2m3Md2Nbib4i.
- **Retiré** : les vues Constellations et Arbre, le widget « Mon espace Study » (`etude.js`, `etude.css`, `arbre.js`, `constellations.js`) et leurs quatre suites (`arbre`, `constellations`, `etude-scene`, `cahier-origins`). Un tableau qui avait `etude` reçoit `cahier` à la même place (`sansEtude` dans `dashboard.html`). Les cours, notes, surlignages et cartes existants ne bougent pas. Aucune migration.
- **Cours** (identifiant technique toujours `cahier`) : `study/etagere.js` (étagère de cahiers, recherche d'un chapitre, « Ta lecture s'est arrêtée ici »), `study/carnet.js` (la page, quatre feutres et une gomme, « Cacher le surligné », menu « ··· » avec recherche, signets, police et papier). L'opacité, le flou et la couleur d'accent de l'ancien carnet n'existent plus.
- **Flashcards : 100 % IA (Damien, 23 déc.)** : plus de création à la main, d'import CSV ni de « En faire une carte ». `study/cartes.js` : on choisit un cours (tout, ou un chapitre), le coût en crédits est affiché, l'IA crée 10 cartes au plus (fonction `ia`, type `cartes`, déjà en place) et la séance démarre. Une carte sans source dans le cours est jetée. Si l'enregistrement échoue après paiement, la reprise est gratuite. On peut encore corriger ou supprimer une carte. « Réviser N cartes » dans un cours ouvre la même séance (paramètre `quitter`).
- **Conséquence à trancher** : l'IA est derrière le cadenas Pro, donc un compte Gratuit ne peut plus créer de cartes, alors que la page des prix lui promet « Flashcards ».
- **Menu de sélection (Damien, 23 déc.)** : aucun feutre en main à l'ouverture. Sélectionner un passage propose quatre couleurs, Gras, Souligner, Note, Copier, Expliquer. **Gras demande la migration `20261223180000_annotations_gras.sql`, pas encore appliquée** ; sans elle, le bouton est caché et le reste marche.
- **Onglets** : en haut « Texte » et « Notes », à gauche tous les cours avec les chapitres du cours ouvert. Au téléphone, la gauche ne montre que les chapitres.
- **Commun** : `study/papeterie.js` et `papeterie.css` (feutres, traits, dessins des couvertures, couleurs des quatre thèmes).
- **Piège** : un surlignage de carte change son contenu, et la base remet alors son rythme de révision à zéro. `cartesSurligner` le réécrit juste après, en deux requêtes : si la seconde échoue, la carte redevient nouvelle.
- **Import de tous les fichiers (demande de Damien, 23 déc. ; poussé le jour même)** : `study/fichiers.js` lit Word, Excel, PowerPoint et CSV dans le navigateur (aucun coût, aucun envoi), et transforme des photos en PDF. Aucune migration : le stockage reçoit toujours un PDF ou du texte, donc le fichier Word ou Excel d'origine n'est pas gardé, seulement son texte et ses images.
  - Tableaux : une ligne = des cellules séparées par une tabulation, affichées en vrai tableau, surlignable. Dans un PDF, ils sont retrouvés par la position des mots.
  - Formules d'un PDF : découpées dans la page et affichées en image ; le texte garde une écriture sur une ligne (« x = (−b ± √b² − 4ac)/(2a) ») pour la recherche et l'IA.
  - Les cours déjà importés gardent leur ancien texte : il faut les réimporter pour leurs tableaux.
  - Limites : une photo ou un scan reste une image (pas de texte, pas de cartes) ; anciens .doc, .xls et .ppt refusés avec un message ; Google Drive ne propose encore que les PDF.
  - Test : `tests/fichiers.check.cjs`.
- **Reste** : les textes de Zvi côté serveur (`supabase/functions/ia`) disent encore « Cahier », il faut un déploiement. Safari et un vrai téléphone ne sont pas vérifiés.

## 86. Intégrations réservées à Worker (23 déc. 2026, Claude ; poussé à la demande de Damien)
- **Décision de Damien (23 déc.)** : les intégrations sont réservées au plan Worker. Relier Notion (Tâches, Notes, centre), connecter Outlook, importer un agenda .ics et importer depuis Drive ouvrent la fenêtre des plans en Gratuit et en Pro (`verrouWorker` dans `site/dashboard.html`, exposé en `window.renzviVerrouWorker`). Le mot « Worker » est écrit sur les boutons concernés (`html[data-integrations=non]`). Essai : `?labo=1&plan=pro` ou `plan=worker`.
- **Exception** : le lien Spotify ou YouTube du widget Playlist reste ouvert à tous, ce n'est pas une connexion.
- **Limite connue** : le verrou est dans le navigateur. Un compte déjà relié continue après être repassé en Gratuit ou en Pro, rien n'est effacé. À couper côté serveur (fonctions `notion`, `outlook`, `agenda`) avant d'ouvrir le paiement.
- **Outlook** : fonction `outlook` déployée et migration appliquée, mais les secrets manquent sur Supabase (réponse 503, vérifié le 23 déc.) : la connexion ne marche pour personne. Reste à faire par Damien : § 76. La carte Outlook interroge le serveur : « Par lien .ics » tant qu'il est en erreur, puis « Connecter » ou « Relié » sans rien changer au code.
- **Spotify, vraie connexion : non.** Mode développement limité à 5 utilisateurs, mode étendu réservé aux apps déjà établies, et usage commercial interdit pour une app qui lit la musique. On garde le lien de playlist.
- Site : FAQ et comparatif alignés (`Fin.tsx`, `Comparaison.tsx`). Test : `NODE_PATH=~/pw/node_modules node tests/integrations-worker.check.cjs`. Échecs déjà présents avant : `personnalisation` (320 px), `cahier` (bouton Drive).

## 87. Landing : quatre panneaux en couleur avec pixels (24 déc. 2026, Claude ; choix « couleur » de Damien, mis en ligne le jour même à sa demande)

- La section « Organise, révise, et concentre-toi. » n'attend plus d'images `tour-*.webp` : `components/landing/Tour.tsx`, `tour-pixels.ts`, `tour.css`, photos des vrais widgets dans `site/landing/tour/`. `TourActif.tsx` et `Visuel.tsx` supprimés.
- PC : liste à gauche, un seul panneau dont le fond change pixel par pixel ; avance seul toutes les 6 s, s'arrête au premier clic. Téléphone : quatre panneaux empilés.
- Widgets = Objectif de l'année ; Study = 7 widgets, thèmes mélangés ; Focus = vrai vol et temps de focus ; Personnalisation = le même tableau en Glass, Minimal, Glow, Pixel.
- Les widgets sont photographiés en français, aussi sur la page anglaise. Test : `tests/landing-tour.check.cjs`.

## 88. Page étudiante pour Google, et SEO de l'accueil (24 déc. 2026, Claude ; mis en ligne à la demande de Damien)

- Deux adresses : `/fr/tableau-de-bord-etudiant` et `/en/student-dashboard` (`components/landing/Etudiant.tsx`, `EtudiantTableau.tsx`, `etudiant.css`). Style Pixel en premier ; `<ZviScene etudes />` = même scène que l'accueil, textes études.
- « Prendre ce tableau » garde le style dans `localStorage` (`renzvi:tableau`). Au premier lancement, `lancerFunnel` saute les questions et pose `DISPOS.etudiant`.
- Photos fr et en : `maquette/page-etudiant/photos.cjs`, traduction simulée par `mots.json`. Le tableau lui-même reste en français (traduit par Chrome sur ordinateur seulement).
- Accueil : `favicon.ico`, nom du site pour Google, titres et descriptions « tableau de bord personnel », sitemap, lien vers la page étudiante en pied de page.
- Section « Folva ou un modèle Notion ? » retirée à la demande de Damien : il en reste une question dans la FAQ. Pas d'intégrations sur cette page tant qu'elles sont réservées à Worker.
- Test : `tests/funnel.check.cjs`. `tests/language.check.cjs` échouait déjà avant ce travail.

## 89. Landing : intégrations en éventail (24 déc. 2026, Claude ; choix de Damien, mis en ligne le jour même à sa demande)
- Remplace la grille de logos qui défilait. `components/landing/Eventail.tsx` et `eventail.css`, d'après « Integrations Fan Cards » (21st.dev). Les deux autres pistes sont dans `maquette/integrations/`.
- Cinq cartes, celles qui marchent : Drive, Google Agenda, Notion, Spotify, Emploi du temps. Outlook passe en « Bientôt » : le serveur répond encore 503 (clés absentes de Supabase). Quand elles y sont : retirer `bientot` dans `integrations.tsx` et écrire sa carte dans `TXT.cartes`.
- Sous le panneau : la playlist Spotify marche avec tous les plans, le reste fait partie de Worker (section 86).
- Tests : `tests/landing-eventail.check.cjs`. `tests/hero.check.cjs` échoue en format tablette sur la position du titre de la deuxième partie, sans rapport avec l'éventail.

## 90. Vidéo de l'accueil sans zoom (24 déc. 2026, Claude ; mise en ligne à la demande de Damien)
- Vidéo : le zoom sur le rappel de Zvi est retiré, le cadre ne bouge plus. Même déroulé, 35,7 s. `film.cjs accueil`, puis compression : 1920 px crf 26, 960 px crf 27, image fixe à 5,4 s. Sur téléphone, le texte de la bulle est trop petit pour être lu.

## 91. Vague de pixels : connexion et ouverture du tableau (24 déc. 2026, Claude ; mise en ligne à la demande de Damien)
- Connexion : trois versions animées dans `maquette/connexion-motion/` (`source.html`, `construire.mjs` fabrique `connexion.html`) : décollage vu du hublot avec les images du Vol de focus, collage façon Base44, mur de widgets. **Refusées par Damien (« vraiment nul »).** Il veut plus simple : pixels de plusieurs couleurs et le nom Folva. Quatre nouveaux modèles dans `maquette/connexion-pixels/` (nom en pixels, vague de couleurs, fonds peints, quatre styles) : il a choisi la vague (B), puis les six palettes à la suite avec transitions.
- Fait dans `site/login.html` et `site/dash/vague.js` : Lagune, Crépuscule, Braise, Menthe, Électrique, Encre, 6 s chacune dont 2,4 s de passage case par case depuis le centre ; image fixe si l'appareil réduit les animations. Remplace les cartes Glow. Test : `tests/auth-vague.check.cjs`. `login.check` passe la connexion puis échoue sur le nombre de widgets Study (9 au lieu de 8), comme avant. Vidéo Higgsfield remise à plus tard.
- **Ouverture du tableau (24 déc., demande de Damien)** : la même vague remplace l'entrée « version A » du 21 déc. Palette au hasard, jamais deux fois de suite la même (`flowzvi:vague`), 1,3 s minimum, puis le tableau s'ouvre du milieu en pixels. Elle est dessinée dans un fil séparé (OffscreenCanvas) : elle reste fluide pendant que le tableau charge. Sans ce fil, la page la dessine.
- Fluidité : un pixel de canvas par case, 60 images/s, chaque case glisse vers sa couleur. Tests : `tests/entrance.check.cjs`, `tests/auth-vague.check.cjs`. `pages-slide.check` échouait déjà sur la version en ligne.

## Acheter depuis /tarifs (24 déc. 2026, Claude ; en ligne, vente fermée)
- Parcours voulu par Damien : « Prendre Worker » sur /tarifs → connexion si besoin (`login.html?offre=…&rythme=…&langue=…`, choix gardé dans `renzvi:achat`) → retour sur /tarifs → paiement Whop seulement si on reclique. Code : `prototype/components/landing/achat.ts`.
- Funnel : l'offre déjà payée s'affiche (« Tu as Worker. ») au lieu des trois cartes. Au retour de Whop, « Ton paiement arrive. » jusqu'à la confirmation, sans jamais reproposer d'acheter.
- **Ouvrir la vente = deux interrupteurs ensemble** : `WHOP_ON` dans `site/dashboard.html` et `VENTE.ouverte` dans `prototype/components/landing/Offres.tsx` (`tests/tarifs.check.cjs` refuse qu'ils diffèrent). Avant : mentions légales, TVA et versements Whop, un vrai achat test remboursé.
- Tests : `tests/achat.check.cjs`, `tests/funnel.check.cjs`, `tests/tarifs.check.cjs`. Pas testés : retour après Google, vrai paiement.

## Page étudiante, haut de page (24 déc. 2026, Claude ; en local, pas commité)
- Page étudiante : arrive en Glass au lieu de Pixel (« trop de pixels, et ça ne bouge pas ») ; le style change seul toutes les 3,2 s jusqu'au premier choix. Test : `tests/etudiant.check.cjs`.

## Mail avec Outlook, et une seule entrée pour importer un agenda (24 déc. 2026, Claude ; en ligne)
- **Mail s'ouvre avec Outlook seulement** (planche « Mail ↔ Outlook » validée par Damien). Sans compte relié, le bouton Mail ouvre la fenêtre commune des intégrations (`folvaInteg.relierMail`), avec une case « Relier aussi mon agenda », décochée. Gmail ne reste que pour les comptes déjà reliés. `?mailoutlook=0` rend l'ancien parcours Gmail, pour ses tests.
- Personnaliser → Intégrations : une carte Outlook, avec deux cases (Mail, Agenda). Décocher coupe un seul usage : nouvelle action `retirer` de la fonction `outlook`. **Fonction redéployée le 24 déc. (version 3)**, sinon décocher, « Retirer » et « Déconnecter de Mail » échouent.
- École qui bloque (erreurs Microsoft AADSTS65001 et 9009x) : fenêtre dédiée, avec un Outlook personnel ou un agenda par lien. Accès expiré : « Reconnecte Outlook ».
- Agenda : bouton « Connecter Outlook » retiré. « Importer un agenda » propose Outlook (connexion), Google Agenda (lien .ics) et « Autre lien ».
- Notes : la barre blanche à gauche du texte était le contour de sélection des styles récents, coupé par le cadre (`themes.css`).
- Pas fait : vraie connexion Microsoft jamais essayée ; Zvi ne lit pas encore les mails Outlook ; Google Agenda en vraie connexion (vérification Google à demander).
- Tests : `outlook.check.ts`, `agenda-outlook`, `courrier-outlook`, `integrations-worker`, `courrier`.
- **Carte Agenda fermée** (planches « Agenda · carte fermée » puis « Agenda · ta journée dessinée » validées par Damien le 24 déc., en ligne). Grande : le grand agenda en réduit, du lundi au dimanche, avec un petit dessin par rendez-vous. Moyenne, petite et téléphone : la journée dessinée (`site/dash/agenda-ciel.js`) : le soleil, puis la lune à 20 h, avance sur un arc de 7 h à 23 h, chaque rendez-vous à son heure avec son dessin. Quinze dessins, aussi en pixels, choisis par les mots du titre (liste `MOTS`, français et anglais, sans IA) ; rien de reconnu : le repère neutre. Les couleurs viennent du thème (`--ta-*` dans `themes.css`), aucun ciel imposé. Quatre rendez-vous au plus sur l'arc (cinq en haute), puis « +N ». Un dimanche où plus rien n'est prévu, la semaine passe à la suivante. Ajoutée en grande taille (`tailleAjout: 'l'` dans `dashboard.html`, `GRAND_DESSIN` dans `pages.js`) ; les cartes déjà posées gardent la leur. Données : `semaine.jours` et `semaine.ciel` (`agenda.js`), redessinées chaque minute. Test : `tests/agenda-semaine.check.cjs`.

## 92. Landing : section Widgets / Study / Focus / Personnalisation bloquée au scroll, bugs (24 déc. 2026, Claude ; mise en ligne à la demande de Damien)
- PC : la section reste à l'écran (sticky dans `.fz-tour-piste`) et le scroll passe d'un panneau au suivant, dans les deux sens, 60 % de hauteur d'écran par panneau. Un clic saute au bon endroit. Elle n'avance plus seule ; seul le style de Personnalisation change seul. Téléphone inchangé : quatre panneaux l'un sous l'autre.
- Capture de Damien : fond peint sur un quart du panneau, widgets vides. **Jamais reproduit** (ni Chrome, ni navigateur intégré, ni moteur Safari 16.6) ; navigateur de la capture inconnu. Corrigé sur hypothèse : à confirmer par lui. Défaut voisin reproduit : fond noir quand les photos arrivent tard. `tour-pixels.ts` n'utilise plus `createPattern` ; un fond attend sa photo ; toutes les images de la section se chargent d'avance.
- Connexion, moteur Safari 16.6 : le petit logo se plaçait sur la vague (`container-type`), et « Langue » avait un triangle en trop. Corrigés.
- `tests/safari.swift` : moteur WebKit de macOS 13, donc Safari 16.6, pas le Safari 18.6 installé (bloqué par le bac à sable).
- **Tableau cassé sous le moteur Safari 16.6, déjà avant ces changements** : `dashboard.html` s'arrête sur « Can't find variable: planRequest » et reste sur la vague. Changer cette seule ligne ne suffit pas (`entree`, `courrierButton` suivent). Safari 17 et 18 : pas vérifiés. Les vitesses mesurées sur le serveur de développement ne valent rien : mesurer sur la version de production.

## 93. Connexion en blanc, et nouvelle partie Zvi (24 déc. 2026, Claude ; mise en ligne à la demande de Damien)
- Connexion (`site/login.html`) : toujours blanche, même si l'appareil est en sombre. La vague garde ses six palettes.
- **Partie Zvi de la landing refaite, sur fond blanc** (sa vision : une vague de pixels). Maquette `maquette/zvi-vague/` validée avec enthousiasme, puis codée avec la suite qu'il a demandée. Remplace les sections 61 et 79 et les deux bandes noires (`PixelVif.tsx` supprimé). `ZviScene.tsx`, `zvi-mer.ts` (la mer), `zvi-scene.css`.
  1. Le défilement commande, dans les deux sens : Zvi surfe, la vague recouvre tout, puis une seule phrase fait sortir six vrais widgets. Les six actions existent dans `outils-zvi.ts` (dix au plus par demande).
  2. « Et ce n'est pas tout » : six autres phrases, chacune dans sa petite mer avec un personnage.
  3. « Choisis ton Zvi » : les quatre sur la même mer ; en choisir un change sa couleur.
- Page étudiante : même scène, textes d'études. Mouvement réduit : tout est affiché d'un coup, sans défilement bloqué.
- Tests : `tests/landing-zvi.check.cjs` (remplace `landing-pixels.check`). `hero.check` échoue toujours en tablette, sur la place du titre de la deuxième partie, comme avant.

## Fluidité du tableau (24 déc. 2026, Claude ; en ligne)
- Mesuré sur le Mac de Damien (MacBook Pro 2017, Iris 650, Retina). Causes : flou des cartes recalculé à chaque image, tremblement sans fin en mode Disposer, 144 points animés, copie d'écran floutée au changement de mode. Pas les anciens modèles.
- Pendant un geste (`pages-editing`, `en-mouvement` sur `body`) : pas de flou, verre plus plein (`themes.css`). Le frémissement dure une seconde. `zoom(null)` ne fait plus rien si rien n'est agrandi.
- Glass : déplacer 34 → 60 images/s, sélection 45 → 58. Changement de mode : environ 20 % de blocage en moins, reste ~170 ms au clic.
- Garde-fou dans `tests/pages.check.cjs`. Échouaient déjà avant : `pages-touch`, `pages-slide`, `vues`. `pixel-mode` dépasse sa limite de 2,5 s quand le Mac est chargé, avant comme après.

## Limites par offre et crédits IA (24 déc. 2026)
Demande de Damien : annuel toujours affiché en premier (-20 % gardé), crédits IA pour Zvi, limites par offre dans la base.

| | Gratuit | Pro | Worker |
|---|---|---|---|
| Cours importés | 1 | 5 | illimités |
| Pages par PDF | 10 | 60 | 300 |
| Pages de widgets par mode | 1 | 4 | 12 |
| Widgets | 9, et le Guide | 37 | 37 |
| Modes | 1, sans changement | 6 | 6 |
| Objectifs de l'année | 0 | 3 | 3 |
| IA sur les cours | une création de 3 cartes au plus | 200 crédits / mois | 800 crédits / mois |
| Zvi | non | 10 messages, une fois | 1 crédit par message |
| Intégrations | non | non | oui |

- **Migration `20261224150000_limites_offres.sql` : testée le 24 déc. sur une base jetable (PGlite, hors du projet) avec toutes les migrations, puis appliquée sur la vraie base le 24 déc. avec l'accord de Damien.** `limites.check.sql`, `rls.check.sql`, `zvi-outils`, `verrou-compte` et `ia.test.ts` passent.
- Recharge : à la première utilisation après un mois, sans cumul, aussi pour l'annuel. Résilier puis revenir dans le mois ne redonne rien. `ia_solde()` donne au tableau le solde et les essais restants.
- La base vérifie l'IA, Zvi, les cours, les PDF, les polices et le fond vidéo. Les pages, les objectifs et les cadenas de widgets restent vérifiés dans le navigateur.
- **Fonction `ia` complète mise en ligne le 24 déc. (version 26), avec l'accord de Damien** : lecture Gmail, agenda, actions Mail et essai Pro de Zvi. Pas encore essayée avec un vrai compte Gmail. Site poussé juste après.
- Paywall du tableau : annuel par défaut à chaque ouverture, mensuel au choix.
- **Whop annuel (24 déc.) : fonction `whop` en ligne (version 5) et site poussé. Aucun vrai paiement essayé.** La fonction `whop` accepte `rythme: 'an'`. Offres cachées créées dans Whop le 24 déc. : Pro annuel `plan_1itmRAcxFkZEc` (76,70 €) et Worker annuel `plan_AikZrhYCiJVwt` (143,90 €), 365 jours, sans essai ni frais initiaux ; réglage du compte « Taxes incluses ». `WHOP_PRO_ANNUAL_VARIANT_ID` et `WHOP_WORKER_ANNUAL_VARIANT_ID` sont remplis dans Supabase (24 déc.). `WHOP_DASHBOARD_URL` corrigé le 24 déc. en `https://folva.app/espace` (il valait l'ancienne adresse `renzvi.vercel.app`, ce qui bloquait tout paiement depuis folva.app). `WHOP_ON` reste à `false` tant que `site/legal.html` a des champs « À remplir ». Guide : `supabase/whop.md`.
- **Offres à la fin du funnel (24 déc.) :** après « Voilà ton tableau », `site/dash/offres.js` (style dans `funnel.css`) ; pas montré à un compte déjà abonné ni avec « Passer ». Vente fermée (`WHOP_ON`) : « Bientôt disponible », seul Gratuit se choisit ; vente ouverte : le tableau est enregistré, puis Whop. Pro n'y parle que d'IA (Zvi : 10 messages d'essai seulement). La mer vient de `site/dash/mer.js`, à reconstruire après un changement de `zvi-mer.ts` : `cd prototype && npm run build:mer`. Test : `tests/funnel.check.cjs` (`PARTIE=parcours` ou `offres`).
- **Page `/tarifs` (24 déc.) :** cartes de la maquette du funnel (`maquette-offres.html`), dans `prototype/components/landing/Offres.tsx` : vague de pixels en couleur (moteur `zvi-mer.ts`), Zvi qui surfe sur Worker, carte qui se lève sous la souris. « Annuel −20 % » par défaut ; les prix de la comparaison suivent le bouton. Changer `PLANS` dans `dashboard.html` oblige à changer `Offres.tsx` et `Comparaison.tsx` : `tests/tarifs.check.cjs` vérifie les cartes. `components/ui/pricing.tsx` et `pricing-demo.tsx` ne servent plus. Le paywall du tableau garde ses cartes à lui.
- **Gratuit réduit (24 déc., demande de Damien ; en ligne) :** widgets gratuits dans `GRATUITS` (`site/dashboard.html`) : Bonjour, Heure, Tâches, Notes, Minuteur, Compte à rebours, Vol focus, Cours, Flashcards, plus le Guide. Révisions du jour passe en Pro. Un seul mode (`modeUnique`, `data-modes="un"`) : ni bouton ni appui long. Un widget payant déjà posé garde sa place et ses données derrière un cadenas (`renduVerrou`) ; ceux des autres modes reviennent avec Pro. Test : `tests/offre-gratuite.check.cjs`. Dans `tests/demo.cjs`, les comptes d'exemple sont Pro par défaut ; Gratuit = `abonnement = null`.
- **Migration `20261224190000_trois_cartes_gratuit.sql` et `supabase/functions/ia/logique.ts` : en ligne depuis le 24 déc. (fonction `ia` version 29), avec l'accord de Damien.** Pas encore vu avec un vrai compte Gratuit.
- Le deuxième cerveau de Worker (canvas `maquette/deuxieme-cerveau/`) n'existe pas encore : ne pas l'annoncer sur le site.
- Tests déjà en échec avant ce travail : `cartes` (`cartesHoles`), `menu-lateral` (« Intégrations » en plus), `zvi-dashboard` (taille minimale), `cahier` (import Google Drive).

## Mesure d'audience (24 déc. 2026, Claude ; mis en ligne)
- `site/mesure.js` : Vercel Web Analytics, sans cookie, chargé par `layout.tsx`, `login.html`, `legal.html` et `dashboard.html`. Actif seulement sur `folva.app`. Paramètres `?` et `#` retirés des adresses. Refus par le bouton de `legal.html#audience` (`flowzvi:mesure` dans le navigateur).
- Analytics activé dans Vercel par Damien le 24 déc. Aucun inscrit à prévenir ce jour-là.
- Test : `NODE_PATH=~/pw/node_modules node --test tests/mesure.check.cjs`. `cookies` et `login` échouaient déjà avant ce travail.

### Parcours des visiteurs (30 déc. 2026, Claude ; en ligne)
- Damien veut savoir où les gens s'arrêtent. Choix : comptage maison dans Supabase, sans outil payant.
- Une page signale une étape par `(window.folvaEtapes ??= []).push('etape')` ; `site/mesure.js` l'envoie, seulement sur `folva.app`, une fois par visite (numéro au hasard dans l'onglet, `flowzvi:visite`), et respecte le refus. Jamais de réponse, de compte ni d'email.
- Étapes permises : liste dans la migration `20261230120000_parcours.sql` ; mêmes noms dans `GROUPES` de `site/suivi.html`. En ajouter une = changer les deux.
- **Page privée « Lock In », `site/lockin.html` (`/lockin`)** : idée de Damien, le suivi et l'argent en widgets (encaissé, à régler, solde, versements, paiements ratés, abonnés, renouvellements, parcours, comptes, coût de l'IA). Lisible seulement par les comptes de `renzvi_internal.lockin_lecteurs`, vide au départ, à remplir à la main.
- **Mot de passe en plus du compte (30 déc., en ligne)** : secret Supabase `LOCKIN_MOT_DE_PASSE`, choisi et posé par Damien, vérifié par la fonction `lockin`. Migration `20261230200000_lockin_mot_de_passe.sql` : 5 erreurs = 15 minutes de blocage, et `lockin_lire` n'est plus appelable que par la fonction. Gardé en mémoire par la page : recharger le redemande. Sans le secret, la page reste fermée ; il n'était pas encore posé au moment du push.
- « Où ils s'arrêtent » s'ouvre en grand au clic (demande de Damien) : feuille blanche, chaque groupe est un courant de pixels dont l'épaisseur suit les visites, ceux qui partent tombent (rouge = pire perte). À la verticale sur téléphone.
- Ses chiffres : fonction `supabase/functions/lockin`, qui vérifie le droit dans la base (`lockin_lire`), puis lit Whop. Elle ne rend ni nom ni email de client. Clé Whop à part, **en lecture seule** : `WHOP_LECTURE_KEY` dans les secrets Supabase, droits `payment:basic:read`, `payout:withdrawal:read`, `member:basic:read`, `company:balance:read`, `payout:account:read`. Un droit qui manque : la carte concernée le dit.
- Mis en ligne le 30 déc. avec l'accord de Damien : migration, son compte seul dans `lockin_lecteurs`, fonction `lockin`, puis site. **Secret `WHOP_LECTURE_KEY` absent de Supabase au moment du push** : les widgets d'argent disent que Whop n'est pas branché tant qu'il ne l'a pas ajouté.
- Tests : `NODE_PATH=~/pw/node_modules node --test tests/parcours-visiteurs.check.cjs`, `bun test ./tests/lockin.test.ts` ; la base : `tests/parcours.check.sql`, lancé par `rls.check.sh`, passé le 30 déc. avec PGlite (hors du projet), avec `rls`, `limites`, `zvi-outils` et `verrou-compte`. Whop réel jamais appelé.

## Connexion en anglais (24 déc. 2026, Claude)
- `site/login.html` : vrai anglais, sans le traducteur du navigateur. Langue : `?langue=` venu de `/tarifs`, puis choix enregistré, puis navigateur ; ni français ni anglais = anglais, comme la landing. Tout nouveau texte s'ajoute à la liste `ANGLAIS` de la page.
- `site/dash/language.js` : le choix de langue a ses textes anglais quand la page est en anglais. Bandeau cookies : « Always on ».
- Restent en français : tableau, page légale, et l'email du code (modèle réglé dans Supabase, à vérifier).
- Test : `NODE_PATH=~/pw/node_modules node --test tests/login-anglais.check.cjs`.

## Funnel en anglais (24 déc. 2026, Claude)
- `site/dash/funnel-langue.js` : le funnel et ses offres en vrai anglais, avec « English / Français » en bas à gauche (demande de Damien). Départ : choix enregistré (`renzvi:language`), puis langue du navigateur, sinon anglais. `funnel.js` et `offres.js` restent écrits en français : tout nouveau texte s'ajoute à la liste `EN`.
- Le tableau qui s'ouvre après reste en français (traduit seulement par le navigateur quand il sait le faire).
- Tests : `NODE_PATH=~/pw/node_modules node --test tests/funnel-anglais.check.cjs` ; `funnel.check.cjs` force maintenant `fr-FR`.

## Accent blanc, réinitialisation et tailles des widgets (24 déc. 2026, Claude ; mis en ligne à la demande de Damien)
- Accent de départ : blanc (`DEFAULT_ACCENT` dans `site/dashboard.html`). Un ancien « vert » enregistré sans `accentV: 2` était la valeur de départ : il passe au blanc. L'accent se choisit dans Glass, Minimal Dark et Pixel (en Pixel, « Blanc » devient « Ambre ») ; Glow garde une couleur par carte.
- Les cartes dessinées prennent leur couleur dans `--ev` et `--sur-ev`, posées par `applyAccent()`. Ne plus écrire de couleur d'accent en dur dans `themes.js` ou `themes.css`.
- « Réinitialiser le tableau » relance le funnel. Cours, notes, tâches et cartes sont gardés ; rien n'est enregistré avant la fin, recharger au milieu rend l'ancien tableau.
- Tailles : sous 165 px, `cadrer()` réduit toute la carte ; les cartes trop étroites pour leur dessin large prennent un dessin compact (`COMPACT` dans `themes.js`).
- Tests : `tests/tailles-widgets.check.cjs` (14 tailles, 4 styles, cartes remplies et vides) et `tests/accent-reinit.check.cjs`. `personnalisation`, `interactions` et `menu-lateral` échouent aux mêmes lignes avant et après ce travail.

## Vente ouverte (24 déc. 2026, Claude)
- Ouverte à la demande de Damien pendant qu'il crée sa micro-entreprise, prévenu des risques. **Urgent : remplir `site/legal.html` (« À remplir ») dès qu'il a ses informations.**
- **Pour fermer ou rouvrir : `WHOP_ON` dans `site/dashboard.html` et `VENTE.ouverte` dans `prototype/components/landing/achat.ts`, ensemble.** Cartes, FAQ et comparaison suivent. Reste à faire : un vrai achat test remboursé, avant d'annoncer.
- Bouton d'achat de `/tarifs` : un formulaire, qui marche même avant la fin du chargement ; session lue dans le stockage (`connecte()`).
- Prix des quatre offres Whop relus le 24 déc. : corrects, taxes incluses. Aucun vrai paiement essayé ; infos fiscales, identité et RIB Whop pas vérifiés.
- `tests/demo.cjs` : vente ouverte seulement avec `?whop-test`. `achat.check.cjs` : vente ouverte obligatoire, à lancer sur une vraie construction (`LANDING=…`).

## Page de paiement Folva (25 déc. 2026, Claude)

- `/fr/paiement` et `/en/paiement` (`?offre=pro|worker&rythme=an|mois`, `promo=CODE` facultatif) : `prototype/app/[lang]/paiement/` et `components/landing/Paiement.tsx`. D'après le canvas de Damien. Sur téléphone, la vague (et Zvi pour Worker) est juste sous le prix, visible dès l'arrivée.
- Le formulaire est l'élément « checkout » de Whop : carte, Apple Pay / Google Pay et code promo (lien « Détails ») sont dedans. Folva ne voit jamais la carte. S'il ne se charge pas, un bouton mène à la même commande sur whop.com.
- La page crée elle-même la commande du compte connecté. Elle n'accepte jamais un identifiant de commande venu de l'adresse. `status=succeeded` choisit l'écran, mais seul `renzvi_plan` (rempli par le webhook) fait annoncer l'offre active.
- Les tarifs, le funnel et le paywall du tableau mènent tous à cette page.
- Apple Pay et Google Pay : le fichier de vérification est servi par une règle de `next.config.ts`. Une fois en ligne, Damien doit valider folva.app dans Whop (Websites > folva.app > Fix Apple Pay > Check now).
- Pas encore vérifié : un vrai paiement, et l'activation du compte avec un code promo à -100 %.
- Retouches du 25 déc. (Damien) : carte de gauche réduite (vague visible sans défiler dès 700 px de haut), champ « Code promo » à nous au-dessus du formulaire (le formulaire est refait avec le code ; Whop ne dit pas à la page si le code est valable), et un compte sans tableau part tout seul au funnel après l'achat. Un compte qui a déjà son tableau le garde.
- Vitesse : script Whop chargé en même temps que la commande, jeton lu sans attendre supabase-js. Environ 2 s gagnées ; le reste (3 à 4 s) se passe chez Whop.
- Test : `tests/paiement.check.cjs` (Supabase et Whop simulés).

## Tableau en vrai anglais (25 déc. 2026, Claude ; en ligne le 26 déc.)
- Le code reste écrit en français. `site/dash/anglais.js` remplace chaque texte par son anglais juste avant qu'il s'affiche ; les textes sont dans `site/dash/anglais-textes.js`, chargé seulement en anglais. Un nouveau texte de widget = une ligne à ajouter dans ce fichier (`exacts`, ou `modeles` avec `{0}` pour les parties qui changent, `noms` pour les mots comptés, `contextes` quand un mot change de sens selon la carte).
- **Anglais par défaut partout, français en deuxième choix (Damien, 26 déc. 2026).** Remplace la règle « langue du navigateur » des sections précédentes. Landing, connexion et tableau : choix enregistré (`renzvi:language`), sinon anglais.
- Landing : « English / Français » en bas de page (`PiedDePage.tsx`). Une adresse `/fr` ou `/en` vaut choix : `site/dash/ouvrir-espace.js` le retient, et pose le cookie `folva-langue` lu par `prototype/proxy.ts` pour `/` et `/tarifs`. Test : `tests/langue-defaut.check.cjs`.
- Compte > Langue et le menu de la connexion rechargent la page entre français et anglais. Les autres langues partent de l'anglais, par le traducteur du navigateur.
- Dates, heures et montants : `folvaLocale` (`fr-FR`, ou anglais avec les heures sur 24 h). Ne plus écrire `'fr-FR'` en dur dans le tableau.
- Ce que la personne écrit n'est jamais traduit : tout ce qui vient de sa base ou y part est noté par `folvaPerso()`. Le code qui relit la page (`textContent`, `ariaLabel`) reçoit toujours le français d'origine ; `innerText`, non : ne pas s'en servir.
- Les 1 020 recettes viennent du Wikibooks français et restent en français (`lang="fr"`).
- `supabase/functions/ia/fournisseur.ts` : cartes, résumés et quiz dans la langue du cours, plus toujours en français. Fonction à redéployer après chaque changement.
- Tests : `tests/tableau-anglais.check.cjs` (`PARTIE=a|b|c|d|reglages|langue`), `LANGUE=en` pour `tests/tailles-widgets.check.cjs`. La démo est en français par défaut ; `?langue=auto` suit le navigateur.

## Finance par la voix (26 déc. 2026, Claude ; en ligne le 27 déc.)
- Damien a validé le canvas dans les quatre styles, puis demandé le code avec toutes les tailles soignées. Faits : l'écran de voix, le nouveau widget **Reste à vivre**, et **Dépenses** redessiné. Restent, sur son accord : Jour par jour, Cagnotte, Abonnements, On se doit.
- `site/quotidien/voix.js` : écran plein cadre (budget, écoute, carte, écrire). Reconnaissance vocale du navigateur, gratuite ; micro ouvert seulement après un appui, coupé quand la page se cache. Sans voix : clavier. « Encore une », « Annuler », « Corriger » (la correction est enregistrée avant que l'ancienne dépense soit supprimée).
- `Q.phrase()` dans `site/quotidien/core.js` lit la phrase (français et anglais, plusieurs dépenses d'un coup), sans IA. `Q.reste()` calcule le reste et le montant par jour. Nouvelle catégorie : Cafés.
- Budget du mois : `budget` (en centimes) dans la ligne `depenses` de `widget_state`, à côté de `budgets`. Aucune migration. Seules les dépenses en euros comptent.
- 38 widgets partout (site, tarifs, funnel). Reste à vivre est réservé à Pro et Worker, comme Dépenses.
- `site/dash/anglais.js` : « 2 dépenses » donnait « 2expenses », corrigé ; à lettres égales, le modèle avec le plus de texte fixe passe devant.
- Tests : `tests/voix-depenses.check.cjs` (fausse voix), `tests/quotidien.test.cjs`, `tests/tailles-widgets.check.cjs`. Pas testé : un vrai micro.

## Funnel : « Tes widgets ? » (27 déc. 2026, Claude ; en ligne le 27 déc.)
- Idée de Damien : dans le funnel, la personne coche ses widgets gratuits (9 cases) et voit son tableau se remplir, en haut sur téléphone, à droite sur PC. « Passer, choisis pour moi » coche ceux conseillés à son profil. L'étape vient après le fond et remplace la question « Tu es en… / Tu crées quoi… » (`profil.detail` reste vide pour les nouveaux).
- L'aperçu montre **les vrais widgets** : `carteApercu()` dans `dashboard.html` monte le widget et son dessin sans rien enregistrer ; `vue()` dans `funnel.js` les pose en grand puis réduit le tout. La bannière Bonjour n'existe qu'une fois : elle est prêtée à l'aperçu, qui ne doit jamais quitter la page.
- Dispositions : `PLACES` (une par nombre de cartes, page 12 × 12 toujours pleine), `rangerPage()`, `CONSEIL` par profil, `DEPART` (trois tâches et une note de départ, jamais par-dessus du contenu existant). `DISPO_ETUDIANT` reste celle de la page étudiante.
- « Passer » en haut du funnel et « Passer, je découvre seul » ouvrent le tableau montré, au lieu de l'ancien tableau blanc sur deux pages. « Premiers pas » n'apparaît donc plus.
- Changer de langue au milieu du funnel recharge la page et reprend à la même question (`folva:funnel` dans sessionStorage), pour que les vraies cartes changent aussi de langue. Pas après une photo envoyée ni sur l'écran final.
- Téléphone (`phoneLayout` dans `site/vues/pages.js`) : les petites cartes dessinées vont deux par deux. **Ça change aussi l'affichage téléphone des comptes existants**, pas leurs places enregistrées.
- Tests qui passent : `funnel` (dont les 511 choix possibles), `funnel-anglais`, `tableau-anglais`, `pages`, `pages-mode`, `offre-gratuite`, `accent-reinit`, `entrance`, `widgets-visuels`. `chill`, `repas`, `parcours` et `login` (ligne 288) échouent au même endroit qu'avant.
- Point faible connu : en Minimal Dark, une carte seule en très grand paraît vide.

## SEO : une seule adresse par page (27 déc. 2026, Claude ; en ligne le 27 déc.)
- L'accueil anglais est `/` et l'accueil français `/fr`. `/en` montre la même page que `/`, avec `/` en canonical. Toutes les adresses viennent de `adresse()` dans `prototype/lib/langue.ts` ; `app/[lang]/racine` est supprimée.
- Les liens internes portent la langue (`/fr/tarifs`, `/en/tarifs`). Avant, les pages françaises envoyaient Google vers les tarifs anglais, car il n'a pas le cookie de langue.
- FAQ de la page étudiante anglaise : elle disait encore que le tableau est en français. Corrigé.
- `robots.txt` ne bloque plus le tableau ni la connexion : ils sont en `noindex`, et Google doit pouvoir le lire.
- Test : `tests/seo.check.cjs`. `tests/hero.check.cjs` échoue toujours en format tablette (voir section 89).

## Widgets : derniers restes de français en anglais (27 déc. 2026, Claude ; en ligne)
- Demande de Damien : tous les widgets en anglais d'abord, le français en traduction. Le code garde le français comme texte d'origine : l'inverser n'aurait rien changé à l'écran et risquait de casser des données enregistrées avec des mots français.
- Corrigé : noms de la carte de nuit du Vol de focus, vague de pixels, « Study et Chill modes » dans le catalogue, « J-12 » du compte à rebours (« 12 days »).
- Un texte dessiné sur un canvas n'est pas vu par `dash/anglais.js` : le passer par `folvaT()`. Test : `PARTIE=dessins` de `tests/tableau-anglais.check.cjs`.
- `tests/vol-cabine.check.cjs` échoue parfois quand l'ordinateur est chargé ; le relancer seul.

## Contrôle de l'IA et de la fluidité (27 déc. 2026, en local, pas en ligne)
- **Cartes vides** : si aucune carte ne vient du cours, le serveur rend les crédits et l'essai du Gratuit reste disponible (`aucune_carte`, `ia/logique.ts`).
- **Coupure réseau** : `iaDemander` (`site/study/ia.js`) renvoie le même travail, donc pas de deuxième débit.
- **Zvi en anglais** : flashcards, synthèses et phrases du serveur (`ia/lectures-zvi.ts`, `ia/tour-zvi.ts`). La langue suit la demande, sinon celle du tableau.
- **Mise en ligne : pousser `site/` ne suffit pas, la fonction Supabase « ia » est à déployer aussi.**
- **Fluidité** : `themes.js` mesure toutes les cartes ensemble puis les dessine. Téléphone simulé : 58 mises en page à l'ouverture, puis 22 ; changement de mode, travail en baisse de 17 %. Durée d'ouverture inchangée (environ 4 s sur ce téléphone simulé).
- **À trancher avant le trafic** : 50 comptes gratuits par jour au plus reçoivent l'essai IA (`ia_reglages.decouvertes_par_jour`), budget IA global de 5 € par jour (`budget_jour_centimes`), d'après les migrations.
- Tests : `ia.test.ts` (14, rejoué sur PGlite), `ia-coupure.test.cjs`. `zvi-outils` demande un Supabase local : pas lancé. `zvi-dashboard` et `pages-slide` échouaient déjà avant.

## Google Agenda : vraie connexion (27 déc. 2026, Claude ; en ligne)
- Demande de Damien : relier le compte Google au lieu de coller un lien .ics. Lecture seule (`calendar.readonly`), réservé à Worker comme les autres intégrations.
- Code : fonction Supabase `google-agenda` (table privée, migration `20261227140000`), `site/dash/google-agenda.js`, retour par `site/google-retour.html`. Le tronc commun avec Outlook est `folvaConnexion` (`dash/outlook.js`).
- Lit les agendas cochés chez Google, sans les rendez-vous annulés, refusés ou en double. Une panne de Google garde les rendez-vous déjà affichés.
- Le lien .ics reste sous « Autre lien » (école, Apple) ; un lien Google déjà collé continue de marcher.
- **Ordre de mise en ligne** : API Google Calendar activée, adresse `https://folva.app/google-retour.html` et périmètre ajoutés chez Google, migration, fonction déployée, puis `git push`. Clés : celles de Gmail (`GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_ENCRYPTION_KEY`) servent par défaut ; `GOOGLE_AGENDA_…` pour des clés à part.
- Vérification Google à demander (périmètre sensible, environ 10 jours). Avant : 100 comptes au plus et un écran d'avertissement ; en mode test, il faut se reconnecter tous les 7 jours.
- Pas fait : vrai compte Google jamais essayé ; textes de la landing (« en préparation ») à changer une fois en ligne.
- Tests : `google-agenda.check.ts` (serveur), `agenda-google.check.cjs` (navigateur, Google simulé).
- **Vérification Google préparée (30 déc. 2026, Claude ; en local, pas commité)** : permissions réduites à `calendar.calendarlist.readonly` + `calendar.events.readonly`, page `site/privacy.html` (version anglaise de la confidentialité : à changer en même temps que `legal.html`), textes de l'accueil et d'À venir. Dossier complet, ordre à suivre, justification et script vidéo : `briefs/google-agenda-verification.md`. Projet Google actuel `renzvi-513713` : mode test, nommé « Renzvi », partagé avec Gmail ; conseil : un projet « Folva » à part, avec les clés `GOOGLE_AGENDA_…`.

## Espace Cours refait — Claude, 27 décembre 2026 (en local, rien en ligne)

Damien a choisi la « version A complète » du canvas (`maquette/fiche-revision/complet.cjs`) et demandé de tout coder en local.

- **Rangement** : matière (cahier) > chapitres > pages. `study_courses.subject` = la matière, une ligne = un chapitre, `chapters` = ses pages. Aucune migration pour le rangement. L'étagère garde son dessin (Damien y tient) et montre un cahier par matière.
- **Fichiers** : `study/carnet.js` (onglets et page), `study/ajout.js` (ajouter une page ou un chapitre, photos, relecture), `study/fiche.js` (fiche, Me tester, cartes de la page), `study/etagere.js` (étagère et matière), `study/cahier.js` (lecture des fichiers, enregistrement).
- **IA** : deux types en plus, `fiche` et `photo`, dans `supabase/functions/ia`. Prix dans `supabase/migrations/20261227160000_fiche_et_photos.sql`.
- **Limite** : par chapitre, 1 / 5 / illimité. Pages par chapitre : 10 / 60 / 300. Pour l'ajout d'une page, la limite de l'offre est vérifiée dans le navigateur seulement ; la base bloque à 300.
- **Pour mettre en ligne, dans cet ordre** : appliquer la migration, déployer la fonction `ia`, puis pousser le site. Dans l'autre ordre, « Faire ma fiche » et « Lire mes photos » échouent.
- **Jamais essayé en vrai** : la vraie IA (qualité de lecture d'une écriture, coût réel), un vrai iPhone, le vrai Google Drive.
- **Tests** : `tests/cours-matiere.check.cjs` (variables `STYLE`, `TEL`, `SHOTS`), `tests/cours-flashcards.check.cjs`, `tests/fichiers.check.cjs`, `tests/ia.test.ts`.

**27 décembre 2026 au soir :** la migration `20261227160000_fiche_et_photos.sql` et la fonction `ia` sont en ligne (accord de Damien). Le site n'est pas publié. Reste à tester la fiche et la lecture des photos avec la vraie IA et à mesurer le coût réel.

## Marée de focus, à la place du Vol de focus — Claude, 28 décembre 2026 (en local, rien en ligne)

Damien a abandonné le vol (« on sent pas les coups ») et choisi « La marée » sur le canvas : la mer monte sur un écran blanc, puis les grands fonds, avec l'heure en gros pixels au milieu.

- **Fichiers** : `site/dash/maree.js` (la mer en plein écran et la petite mer des cartes), `site/dash/maree.css`. Lancement et minuterie : `startFlight` dans `site/dashboard.html`. Cartes des styles : `site/dash/themes.js`.
- **Noms internes gardés** : le widget s'appelle toujours `vol`, l'écran `#flight`, l'action de Zvi `vol_demarrer`. Les tableaux et le temps déjà enregistrés en dépendent.
- **Comportement** : un clic sur « Commencer » lance la session, sans étape. L'heure montre les minutes, puis les secondes de la dernière minute. Inchangé : arrêt en deux clics, temps partiel enregistré.
- **En petit et en grand** (idée de Damien, canvas validé le 28 déc.) : « Réduire » ou Échap remet la mer dans la carte du widget, la session continue et le tableau répond ; un clic l'agrandit. Après un rechargement, elle reprend en petit. Finie en petit, la carte dit « Marée haute ». Quitter l'onglet ou l'appli plus de 10 secondes arrête la session, dans les deux tailles ; retirer le widget aussi, en gardant le temps.
- **Une palette par style** (Glass, Minimal, Glow, Pixel) : `PALETTES` dans `site/dash/maree.js`, fonds de l'écran dans `maree.css`.
- **Retirés** (dans l'historique git) : billet, plan des sièges, cabine, hublot, carte de nuit, `site/assets/vol`, `outils/vol-modele.cjs`.
- **La petite mer des cartes** s'arrête hors de l'écran, derrière une fenêtre ouverte et pendant une session ; elle ralentit seule sur une machine lente.
- **Pages publiques et Zvi** (accord de Damien le 28 déc., en local) : textes fr et en de l'accueil et de la page étudiante, photos, vidéo du haut et consigne de Zvi parlent de la marée. À la mise en ligne : publier le site ET déployer la fonction `ia` (`supabase/functions/ia/fournisseur.ts`).
- **Refaire les photos** : `maquette/maree/photos.cjs` (accueil), `maquette/page-etudiant/photos.cjs` (page étudiante, `LANGUE=en`, `TEL=1`), `video/hero-lp-v4/film.cjs accueil` (vidéo ; la marée y est accélérée, dans le film seulement).
- **Tests** : `tests/maree.check.cjs` (`WEBKIT=1`, `SANS_CANVAS=1`), `tests/vol-retour.check.cjs`.

## 28 décembre 2026 (matin) — Funnel : vague de pixels et rangement des widgets au départ (local, rien en ligne)

- Damien garde le funnel actuel, mêmes questions. Les versions A à G du canvas ne sont pas retenues ; leur règle de rangement l'est.
- **Rangement** (`rangerPage`, `site/dashboard.html`) : chaque carte garde sa taille, le même écart partout, le bloc au milieu de la page. On n'étire plus une carte pour remplir l'écran. `tests/funnel.check.cjs` vérifie les 511 choix possibles.
- **Aperçu** (`vue()`, `site/dash/funnel.js`) : dessiné à la taille d'un vrai tableau sur ordinateur, puis cadré sur les cartes posées ; il montre donc le même tableau qu'à la sortie.
- **Vague** (`vague()`, `site/dash/funnel.js`, avec `mer.js`) : en bas, elle monte à chaque réponse et prend les couleurs du fond choisi. Basse à l'étape « Fond », immobile si la personne a demandé moins d'animations.
- Marée de focus, carte étroite en Glass : le bouton « Commencer » passe en bas, il cachait le titre.

## 28 décembre 2026 (midi) — Trois nouveaux styles de widgets : Nuit, Trait fin, Pleine masse

- Choix de Damien sur canvas : Nuit, Trait fin, Pleine masse, chacun en sombre et en clair selon le réglage de la personne. Identifiants : `nuit`, `trait`, `masse`.
- **Fichiers** : `site/dash/classic.js` (un seul moteur : chaque widget décrit son contenu dans `FICHES`, `poser` le place selon la taille) et `site/dash/classic.css` (couleurs en variables `--c-*`). `themes.js` appelle `folvaClassic` : ne jamais mettre l'un en ligne sans l'autre.
- Accent par défaut de ces styles : rouge, `#ff4b3a` en sombre et `#d7261e` en clair. Agenda et Objectif gardent leur dessin, dans ces couleurs.
- **Tests** : `tests/classic.check.cjs` (toutes les tailles, compte plein et vide, vue agrandie sur ordinateur et téléphone). Tout lancer d'un coup est long : `STYLE`, `THEME`, `ETAT`, `TAILLE`, `AGRANDI` le découpent.
- `tests/personnalisation.check.cjs` échouait déjà sans ces styles (320 px, petite taille).
- **Noms affichés, corrigé par Damien le 28 déc. au soir** : « Classic » est le style en verre (identifiant `glass`, ex-« Glass ») ; le style blanc et noir à touche rouge (identifiant `nuit`) s'appelle « Nuit » (« Night » en anglais), nom choisi par Damien. Identifiants inchangés : ils sont enregistrés dans les comptes. Pendant environ deux heures ce soir-là, `glass` s'ouvrait en `nuit` : un compte qui a modifié son tableau à ce moment-là est resté en Nuit.
- L'accueil, la page étudiante et la vidéo du haut montrent le style en verre, nommé Classic : la vidéo en ligne reste la bonne.

### Marée de focus : molette du temps (29 déc. 2026)
- La carte porte une molette (`folvaMaree.molette`, `site/dash/maree.js`) dans tous les styles : glisser, lancer, toucher un voisin, clavier. De 5 en 5 minutes, de 5 min à 24 h (`MAX_FLIGHT`). La mer de la carte monte avec le temps choisi. À partir de 60 minutes, le temps s'écrit en heures (« 1h05 »), sur la molette et pendant la marée.
- La carte est un vrai nœud (`body.maree`, posé par `vraie` dans `themes.js`), plus un dessin par style. Seul « Commencer » lance la session.
- Zvi reste limité à 180 minutes (vérifié aussi par la base). Test : `tests/maree-molette.check.cjs`.

### Spotify, lien ICS, dictée (29 déc. 2026)
- **Pochettes Spotify** : Spotify les sert maintenant depuis `*.spotifycdn.com` ; Folva n'acceptait que `i.scdn.co`, donc aucune pochette. `window.folvaPochette` (`dashboard.html`) est la seule règle, partagée avec `themes.js` et `classic.js`. Un lien ajouté avant récupère sa pochette tout seul. Bouton « Afficher la pochette » si les cookies de pochettes sont refusés. Lecteur agrandi plus haut.
- **ICS** (`supabase/functions/agenda/handler.ts`, à redéployer) : un lien `http://` est lu en `https://`, une ligne ou un rendez-vous abîmé n'annule plus tout l'agenda, et au-delà de 300 rendez-vous ce sont les plus proches qui restent.
- **Dictée et dépenses à la voix** : langue du micro = langue de la page (`folvaVoix`, `dash/anglais.js`). Ponctuation dite (« virgule », « à la ligne »…) et majuscules dans `dictee.js`. La qualité des mots dépend toujours du navigateur.

### Finance : quatre widgets de plus et Abonnements refait (30 déc. 2026, Claude ; en ligne, 20a6d8d)
- **Fichier** : `site/quotidien/finance.js`. Dire une dépense (`voix`), Jour par jour (`jours`), Ma cagnotte (`cagnotte`), On se doit (`dettes`). Le catalogue passe à 42 widgets : nombre écrit aussi dans la landing, le funnel, les offres et leurs textes anglais.
- **Dire une dépense** : un appui sur le micro de la carte ouvre directement l'écran de voix plein cadre et écoute, dans les sept styles.
- **Transition de l'écran de voix** (30 déc. 2026, en ligne ; `voix.js`, `qDire`) : les pixels partent du bouton touché et couvrent l'écran, puis y rentrent à la fermeture. Rien si la personne a demandé moins d'animations. Le micro s'ouvre et se coupe tout de suite, sans attendre l'animation.
- **Données** : aucune migration. `cagnotte` et `dettes` sont dans la ligne `depenses` de `widget_state`, à côté de `budget` et `budgets`. Montants en centimes ; une dette positive = on te doit.
- **Abonnements** : au-delà de 300 px de haut, la carte montre le total par an, par mois et la liste des prochains prélèvements. Plus basse, elle garde son dessin. En Nuit, Trait fin et Pleine masse aussi (`echeances` dans `site/dash/classic.js`) ; en petit, le nom et le prix du prochain prélèvement s'affichent.
- **Tests** : `tests/finance.check.cjs` (`PARTIE=micro|jours|cagnotte|dettes|panne|calculs`). `WIDGETS=voix,jours` raccourcit aussi `classic.check.cjs` et `tailles-widgets.check.cjs`.

### App installée sur iPhone : plein écran (30 déc. 2026, Claude)
- L'iPhone semble garder le réglage de barre de la page d'où l'icône est ajoutée. L'accueil et la connexion ont maintenant le même que le tableau : `black-translucent` et `viewport-fit=cover`.
- L'heure s'écrit toujours en blanc : bande noire sur l'accueil, voile sombre sur la connexion, seulement dans l'app installée.
- Une icône déjà installée est sans doute à supprimer puis remettre. Jamais vérifié sur un vrai iPhone. Test : `tests/plein-ecran.check.cjs`.
- `tests/login.check.cjs` réparé (30 déc.) : 7 étapes sur 43 étaient en retard sur le site (Tâches séparées par mode, galerie d'ajout, nouveau funnel, compte Pro simulé, `ia_solde`, horloge du minuteur). `clock.fastForward` plutôt que `runFor` : `runFor` rejoue chaque image d'animation.

### Accueil anglais : tableau en anglais, et tremblement de la scène de Zvi (30 déc. 2026, Claude)
- La page anglaise montrait des photos et un film du tableau français. Cartes : `site/landing/tour/en/`, faites par `outils/photos-accueil-en.cjs`. Film : `LANGUE=en node video/hero-lp-v4/film.cjs accueil`, puis `site/landing/hero-dynamique-en{,-mobile}.mp4` et `.webp` (image à 5,4 s).
- « Your AI assistant » tremblait sur téléphone : quand la barre d'adresse se replie, certains navigateurs changent la hauteur de la fenêtre et la scène se refaisait à chaque pas. `ZviScene.tsx` fige sa hauteur dès qu'elle approche. Reproduit en simulation seulement, jamais sur un vrai iPhone.
- Tableau anglais : « Chapitre 1 / 2 » était resté en français (`anglais-textes.js`), et « Marché » dans l'exemple du widget vocal de la galerie.
- Vu, pas corrigé : dans les deux films, un cadre blanc passe vers 27,5 s quand la marée se réduit. Test : `tests/landing-anglais.check.cjs`.

### Ouvrir et fermer un widget, plus fluide (31 déc. 2026, Claude)
- Avant : à la fermeture, la petite carte s'affichait étirée sur tout l'écran, puis rétrécissait ; sur un appareil lent, le calcul de la page mangeait le début du mouvement.
- `morphZoom` (dashboard.html) : la surface part de sa taille d'avant, le contenu se fond, le mouvement attend que la page soit calme (8 images au plus). Ne pas animer les coins ronds : jusqu'à 30 % d'images en retard à la fermeture, 0 à 2 % sans. Un test qui attend la fin d'une animation doit attendre « finished », pas seulement la fin de « running ».
- Tests lents : le tableau charge supabase-js depuis jsdelivr ; réseau lent = fausses pannes « Timeout … waiting until load ».

### Google confond Folva et Flova (31 déc. 2026, Claude ; en ligne le 1er janv. 2027)
- Constat dans Google : les 8 pages du site sont trouvées (`site:folva.app`), mais la recherche « Folva » montre d'abord Flova AI, puis une pomme de terre et une marque de vêtements. « folva dashboard » est corrigé en « flova dashboard ». `"folva" app` fait bien sortir le site.
- Fait : la marque est déclarée à Google (`Organization`, logo, autres noms) et « Folva » ouvre la première phrase de l'accueil, dans les deux langues. Test : `tests/seo.check.cjs`.
- Reste : les vrais comptes sociaux à ajouter en `sameAs`, et des liens depuis d'autres sites. Le compte Google ouvert dans le navigateur de l'appli n'a pas accès à la Search Console de folva.app.
- Visuels de la fiche Notion : `maquette/notion/gen.cjs`.

### Transitions au choix et poissons qui parlent (31 déc. 2026, Claude ; en ligne le 1er janv. 2027)
- Personnaliser > « Transitions de Folva » : Les deux (par défaut, en alternance), Pixels ou Fondu (`look.entree`). Vaut pour la connexion, l'ouverture et le changement de mode, aux couleurs du fond d'écran (`dash/vague.js`, `dash/pixel-mode.js`).
- Marée de focus, en grand : un poisson de plus en plus gros vient parler toutes les trois minutes et peut citer les tâches et objectifs posés sur le tableau (`dash/maree.js`, `folvaPoissons` dans dashboard.html).
- Changement de mode en « Fondu » (1er janv. 2027) : la vague surgit du bas, couvre tout, puis redescend (version 1 « tout doux » choisie par Damien). L'ouverture et les pixels ne changent pas. Autres essais : `maquette/rideau/`.
- Couleur de la vague (1er janv. 2027) : elle suit la teinte qui occupe le plus de place dans le fond, aussi vive ou douce que lui ; un fond vidéo attend sa première image. Arrivée animée des widgets : essayée en maquette, abandonnée par Damien.
