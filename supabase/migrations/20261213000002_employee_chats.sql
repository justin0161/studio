-- Chats with the AI team: the owner talks to Ghozio or a teammate, and they reply or do a job.
-- One conversation per teammate per website. Cards hold the work they did (a draft, a plan).
create table public.employee_chats (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  site_id uuid references public.sites(id) on delete cascade,
  member text not null check (member in ('caspa','pip','bruno','millie','dex','ziggy','scout')),
  role text not null check (role in ('user','employee')),
  body text not null default '' check (char_length(body) <= 4000),
  card jsonb,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index employee_chats_idx on public.employee_chats(workspace_id, site_id, member, created_at desc);
alter table public.employee_chats enable row level security;
create policy employee_chats_read on public.employee_chats for select to authenticated using ((select private.is_member(workspace_id)));
create policy employee_chats_insert on public.employee_chats for insert to authenticated with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy employee_chats_delete on public.employee_chats for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));
