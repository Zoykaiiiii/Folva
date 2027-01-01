-- Un fond d'écran par écran : une deuxième photo personnelle, pour le téléphone. Même bucket privé, mêmes limites.
-- À appliquer AVANT de mettre le site en ligne : sans elle, l'envoi de la photo du téléphone est refusé.
alter policy "lire son fond" on storage.objects
  using (bucket_id = 'fonds' and name in ((select auth.uid())::text || '/fond.jpg', (select auth.uid())::text || '/fond-telephone.jpg'));
alter policy "creer son fond" on storage.objects
  with check (bucket_id = 'fonds' and name in ((select auth.uid())::text || '/fond.jpg', (select auth.uid())::text || '/fond-telephone.jpg'));
alter policy "remplacer son fond" on storage.objects
  using (bucket_id = 'fonds' and name in ((select auth.uid())::text || '/fond.jpg', (select auth.uid())::text || '/fond-telephone.jpg'))
  with check (bucket_id = 'fonds' and name in ((select auth.uid())::text || '/fond.jpg', (select auth.uid())::text || '/fond-telephone.jpg'));
alter policy "supprimer son fond" on storage.objects
  using (bucket_id = 'fonds' and name in ((select auth.uid())::text || '/fond.jpg', (select auth.uid())::text || '/fond-telephone.jpg'));
