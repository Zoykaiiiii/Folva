-- Limites de chaque offre (Damien, 24 déc. 2026), vérifiées par la base et plus seulement par le navigateur.
--                      Gratuit            Pro                 Worker
-- Cours importés       1                  5                   illimités
-- Pages par PDF        10                 60                  300
-- IA sur les cours     10 cartes, 1 fois  200 crédits / mois  800 crédits / mois
-- Zvi                  non                10 messages, 1 fois 1 crédit par message
-- Polices, fond vidéo  non                oui                 oui
-- Rien de ce qui existe déjà n'est supprimé : les limites jouent à l'ajout.
-- Les pages de widgets et les objectifs restent limités par le navigateur : ils partent dans l'enregistrement groupé
-- du tableau, et un refus ici ferait perdre les autres changements de la personne. Ils ne coûtent rien à stocker.

-- 1. Crédits du mois
insert into public.ia_offres (id, nom, credits_par_mois) values ('pro', 'Pro', 200), ('worker', 'Worker', 800)
  on conflict (id) do update set credits_par_mois = excluded.credits_par_mois;
update public.ia_reglages set credits_decouverte = 10;
alter table public.ia_prix drop constraint ia_prix_credits_min_check;
update public.ia_prix set credits_min = 1, credits_max = 1 where type = 'zvi';
alter table public.ia_prix add constraint ia_prix_credits_min_check check (credits_min >= 1);
alter table public.ia_portefeuilles add column prochaine_recharge timestamptz;

-- Verrouille le portefeuille et le remet au niveau de l'offre. Pas de tâche planifiée : la recharge se fait à la
-- première utilisation après l'échéance. Les crédits non utilisés ne s'ajoutent pas, y compris avec un abonnement annuel.
create function renzvi_internal.ia_recharger(p_user uuid) returns public.ia_portefeuilles
language plpgsql security definer set search_path = '' as $$
declare
  w public.ia_portefeuilles;
  plan text := renzvi_internal.plan_for(p_user);
  droit integer;
  ancien integer;
  nouveau integer;
  echu boolean;
begin
  insert into public.ia_portefeuilles (user_id) values (p_user) on conflict (user_id) do nothing;
  select * into w from public.ia_portefeuilles where user_id = p_user for update;
  -- Retour au Gratuit : le portefeuille reste tel quel. Se réabonner dans le mois ne redonne donc pas de crédits.
  if plan = 'gratuit' then return w; end if;
  select credits_par_mois into strict droit from public.ia_offres where id = plan;
  echu := w.prochaine_recharge is null or w.prochaine_recharge <= now();
  if echu then nouveau := droit;
  elsif plan <> w.offre then
    -- Changement d'offre en cours de mois : la différence s'ajoute, ou le solde est ramené au plafond.
    select credits_par_mois into strict ancien from public.ia_offres where id = w.offre;
    nouveau := case when droit > ancien then w.solde + droit - ancien else least(w.solde, droit) end;
  else return w;
  end if;
  if nouveau <> w.solde then
    insert into public.ia_journal (user_id, variation, motif, solde_apres) values (p_user, nouveau - w.solde, 'offre', nouveau);
  end if;
  update public.ia_portefeuilles set solde = nouveau, offre = plan,
    prochaine_recharge = case when echu then now() + interval '1 month' else prochaine_recharge end
    where user_id = p_user returning * into w;
  return w;
end $$;

