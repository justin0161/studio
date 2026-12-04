-- Five apps that work together: Bookings, Reviews, Email Signups, Contacts and Automations.
-- Visitors only ever reach these tables through the security-definer functions at the end,
-- which check the website is published and the app is switched on. Every visitor action
-- (enquiry, booking, review, signup) then flows through private.after_event, which files the
-- person under Contacts and runs the website's automations.

create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------- tables
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null check (email = lower(email) and length(email) <= 254),
  name text check (length(name) <= 200),
  phone text check (length(phone) <= 50),
  stage text not null default 'new' check (stage in ('new','contacted','customer','vip','lost')),
  tags text[] not null default '{}' check (cardinality(tags) <= 20),
  sources text[] not null default '{}',
  notes text not null default '' check (length(notes) <= 5000),
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (site_id, email)
);
create index contacts_ws_idx on public.contacts(workspace_id, last_activity_at desc);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  service text not null check (length(service) between 1 and 80),
  minutes integer not null check (minutes between 5 and 600),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  name text not null check (length(name) <= 200),
  email text not null check (length(email) <= 254),
  phone text check (length(phone) <= 50),
  note text check (length(note) <= 2000),
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_site_time_idx on public.bookings(site_id, starts_at);
create index bookings_ws_idx on public.bookings(workspace_id, starts_at);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  name text not null check (length(name) <= 120),
  email text check (length(email) <= 254),
  body text not null check (length(body) <= 2000),
  reply text check (length(reply) <= 2000),
  status text not null default 'pending' check (status in ('pending','approved','hidden')),
  created_at timestamptz not null default now()
);
create index reviews_site_idx on public.reviews(site_id, created_at desc);
create index reviews_ws_idx on public.reviews(workspace_id);

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null check (email = lower(email) and length(email) <= 254),
  name text check (length(name) <= 200),
  source text check (length(source) <= 300),
  created_at timestamptz not null default now(),
  unique (site_id, email)
);
create index subscribers_ws_idx on public.subscribers(workspace_id);

create table public.automation_runs (
  id bigint generated always as identity primary key,
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  rule_id text not null,
  rule_name text not null,
  event text not null,
  subject text,
  ok boolean not null,
  detail text,
  created_at timestamptz not null default now()
);
create index automation_runs_site_idx on public.automation_runs(site_id, created_at desc);
create index automation_runs_ws_idx on public.automation_runs(workspace_id);

create trigger bookings_touch before update on public.bookings for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------- row level security
alter table public.contacts enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews enable row level security;
alter table public.subscribers enable row level security;
alter table public.automation_runs enable row level security;

create policy contacts_read on public.contacts for select to authenticated using ((select private.is_member(workspace_id)));
create policy contacts_insert on public.contacts for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy contacts_update on public.contacts for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy contacts_delete on public.contacts for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

create policy bookings_read on public.bookings for select to authenticated using ((select private.is_member(workspace_id)));
create policy bookings_update on public.bookings for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy bookings_delete on public.bookings for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

create policy reviews_read on public.reviews for select to authenticated using ((select private.is_member(workspace_id)));
create policy reviews_update on public.reviews for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy reviews_delete on public.reviews for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

create policy subscribers_read on public.subscribers for select to authenticated using ((select private.is_member(workspace_id)));
create policy subscribers_delete on public.subscribers for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

create policy automation_runs_read on public.automation_runs for select to authenticated using ((select private.is_member(workspace_id)));

