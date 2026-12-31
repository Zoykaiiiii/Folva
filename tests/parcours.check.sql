-- Suivi du parcours : écriture bornée, lecture réservée. Lancé par tests/rls.check.sh sur la base jetable ; tout est annulé à la fin.
begin;
insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000d001', 'a@test.fr'), ('00000000-0000-4000-8000-00000000d002', 'b@test.fr');
insert into renzvi_internal.lockin_lecteurs values ('00000000-0000-4000-8000-00000000d001');
insert into renzvi_internal.parcours values (gen_random_uuid(), 'visite', current_date - 500), (gen_random_uuid(), 'visite', current_date - 40);

set local role anon;
select public.parcours_noter('10000000-0000-4000-8000-000000000001', 'visite');
select public.parcours_noter('10000000-0000-4000-8000-000000000001', 'visite');
select public.parcours_noter('10000000-0000-4000-8000-000000000001', 'bouton');
select public.parcours_noter('10000000-0000-4000-8000-000000000001', 'app-vue');
select public.parcours_noter('10000000-0000-4000-8000-000000000002', 'visite');
do $$ begin
  begin perform public.parcours_noter(gen_random_uuid(), 'nimporte'); raise exception 'étape inconnue acceptée'; exception when check_violation then null; end;
  begin perform public.lockin_lire('00000000-0000-4000-8000-00000000d001', 30, true); raise exception 'lecture sans compte'; exception when insufficient_privilege then null; end;
  begin perform 1 from renzvi_internal.parcours; raise exception 'table lisible'; exception when insufficient_privilege then null; end;
end $$;

-- Aucun compte ne lit directement, même celui de Damien : il faut passer par la fonction lockin, donc par le mot de passe.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000d001"}', true);
do $$ begin
  begin perform public.lockin_lire('00000000-0000-4000-8000-00000000d001', 30, true); raise exception 'lecture directe'; exception when insufficient_privilege then null; end;
end $$;

set local role service_role;
do $$ declare moi constant uuid := '00000000-0000-4000-8000-00000000d001'; r jsonb; begin
  begin perform public.lockin_lire('00000000-0000-4000-8000-00000000d002', 30, true); raise exception 'lecture par un autre compte'; exception when insufficient_privilege then null; end;
  if public.lockin_lire(moi, 30, null) <> '{"etat":"demande"}' then raise exception 'sans mot de passe'; end if;
  r := public.lockin_lire(moi, 30, true);
  if r -> 'etapes' <> '{"visite": 2, "bouton": 1, "app-vue": 1}'::jsonb then raise exception 'totaux : %', r; end if;
  if (r #>> '{comptes,nouveaux}')::int < 2 then raise exception 'nouveaux comptes'; end if;
  if r #>> '{ia,centimes}' is null then raise exception 'coût IA'; end if;
  if (public.lockin_lire(moi, 90, true) #>> '{etapes,visite}')::int <> 3 then raise exception 'période de 90 jours'; end if;
  -- Un bon mot de passe remet le compte à zéro ; cinq erreurs de suite bloquent, même avec le bon.
  for i in 1..4 loop r := public.lockin_lire(moi, 30, false); if r <> jsonb_build_object('etat', 'faux', 'reste', 5 - i) then raise exception 'erreur % : %', i, r; end if; end loop;
  if public.lockin_lire(moi, 30, true) ->> 'etat' <> 'ouvert' then raise exception 'bon après 4 erreurs'; end if;
  for i in 1..5 loop r := public.lockin_lire(moi, 30, false); end loop;
  if r <> '{"etat":"bloque","secondes":900}' then raise exception 'cinquième erreur : %', r; end if;
  r := public.lockin_lire(moi, 30, true);
  if r ->> 'etat' <> 'bloque' or r ? 'comptes' then raise exception 'bloqué mais lisible : %', r; end if;
end $$;
reset role;
update renzvi_internal.lockin_lecteurs set bloque_jusqua = now() - interval '1 second';
set local role service_role;
do $$ begin
  if public.lockin_lire('00000000-0000-4000-8000-00000000d001', 30, true) ->> 'etat' <> 'ouvert' then raise exception 'toujours bloqué après 15 minutes'; end if;
end $$;

reset role;
do $$ begin
  if exists (select 1 from renzvi_internal.parcours where jour < current_date - 400) then raise exception 'vieilles lignes gardées'; end if;
  insert into renzvi_internal.parcours (visite, etape) select gen_random_uuid(), 'visite' from generate_series(1, 50000);
  perform public.parcours_noter('10000000-0000-4000-8000-000000000003', 'visite');
  if exists (select 1 from renzvi_internal.parcours where visite = '10000000-0000-4000-8000-000000000003') then raise exception 'plafond du jour dépassé'; end if;
end $$;
rollback;
