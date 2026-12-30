-- Lock In : un mot de passe en plus du compte (Damien, 30 déc. 2026). Il est vérifié par la fonction lockin (secret LOCKIN_MOT_DE_PASSE),
-- jamais gardé ici. La base compte les erreurs, et les chiffres ne sont plus lisibles qu'en passant par la fonction.
alter table renzvi_internal.lockin_lecteurs
  add column essais smallint not null default 0,
  add column bloque_jusqua timestamptz;

drop function public.lockin_lire(integer);

-- p_juste : null = aucun mot de passe donné, false = faux, true = bon.
create function public.lockin_lire(p_compte uuid, p_jours integer, p_juste boolean) returns jsonb
  language plpgsql security definer set search_path = ''
as $$
declare
  depuis constant date := (now() at time zone 'Europe/Paris')::date - (least(greatest(coalesce(p_jours, 30), 1), 395) - 1);
  debut constant timestamptz := depuis::timestamp at time zone 'Europe/Paris';
  lecteur renzvi_internal.lockin_lecteurs;
begin
  -- Le verrou de la ligne met les essais simultanés à la file : jamais plus de 5 par quart d'heure.
  select * into lecteur from renzvi_internal.lockin_lecteurs where user_id = p_compte for update;
  if not found then raise exception 'Accès refusé' using errcode = '42501'; end if;
  if lecteur.bloque_jusqua > clock_timestamp() then
    return jsonb_build_object('etat', 'bloque', 'secondes', ceil(extract(epoch from lecteur.bloque_jusqua - clock_timestamp())));
  end if;
  if p_juste is null then return jsonb_build_object('etat', 'demande'); end if;
  if not p_juste then
    if lecteur.essais >= 4 then
      update renzvi_internal.lockin_lecteurs set essais = 0, bloque_jusqua = clock_timestamp() + interval '15 minutes' where user_id = p_compte;
      return jsonb_build_object('etat', 'bloque', 'secondes', 900);
    end if;
    update renzvi_internal.lockin_lecteurs set essais = essais + 1 where user_id = p_compte;
    return jsonb_build_object('etat', 'faux', 'reste', 4 - lecteur.essais);
  end if;
  update renzvi_internal.lockin_lecteurs set essais = 0, bloque_jusqua = null where user_id = p_compte and (essais > 0 or bloque_jusqua is not null);
  return jsonb_build_object(
    'etat', 'ouvert',
    'etapes', (select coalesce(jsonb_object_agg(e.etape, e.n), '{}'::jsonb)
      from (select etape, count(*) as n from renzvi_internal.parcours where jour >= depuis group by etape) e),
    'comptes', (select jsonb_build_object('total', count(*), 'nouveaux', count(*) filter (where created_at >= debut)) from auth.users),
    -- La dépense réelle chez le fournisseur d'IA, travaux échoués compris.
    'ia', (select jsonb_build_object('demandes', count(*), 'centimes', coalesce(round(sum(depense_centimes)), 0))
      from public.ia_travaux where created_at >= debut));
end $$;
revoke execute on function public.lockin_lire(uuid, integer, boolean) from public, anon, authenticated;
grant execute on function public.lockin_lire(uuid, integer, boolean) to service_role;
