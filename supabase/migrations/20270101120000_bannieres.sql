-- Widget « Bannière » : une image et quelques mots par exemplaire, chacun sur sa ligne privée de 64 Ko comme les autres widgets.
-- À appliquer AVANT la mise en ligne du site : sans elle, la base refuse d'enregistrer une bannière.
alter table public.widget_state
  drop constraint widget_state_widget_check,
  add constraint widget_state_widget_check check (
    widget in ('ecran', 'notes', 'taches', 'minuteur', 'habitudes', 'vol', 'ambiance', 'compte',
               'raccourcis', 'playlist', 'lecture', 'inspiration', 'cahier', 'cartes', 'revisions',
               'quiz', 'schemas', 'guide', 'jardin', 'dessin', 'coloriage', 'puzzle', 'tangram',
               'fenetre', 'ambiances', 'repas', 'dictee', 'aujourdhui', 'agenda', 'courses',
               'depenses', 'abos', 'objectif', 'banniere')
    or widget ~ '^(taches|notes|habitudes|raccourcis|playlist|lecture|objectif|banniere)--([2-9]|1[0-2])$'
  );
-- Photos à soi : privées, 1 Mo au plus, un seul nom possible par exemplaire, donc 12 fichiers au plus par personne.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bannieres', 'bannieres', false, 1048576, array['image/jpeg']);
create policy "lire ses bannieres" on storage.objects for select to authenticated
  using (bucket_id = 'bannieres' and name ~ ('^' || (select auth.uid())::text || '/banniere(--([2-9]|1[0-2]))?\.jpg$'));
create policy "creer ses bannieres" on storage.objects for insert to authenticated
  with check (bucket_id = 'bannieres' and name ~ ('^' || (select auth.uid())::text || '/banniere(--([2-9]|1[0-2]))?\.jpg$'));
create policy "remplacer ses bannieres" on storage.objects for update to authenticated
  using (bucket_id = 'bannieres' and name ~ ('^' || (select auth.uid())::text || '/banniere(--([2-9]|1[0-2]))?\.jpg$'))
  with check (bucket_id = 'bannieres' and name ~ ('^' || (select auth.uid())::text || '/banniere(--([2-9]|1[0-2]))?\.jpg$'));
create policy "supprimer ses bannieres" on storage.objects for delete to authenticated
  using (bucket_id = 'bannieres' and name ~ ('^' || (select auth.uid())::text || '/banniere(--([2-9]|1[0-2]))?\.jpg$'));
