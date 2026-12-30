-- Vérification en LECTURE SEULE : ne modifie rien.
-- À coller dans Supabase > SQL Editor > Run. Chaque ligne « MANQUE » = migration à appliquer.
select migration, case when ok then 'OK' else 'MANQUE' end as etat from (values
  ('20261117000000_fond_video',            exists(select 1 from storage.buckets where id = 'fonds-video')),
  ('20261118172456_study_course_plan_quotas', to_regproc('renzvi_internal.study_course_quota') is not null),
  ('20261121101607_whop_sandbox',          coalesce(to_regclass('public.whop_test_checkouts'), to_regclass('public.whop_checkouts')) is not null),
  ('20261121165404_zvi_ia',                exists(select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                                             where n.nspname = 'public' and p.proname = 'ia_reserver'
                                             and pg_get_functiondef(p.oid) ilike '%zvi%')),
  ('20261121213641_fond_video_xl',         exists(select 1 from storage.buckets where id = 'fonds-video-xl')),
  ('20261130102443_verrou_compte',         to_regclass('renzvi_internal.verrous_compte') is not null),
  ('20261130132738_zvi_outils',            to_regproc('public.zvi_outil') is not null),
  ('20261201101125_zvi_actions_ciblees',   to_regproc('renzvi_internal.zvi_note_ecrire') is not null),
  ('20261201161236_compte_ajouter',        to_regproc('public.compte_ajouter') is not null),
  ('20261202105610_zvi_notes_synthese',    exists(select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                                             where n.nspname = 'renzvi_internal' and p.proname = 'zvi_plan_avant_synthese')),
  ('20261202110004_zvi_compte_corriger',   to_regproc('public.zvi_compte_corriger') is not null),
  ('20261202173241_gmail_connexions',      to_regclass('renzvi_internal.gmail_connections') is not null),
  ('20261203191559_widgets_par_espace',    exists(select 1 from pg_constraint where conname = 'widget_state_widget_check'
                                             and pg_get_constraintdef(oid) like '%1[0-2]%')),
  ('20261208210548_zvi_actions_quotidiennes', to_regproc('public.zvi_tache_vers_compte') is not null),
  ('20261209180000_prix_lancement',        exists(select 1 from public.plans where id = 'pro' and prix_mensuel_ttc_centimes = 799)),
  ('20261214150000_whop_reel',             to_regproc('public.whop_apply') is not null),
  ('20261223120000_objectif',              exists(select 1 from pg_constraint where conname = 'widget_state_widget_check'
                                             and pg_get_constraintdef(oid) like '%objectif%')),
  ('20261224150000_limites_offres',        to_regproc('public.ia_solde') is not null),
  ('20261230120000_parcours',              to_regproc('public.lockin_lire') is not null),
  ('20261230200000_lockin_mot_de_passe',   to_regprocedure('public.lockin_lire(uuid,integer,boolean)') is not null)
) as t(migration, ok)
order by migration;
