-- Dot joins the AI team as the 24/7 receptionist. Her drafts live in the work history like every
-- other job, she has her own chat, and each website keeps her hours and rules.
alter table public.employee_work drop constraint if exists employee_work_employee_check;
alter table public.employee_work add constraint employee_work_employee_check check (employee in ('enquiry','review','social','seo','email','competitors','reception'));

alter table public.employee_chats drop constraint if exists employee_chats_member_check;
alter table public.employee_chats add constraint employee_chats_member_check check (member in ('caspa','pip','bruno','millie','dex','ziggy','scout','dot'));

create table public.reception_settings (
  site_id uuid primary key references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  settings jsonb not null default '{}' check (pg_column_size(settings) <= 16000),
  updated_at timestamptz not null default now()
);
create index reception_settings_workspace_idx on public.reception_settings(workspace_id);
alter table public.reception_settings enable row level security;
create policy reception_settings_read on public.reception_settings for select to authenticated using ((select private.is_member(workspace_id)));
create policy reception_settings_insert on public.reception_settings for insert to authenticated with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy reception_settings_update on public.reception_settings for update to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor']))) with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy reception_settings_delete on public.reception_settings for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));
