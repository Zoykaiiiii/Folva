-- Widget « Objectif de l'année » : un objectif par exemplaire, chacun sur sa ligne privée de 64 Ko comme les autres widgets.
-- À appliquer AVANT la mise en ligne du site : sans elle, la base refuse d'enregistrer un objectif.
-- Les identifiants historiques et les règles d'accès par propriétaire restent valides.
alter table public.widget_state
  drop constraint widget_state_widget_check,
  add constraint widget_state_widget_check check (
    widget in ('ecran', 'notes', 'taches', 'minuteur', 'habitudes', 'vol', 'ambiance', 'compte',
               'raccourcis', 'playlist', 'lecture', 'inspiration', 'cahier', 'cartes', 'revisions',
               'quiz', 'schemas', 'guide', 'jardin', 'dessin', 'coloriage', 'puzzle', 'tangram',
               'fenetre', 'ambiances', 'repas', 'dictee', 'aujourdhui', 'agenda', 'courses',
               'depenses', 'abos', 'objectif')
    or widget ~ '^(taches|notes|habitudes|raccourcis|playlist|lecture|objectif)--([2-9]|1[0-2])$'
  );
