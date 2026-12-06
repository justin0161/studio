-- Site-builder apps: Online Store, Directory, Property Listings, SaaS Kit, Events and Careers.
-- Owners manage their products, listings, properties, roadmap, changelog, events and jobs as
-- app_items. Visitors only ever reach these tables through the security-definer functions
-- below, which check the website is published and the app is switched on, recompute every
-- price on the server and keep stock and event places exact under load.

-- ---------------------------------------------------------------- tables
create table public.app_items (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  app_id text not null check (app_id in ('store','directory','properties','saas','events','jobs')),
  kind text not null check (kind in ('product','listing','property','roadmap','changelog','event','job')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  status text not null default 'draft' check (status in ('draft','published','pending','hidden')),
  featured boolean not null default false,
  sort integer not null default 0,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 65536),
  stock integer check (stock is null or stock between 0 and 1000000),
  capacity integer check (capacity is null or capacity between 1 and 100000),
  taken integer not null default 0 check (taken >= 0),
  votes integer not null default 0 check (votes >= 0),
  submitter_email text check (length(submitter_email) <= 254),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site_id, kind, slug)
);
create index app_items_site_idx on public.app_items(site_id, app_id, status);
create index app_items_ws_idx on public.app_items(workspace_id);
create trigger app_items_touch before update on public.app_items for each row execute function private.touch_updated_at();

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  number integer not null,
  status text not null default 'new' check (status in ('new','paid','fulfilled','cancelled')),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  subtotal numeric(12,2) not null check (subtotal >= 0),
  shipping numeric(12,2) not null default 0 check (shipping >= 0),
  total numeric(12,2) not null check (total >= 0),
  shipping_method text check (length(shipping_method) <= 80),
  payment_method text check (length(payment_method) <= 80),
  name text not null check (length(name) <= 200),
  email text not null check (length(email) <= 254),
  phone text check (length(phone) <= 50),
  address text check (length(address) <= 1000),
  note text check (length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site_id, number)
);
create index orders_ws_idx on public.orders(workspace_id, created_at desc);
create trigger orders_touch before update on public.orders for each row execute function private.touch_updated_at();

create table public.event_rsvps (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  item_id uuid not null references public.app_items(id) on delete cascade,
  name text not null check (length(name) <= 200),
  email text not null check (length(email) <= 254),
  guests integer not null default 1 check (guests between 1 and 10),
  status text not null default 'going' check (status in ('going','cancelled')),
  created_at timestamptz not null default now(),
  unique (item_id, email)
);
create index event_rsvps_ws_idx on public.event_rsvps(workspace_id);
create index event_rsvps_site_idx on public.event_rsvps(site_id, created_at);

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null check (email = lower(email) and length(email) <= 254),
  name text check (length(name) <= 200),
  code text not null unique check (code ~ '^[a-z0-9]{8}$'),
  referred_by uuid references public.waitlist(id) on delete set null,
  referrals integer not null default 0 check (referrals >= 0),
  created_at timestamptz not null default now(),
  unique (site_id, email)
);
create index waitlist_site_idx on public.waitlist(site_id, created_at);
create index waitlist_ws_idx on public.waitlist(workspace_id);
create index waitlist_ref_idx on public.waitlist(referred_by);

create table public.roadmap_votes (
  item_id uuid not null references public.app_items(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,
  voter uuid not null,
  created_at timestamptz not null default now(),
  primary key (item_id, voter)
);
create index roadmap_votes_site_idx on public.roadmap_votes(site_id, created_at);

-- ---------------------------------------------------------------- row level security
alter table public.app_items enable row level security;
alter table public.orders enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.waitlist enable row level security;
alter table public.roadmap_votes enable row level security; -- reached only through vote_roadmap

create policy app_items_read on public.app_items for select to authenticated using ((select private.is_member(workspace_id)));
create policy app_items_insert on public.app_items for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy app_items_update on public.app_items for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy app_items_delete on public.app_items for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

-- Order status changes go through set_order_status so stock is put back on cancellation.
create policy orders_read on public.orders for select to authenticated using ((select private.is_member(workspace_id)));
create policy orders_delete on public.orders for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy event_rsvps_read on public.event_rsvps for select to authenticated using ((select private.is_member(workspace_id)));
create policy waitlist_read on public.waitlist for select to authenticated using ((select private.is_member(workspace_id)));
create policy waitlist_delete on public.waitlist for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

-- ---------------------------------------------------------------- helpers
create or replace function private.slugify(p text)
returns text language sql immutable set search_path = '' as $$
  select coalesce(nullif(left(trim(both '-' from regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]+', '-', 'g')), 60), ''), 'item');
$$;

create or replace function private.clean_text(p text, n int)
returns text language sql immutable set search_path = '' as $$
  select nullif(left(trim(coalesce(p, '')), n), '');
$$;

create or replace function private.clean_url(p text)
returns text language sql immutable set search_path = '' as $$
  select case when trim(coalesce(p, '')) ~ '^https?://[^\s<>"]+$' and length(trim(p)) <= 500 then trim(p) end;
$$;

-- Where someone is on a waitlist: each friend who joins through their link moves them up 3 places.
create or replace function private.waitlist_place(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with me as (select site_id from public.waitlist where id = p_id),
  ranked as (
    select w.id, w.created_at, (row_number() over (order by w.created_at, w.id)) - 3 * w.referrals as score
    from public.waitlist w where w.site_id = (select site_id from me)
  ),
  placed as (select id, row_number() over (order by score, created_at, id) as place from ranked)
  select jsonb_build_object('position', (select place from placed where id = p_id), 'total', (select count(*) from ranked),
    'referrals', (select referrals from public.waitlist where id = p_id), 'code', (select code from public.waitlist where id = p_id));
$$;

revoke all on function private.slugify(text) from public, anon, authenticated;
revoke all on function private.clean_text(text, int) from public, anon, authenticated;
revoke all on function private.clean_url(text) from public, anon, authenticated;
revoke all on function private.waitlist_place(uuid) from public, anon, authenticated;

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
    when 'order' then format('New order #%s from %s (%s): %s %s', p_data->>'number', p_data->>'name', p_data->>'email', p_data->>'currency', p_data->>'total')
    when 'rsvp' then format('New RSVP: %s (%s) for %s, %s guest(s)', p_data->>'name', p_data->>'email', p_data->>'event', p_data->>'guests')
    when 'listing' then format('New directory listing to review: %s (%s)', p_data->>'name', p_data->>'email')
    when 'waitlist' then format('New waitlist signup: %s', p_data->>'email')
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

