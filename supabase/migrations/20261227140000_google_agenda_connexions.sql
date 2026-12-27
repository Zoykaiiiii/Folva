-- Connexion Google Agenda (lecture seule) : la fonction « google-agenda » accède à cette table privée via Postgres.
create table renzvi_internal.google_agenda_connections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  credential text
);

alter table renzvi_internal.google_agenda_connections enable row level security;
revoke all on table renzvi_internal.google_agenda_connections from public, anon, authenticated, service_role;
