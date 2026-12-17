-- Ziggy: photos the owner takes on their phone, with a one-line description, to turn into posts.
-- The files live in the site-assets bucket under <workspace>/<site>/social/.
create table public.social_photos (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  path text not null check (length(path) <= 300),
  url text not null check (length(url) <= 600 and url like 'https://%'),
  note text not null default '' check (length(note) <= 200),
  created_at timestamptz not null default now(),
  unique (site_id, path)
);
create index social_photos_site_idx on public.social_photos(site_id, created_at);
create index social_photos_ws_idx on public.social_photos(workspace_id);
alter table public.social_photos enable row level security;

create policy social_photos_read on public.social_photos for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy social_photos_insert on public.social_photos for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id))
    and path like workspace_id::text || '/' || site_id::text || '/social/%');
create policy social_photos_update on public.social_photos for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id))
    and path like workspace_id::text || '/' || site_id::text || '/social/%');
create policy social_photos_delete on public.social_photos for delete to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])));