-- 2. Essais. Un travail échoué ou interrompu ne compte pas.
create function renzvi_internal.ia_essai_cartes(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select from public.ia_travaux where user_id = p_user and type = 'cartes' and etat in ('en_cours', 'reussi'))
$$;
create function renzvi_internal.ia_essais_zvi(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(0, 10 - count(*))::integer from public.ia_travaux
  where user_id = p_user and type = 'zvi' and cle = 'essai' and etat in ('en_cours', 'reussi')
$$;
-- Une action proposée pendant l'essai peut être faite ou annulée le même jour, même après le dixième message.
create function renzvi_internal.zvi_essai() returns boolean
language sql stable security definer set search_path = '' as $$
  select renzvi_internal.plan_for((select auth.uid())) = 'pro' and exists (
    select from public.ia_travaux where user_id = (select auth.uid()) and type = 'zvi' and cle = 'essai'
      and etat in ('en_cours', 'reussi') and created_at > now() - interval '1 day')
$$;
revoke all on function renzvi_internal.ia_recharger(uuid), renzvi_internal.ia_essai_cartes(uuid),
  renzvi_internal.ia_essais_zvi(uuid), renzvi_internal.zvi_essai() from public, anon, authenticated, service_role;
grant execute on function renzvi_internal.zvi_essai() to authenticated;

-- 3. Réserver un travail : la fonction de 20261121165404_zvi_ia.sql, avec la recharge et les règles par offre.
create or replace function public.ia_reserver(p_user uuid, p_travail uuid, p_type text, p_caracteres integer, p_cle text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.ia_reglages;
  prix public.ia_prix;
  w public.ia_portefeuilles;
  t public.ia_travaux;
  cout integer;
  estimation numeric;
  depense_jour numeric;
  plan text := renzvi_internal.plan_for(p_user);
  essai_zvi boolean := p_type = 'zvi' and plan = 'pro';
begin
  select * into r from public.ia_reglages;
  select * into prix from public.ia_prix where type = p_type;
  if prix.type is null then return jsonb_build_object('ok', false, 'raison', 'type_inconnu'); end if;

  -- Portefeuille verrouillé et rechargé si le mois est passé : deux demandes simultanées de la même personne
  -- passent l'une après l'autre.
  w := renzvi_internal.ia_recharger(p_user);

  -- Même identifiant : on renvoie le travail existant, sans nouveau débit.
  select * into t from public.ia_travaux where id = p_travail;
  if t.id is not null then
    if t.user_id <> p_user then return jsonb_build_object('ok', false, 'raison', 'identifiant_pris'); end if;
    return jsonb_build_object('ok', t.etat = 'reussi', 'deja', true, 'travail', t.id, 'etat', t.etat, 'resultat', t.resultat, 'credits', t.credits, 'solde', w.solde,
      'raison', case t.etat when 'en_cours' then 'deja_en_cours' when 'reussi' then null else 'deja_termine' end);
  end if;

  if not r.active then return jsonb_build_object('ok', false, 'raison', 'ia_desactivee'); end if;
  if p_caracteres < 1 or p_caracteres > prix.caracteres_max then return jsonb_build_object('ok', false, 'raison', 'texte_trop_long', 'max', prix.caracteres_max); end if;

  -- Travaux interrompus (fonction arrêtée en plein travail) : crédits rendus, la dépense éventuelle reste comptée.
  perform public.ia_terminer(x.id, 'echoue', null, 0, 'interrompu')
    from public.ia_travaux x where x.user_id = p_user and x.etat = 'en_cours' and x.created_at < now() - make_interval(secs => r.duree_max_secondes);

  -- Ce que l'offre permet. Gratuit : une seule création de cartes (10 au plus). Pro : les cours, et 10 messages à Zvi.
  if plan = 'gratuit' then
    if p_type = 'zvi' then return jsonb_build_object('ok', false, 'raison', 'plan_worker'); end if;
    if p_type <> 'cartes' then return jsonb_build_object('ok', false, 'raison', 'plan_pro'); end if;
    if not renzvi_internal.ia_essai_cartes(p_user) then return jsonb_build_object('ok', false, 'raison', 'essai_cartes_fini'); end if;
  elsif essai_zvi and renzvi_internal.ia_essais_zvi(p_user) = 0 then
    return jsonb_build_object('ok', false, 'raison', 'essai_zvi_fini');
  end if;

  -- Crédits de découverte (de quoi payer l'essai du Gratuit), une seule fois et seulement avec un email vérifié. Nombre de comptes servis par jour plafonné :
  -- au-delà, la personne les reçoit un autre jour (protège le budget global contre une série de faux comptes).
  if plan = 'gratuit' and not w.decouverte_donnee and r.credits_decouverte > 0 and exists (select 1 from auth.users u where u.id = p_user and u.email_confirmed_at is not null)
    and (select count(*) from public.ia_journal j where j.motif = 'decouverte' and j.created_at >= date_trunc('day', now())) < r.decouvertes_par_jour then
    update public.ia_portefeuilles set solde = solde + r.credits_decouverte, decouverte_donnee = true where user_id = p_user returning * into w;
    insert into public.ia_journal (user_id, variation, motif, solde_apres) values (p_user, r.credits_decouverte, 'decouverte', w.solde);
  end if;

  if (select count(*) from public.ia_travaux where user_id = p_user and etat = 'en_cours') >= r.travaux_simultanes then
    return jsonb_build_object('ok', false, 'raison', 'trop_de_travaux');
  end if;
  if (select count(*) from public.ia_travaux where user_id = p_user and created_at > now() - interval '1 hour') >= r.travaux_par_heure then
    return jsonb_build_object('ok', false, 'raison', 'trop_de_demandes');
  end if;

  -- L'essai de Zvi ne débite rien ; avec Worker, un message coûte 1 crédit.
  cout := case when essai_zvi then 0 else public.ia_cout(p_type, p_caracteres) end;
  select * into w from public.ia_portefeuilles where user_id = p_user;
  if w.solde < cout then return jsonb_build_object('ok', false, 'raison', 'solde_insuffisant', 'credits', cout, 'solde', w.solde, 'recharge_le', w.prochaine_recharge); end if;

  -- Budget global du jour : dépenses réelles + estimations des travaux en cours + ce travail.
  estimation := case when p_type = 'zvi' then 1 else cout * prix.centimes_par_credit end;
  perform pg_advisory_xact_lock(hashtext('ia_budget_jour'));
  select coalesce(sum(case when etat = 'en_cours' then greatest(estimation_centimes, depense_centimes) else depense_centimes end), 0) into depense_jour
    from public.ia_travaux where created_at >= date_trunc('day', now());
  if depense_jour + estimation > r.budget_jour_centimes then return jsonb_build_object('ok', false, 'raison', 'budget_global'); end if;

  insert into public.ia_travaux (id, user_id, type, cle, etat, caracteres, credits, estimation_centimes)
    values (p_travail, p_user, p_type,
      -- Pour Zvi, la clé est posée ici seulement : elle sert à compter les messages d'essai.
      case when essai_zvi then 'essai' when p_type <> 'zvi' then left(p_cle, 200) end, 'en_cours', p_caracteres, cout, estimation);
  if cout > 0 then
    update public.ia_portefeuilles set solde = solde - cout where user_id = p_user returning * into w;
    insert into public.ia_journal (user_id, travail, variation, motif, solde_apres) values (p_user, p_travail, -cout, 'reservation', w.solde);
  end if;
  return jsonb_build_object('ok', true, 'travail', p_travail, 'credits', cout, 'solde', w.solde, 'estimation_centimes', estimation);
end $$;

revoke all on function public.ia_reserver(uuid, uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.ia_reserver(uuid, uuid, text, integer, text) to service_role;

-- Ce que le tableau affiche : solde du moment (rechargé si besoin) et essais restants de la personne connectée.
create function public.ia_solde() returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  w public.ia_portefeuilles;
  plan text;
begin
  if u is null then return null; end if;
  w := renzvi_internal.ia_recharger(u);
  plan := renzvi_internal.plan_for(u);
  return jsonb_build_object('plan', plan, 'solde', w.solde, 'recharge_le', w.prochaine_recharge,
    'par_mois', (select credits_par_mois from public.ia_offres where id = plan),
    'essai_cartes', plan = 'gratuit' and renzvi_internal.ia_essai_cartes(u),
    'essais_zvi', case when plan = 'pro' then renzvi_internal.ia_essais_zvi(u) else 0 end);
end $$;
revoke all on function public.ia_solde() from public, anon, service_role;
grant execute on function public.ia_solde() to authenticated;

-- 4. Les actions de Zvi acceptent aussi l'essai Pro. Seule la condition d'offre change dans ces quatre fonctions ;
-- si leur texte en ligne n'est pas celui attendu, la migration s'arrête sans rien modifier.
do $patch$
declare
  x record;
  avant text;
  apres text;
begin
  for x in select * from (values
    ('renzvi_internal.zvi_outil(text,uuid,text,jsonb,jsonb,uuid)', $q$a.plan='worker'$q$, $q$(a.plan='worker' or renzvi_internal.zvi_essai())$q$),
    ('public.zvi_compte_corriger(uuid,text,date,date,boolean)', $q$public.renzvi_plan()<>'worker'$q$, $q$public.renzvi_plan()<>'worker' and not renzvi_internal.zvi_essai()$q$),
    ('public.zvi_tache_vers_compte(uuid,text,text,date)', $q$public.renzvi_plan()<>'worker'$q$, $q$public.renzvi_plan()<>'worker' and not renzvi_internal.zvi_essai()$q$),
    ('public.zvi_element_ecrire(text,text,jsonb,jsonb)', $q$public.renzvi_plan()<>'worker'$q$, $q$public.renzvi_plan()<>'worker' and not renzvi_internal.zvi_essai()$q$)
  ) as t(fonction, cherche, remplace) loop
    avant := pg_get_functiondef(x.fonction::regprocedure);
    apres := replace(avant, x.cherche, x.remplace);
    if length(apres) - length(avant) <> length(x.remplace) - length(x.cherche) then
      raise exception 'Condition d''offre introuvable ou en double dans %', x.fonction;
    end if;
    execute apres;
  end loop;
end $patch$;

-- 5. Cours : nombre et pages par PDF
alter table public.study_courses drop constraint study_courses_page_count_check,
  add constraint study_courses_page_count_check check (page_count between 1 and 300);
-- La page d'origine d'une carte, d'une question ou d'un schéma suit le même maximum.
alter table public.study_cards drop constraint study_cards_src_page_check, add constraint study_cards_src_page_check check (src_page between 0 and 299);
alter table public.study_questions drop constraint study_questions_src_page_check, add constraint study_questions_src_page_check check (src_page between 0 and 299);
alter table public.study_schemas drop constraint study_schemas_src_page_check, add constraint study_schemas_src_page_check check (src_page between 0 and 299);
create or replace function renzvi_internal.study_course_quota() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  u uuid;
  plan text;
  lim integer;
  pages integer;
begin
  for u in select distinct user_id from nouveaux order by 1 loop
    plan := renzvi_internal.plan_for(u);
    pages := case plan when 'worker' then 300 when 'pro' then 60 else 10 end;
    if exists (select 1 from nouveaux n where n.user_id = u and n.kind = 'pdf' and n.page_count > pages) then
      raise exception 'study_course_pages' using errcode = 'P0001', detail = pages::text;
    end if;
    lim := case plan when 'worker' then null when 'pro' then 5 else 1 end;
    if lim is null then continue; end if;
    perform pg_advisory_xact_lock(hashtext('study_courses'), hashtext(u::text));
    if exists (select 1 from public.study_courses c where c.user_id = u offset lim) then
      raise exception 'study_course_quota' using errcode = 'P0001', detail = lim::text;
    end if;
  end loop;
  return null;
end $$;

-- 6. Polices et fond vidéo : envoyer un fichier demande Pro ou Worker. Lire et supprimer les siens reste permis.
alter policy "creer ses polices" on storage.objects
  with check (bucket_id = 'polices' and name ~ ('^' || (select auth.uid())::text || '/([1-9]|10)$')
    and (select public.renzvi_plan()) <> 'gratuit');
alter policy "remplacer ses polices" on storage.objects
  with check (bucket_id = 'polices' and name ~ ('^' || (select auth.uid())::text || '/([1-9]|10)$')
    and (select public.renzvi_plan()) <> 'gratuit');
alter policy "creer sa video de fond" on storage.objects
  with check (bucket_id = 'fonds-video' and name = (select auth.uid())::text || '/fond'
    and (select public.renzvi_plan()) <> 'gratuit');
alter policy "remplacer sa video de fond" on storage.objects
  with check (bucket_id = 'fonds-video' and name = (select auth.uid())::text || '/fond'
    and (select public.renzvi_plan()) <> 'gratuit');
