-- Hire and fire the AI team. Everyone is on the team until the owner fires them;
-- a row here records the choice for the whole workspace. Ghozio, the manager, can't be fired.
create table if not exists public.team_hires (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  member text not null check (member in ('pip','bruno','millie','dex','ziggy','scout','dot','ace','penny')),
  hired boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (workspace_id, member)
);
alter table public.team_hires enable row level security;
create policy team_hires_read on public.team_hires for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy team_hires_insert on public.team_hires for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy team_hires_update on public.team_hires for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
