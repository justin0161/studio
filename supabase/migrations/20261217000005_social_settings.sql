-- Ziggy's settings per website: whether he plans each week on his own, and which platforms to plan for.
create table public.social_settings (
  site_id uuid primary key references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  autopilot boolean not null default true,
  platforms text[] not null default array['instagram','facebook','tiktok']
    check (cardinality(platforms) between 1 and 4 and platforms <@ array['instagram','facebook','linkedin','tiktok']),
  updated_at timestamptz not null default now()
);
create index social_settings_ws_idx on public.social_settings(workspace_id);
alter table public.social_settings enable row level security;

create policy social_settings_read on public.social_settings for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy social_settings_insert on public.social_settings for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy social_settings_update on public.social_settings for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
