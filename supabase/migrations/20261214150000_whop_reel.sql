-- Whop en réel : Pro et Worker. Les tables du bac à sable (vides en production, le bac à sable avait son propre projet)
-- prennent leurs noms définitifs et retiennent le plan acheté. Rien n'est supprimé.
alter table public.whop_test_checkouts rename to whop_checkouts;
alter table renzvi_internal.whop_test_memberships rename to whop_memberships;
alter index renzvi_internal.whop_test_memberships_user_idx rename to whop_memberships_user_idx;
alter table renzvi_internal.whop_test_events rename to whop_events;

alter table public.whop_checkouts add column plan text not null default 'pro' check (plan in ('pro', 'worker'));
alter table public.whop_checkouts alter column plan drop default;
alter table renzvi_internal.whop_memberships add column plan text not null default 'pro' check (plan in ('pro', 'worker'));
alter table renzvi_internal.whop_memberships alter column plan drop default;

drop function public.whop_test_apply(text, text, text, text, timestamptz, timestamptz);

create function public.whop_apply(
  p_event text, p_membership text, p_checkout text, p_plan text,
  p_statut text, p_fin timestamptz, p_updated timestamptz
) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid;
  payer_id uuid;
  bought text;
  access_row renzvi_internal.whop_memberships%rowtype;
begin
  if p_plan not in ('pro', 'worker') then return; end if;
  insert into renzvi_internal.whop_events(id) values (p_event) on conflict do nothing;
  if not found then return; end if;

  -- Le paiement et les changements de statut peuvent arriver dans n'importe quel ordre.
  perform pg_advisory_xact_lock(hashtext('whop_membership'), hashtext(p_membership));
  select m.user_id into owner_id from renzvi_internal.whop_memberships m where m.id = p_membership;
  if p_checkout is not null then
    select c.user_id, c.plan into payer_id, bought from public.whop_checkouts c where c.id = p_checkout;
    if payer_id is null or bought <> p_plan or (owner_id is not null and owner_id <> payer_id) then return; end if;
  end if;
  owner_id := coalesce(owner_id, payer_id);

  if owner_id is not null then
    perform pg_advisory_xact_lock(hashtext('whop_user'), hashtext(owner_id::text));
  end if;
  insert into renzvi_internal.whop_memberships as m (id, user_id, plan, statut, fin, whop_updated_at)
  values (p_membership, owner_id, p_plan, p_statut, p_fin, p_updated)
  on conflict (id) do update set
    user_id = coalesce(m.user_id, excluded.user_id),
    plan = case when excluded.whop_updated_at > m.whop_updated_at then excluded.plan else m.plan end,
    statut = case when excluded.whop_updated_at > m.whop_updated_at then excluded.statut else m.statut end,
    fin = case when excluded.whop_updated_at > m.whop_updated_at then excluded.fin else m.fin end,
    whop_updated_at = greatest(excluded.whop_updated_at, m.whop_updated_at)
  where excluded.whop_updated_at > m.whop_updated_at or (m.user_id is null and excluded.user_id is not null);

  if owner_id is null or not found then return; end if;
  -- Le meilleur accès encore valable du compte (Worker avant Pro).
  select m.* into access_row from renzvi_internal.whop_memberships m join public.plans p on p.id = m.plan
    where m.user_id = owner_id and m.statut in ('actif', 'annule') and m.fin > now()
    order by p.rang desc, m.fin desc, m.id limit 1;
  if found then
    insert into public.abonnements as a (user_id, plan, statut, fin, source, whop_membership_id)
    values (owner_id, access_row.plan, access_row.statut, access_row.fin, 'whop', access_row.id)
    on conflict (user_id) do update set statut = excluded.statut, fin = excluded.fin,
      plan = excluded.plan, source = excluded.source, whop_membership_id = excluded.whop_membership_id, updated_at = now()
    where (
      (a.source = 'whop' and exists (select 1 from renzvi_internal.whop_memberships m where m.id = a.whop_membership_id))
      or a.statut = 'expire' or a.fin <= now()
    ) and (a.plan, a.statut, a.fin, a.source, a.whop_membership_id)
      is distinct from (excluded.plan, excluded.statut, excluded.fin, excluded.source, excluded.whop_membership_id);
  else
    update public.abonnements a set statut = 'expire', fin = least(a.fin, now()), updated_at = now()
      where a.user_id = owner_id and a.source = 'whop' and a.statut <> 'expire'
        and exists (select 1 from renzvi_internal.whop_memberships m where m.id = a.whop_membership_id);
  end if;
end
$$;

revoke all on function public.whop_apply(text, text, text, text, text, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.whop_apply(text, text, text, text, text, timestamptz, timestamptz)
  to service_role;