-- ---------------------------------------------------------------- helpers
-- Settings of an app on a site, only while it is installed and switched on.
create or replace function private.app_settings(p_site uuid, p_app text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select a.settings from public.site_apps a where a.site_id = p_site and a.app_id = p_app and a.enabled;
$$;

-- Webhooks only go to well-known automation services over HTTPS, never to arbitrary hosts.
create or replace function private.webhook_allowed(p_url text)
returns boolean language sql immutable set search_path = '' as $$
  select p_url ~ '^https://(hooks\.slack\.com/services/|discord(app)?\.com/api/webhooks/|hooks\.zapier\.com/hooks/|hook\.[a-z0-9]+\.make\.com/|chat\.googleapis\.com/v1/spaces/|[a-z0-9-]+\.webhook\.office\.com/|[a-z0-9-]+\.m\.pipedream\.net/|[a-z0-9-]+\.app\.n8n\.cloud/webhook)[A-Za-z0-9._~:/?#@!$&''()*+,;=%-]*$'
     and length(p_url) <= 500;
$$;

-- Files a person under Contacts (when the Contacts app is on) and returns their contact id.
create or replace function private.upsert_contact(p_site uuid, p_ws uuid, p_email text, p_name text, p_phone text, p_source text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare cid uuid; e text := lower(trim(coalesce(p_email, '')));
begin
  if private.app_settings(p_site, 'contacts') is null or e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then return null; end if;
  insert into public.contacts as c (site_id, workspace_id, email, name, phone, sources)
  values (p_site, p_ws, left(e, 254), nullif(left(trim(coalesce(p_name, '')), 200), ''), nullif(left(trim(coalesce(p_phone, '')), 50), ''), array[p_source])
  on conflict (site_id, email) do update set
    name = coalesce(c.name, excluded.name),
    phone = coalesce(c.phone, excluded.phone),
    sources = case when p_source = any(c.sources) then c.sources else c.sources || p_source end,
    last_activity_at = now()
  returning c.id into cid;
  return cid;
end; $$;

-- The automation engine. A rule is { id, name, enabled, trigger, condition?, actions[] }.
-- Each rule runs independently; one failing rule never affects the visitor or the others.
create or replace function private.run_automations(p_site uuid, p_ws uuid, p_event text, p_contact uuid, p_ref uuid, p_data jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  cfg jsonb := private.app_settings(p_site, 'automations');
  rule jsonb; act jsonb; cond jsonb; done text[]; url text; body jsonb; summary text; site_name text;
  rating int := nullif(p_data->>'rating', '')::int;
begin
  if cfg is null or jsonb_typeof(cfg->'rules') <> 'array' then return; end if;
  select s.name into site_name from public.sites s where s.id = p_site;
  summary := case p_event
    when 'enquiry' then format('New enquiry from %s (%s): %s', p_data->>'name', p_data->>'email', left(coalesce(p_data->>'message', ''), 300))
    when 'booking' then format('New booking: %s for %s on %s (%s)', p_data->>'name', p_data->>'service', p_data->>'when', p_data->>'email')
    when 'review' then format('New %s-star review from %s: %s', p_data->>'rating', p_data->>'name', left(coalesce(p_data->>'body', ''), 300))
    when 'signup' then format('New email signup: %s', p_data->>'email')
    else p_event end;
  summary := format('[%s] %s', site_name, summary);

  for rule in select * from jsonb_array_elements(cfg->'rules') limit 25 loop
    continue when coalesce((rule->>'enabled')::boolean, false) is false or rule->>'trigger' is distinct from p_event;
    cond := rule->'condition';
    if cond is not null and jsonb_typeof(cond) = 'object' then
      continue when cond ? 'minRating' and (rating is null or rating < (cond->>'minRating')::int);
      continue when cond ? 'maxRating' and (rating is null or rating > (cond->>'maxRating')::int);
      continue when coalesce(cond->>'service', '') <> '' and lower(cond->>'service') is distinct from lower(p_data->>'service');
    end if;
    done := '{}';
    begin
      for act in select * from jsonb_array_elements(coalesce(rule->'actions', '[]'::jsonb)) limit 10 loop
        case act->>'type'
          when 'tag' then
            if p_contact is not null and coalesce(act->>'value', '') <> '' then
              update public.contacts set tags = case when left(act->>'value', 40) = any(tags) then tags else (tags || left(act->>'value', 40))[1:20] end where id = p_contact;
              done := done || format('tagged "%s"', left(act->>'value', 40));
            end if;
          when 'stage' then
            if p_contact is not null and act->>'value' in ('new','contacted','customer','vip','lost') then
              update public.contacts set stage = act->>'value' where id = p_contact;
              done := done || format('moved to %s', act->>'value');
            end if;
          when 'approve_review' then
            if p_event = 'review' then update public.reviews set status = 'approved' where id = p_ref; done := done || 'published the review'::text; end if;
          when 'confirm_booking' then
            if p_event = 'booking' then update public.bookings set status = 'confirmed' where id = p_ref; done := done || 'confirmed the booking'::text; end if;
          when 'webhook' then
            url := act->>'value';
            if private.webhook_allowed(url) then
              body := case
                when url like 'https://hooks.slack.com/%' or url like 'https://chat.googleapis.com/%' then jsonb_build_object('text', summary)
                when url ~ '^https://discord(app)?\.com/' then jsonb_build_object('content', left(summary, 1900))
                when url ~ '\.webhook\.office\.com/' then jsonb_build_object('text', summary)
                else jsonb_build_object('event', p_event, 'website', site_name, 'summary', summary, 'data', p_data, 'sent_at', now()) end;
              perform net.http_post(url := url, body := body, headers := '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds := 5000);
              done := done || ('sent to ' || split_part(split_part(url, '://', 2), '/', 1));
            else
              done := done || 'skipped a webhook address that is not allowed'::text;
            end if;
          else null;
        end case;
      end loop;
      insert into public.automation_runs(site_id, workspace_id, rule_id, rule_name, event, subject, ok, detail)
      values (p_site, p_ws, left(coalesce(rule->>'id', '?'), 40), left(coalesce(rule->>'name', 'Automation'), 80), p_event, left(coalesce(p_data->>'email', p_data->>'name'), 254), true,
              coalesce(nullif(array_to_string(done, ', '), ''), 'nothing to do'));
    exception when others then
      insert into public.automation_runs(site_id, workspace_id, rule_id, rule_name, event, subject, ok, detail)
      values (p_site, p_ws, left(coalesce(rule->>'id', '?'), 40), left(coalesce(rule->>'name', 'Automation'), 80), p_event, left(coalesce(p_data->>'email', p_data->>'name'), 254), false, left(sqlerrm, 300));
    end;
  end loop;
end; $$;

create or replace function private.after_event(p_site uuid, p_ws uuid, p_event text, p_ref uuid, p_data jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  begin
    cid := private.upsert_contact(p_site, p_ws, p_data->>'email', p_data->>'name', p_data->>'phone', p_event);
  exception when others then cid := null;
  end;
  perform private.run_automations(p_site, p_ws, p_event, cid, p_ref, p_data);
end; $$;

revoke all on function private.app_settings(uuid, text) from public, anon, authenticated;
revoke all on function private.upsert_contact(uuid, uuid, text, text, text, text) from public, anon, authenticated;
revoke all on function private.run_automations(uuid, uuid, text, uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function private.after_event(uuid, uuid, text, uuid, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------- visitor functions
-- Enquiries now also feed Contacts and Automations.
create or replace function public.submit_lead(p_site uuid, p_path text, p_name text, p_email text, p_phone text, p_message text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare ws uuid; recent integer; lid uuid;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null then return false; end if;
  select count(*) into recent from public.leads l where l.site_id = p_site and l.created_at > now() - interval '10 minutes';
  if recent >= 30 then raise exception 'RATE_LIMIT'; end if;
  insert into public.leads(site_id, workspace_id, page_path, name, email, phone, message, data)
  values (p_site, ws, left(p_path, 300), left(p_name, 200), left(p_email, 254), left(p_phone, 50), left(p_message, 5000),
          case when pg_column_size(p_data) < 8000 then coalesce(p_data, '{}'::jsonb) else '{}'::jsonb end)
  returning id into lid;
  perform private.after_event(p_site, ws, 'enquiry', lid, jsonb_build_object('name', left(p_name, 200), 'email', left(p_email, 254), 'phone', left(p_phone, 50), 'message', left(p_message, 1000), 'page', left(p_path, 300)));
  return true;
end; $$;

-- Times that are already taken, without any personal details.
create or replace function public.get_booking_busy(p_site uuid, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz) language sql stable security definer set search_path = '' as $$
  select b.starts_at, b.ends_at from public.bookings b join public.sites s on s.id = b.site_id
  where b.site_id = p_site and s.status = 'published' and b.status in ('pending','confirmed')
    and b.starts_at < p_to and b.ends_at > p_from and p_to - p_from <= interval '62 days'
  order by b.starts_at limit 2000;
$$;

create or replace function public.submit_booking(p_site uuid, p_service text, p_starts timestamptz, p_name text, p_email text, p_phone text, p_note text)
returns text language plpgsql security definer set search_path = '' as $$
declare ws uuid; cfg jsonb := private.app_settings(p_site, 'bookings'); svc jsonb; v_mins int; bid uuid; st text := 'pending'; recent int; ends timestamptz; tz text;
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
  -- One booking at a time per website: lock, then check the slot is still free.
  perform pg_advisory_xact_lock(hashtextextended(p_site::text, 7));
  if exists (select 1 from public.bookings b where b.site_id = p_site and b.status in ('pending','confirmed') and b.starts_at < ends and b.ends_at > p_starts) then
    return 'taken';
  end if;
  if coalesce((cfg->>'autoConfirm')::boolean, false) then st := 'confirmed'; end if;
  insert into public.bookings(site_id, workspace_id, service, minutes, starts_at, ends_at, name, email, phone, note, status)
  values (p_site, ws, left(p_service, 80), v_mins, p_starts, ends, left(trim(p_name), 200), left(lower(trim(p_email)), 254), nullif(left(trim(coalesce(p_phone, '')), 50), ''), nullif(left(trim(coalesce(p_note, '')), 2000), ''), st)
  returning id into bid;
  tz := coalesce((select z.name from pg_catalog.pg_timezone_names z where z.name = cfg->>'timezone' limit 1), 'UTC');
  perform private.after_event(p_site, ws, 'booking', bid, jsonb_build_object('name', left(trim(p_name), 200), 'email', lower(trim(p_email)), 'phone', left(p_phone, 50), 'service', left(p_service, 80), 'minutes', v_mins,
    'starts_at', p_starts, 'when', to_char(p_starts at time zone tz, 'Dy DD Mon, HH24:MI'), 'note', left(p_note, 500)));
  select b.status into st from public.bookings b where b.id = bid;
  return st;
end; $$;

create or replace function public.submit_review(p_site uuid, p_rating int, p_name text, p_email text, p_body text)
returns text language plpgsql security definer set search_path = '' as $$
declare ws uuid; cfg jsonb := private.app_settings(p_site, 'reviews'); rid uuid; st text := 'pending'; recent int; auto text;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null or cfg is null then return 'closed'; end if;
  if p_rating not between 1 and 5 or coalesce(trim(p_name), '') = '' or coalesce(trim(p_body), '') = '' then return 'invalid'; end if;
  if coalesce(p_email, '') <> '' and p_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then return 'invalid'; end if;
  select count(*) into recent from public.reviews r where r.site_id = p_site and r.created_at > now() - interval '10 minutes';
  if recent >= 10 then raise exception 'RATE_LIMIT'; end if;
  auto := coalesce(cfg->>'autoApprove', 'none');
  if auto = 'all' or (auto = '4' and p_rating >= 4) then st := 'approved'; end if;
  insert into public.reviews(site_id, workspace_id, rating, name, email, body, status)
  values (p_site, ws, p_rating, left(trim(p_name), 120), nullif(left(lower(trim(coalesce(p_email, ''))), 254), ''), left(trim(p_body), 2000), st)
  returning id into rid;
  perform private.after_event(p_site, ws, 'review', rid, jsonb_build_object('name', left(trim(p_name), 120), 'email', nullif(lower(trim(coalesce(p_email, ''))), ''), 'rating', p_rating, 'body', left(p_body, 500)));
  select r.status into st from public.reviews r where r.id = rid;
  return st;
end; $$;

create or replace function public.get_published_reviews(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  with s as (select id from public.sites where slug = lower(p_slug) and status = 'published' and published is not null),
  rv as (select v.* from public.reviews v join s on s.id = v.site_id where v.status = 'approved' and private.app_settings(v.site_id, 'reviews') is not null)
  select jsonb_build_object(
    'count', (select count(*) from rv),
    'average', (select round(avg(rating)::numeric, 1) from rv),
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'rating', x.rating, 'body', x.body, 'reply', x.reply, 'date', x.created_at) order by x.created_at desc)
                      from (select * from rv order by created_at desc limit 30) x), '[]'::jsonb));
$$;

create or replace function public.subscribe(p_site uuid, p_email text, p_name text, p_path text)
returns text language plpgsql security definer set search_path = '' as $$
declare ws uuid; e text := lower(trim(coalesce(p_email, ''))); sid uuid; recent int;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null or private.app_settings(p_site, 'signups') is null then return 'closed'; end if;
  if e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(e) > 254 then return 'invalid'; end if;
  select count(*) into recent from public.subscribers x where x.site_id = p_site and x.created_at > now() - interval '10 minutes';
  if recent >= 60 then raise exception 'RATE_LIMIT'; end if;
  insert into public.subscribers(site_id, workspace_id, email, name, source)
  values (p_site, ws, e, nullif(left(trim(coalesce(p_name, '')), 200), ''), left(p_path, 300))
  on conflict (site_id, email) do nothing returning id into sid;
  if sid is null then return 'already'; end if;
  perform private.after_event(p_site, ws, 'signup', sid, jsonb_build_object('email', e, 'name', nullif(trim(coalesce(p_name, '')), ''), 'page', left(p_path, 300)));
  return 'ok';
end; $$;

-- Visitors get settings only for apps that show something on the website. Contacts and
-- Automations (which can hold private webhook addresses) are never sent to browsers.
create or replace function public.get_published_apps(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(a.app_id, a.settings), '{}'::jsonb)
  from public.site_apps a join public.sites s on s.id = a.site_id
  where s.slug = lower(p_slug) and s.status = 'published' and s.published is not null and a.enabled
    and a.app_id in ('seo', 'bookings', 'reviews', 'signups');
$$;

-- When Contacts is installed, bring in everyone who has already been in touch.
create or replace function public.backfill_contacts(p_site uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare ws uuid; n int;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site;
  if ws is null or not private.has_role(ws, array['owner','admin','editor']) then raise exception 'FORBIDDEN'; end if;
  with people as (
    select lower(trim(email)) e, name, phone, 'enquiry' src, created_at from public.leads where site_id = p_site
    union all select lower(email), name, phone, 'booking', created_at from public.bookings where site_id = p_site
    union all select lower(email), name, null, 'review', created_at from public.reviews where site_id = p_site and email is not null
    union all select email, name, null, 'signup', created_at from public.subscribers where site_id = p_site
  ), valid as (select * from people where e ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' and length(e) <= 254)
  insert into public.contacts(site_id, workspace_id, email, name, phone, sources, last_activity_at, created_at)
  select p_site, ws, e, left((array_agg(name order by created_at desc) filter (where name is not null))[1], 200),
         left((array_agg(phone order by created_at desc) filter (where phone is not null and phone <> ''))[1], 50),
         array_agg(distinct src), max(created_at), min(created_at)
  from valid group by e
  on conflict (site_id, email) do nothing;
  get diagnostics n = row_count;
  return n;
end; $$;

revoke all on function public.get_booking_busy(uuid, timestamptz, timestamptz) from public;
revoke all on function public.submit_booking(uuid, text, timestamptz, text, text, text, text) from public;
revoke all on function public.submit_review(uuid, int, text, text, text) from public;
revoke all on function public.get_published_reviews(text) from public;
revoke all on function public.subscribe(uuid, text, text, text) from public;
revoke all on function public.backfill_contacts(uuid) from public, anon;
grant execute on function public.get_booking_busy(uuid, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.submit_booking(uuid, text, timestamptz, text, text, text, text) to anon, authenticated;
grant execute on function public.submit_review(uuid, int, text, text, text) to anon, authenticated;
grant execute on function public.get_published_reviews(text) to anon, authenticated;
grant execute on function public.subscribe(uuid, text, text, text) to anon, authenticated;
grant execute on function public.backfill_contacts(uuid) to authenticated;
