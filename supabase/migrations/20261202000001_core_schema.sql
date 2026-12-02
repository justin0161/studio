-- Studio core schema
-- Workspaces own websites. Users belong to workspaces through workspace_members.
-- Every table has Row Level Security enabled. Public website visitors never
-- touch tables directly: they go through narrow SECURITY DEFINER functions.

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, anon;

-- ---------------------------------------------------------------- plans
create table public.plans (
  id text primary key,
  name text not null,
  price_pennies integer not null default 0 check (price_pennies >= 0),
  currency text not null default 'gbp',
  max_websites integer not null check (max_websites >= 0),
  ai_generations_per_month integer not null check (ai_generations_per_month >= 0),
  ai_cost_cap_usd numeric(10,2) not null default 1.00,
  custom_domains boolean not null default false,
  remove_branding boolean not null default false,
  team_members integer not null default 1,
  features text[] not null default '{}',
  stripe_price_id text,
  sort integer not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.plans (id, name, price_pennies, max_websites, ai_generations_per_month, ai_cost_cap_usd, custom_domains, remove_branding, team_members, sort, features) values
  ('free',     'Free',     0,    1,  5,    0.65, false, false, 1,  0, array['1 website','Free AI makeover','Free studio subdomain','Visual editor','Studio branding']),
  ('starter',  'Starter',  900,  2,  40,   5,    true,  true,  1,  1, array['2 websites','Custom domains','Website hosting','40 AI generations / month']),
  ('pro',      'Pro',      1900, 5,  150,  15,   true,  true,  2,  2, array['5 websites','150 AI generations / month','Analytics','Version history & backups']),
  ('business', 'Business', 3900, 15, 400,  40,   true,  true,  5,  3, array['15 websites','400 AI generations / month','Lead management','Advanced AI tools']),
  ('agency',   'Agency',   7900, 50, 1000, 100,  true,  true,  20, 4, array['50 websites','1,000 AI generations / month','Client management','Team functionality']);

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  is_admin boolean not null default false,
  current_workspace_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- workspaces
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  owner_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null default 'free' references public.plans(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index workspaces_owner_idx on public.workspaces(owner_id);

alter table public.profiles
  add constraint profiles_current_workspace_fk
  foreign key (current_workspace_id) references public.workspaces(id) on delete set null;

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','editor','viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members(user_id);

create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin','editor','viewer')),
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  invited_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now()
);
create index workspace_invitations_ws_idx on public.workspace_invitations(workspace_id);

-- ---------------------------------------------------------------- sites
create table public.sites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$'),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  draft jsonb not null,
  published jsonb,
  published_at timestamptz,
  source_type text not null default 'blank' check (source_type in ('blank','prompt','url','image','template','duplicate')),
  source_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index sites_workspace_idx on public.sites(workspace_id);
create index sites_status_idx on public.sites(status);

create table public.site_versions (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  document jsonb not null,
  kind text not null check (kind in ('save','publish','ai','restore','generate')),
  label text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index site_versions_site_idx on public.site_versions(site_id, created_at desc);

create table public.domains (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  hostname text not null unique check (hostname ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$'),
  status text not null default 'pending' check (status in ('pending','verified','active','failed')),
  verification_token text not null default encode(gen_random_bytes(12), 'hex'),
  last_checked_at timestamptz,
  created_at timestamptz not null default now()
);
create index domains_site_idx on public.domains(site_id);

-- ---------------------------------------------------------------- leads & analytics
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  page_path text,
  name text,
  email text,
  phone text,
  message text,
  data jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index leads_site_idx on public.leads(site_id, created_at desc);
create index leads_workspace_idx on public.leads(workspace_id, created_at desc);

create table public.page_views (
  id bigint generated always as identity primary key,
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  path text not null,
  referrer_host text,
  device text check (device in ('desktop','tablet','mobile','bot','unknown')),
  visitor_hash text,
  event text not null default 'pageview' check (event in ('pageview','cta_click','form_submit')),
  created_at timestamptz not null default now()
);
create index page_views_site_time_idx on public.page_views(site_id, created_at desc);
create index page_views_ws_time_idx on public.page_views(workspace_id, created_at desc);

-- ---------------------------------------------------------------- AI usage & billing
create table public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  site_id uuid references public.sites(id) on delete set null,
  kind text not null check (kind in ('generate_prompt','generate_url','generate_image','edit')),
  model text not null,
  demo boolean not null default false,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_usd numeric(10,5) not null default 0,
  success boolean not null default true,
  error text,
  created_at timestamptz not null default now()
);
create index ai_usage_ws_time_idx on public.ai_usage(workspace_id, created_at desc);

create table public.subscriptions (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  plan_id text not null references public.plans(id),
  status text not null check (status in ('trialing','active','past_due','canceled','incomplete','unpaid')),
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  workspace_id uuid references public.workspaces(id) on delete cascade,
  action text not null,
  target text,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_log_ws_idx on public.audit_log(workspace_id, created_at desc);

create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.platform_settings(key, value) values
  ('ai', '{"model":"claude-opus-5-5","effort":"low"}');

-- ---------------------------------------------------------------- helper functions
create or replace function private.is_member(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workspace_members m where m.workspace_id = ws and m.user_id = auth.uid());
$$;

create or replace function private.has_role(ws uuid, roles text[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workspace_members m where m.workspace_id = ws and m.user_id = auth.uid() and m.role = any(roles));
$$;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

grant execute on all functions in schema private to authenticated, anon;

create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;

create trigger profiles_touch before update on public.profiles for each row execute function private.touch_updated_at();
create trigger workspaces_touch before update on public.workspaces for each row execute function private.touch_updated_at();
create trigger sites_touch before update on public.sites for each row execute function private.touch_updated_at();
create trigger plans_touch before update on public.plans for each row execute function private.touch_updated_at();

-- New user -> profile + personal workspace + owner membership
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare ws uuid; display text;
begin
  display := coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1));
  insert into public.workspaces(name, owner_id) values (left(display || '''s workspace', 80), new.id) returning id into ws;
  insert into public.workspace_members(workspace_id, user_id, role) values (ws, new.id, 'owner');
  insert into public.profiles(id, email, full_name, current_workspace_id) values (new.id, new.email, display, ws);
  return new;
end; $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Workspace created by a user through the app -> owner membership
create or replace function private.handle_new_workspace()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.workspace_members(workspace_id, user_id, role)
  values (new.id, new.owner_id, 'owner') on conflict do nothing;
  return new;
end; $$;
create trigger on_workspace_created after insert on public.workspaces
  for each row execute function private.handle_new_workspace();

-- Plan limit: number of non-archived websites per workspace (enforced in the database)
create or replace function private.enforce_site_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare lim integer; cnt integer;
begin
  select p.max_websites into lim from public.workspaces w join public.plans p on p.id = w.plan_id where w.id = new.workspace_id;
  select count(*) into cnt from public.sites s where s.workspace_id = new.workspace_id and s.status <> 'archived';
  if cnt >= coalesce(lim, 1) then
    raise exception 'PLAN_LIMIT: Your plan allows % website(s). Upgrade or archive a website to create another.', lim
      using errcode = 'P0001';
  end if;
  return new;
end; $$;
create trigger sites_limit before insert on public.sites for each row execute function private.enforce_site_limit();

-- Users must not escalate themselves to admin or change plan via the API
create or replace function private.protect_profile_columns()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.is_admin is distinct from old.is_admin and not private.is_admin() then
    raise exception 'Not allowed';
  end if;
  return new;
end; $$;
create trigger profiles_protect before update on public.profiles for each row execute function private.protect_profile_columns();

create or replace function private.protect_workspace_columns()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.plan_id is distinct from old.plan_id or new.owner_id is distinct from old.owner_id) and not private.is_admin() then
    raise exception 'Not allowed';
  end if;
  return new;
end; $$;
create trigger workspaces_protect before update on public.workspaces for each row execute function private.protect_workspace_columns();

-- ---------------------------------------------------------------- RLS
alter table public.plans enable row level security;
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invitations enable row level security;
alter table public.sites enable row level security;
alter table public.site_versions enable row level security;
alter table public.domains enable row level security;
alter table public.leads enable row level security;
alter table public.page_views enable row level security;
alter table public.ai_usage enable row level security;
alter table public.subscriptions enable row level security;
alter table public.audit_log enable row level security;
alter table public.platform_settings enable row level security;

-- plans: public read, admin write
create policy plans_read on public.plans for select to anon, authenticated using (active or (select private.is_admin()));
create policy plans_admin_write on public.plans for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- profiles
create policy profiles_self_read on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_admin()));
create policy profiles_self_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_admin_update on public.profiles for update to authenticated using ((select private.is_admin()));
-- teammates can see each other's names
create policy profiles_teammates_read on public.profiles for select to authenticated using (
  exists (select 1 from public.workspace_members a join public.workspace_members b on a.workspace_id = b.workspace_id
          where a.user_id = (select auth.uid()) and b.user_id = profiles.id));

-- workspaces
create policy ws_read on public.workspaces for select to authenticated using ((select private.is_member(id)) or (select private.is_admin()));
create policy ws_insert on public.workspaces for insert to authenticated with check (owner_id = (select auth.uid()) and plan_id = 'free');
create policy ws_update on public.workspaces for update to authenticated using ((select private.has_role(id, array['owner','admin'])) or (select private.is_admin()));
create policy ws_delete on public.workspaces for delete to authenticated using (owner_id = (select auth.uid()));

-- members
create policy wm_read on public.workspace_members for select to authenticated using ((select private.is_member(workspace_id)) or (select private.is_admin()));
create policy wm_manage on public.workspace_members for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin'])) and role <> 'owner')
  with check (role <> 'owner');
create policy wm_remove on public.workspace_members for delete to authenticated
  using (((select private.has_role(workspace_id, array['owner','admin'])) and role <> 'owner') or (user_id = (select auth.uid()) and role <> 'owner'));

-- invitations
create policy inv_read on public.workspace_invitations for select to authenticated using ((select private.has_role(workspace_id, array['owner','admin'])));
create policy inv_insert on public.workspace_invitations for insert to authenticated with check ((select private.has_role(workspace_id, array['owner','admin'])) and invited_by = (select auth.uid()));
create policy inv_delete on public.workspace_invitations for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin'])));

-- sites
create policy sites_read on public.sites for select to authenticated using ((select private.is_member(workspace_id)) or (select private.is_admin()));
create policy sites_insert on public.sites for insert to authenticated with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and created_by = (select auth.uid()));
create policy sites_update on public.sites for update to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor']))) with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy sites_delete on public.sites for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin'])));

-- versions
create policy sv_read on public.site_versions for select to authenticated using ((select private.is_member(workspace_id)));
create policy sv_insert on public.site_versions for insert to authenticated with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and created_by = (select auth.uid())
  and exists (select 1 from public.sites s where s.id = site_id and s.workspace_id = site_versions.workspace_id));

-- domains
create policy dom_read on public.domains for select to authenticated using ((select private.is_member(workspace_id)));
create policy dom_insert on public.domains for insert to authenticated with check ((select private.has_role(workspace_id, array['owner','admin']))
  and exists (select 1 from public.sites s where s.id = site_id and s.workspace_id = domains.workspace_id));
create policy dom_delete on public.domains for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin'])));

-- leads (inserted only via submit_lead function)
create policy leads_read on public.leads for select to authenticated using ((select private.is_member(workspace_id)));
create policy leads_update on public.leads for update to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy leads_delete on public.leads for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin'])));

-- page views (inserted only via track_event function)
create policy pv_read on public.page_views for select to authenticated using ((select private.is_member(workspace_id)) or (select private.is_admin()));

-- ai usage: read own workspace; inserted by server code as the signed-in user
create policy ai_read on public.ai_usage for select to authenticated using ((select private.is_member(workspace_id)) or (select private.is_admin()));
create policy ai_insert on public.ai_usage for insert to authenticated with check ((select private.is_member(workspace_id)) and user_id = (select auth.uid()));

-- subscriptions: read only (written by verified Stripe webhooks with the service role)
create policy subs_read on public.subscriptions for select to authenticated using ((select private.is_member(workspace_id)) or (select private.is_admin()));

-- audit log
create policy audit_read on public.audit_log for select to authenticated using ((select private.has_role(workspace_id, array['owner','admin'])) or (select private.is_admin()));
create policy audit_insert on public.audit_log for insert to authenticated with check (actor_id = (select auth.uid()) and (workspace_id is null or (select private.is_member(workspace_id))));

-- platform settings: admin only
create policy ps_admin on public.platform_settings for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------- public RPCs (visitors)
create or replace function public.get_published_site(p_slug text)
returns table (id uuid, name text, slug text, document jsonb, show_branding boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.name, s.slug, s.published, not p.remove_branding
  from public.sites s join public.workspaces w on w.id = s.workspace_id join public.plans p on p.id = w.plan_id
  where s.slug = lower(p_slug) and s.status = 'published' and s.published is not null;
$$;

create or replace function public.track_event(p_site uuid, p_path text, p_referrer_host text, p_device text, p_visitor_hash text, p_event text default 'pageview')
returns void language plpgsql security definer set search_path = '' as $$
declare ws uuid;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null then return; end if;
  insert into public.page_views(site_id, workspace_id, path, referrer_host, device, visitor_hash, event)
  values (p_site, ws, left(coalesce(p_path, '/'), 300), left(p_referrer_host, 200),
          case when p_device in ('desktop','tablet','mobile','bot') then p_device else 'unknown' end,
          left(p_visitor_hash, 64),
          case when p_event in ('pageview','cta_click','form_submit') then p_event else 'pageview' end);
end; $$;

create or replace function public.submit_lead(p_site uuid, p_path text, p_name text, p_email text, p_phone text, p_message text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare ws uuid; recent integer;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null then return false; end if;
  select count(*) into recent from public.leads l where l.site_id = p_site and l.created_at > now() - interval '10 minutes';
  if recent >= 30 then raise exception 'RATE_LIMIT'; end if;
  insert into public.leads(site_id, workspace_id, page_path, name, email, phone, message, data)
  values (p_site, ws, left(p_path, 300), left(p_name, 200), left(p_email, 254), left(p_phone, 50), left(p_message, 5000),
          case when pg_column_size(p_data) < 8000 then coalesce(p_data, '{}'::jsonb) else '{}'::jsonb end);
  return true;
end; $$;

revoke all on function public.get_published_site(text) from public;
revoke all on function public.track_event(uuid, text, text, text, text, text) from public;
revoke all on function public.submit_lead(uuid, text, text, text, text, text, jsonb) from public;
grant execute on function public.get_published_site(text) to anon, authenticated;
grant execute on function public.track_event(uuid, text, text, text, text, text) to anon, authenticated;
grant execute on function public.submit_lead(uuid, text, text, text, text, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------- authenticated RPCs
create or replace function public.accept_invitation(p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare inv public.workspace_invitations; my_email text;
begin
  select email into my_email from auth.users where id = auth.uid();
  select * into inv from public.workspace_invitations where token = p_token and accepted_at is null and expires_at > now();
  if inv.id is null then raise exception 'Invitation not found or expired'; end if;
  if lower(inv.email) <> lower(my_email) then raise exception 'This invitation was sent to a different email address'; end if;
  insert into public.workspace_members(workspace_id, user_id, role) values (inv.workspace_id, auth.uid(), inv.role)
    on conflict (workspace_id, user_id) do nothing;
  update public.workspace_invitations set accepted_at = now() where id = inv.id;
  update public.profiles set current_workspace_id = inv.workspace_id where id = auth.uid();
  return inv.workspace_id;
end; $$;
revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;

create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Not allowed'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'new_users_30d', (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'workspaces', (select count(*) from public.workspaces),
    'free_workspaces', (select count(*) from public.workspaces where plan_id = 'free'),
    'sites', (select count(*) from public.sites),
    'published_sites', (select count(*) from public.sites where status = 'published'),
    'active_subscriptions', (select count(*) from public.subscriptions where status in ('active','trialing')),
    'mrr_pennies', (select coalesce(sum(p.price_pennies), 0) from public.subscriptions s join public.plans p on p.id = s.plan_id where s.status in ('active','trialing')),
    'ai_requests_30d', (select count(*) from public.ai_usage where created_at > now() - interval '30 days'),
    'ai_cost_usd_30d', (select coalesce(sum(cost_usd), 0) from public.ai_usage where created_at > now() - interval '30 days'),
    'page_views_30d', (select count(*) from public.page_views where created_at > now() - interval '30 days'),
    'leads_30d', (select count(*) from public.leads where created_at > now() - interval '30 days')
  );
end; $$;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 5242880, array['image/png','image/jpeg','image/webp','image/gif','image/avif'])
on conflict (id) do nothing;

create policy "assets: members upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-assets' and (select private.has_role(((storage.foldername(name))[1])::uuid, array['owner','admin','editor'])));
create policy "assets: members delete" on storage.objects for delete to authenticated
  using (bucket_id = 'site-assets' and (select private.has_role(((storage.foldername(name))[1])::uuid, array['owner','admin','editor'])));
