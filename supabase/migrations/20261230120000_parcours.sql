-- Parcours : combien de visites arrivent à chaque étape, de la landing au paiement (Damien, 30 déc. 2026).
-- Une ligne = une visite (numéro au hasard, propre à un onglet), une étape, un jour. Ni compte, ni email, ni adresse IP, ni heure.
-- Le site écrit par parcours_noter ; seuls les comptes inscrits dans lockin_lecteurs lisent (page privée site/lockin.html), et seulement des totaux.
create table renzvi_internal.parcours (
  visite uuid not null,
  etape text not null check (etape in (
    'visite', 'bouton', 'connexion', 'compte',
    'bienvenue', 'role', 'buts', 'style', 'fond', 'widgets', 'source', 'fin', 'tableau',
    'offres', 'choix', 'paiement', 'paye')),
  jour date not null default (now() at time zone 'Europe/Paris')::date,
  primary key (visite, etape)
);
create index parcours_jour on renzvi_internal.parcours (jour);
alter table renzvi_internal.parcours enable row level security;
revoke all on table renzvi_internal.parcours from public, anon, authenticated, service_role;

-- Vide au départ : personne ne lit. On y inscrit le compte de Damien à la main, jamais depuis le site.
create table renzvi_internal.lockin_lecteurs (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table renzvi_internal.lockin_lecteurs enable row level security;
revoke all on table renzvi_internal.lockin_lecteurs from public, anon, authenticated, service_role;

create function public.parcours_noter(p_visite uuid, p_etape text) returns void
  language plpgsql security definer set search_path = ''
as $$
declare
  aujourdhui constant date := (now() at time zone 'Europe/Paris')::date;
begin
  -- Gardé 13 mois, puis effacé.
  delete from renzvi_internal.parcours where jour < aujourdhui - 395;
  -- shortcut: 50 000 lignes par jour (environ 5 000 visites), contre un robot qui remplirait la base ; à relever si le site les dépasse.
  if (select count(*) from renzvi_internal.parcours where jour = aujourdhui) >= 50000 then return; end if;
  insert into renzvi_internal.parcours (visite, etape) values (p_visite, p_etape) on conflict do nothing;
end $$;
revoke execute on function public.parcours_noter(uuid, text) from public;
grant execute on function public.parcours_noter(uuid, text) to anon, authenticated;

-- Les totaux de la page Lock In qui viennent de la base. L'argent vient de Whop : supabase/functions/lockin.
create function public.lockin_lire(p_jours integer) returns jsonb
  language plpgsql stable security definer set search_path = ''
as $$
declare
  depuis constant date := (now() at time zone 'Europe/Paris')::date - (least(greatest(coalesce(p_jours, 30), 1), 395) - 1);
  debut constant timestamptz := depuis::timestamp at time zone 'Europe/Paris';
begin
  if not exists (select 1 from renzvi_internal.lockin_lecteurs where user_id = (select auth.uid())) then
    raise exception 'Accès refusé' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'etapes', (select coalesce(jsonb_object_agg(e.etape, e.n), '{}'::jsonb)
      from (select etape, count(*) as n from renzvi_internal.parcours where jour >= depuis group by etape) e),
    'comptes', (select jsonb_build_object('total', count(*), 'nouveaux', count(*) filter (where created_at >= debut)) from auth.users),
    -- La dépense réelle chez le fournisseur d'IA, travaux échoués compris.
    'ia', (select jsonb_build_object('demandes', count(*), 'centimes', coalesce(round(sum(depense_centimes)), 0))
      from public.ia_travaux where created_at >= debut));
end $$;
revoke execute on function public.lockin_lire(integer) from public, anon;
grant execute on function public.lockin_lire(integer) to authenticated;
