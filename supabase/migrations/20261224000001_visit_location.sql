-- Where visitors are, roughly: country, city and coordinates rounded to about 10 km,
-- taken from the hosting platform's location headers. Powers the live globe on the dashboard.
alter table public.page_views
  add column if not exists country text check (country ~ '^[A-Z]{2}$'),
  add column if not exists city text,
  add column if not exists lat real check (lat between -90 and 90),
  add column if not exists lng real check (lng between -180 and 180);

create or replace function public.track_event_geo(p_site uuid, p_path text, p_referrer_host text, p_device text, p_visitor_hash text, p_event text,
  p_country text, p_city text, p_lat double precision, p_lng double precision)
returns void language plpgsql security definer set search_path = '' as $$
declare ws uuid;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null then return; end if;
  insert into public.page_views(site_id, workspace_id, path, referrer_host, device, visitor_hash, event, country, city, lat, lng)
  values (p_site, ws, left(coalesce(p_path, '/'), 300), left(p_referrer_host, 200),
          case when p_device in ('desktop','tablet','mobile','bot') then p_device else 'unknown' end,
          left(p_visitor_hash, 64),
          case when p_event in ('pageview','cta_click','form_submit') then p_event else 'pageview' end,
          case when upper(p_country) ~ '^[A-Z]{2}$' then upper(p_country) end,
          left(p_city, 80),
          case when p_lat between -90 and 90 and p_lng between -180 and 180 then round(p_lat::numeric, 1)::real end,
          case when p_lat between -90 and 90 and p_lng between -180 and 180 then round(p_lng::numeric, 1)::real end);
end; $$;

revoke all on function public.track_event_geo(uuid, text, text, text, text, text, text, text, double precision, double precision) from public;
grant execute on function public.track_event_geo(uuid, text, text, text, text, text, text, text, double precision, double precision) to anon, authenticated;
