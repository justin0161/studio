-- The calendar: any day can be given special hours, marked closed or marked busy, with a note.
-- Dot reads it before she replies, and the website's booking form never offers those days.
create table public.calendar_days (
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  day date not null,
  status text not null check (status in ('open','closed','busy')),
  from_time text not null default '09:00' check (from_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  to_time text not null default '17:00' check (to_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  note text not null default '' check (length(note) <= 200),
  updated_at timestamptz not null default now(),
  primary key (site_id, day)
);
create index calendar_days_workspace_idx on public.calendar_days(workspace_id, day);
alter table public.calendar_days enable row level security;
create policy calendar_days_read on public.calendar_days for select to authenticated using ((select private.is_member(workspace_id)));
create policy calendar_days_insert on public.calendar_days for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy calendar_days_update on public.calendar_days for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy calendar_days_delete on public.calendar_days for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

-- Owners can put appointments in the calendar themselves (phone bookings, walk-ins).
create policy bookings_insert on public.bookings for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));

-- The booking form on a published website: which days are different, without the private notes.
create or replace function public.get_calendar_days(p_site uuid, p_from date, p_to date)
returns table (day date, status text, from_time text, to_time text) language sql stable security definer set search_path = '' as $$
  select c.day, c.status, c.from_time, c.to_time from public.calendar_days c join public.sites s on s.id = c.site_id
  where c.site_id = p_site and s.status = 'published' and c.day between p_from and p_to and p_to - p_from <= 92
  order by c.day limit 100;
$$;
revoke all on function public.get_calendar_days(uuid, date, date) from public;
grant execute on function public.get_calendar_days(uuid, date, date) to anon, authenticated;

-- Bookings also respect the calendar: nothing on a closed or busy day, and special hours are kept to.
create or replace function public.submit_booking(p_site uuid, p_service text, p_starts timestamptz, p_name text, p_email text, p_phone text, p_note text)
returns text language plpgsql security definer set search_path = '' as $$
declare ws uuid; cfg jsonb := private.app_settings(p_site, 'bookings'); svc jsonb; v_mins int; bid uuid; st text := 'pending'; recent int; ends timestamptz; tz text;
  cal record; local_start timestamp; local_end timestamp;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null or cfg is null then return 'closed'; end if;
  select x into svc from jsonb_array_elements(coalesce(cfg->'services', '[]'::jsonb)) x where x->>'name' = p_service limit 1;
  if svc is null then return 'invalid'; end if;
  v_mins := least(greatest(coalesce((svc->>'minutes')::int, 30), 5), 600);
  if p_starts < now() + make_interval(hours => coalesce((cfg->>'noticeHours')::int, 0))
     or p_starts > now() + make_interval(days => least(coalesce((cfg->>'daysAhead')::int, 30), 60) + 1) then return 'invalid'; end if;
  if coalesce(trim(p_name), '') = '' or p_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then return 'invalid'; end if;
  select count(*) into recent from public.bookings b where b.site_id = p_site and b.created_at > now() - interval '10 minutes';
  if recent >= 20 then raise exception 'RATE_LIMIT'; end if;
  ends := p_starts + v_mins * interval '1 minute';
  tz := coalesce((select z.name from pg_catalog.pg_timezone_names z where z.name = cfg->>'timezone' limit 1), 'UTC');
  local_start := p_starts at time zone tz;
  local_end := ends at time zone tz;
  select c.status, c.from_time, c.to_time into cal from public.calendar_days c where c.site_id = p_site and c.day = local_start::date;
  if found then
    if cal.status <> 'open' then return 'taken'; end if;
    if local_start::time < cal.from_time::time or local_end::time > cal.to_time::time or local_end::date <> local_start::date then return 'taken'; end if;
  end if;
  -- One booking at a time per website: lock, then check the slot is still free.
  perform pg_advisory_xact_lock(hashtextextended(p_site::text, 7));
  if exists (select 1 from public.bookings b where b.site_id = p_site and b.status in ('pending','confirmed') and b.starts_at < ends and b.ends_at > p_starts) then
    return 'taken';
  end if;
  if coalesce((cfg->>'autoConfirm')::boolean, false) then st := 'confirmed'; end if;
  insert into public.bookings(site_id, workspace_id, service, minutes, starts_at, ends_at, name, email, phone, note, status)
  values (p_site, ws, left(p_service, 80), v_mins, p_starts, ends, left(trim(p_name), 200), left(lower(trim(p_email)), 254), nullif(left(trim(coalesce(p_phone, '')), 50), ''), nullif(left(trim(coalesce(p_note, '')), 2000), ''), st)
  returning id into bid;
  perform private.after_event(p_site, ws, 'booking', bid, jsonb_build_object('name', left(trim(p_name), 200), 'email', lower(trim(p_email)), 'phone', left(p_phone, 50), 'service', left(p_service, 80), 'minutes', v_mins,
    'starts_at', p_starts, 'when', to_char(p_starts at time zone tz, 'Dy DD Mon, HH24:MI'), 'note', left(p_note, 500)));
  select b.status into st from public.bookings b where b.id = bid;
  return st;
end; $$;
revoke all on function public.submit_booking(uuid, text, timestamptz, text, text, text, text) from public;
grant execute on function public.submit_booking(uuid, text, timestamptz, text, text, text, text) to anon, authenticated;
