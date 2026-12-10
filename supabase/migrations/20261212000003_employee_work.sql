-- What the AI employees have written (kept so owners can come back to it), and which
-- employees are "on duty" (they prepare drafts for new enquiries and reviews when the owner opens Caspa).
create table public.employee_work (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  site_id uuid references public.sites(id) on delete cascade,
  employee text not null check (employee in ('ivy','rex','juno','ollie','mae')),
  source text check (source in ('lead','review')),
  source_id uuid,
  title text not null default '' check (char_length(title) <= 200),
  result jsonb not null,
  live boolean not null default false,
  status text not null default 'ready' check (status in ('ready','done','dismissed')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index employee_work_ws_idx on public.employee_work(workspace_id, employee, created_at desc);
create unique index employee_work_source_idx on public.employee_work(workspace_id, source, source_id) where source is not null;
alter table public.employee_work enable row level security;
create policy employee_work_read on public.employee_work for select to authenticated using ((select private.is_member(workspace_id)));
create policy employee_work_insert on public.employee_work for insert to authenticated with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy employee_work_update on public.employee_work for update to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor']))) with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy employee_work_delete on public.employee_work for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

create table public.employee_duty (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  employee text not null check (employee in ('ivy','rex')),
  on_duty boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (workspace_id, employee)
);
alter table public.employee_duty enable row level security;
create policy employee_duty_read on public.employee_duty for select to authenticated using ((select private.is_member(workspace_id)));
create policy employee_duty_write on public.employee_duty for all to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor']))) with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
