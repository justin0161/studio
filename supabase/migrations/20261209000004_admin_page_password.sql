-- The admin page can also open with its own password: the server then reads the stats with the
-- service role key (server-only), so the stats function accepts that role as well as signed-in admins.
create or replace function public.admin_command_stats(p_days integer default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare since timestamptz; d integer;
begin
  if not (private.is_admin() or coalesce(auth.role(), '') = 'service_role') then raise exception 'Not allowed' using errcode = '42501'; end if;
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
grant execute on function public.admin_command_stats(integer) to service_role;
