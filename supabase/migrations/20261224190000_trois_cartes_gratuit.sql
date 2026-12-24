-- Gratuit : 3 cartes par l'IA au lieu de 10, une seule fois (Damien, 24 déc. 2026).
-- ia_reserver annonce ce maximum à la fonction « ia », qui coupe la réponse avant de l'enregistrer.
-- Seule la réponse finale change ; si le texte en ligne n'est pas celui attendu, la migration s'arrête sans rien modifier.
do $patch$
declare
  cherche constant text := $q$'solde', w.solde, 'estimation_centimes', estimation)$q$;
  remplace constant text := $q$'solde', w.solde, 'estimation_centimes', estimation)
    || case when plan = 'gratuit' and p_type = 'cartes' then jsonb_build_object('cartes_max', 3) else '{}'::jsonb end$q$;
  avant text := pg_get_functiondef('public.ia_reserver(uuid,uuid,text,integer,text)'::regprocedure);
  apres text := replace(avant, cherche, remplace);
begin
  if length(apres) - length(avant) <> length(remplace) - length(cherche) then
    raise exception 'Réponse finale introuvable ou en double dans ia_reserver';
  end if;
  execute apres;
end $patch$;
