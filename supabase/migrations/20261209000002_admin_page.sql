-- The admin page: visits to Caspa Studio's own pages (the marketing site) and a private media library.
-- Both are readable and writable by platform admins only.

-- ---------------------------------------------------------------- visits to our own site
create table if not exists public.site_visits (
  id bigint generated always as identity primary key,
  path text not null,
  referrer_host text,
  device text not null default 'unknown' check (device in ('desktop','tablet','mobile','unknown')),
  country text check (country ~ '^[A-Z]{2}$'),
  visitor_hash text,
  created_at timestamptz not null default now()
);
create index if not exists site_visits_time_idx on public.site_visits(created_at desc);
alter table public.site_visits enable row level security;
drop policy if exists site_visits_admin_read on public.site_visits;
create policy site_visits_admin_read on public.site_visits for select to authenticated using ((select private.is_admin()));

-- Called by /api/visit (anyone can record a visit, nobody but admins can read them).
create or replace function public.track_site_visit(p_path text, p_referrer_host text, p_device text, p_country text, p_visitor_hash text)
returns void language plpgsql security definer set search_path = '' as $$
declare recent integer;
begin
  if p_visitor_hash is not null then
    select count(*) into recent from public.site_visits v where v.visitor_hash = p_visitor_hash and v.created_at > now() - interval '1 minute';
    if recent >= 30 then return; end if;
  end if;
  insert into public.site_visits(path, referrer_host, device, country, visitor_hash)
  values (left(coalesce(p_path, '/'), 300), left(p_referrer_host, 200),
          case when p_device in ('desktop','tablet','mobile') then p_device else 'unknown' end,
          case when p_country ~ '^[A-Z]{2}$' then p_country else null end,
          left(p_visitor_hash, 64));
end; $$;
revoke all on function public.track_site_visit(text, text, text, text, text) from public;
grant execute on function public.track_site_visit(text, text, text, text, text) to anon, authenticated;

-- Everything the admin page charts, in one call.
create or replace function public.admin_command_stats(p_days integer default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare since timestamptz; d integer;
begin
  if not private.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  d := greatest(1, least(coalesce(p_days, 30), 365));
  since := date_trunc('day', now()) - make_interval(days => d - 1);
  return jsonb_build_object(
    'days', d,
    'visits', (select count(*) from public.site_visits where created_at >= since),
    'visitors', (select count(distinct visitor_hash) from public.site_visits where created_at >= since),
    'visits_today', (select count(*) from public.site_visits where created_at >= date_trunc('day', now())),
    'visits_hour', (select count(*) from public.site_visits where created_at >= now() - interval '1 hour'),
    'per_day', (select coalesce(jsonb_agg(jsonb_build_object('day', g.day, 'visits', coalesce(v.n, 0), 'site_views', coalesce(p.n, 0)) order by g.day), '[]'::jsonb)
      from (select generate_series(since, date_trunc('day', now()), interval '1 day')::date as day) g
      left join (select created_at::date as day, count(*) n from public.site_visits where created_at >= since group by 1) v on v.day = g.day
      left join (select created_at::date as day, count(*) n from public.page_views where event = 'pageview' and created_at >= since group by 1) p on p.day = g.day),
    'top_pages', (select coalesce(jsonb_agg(jsonb_build_object('label', path, 'n', n)), '[]'::jsonb) from (select path, count(*) n from public.site_visits where created_at >= since group by 1 order by 2 desc limit 8) t),
    'top_referrers', (select coalesce(jsonb_agg(jsonb_build_object('label', referrer_host, 'n', n)), '[]'::jsonb) from (select referrer_host, count(*) n from public.site_visits where created_at >= since and referrer_host is not null group by 1 order by 2 desc limit 8) t),
    'countries', (select coalesce(jsonb_agg(jsonb_build_object('code', country, 'n', n)), '[]'::jsonb) from (select country, count(*) n from public.site_visits where created_at >= since and country is not null group by 1 order by 2 desc limit 60) t),
    'devices', (select coalesce(jsonb_object_agg(device, n), '{}'::jsonb) from (select device, count(*) n from public.site_visits where created_at >= since group by 1) t),
    'site_views', (select count(*) from public.page_views where event = 'pageview' and created_at >= since),
    'users', (select count(*) from public.profiles),
    'new_users', (select count(*) from public.profiles where created_at >= since),
    'websites', (select count(*) from public.sites where status <> 'archived'),
    'published', (select count(*) from public.sites where status = 'published'),
    'leads', (select count(*) from public.leads where created_at >= since),
    'recent', (select coalesce(jsonb_agg(jsonb_build_object('path', path, 'country', country, 'device', device, 'at', created_at)), '[]'::jsonb) from (select path, country, device, created_at from public.site_visits order by created_at desc limit 12) t)
  );
end; $$;
revoke all on function public.admin_command_stats(integer) from public;
grant execute on function public.admin_command_stats(integer) to authenticated;

-- ---------------------------------------------------------------- media library
create table if not exists public.admin_media (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  name text not null check (char_length(name) between 1 and 300),
  mime text not null,
  size bigint not null check (size >= 0),
  tags text[] not null default '{}',
  width integer,
  height integer,
  duration real,
  uploaded_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists admin_media_time_idx on public.admin_media(created_at desc);
alter table public.admin_media enable row level security;
drop policy if exists admin_media_all on public.admin_media;
create policy admin_media_all on public.admin_media for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

insert into storage.buckets (id, name, public)
values ('admin-media', 'admin-media', false)
on conflict (id) do update set public = false;

drop policy if exists admin_media_read on storage.objects;
drop policy if exists admin_media_insert on storage.objects;
drop policy if exists admin_media_update on storage.objects;
drop policy if exists admin_media_delete on storage.objects;
create policy admin_media_read on storage.objects for select to authenticated using (bucket_id = 'admin-media' and (select private.is_admin()));
create policy admin_media_insert on storage.objects for insert to authenticated with check (bucket_id = 'admin-media' and (select private.is_admin()));
create policy admin_media_update on storage.objects for update to authenticated using (bucket_id = 'admin-media' and (select private.is_admin()));
create policy admin_media_delete on storage.objects for delete to authenticated using (bucket_id = 'admin-media' and (select private.is_admin()));
