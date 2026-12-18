-- Ziggy's connected social media accounts: the owner signs in to each platform and Ziggy can read
-- the numbers (followers, likes, views) and, where the platform allows it, post for them.
create table public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,
  platform text not null check (platform in ('instagram','facebook','tiktok','linkedin','youtube','x','pinterest')),
  external_id text not null check (char_length(external_id) between 1 and 200),
  name text not null default '' check (char_length(name) <= 200),
  handle text not null default '' check (char_length(handle) <= 200),
  avatar_url text not null default '' check (char_length(avatar_url) <= 2000),
  url text not null default '' check (char_length(url) <= 2000),
  -- The latest numbers and recent posts, as the platform reported them.
  stats jsonb not null default '{}'::jsonb,
  posts jsonb not null default '[]'::jsonb,
  synced_at timestamptz,
  status text not null default 'ok' check (status in ('ok','expired','error')),
  error text not null default '' check (char_length(error) <= 500),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (site_id, platform, external_id)
);
create index social_accounts_ws_idx on public.social_accounts(workspace_id);
create index social_accounts_site_idx on public.social_accounts(site_id);
alter table public.social_accounts enable row level security;

create policy social_accounts_read on public.social_accounts for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy social_accounts_insert on public.social_accounts for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy social_accounts_update on public.social_accounts for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy social_accounts_delete on public.social_accounts for delete to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

-- Sign-in tokens, kept apart from the account and encrypted on the server before they are stored
-- (the key is a server environment variable, so a stored token is useless on its own).
create table public.social_tokens (
  account_id uuid primary key references public.social_accounts(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  access text not null check (char_length(access) <= 8000),
  refresh text not null default '' check (char_length(refresh) <= 8000),
  expires_at timestamptz,
  extra jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index social_tokens_ws_idx on public.social_tokens(workspace_id);
alter table public.social_tokens enable row level security;

create policy social_tokens_read on public.social_tokens for select to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy social_tokens_insert on public.social_tokens for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy social_tokens_update on public.social_tokens for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy social_tokens_delete on public.social_tokens for delete to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

-- One row per account per day, so Ziggy can show how the numbers grow.
create table public.social_stats (
  account_id uuid not null references public.social_accounts(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  day date not null,
  followers bigint,
  following bigint,
  posts bigint,
  likes bigint,
  views bigint,
  primary key (account_id, day)
);
create index social_stats_ws_idx on public.social_stats(workspace_id);
alter table public.social_stats enable row level security;

create policy social_stats_read on public.social_stats for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy social_stats_insert on public.social_stats for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy social_stats_update on public.social_stats for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
