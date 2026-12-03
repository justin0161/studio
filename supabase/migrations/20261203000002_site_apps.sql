-- App store: apps installed on individual websites.
-- The catalogue of apps lives in code (src/lib/apps/catalog.ts); this table
-- records which apps each site has, whether they're switched on, and their settings.

create table public.site_apps (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  app_id text not null check (app_id ~ '^[a-z][a-z0-9-]{1,40}$'),
  enabled boolean not null default true,
  settings jsonb not null default '{}' check (pg_column_size(settings) < 200000),
  installed_by uuid references auth.users(id) on delete set null,
  installed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site_id, app_id)
);
create index site_apps_ws_idx on public.site_apps(workspace_id);

alter table public.site_apps enable row level security;

-- The workspace on a row must be the site's own workspace.
create or replace function private.site_in_workspace(p_site uuid, p_ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sites s where s.id = p_site and s.workspace_id = p_ws);
$$;

create policy site_apps_read on public.site_apps for select to authenticated
  using ((select private.is_member(workspace_id)) or (select private.is_admin()));
create policy site_apps_insert on public.site_apps for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor']))
              and (select private.site_in_workspace(site_id, workspace_id))
              and installed_by = (select auth.uid()));
create policy site_apps_update on public.site_apps for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor']))
              and (select private.site_in_workspace(site_id, workspace_id)));
create policy site_apps_delete on public.site_apps for delete to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

-- Visitors: the settings of switched-on apps for a published site, keyed by app id.
create or replace function public.get_published_apps(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(a.app_id, a.settings), '{}'::jsonb)
  from public.site_apps a join public.sites s on s.id = a.site_id
  where s.slug = lower(p_slug) and s.status = 'published' and s.published is not null and a.enabled;
$$;
revoke all on function public.get_published_apps(text) from public;
grant execute on function public.get_published_apps(text) to anon, authenticated;
