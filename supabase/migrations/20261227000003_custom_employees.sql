-- Employees the owner makes themselves: a name, a look, a job, and the skills (apps and advice)
-- the job maps to. One list per workspace; each website keeps its own chat with them.
create table public.custom_employees (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  job text not null check (char_length(job) between 1 and 40),
  brief text not null default '' check (char_length(brief) <= 600),
  look jsonb not null default '{}'::jsonb,
  skills text[] not null default '{}' check (cardinality(skills) between 1 and 6),
  personality text not null default '' check (char_length(personality) <= 160),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index custom_employees_workspace on public.custom_employees (workspace_id, created_at);

alter table public.custom_employees enable row level security;
create policy custom_employees_read on public.custom_employees for select to authenticated using ((select private.is_member(workspace_id)));
create policy custom_employees_insert on public.custom_employees for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy custom_employees_update on public.custom_employees for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy custom_employees_delete on public.custom_employees for delete to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

-- At most 12 per workspace.
create or replace function private.custom_employees_limit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.custom_employees where workspace_id = new.workspace_id) >= 12 then
    raise exception 'custom employee limit reached' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger custom_employees_limit before insert on public.custom_employees for each row execute function private.custom_employees_limit();

-- Their chats live with everyone else's, as member 'c_<id>'.
alter table public.employee_chats drop constraint if exists employee_chats_member_check;
alter table public.employee_chats add constraint employee_chats_member_check
  check (member in ('caspa','pip','bruno','millie','ziggy','dot','ace','penny','maxxe','scout','quinn')
    or member ~ '^c_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');

-- A deleted employee takes their chats with them.
create or replace function private.custom_employees_cleanup() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.employee_chats where workspace_id = old.workspace_id and member = 'c_' || old.id::text;
  return old;
end $$;
create trigger custom_employees_cleanup after delete on public.custom_employees for each row execute function private.custom_employees_cleanup();
