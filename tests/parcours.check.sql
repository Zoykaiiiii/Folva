-- Suivi du parcours : écriture bornée, lecture réservée. Lancé par tests/rls.check.sh sur la base jetable ; tout est annulé à la fin.
begin;
insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000d001', 'a@test.fr'), ('00000000-0000-4000-8000-00000000d002', 'b@test.fr');
insert into renzvi_internal.lockin_lecteurs values ('00000000-0000-4000-8000-00000000d001');
insert into renzvi_internal.parcours values (gen_random_uuid(), 'visite', current_date - 500), (gen_random_uuid(), 'visite', current_date - 40);

set local role anon;
select public.parcours_noter('10000000-0000-4000-8000-000000000001', 'visite');
select public.parcours_noter('10000000-0000-4000-8000-000000000001', 'visite');
select public.parcours_noter('10000000-0000-4000-8000-000000000001', 'bouton');
select public.parcours_noter('10000000-0000-4000-8000-000000000002', 'visite');
do $$ begin
  begin perform public.parcours_noter(gen_random_uuid(), 'nimporte'); raise exception 'étape inconnue acceptée'; exception when check_violation then null; end;
  begin perform public.lockin_lire(30); raise exception 'lecture sans compte'; exception when insufficient_privilege then null; end;
  begin perform 1 from renzvi_internal.parcours; raise exception 'table lisible'; exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000d002"}', true);
do $$ begin
  begin perform public.lockin_lire(30); raise exception 'lecture par un autre compte'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000d001"}', true);
do $$ begin
  if public.lockin_lire(30) -> 'etapes' <> '{"visite": 2, "bouton": 1}'::jsonb then raise exception 'totaux : %', public.lockin_lire(30); end if;
  if (public.lockin_lire(30) #>> '{comptes,nouveaux}')::int < 2 then raise exception 'nouveaux comptes'; end if;
  if public.lockin_lire(30) #>> '{ia,centimes}' is null then raise exception 'coût IA'; end if;
  if (public.lockin_lire(90) #>> '{etapes,visite}')::int <> 3 then raise exception 'période de 90 jours'; end if;
end $$;

reset role;
do $$ begin
  if exists (select 1 from renzvi_internal.parcours where jour < current_date - 400) then raise exception 'vieilles lignes gardées'; end if;
  insert into renzvi_internal.parcours (visite, etape) select gen_random_uuid(), 'visite' from generate_series(1, 50000);
  perform public.parcours_noter('10000000-0000-4000-8000-000000000003', 'visite');
  if exists (select 1 from renzvi_internal.parcours where visite = '10000000-0000-4000-8000-000000000003') then raise exception 'plafond du jour dépassé'; end if;
end $$;
rollback;
