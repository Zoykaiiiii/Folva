-- Parcours : l'installation de l'app sur téléphone (Damien, 31 déc. 2026). « app- » : la pop-up après « Créer mon espace » ; « fin-app- » : l'écran à la fin des questions.
alter table renzvi_internal.parcours drop constraint parcours_etape_check;
alter table renzvi_internal.parcours add constraint parcours_etape_check check (etape in (
  'visite', 'bouton', 'connexion', 'compte',
  'bienvenue', 'role', 'buts', 'style', 'fond', 'widgets', 'source', 'fin', 'tableau',
  'offres', 'choix', 'paiement', 'paye',
  'app-vue', 'app-oui', 'app-non', 'app-arret', 'fin-app-vue', 'fin-app-oui', 'fin-app-non', 'fin-app-arret', 'app-installee', 'app-ouverte'));
