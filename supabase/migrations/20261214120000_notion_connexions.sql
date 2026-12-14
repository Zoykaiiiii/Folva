-- Notion : la fonction « notion » garde ici le jeton chiffré, la base de tâches choisie et les pages déjà vues.
-- Seule la fonction y accède, via Postgres (comme gmail_connections).
create table renzvi_internal.notion_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workspace text not null,
  credential text not null,
  base text,
  base_nom text,
  connus jsonb not null default '[]'::jsonb check (jsonb_typeof(connus) = 'array')
);

alter table renzvi_internal.notion_connections enable row level security;
revoke all on table renzvi_internal.notion_connections from public, anon, authenticated, service_role;
