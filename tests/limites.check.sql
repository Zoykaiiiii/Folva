-- Limites de chaque offre (20261224150000_limites_offres.sql) : crédits du mois, essais, cours, PDF, polices, vidéo.
-- Sur une base jetable (tests/rls.check.sh). L'erreur finale volontaire annule tout. Attendu : « LIMITES OK ».
do $$
declare
  g uuid := gen_random_uuid(); p uuid := gen_random_uuid(); w uuid := gen_random_uuid();
  j jsonb; t uuid;
begin
  insert into auth.users (id, email, email_confirmed_at) values (g,'g@test.invalid',now()), (p,'p@test.invalid',now()), (w,'w@test.invalid',now());
  insert into abonnements (user_id, plan, statut) values (p,'pro','actif'), (w,'worker','actif');
  update ia_reglages set travaux_par_heure = 1000, travaux_simultanes = 100;

  -- Gratuit : une création de cartes, rien d'autre. Un essai raté ne compte pas.
  assert ia_reserver(g, gen_random_uuid(), 'zvi', 10)->>'raison' = 'plan_worker';
  assert ia_reserver(g, gen_random_uuid(), 'resume', 10)->>'raison' = 'plan_pro';
  t := gen_random_uuid(); j := ia_reserver(g, t, 'cartes', 40000);
  assert (j->>'ok')::boolean and (j->>'solde')::int = 0 and (j->>'cartes_max')::int = 3, 'essai Gratuit, 3 cartes : ' || j;
  assert ia_reserver(g, gen_random_uuid(), 'cartes', 10)->>'raison' = 'essai_cartes_fini', 'un seul essai à la fois';
  perform ia_terminer(t, 'echoue', null, 0);
  t := gen_random_uuid(); assert (ia_reserver(g, t, 'cartes', 40000)->>'ok')::boolean, 'essai raté rendu';
  perform ia_terminer(t, 'reussi', '{}', 0);
  assert ia_reserver(g, gen_random_uuid(), 'cartes', 10)->>'raison' = 'essai_cartes_fini';

  -- Pro : 200 crédits, remis à 200 après un mois sans s'ajouter.
  assert (ia_reserver(p, gen_random_uuid(), 'cartes', 20000)->>'solde')::int = 195;
  assert (ia_reserver(p, gen_random_uuid(), 'resume', 10)->>'solde')::int = 194, 'pas de recharge avant un mois';
  update ia_portefeuilles set prochaine_recharge = now() - interval '1 second' where user_id = p;
  assert (ia_reserver(p, gen_random_uuid(), 'resume', 10)->>'solde')::int = 199, 'recharge à 200, sans cumul';
  assert (select prochaine_recharge > now() + interval '27 days' from ia_portefeuilles where user_id = p);
  -- Résilier puis revenir dans le mois ne redonne rien.
  update abonnements set statut = 'expire' where user_id = p;
  assert ia_reserver(p, gen_random_uuid(), 'resume', 10)->>'raison' = 'plan_pro';
  update abonnements set statut = 'actif' where user_id = p;
  assert (ia_reserver(p, gen_random_uuid(), 'resume', 10)->>'solde')::int = 198;

  -- Pro : 10 messages à Zvi, gratuits, une fois. L'échec ne compte pas.
  for i in 1..10 loop
    t := gen_random_uuid(); j := ia_reserver(p, t, 'zvi', 10, 'cle-du-navigateur');
    assert (j->>'ok')::boolean and (j->>'credits')::int = 0 and (j->>'solde')::int = 198, 'essai Zvi ' || i || ' : ' || j;
    perform ia_terminer(t, 'reussi', '{}', 0);
  end loop;
  assert ia_reserver(p, gen_random_uuid(), 'zvi', 10)->>'raison' = 'essai_zvi_fini';
  update ia_travaux set etat = 'echoue' where id = t;
  assert (ia_reserver(p, gen_random_uuid(), 'zvi', 10)->>'ok')::boolean;
  assert ia_reserver(p, gen_random_uuid(), 'zvi', 10)->>'raison' = 'essai_zvi_fini';

  -- Worker : 800 crédits, un message à Zvi en coûte un ; à zéro, refus avec la date de retour.
  j := ia_reserver(w, gen_random_uuid(), 'zvi', 4000);
  assert (j->>'credits')::int = 1 and (j->>'solde')::int = 799, 'Zvi Worker : ' || j;
  update ia_portefeuilles set solde = 0 where user_id = w;
  j := ia_reserver(w, gen_random_uuid(), 'zvi', 10);
  assert j->>'raison' = 'solde_insuffisant' and j->>'recharge_le' is not null;
  -- Changement d'offre en cours de mois : la différence s'ajoute ; dans l'autre sens, plafond de la nouvelle offre.
  update abonnements set plan = 'worker' where user_id = p;
  assert (ia_reserver(p, gen_random_uuid(), 'resume', 10)->>'solde')::int = 797, '198 + 600 - 1';
  update abonnements set plan = 'pro' where user_id = p;
  assert (ia_reserver(p, gen_random_uuid(), 'resume', 10)->>'solde')::int = 199, 'ramené à 200, puis - 1';
  assert (select bool_and(solde_apres >= 0) from ia_journal);

  -- Ce que voit le navigateur, et ce qu'il ne peut pas appeler.
  set local role authenticated;
  perform set_config('request.jwt.claim.sub', g::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub',g,'role','authenticated')::text, true);
  j := ia_solde(); assert j->>'plan' = 'gratuit' and not (j->>'essai_cartes')::boolean and (j->>'essais_zvi')::int = 0, j::text;
  begin perform renzvi_internal.ia_recharger(g); assert false, 'recharge appelable du navigateur'; exception when insufficient_privilege then null; end;
  begin perform ia_reserver(g, gen_random_uuid(), 'cartes', 1); assert false, 'réservation appelable du navigateur'; exception when insufficient_privilege then null; end;
  assert not renzvi_internal.zvi_essai();
  begin insert into storage.objects(bucket_id,name,owner) values ('polices', g||'/1', g); assert false, 'police en Gratuit'; exception when insufficient_privilege then null; end;
  begin insert into storage.objects(bucket_id,name,owner) values ('fonds-video', g||'/fond', g); assert false, 'vidéo en Gratuit'; exception when insufficient_privilege then null; end;
  begin insert into study_courses(subject,title,kind,file_name,file_size,page_count,text_chars) values ('B','T','pdf','a.pdf',10,11,10); assert false, 'PDF de 11 pages en Gratuit';
  exception when raise_exception then assert sqlerrm = 'study_course_pages', sqlerrm; end;

  insert into study_courses(subject,title,kind,file_name,file_size,page_count,text_chars) values ('B','T','pdf','a.pdf',10,10,10);

  -- Pro en essai : les quatre actions de Zvi passent la barrière de l'offre ; les fichiers aussi.
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub',p,'role','authenticated')::text, true);
  assert renzvi_internal.zvi_essai();
  j := zvi_compte_corriger(gen_random_uuid(), 'Bac', current_date + 5, current_date + 4, false); assert j->>'raison' is distinct from 'offre', j::text;
  insert into storage.objects(bucket_id,name,owner) values ('polices', p||'/1', p), ('fonds-video', p||'/fond', p);
  begin insert into study_courses(subject,title,kind,file_name,file_size,page_count,text_chars) values ('B','T','pdf','a.pdf',10,61,10); assert false, 'PDF de 61 pages en Pro';
  exception when raise_exception then assert sqlerrm = 'study_course_pages', sqlerrm; end;
  for i in 1..5 loop insert into study_courses(subject,title,kind,file_name,file_size,page_count,text_chars) values ('B','T','pdf','a.pdf',10,60,10); end loop;
  begin insert into study_courses(subject,title,kind,file_name,file_size,page_count,text_chars) values ('B','T','pdf','a.pdf',10,60,10); assert false, '6e cours Pro';
  exception when raise_exception then assert sqlerrm = 'study_course_quota', sqlerrm; end;
  reset role;
  update ia_travaux set created_at = now() - interval '2 days' where user_id = p;
  set local role authenticated;
  assert not renzvi_internal.zvi_essai(), 'essai terminé depuis plus d''un jour';
  j := zvi_compte_corriger(gen_random_uuid(), 'Bac', current_date + 5, current_date + 4, false); assert j->>'raison' = 'offre', j::text;

  -- Worker : 300 pages, pas 301.
  perform set_config('request.jwt.claim.sub', w::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub',w,'role','authenticated')::text, true);
  for i in 1..7 loop insert into study_courses(subject,title,kind,file_name,file_size,page_count,text_chars) values ('B','T','pdf','a.pdf',10,300,10); end loop;
  begin insert into study_courses(subject,title,kind,file_name,file_size,page_count,text_chars) values ('B','T','pdf','a.pdf',10,301,10); assert false, '301 pages';
  exception when others then assert sqlerrm <> '301 pages'; end;
  reset role;
  raise exception 'LIMITES OK (tout annulé)';
end $$;
