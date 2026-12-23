-- Where a website's contact-form messages go: the Enquiries inbox, the owner's email, or both.
-- Read by members; changed by owners, admins and editors. The form handler reads it with the
-- server key, so a visitor never sees the owner's email address.
create table public.lead_settings (
  site_id uuid primary key references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  delivery text not null default 'dashboard' check (delivery in ('dashboard', 'email', 'both')),
  email text check (email is null or (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$')),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  check (delivery = 'dashboard' or email is not null)
);
create index lead_settings_ws_idx on public.lead_settings(workspace_id);

alter table public.lead_settings enable row level security;

create policy lead_settings_read on public.lead_settings for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy lead_settings_insert on public.lead_settings for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor']))
              and (select private.site_in_workspace(site_id, workspace_id))
              and updated_by = (select auth.uid()));
create policy lead_settings_update on public.lead_settings for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor']))
              and (select private.site_in_workspace(site_id, workspace_id))
              and updated_by = (select auth.uid()));
