-- AI Studio: pictures and videos made with Replicate, and the team's portraits.

-- Things made by the AI are kept in the content library like any other photo or video.
alter table public.social_photos drop constraint if exists social_photos_source_check;
alter table public.social_photos add constraint social_photos_source_check check (source in ('upload', 'design', 'ai'));

-- One job per picture or video being made. Videos take minutes, so the browser checks back.
create table public.studio_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('image', 'video')),
  prompt text not null check (length(prompt) between 3 and 1000),
  shape text not null default 'square' check (shape in ('square', 'portrait', 'landscape', 'tall')),
  prediction_id text check (length(prediction_id) <= 100),
  status text not null default 'running' check (status in ('running', 'done', 'failed')),
  photo_id uuid references public.social_photos(id) on delete set null,
  error text check (length(error) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index studio_jobs_ws_idx on public.studio_jobs(workspace_id, created_at desc);
alter table public.studio_jobs enable row level security;
create policy studio_jobs_read on public.studio_jobs for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy studio_jobs_insert on public.studio_jobs for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)) and user_id = (select auth.uid()));
create policy studio_jobs_update on public.studio_jobs for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));

-- The team's portraits: { "<member id>": "https://…" }. Everyone may read them; only platform admins change them.
insert into public.platform_settings(key, value) values ('portraits', '{}'::jsonb) on conflict (key) do nothing;
create or replace function public.team_portraits()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select value from public.platform_settings where key = 'portraits'), '{}'::jsonb);
$$;
revoke all on function public.team_portraits() from public;
grant execute on function public.team_portraits() to anon, authenticated;
