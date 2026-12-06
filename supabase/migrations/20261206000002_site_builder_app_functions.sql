-- Visitor and owner functions for the site-builder apps (see 20261206000001_site_builder_apps.sql).
-- ---------------------------------------------------------------- reading
-- Published items of a switched-on app, without anything private: no submitter emails, and an
-- online event's joining link is only ever given to people who RSVP.
create or replace function public.get_app_items(p_slug text, p_app text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', i.id, 'kind', i.kind, 'slug', i.slug, 'featured', i.featured, 'sort', i.sort,
      'data', case when i.kind = 'event' then i.data - 'link' else i.data end,
      'stock', i.stock, 'capacity', i.capacity, 'taken', i.taken, 'votes', i.votes, 'created_at', i.created_at, 'updated_at', i.updated_at)
    order by i.featured desc, i.sort, i.created_at desc), '[]'::jsonb)
  from public.app_items i
  join public.sites s on s.id = i.site_id
  join public.site_apps a on a.site_id = s.id and a.app_id = i.app_id and a.enabled
  where s.slug = lower(p_slug) and s.status = 'published' and s.published is not null
    and i.app_id = p_app and i.status = 'published';
$$;

-- Visitors get settings only for apps that show something on the website. Contacts and
-- Automations (which can hold private webhook addresses) are never sent to browsers.
create or replace function public.get_published_apps(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(a.app_id, a.settings), '{}'::jsonb)
  from public.site_apps a join public.sites s on s.id = a.site_id
  where s.slug = lower(p_slug) and s.status = 'published' and s.published is not null and a.enabled
    and a.app_id in ('seo', 'bookings', 'reviews', 'signups', 'store', 'directory', 'properties', 'saas', 'events', 'jobs');
$$;

-- ---------------------------------------------------------------- store
-- Places an order. Prices come from the products, never from the browser; stock is checked and
-- taken in the same transaction, so two people can't buy the last one. Any problem raises
-- ORDER:<reason>:<detail> and rolls everything back.
create or replace function public.place_order(p_site uuid, p_items jsonb, p_shipping text, p_payment text,
  p_name text, p_email text, p_phone text, p_address text, p_note text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  ws uuid; cfg jsonb := private.app_settings(p_site, 'store'); it jsonb; prod public.app_items; qty int; choice text; price numeric;
  lines jsonb := '[]'::jsonb; sub numeric := 0; ship numeric := 0; ship_m jsonb; pay jsonb; num int; oid uuid; cur text; recent int;
  e text := lower(trim(coalesce(p_email, ''))); free_over numeric;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null or cfg is null then raise exception 'ORDER:closed:'; end if;
  if coalesce(trim(p_name), '') = '' or e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(e) > 254 then raise exception 'ORDER:details:'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 50 then raise exception 'ORDER:empty:'; end if;
  select count(*) into recent from public.orders o where o.site_id = p_site and o.created_at > now() - interval '10 minutes';
  if recent >= 30 then raise exception 'RATE_LIMIT'; end if;
  cur := case when cfg->>'currency' ~ '^[A-Z]{3}$' then cfg->>'currency' else 'GBP' end;
  perform pg_advisory_xact_lock(hashtextextended(p_site::text, 11));

  for it in select * from jsonb_array_elements(p_items) loop
    qty := case when it->>'qty' ~ '^\d{1,3}$' then (it->>'qty')::int else 0 end;
    if qty < 1 or qty > 99 or coalesce(it->>'id', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'ORDER:invalid:'; end if;
    select * into prod from public.app_items i
      where i.id = (it->>'id')::uuid and i.site_id = p_site and i.app_id = 'store' and i.kind = 'product' and i.status = 'published' for update;
    if not found or coalesce(prod.data->>'price', '') !~ '^\d{1,7}(\.\d{1,2})?$' then raise exception 'ORDER:gone:%', coalesce(left(it->>'title', 80), ''); end if;
    price := (prod.data->>'price')::numeric;
    choice := nullif(left(trim(coalesce(it->>'choice', '')), 60), '');
    if jsonb_typeof(prod.data->'choices') = 'array' and jsonb_array_length(prod.data->'choices') > 0 then
      if choice is null or not (prod.data->'choices' ? choice) then raise exception 'ORDER:choice:%', left(prod.data->>'title', 80); end if;
    else
      choice := null;
    end if;
    if prod.stock is not null then
      if prod.stock < qty then raise exception 'ORDER:stock:%|%', left(prod.data->>'title', 80), prod.stock; end if;
      update public.app_items set stock = stock - qty where id = prod.id;
    end if;
    lines := lines || jsonb_build_object('id', prod.id, 'title', left(prod.data->>'title', 120), 'choice', choice, 'qty', qty, 'price', price,
      'image', case when jsonb_typeof(prod.data->'images') = 'array' then prod.data->'images'->>0 end);
    sub := sub + price * qty;
  end loop;

  if jsonb_typeof(cfg->'shipping') = 'array' and jsonb_array_length(cfg->'shipping') > 0 then
    select x into ship_m from jsonb_array_elements(cfg->'shipping') x where x->>'name' = p_shipping limit 1;
    if ship_m is null then raise exception 'ORDER:shipping:'; end if;
    ship := case when ship_m->>'price' ~ '^\d{1,7}(\.\d{1,2})?$' then (ship_m->>'price')::numeric else 0 end;
    free_over := case when cfg->>'freeOver' ~ '^\d{1,7}(\.\d{1,2})?$' then (cfg->>'freeOver')::numeric end;
    if free_over is not null and free_over > 0 and sub >= free_over then ship := 0; end if;
    if coalesce((ship_m->>'address')::boolean, false) and coalesce(trim(p_address), '') = '' then raise exception 'ORDER:address:'; end if;
  end if;
  select x into pay from jsonb_array_elements(coalesce(cfg->'payments', '[]'::jsonb)) x
    where x->>'id' = p_payment and coalesce((x->>'on')::boolean, false) limit 1;
  if pay is null then raise exception 'ORDER:payment:'; end if;

  select coalesce(max(o.number), 1000) + 1 into num from public.orders o where o.site_id = p_site;
  insert into public.orders(site_id, workspace_id, number, items, currency, subtotal, shipping, total, shipping_method, payment_method, name, email, phone, address, note)
  values (p_site, ws, num, lines, cur, sub, ship, sub + ship, left(ship_m->>'name', 80), left(pay->>'label', 80),
          left(trim(p_name), 200), e, private.clean_text(p_phone, 50), private.clean_text(p_address, 1000), private.clean_text(p_note, 2000))
  returning id into oid;
  perform private.after_event(p_site, ws, 'order', oid, jsonb_build_object('name', left(trim(p_name), 200), 'email', e, 'phone', left(p_phone, 50),
    'number', num, 'total', to_char(sub + ship, 'FM9999999990.00'), 'currency', cur, 'items', jsonb_array_length(lines)));
  return jsonb_build_object('ok', true, 'number', num, 'subtotal', sub, 'shipping', ship, 'total', sub + ship, 'currency', cur,
    'payment', pay->>'label', 'instructions', left(pay->>'instructions', 1000));
end; $$;

-- Owners move orders along. Cancelling puts the stock back; a cancelled order stays cancelled.
create or replace function public.set_order_status(p_order uuid, p_status text)
returns text language plpgsql security definer set search_path = '' as $$
declare o public.orders; line jsonb;
begin
  select * into o from public.orders where id = p_order for update;
  if not found or not private.has_role(o.workspace_id, array['owner','admin','editor']) then raise exception 'FORBIDDEN'; end if;
  if p_status not in ('new','paid','fulfilled','cancelled') then return 'invalid'; end if;
  if o.status = 'cancelled' then return case when p_status = 'cancelled' then 'ok' else 'cancelled' end; end if;
  if p_status = 'cancelled' then
    for line in select * from jsonb_array_elements(o.items) loop
      update public.app_items set stock = least(stock + coalesce((line->>'qty')::int, 0), 1000000)
      where id = (line->>'id')::uuid and site_id = o.site_id and stock is not null;
    end loop;
  end if;
  update public.orders set status = p_status where id = p_order;
  return 'ok';
end; $$;

-- ---------------------------------------------------------------- directory
create or replace function public.submit_listing(p_site uuid, p_title text, p_category text, p_summary text, p_website text,
  p_email text, p_phone text, p_address text)
returns text language plpgsql security definer set search_path = '' as $$
declare ws uuid; cfg jsonb := private.app_settings(p_site, 'directory'); recent int; lid uuid; e text := lower(trim(coalesce(p_email, '')));
  cat text := private.clean_text(p_category, 60);
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null or cfg is null or not coalesce((cfg->>'submissions')::boolean, false) then return 'closed'; end if;
  if coalesce(trim(p_title), '') = '' or e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(e) > 254 then return 'invalid'; end if;
  if cat is not null and jsonb_typeof(cfg->'categories') = 'array' and jsonb_array_length(cfg->'categories') > 0 and not (cfg->'categories' ? cat) then cat := null; end if;
  select count(*) into recent from public.app_items i where i.site_id = p_site and i.status = 'pending' and i.created_at > now() - interval '10 minutes';
  if recent >= 10 then raise exception 'RATE_LIMIT'; end if;
  insert into public.app_items(site_id, workspace_id, app_id, kind, slug, status, data, submitter_email)
  values (p_site, ws, 'directory', 'listing', private.slugify(p_title) || '-' || substr(md5(random()::text), 1, 5), 'pending',
    jsonb_strip_nulls(jsonb_build_object('title', private.clean_text(p_title, 120), 'category', cat, 'summary', private.clean_text(p_summary, 300),
      'website', private.clean_url(p_website), 'email', e, 'phone', private.clean_text(p_phone, 50), 'address', private.clean_text(p_address, 300))), e)
  returning id into lid;
  perform private.after_event(p_site, ws, 'listing', lid, jsonb_build_object('name', left(trim(p_title), 200), 'email', e, 'phone', left(p_phone, 50)));
  return 'ok';
end; $$;

-- ---------------------------------------------------------------- events
create or replace function public.rsvp_event(p_site uuid, p_item uuid, p_name text, p_email text, p_guests int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare ws uuid; ev public.app_items; e text := lower(trim(coalesce(p_email, ''))); g int := least(greatest(coalesce(p_guests, 1), 1), 10);
  rid uuid; recent int; prev public.event_rsvps; starts timestamptz;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null or private.app_settings(p_site, 'events') is null then return jsonb_build_object('error', 'closed'); end if;
  if coalesce(trim(p_name), '') = '' or e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(e) > 254 then return jsonb_build_object('error', 'details'); end if;
  select count(*) into recent from public.event_rsvps r where r.site_id = p_site and r.created_at > now() - interval '10 minutes';
  if recent >= 60 then raise exception 'RATE_LIMIT'; end if;
  select * into ev from public.app_items i where i.id = p_item and i.site_id = p_site and i.app_id = 'events' and i.kind = 'event' and i.status = 'published' for update;
  if not found then return jsonb_build_object('error', 'gone'); end if;
  starts := case when ev.data->>'starts' ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}' then (ev.data->>'starts')::timestamptz end;
  if starts is null or starts < now() then return jsonb_build_object('error', 'past'); end if;
  if coalesce((ev.data->>'rsvp')::boolean, true) is false then return jsonb_build_object('error', 'closed'); end if;
  select * into prev from public.event_rsvps r where r.item_id = p_item and r.email = e;
  if found and prev.status = 'going' then
    return jsonb_build_object('ok', true, 'already', true, 'guests', prev.guests, 'link', private.clean_url(ev.data->>'link'));
  end if;
  if ev.capacity is not null and ev.taken + g > ev.capacity then
    return jsonb_build_object('error', 'full', 'left', greatest(ev.capacity - ev.taken, 0));
  end if;
  if found then
    update public.event_rsvps set status = 'going', guests = g, name = left(trim(p_name), 200), created_at = now() where id = prev.id returning id into rid;
  else
    insert into public.event_rsvps(site_id, workspace_id, item_id, name, email, guests) values (p_site, ws, p_item, left(trim(p_name), 200), e, g) returning id into rid;
  end if;
  update public.app_items set taken = taken + g where id = p_item;
  perform private.after_event(p_site, ws, 'rsvp', rid, jsonb_build_object('name', left(trim(p_name), 200), 'email', e, 'event', left(ev.data->>'title', 120), 'guests', g));
  return jsonb_build_object('ok', true, 'guests', g, 'link', private.clean_url(ev.data->>'link'),
    'left', case when ev.capacity is null then null else ev.capacity - ev.taken - g end);
end; $$;

create or replace function public.cancel_rsvp(p_rsvp uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.event_rsvps;
begin
  select * into r from public.event_rsvps where id = p_rsvp for update;
  if not found or not private.has_role(r.workspace_id, array['owner','admin','editor']) then raise exception 'FORBIDDEN'; end if;
  if r.status = 'cancelled' then return 'ok'; end if;
  update public.event_rsvps set status = 'cancelled' where id = p_rsvp;
  update public.app_items set taken = greatest(taken - r.guests, 0) where id = r.item_id;
  return 'ok';
end; $$;

-- ---------------------------------------------------------------- SaaS kit
create or replace function public.join_waitlist(p_site uuid, p_email text, p_name text, p_ref text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare ws uuid; cfg jsonb := private.app_settings(p_site, 'saas'); e text := lower(trim(coalesce(p_email, ''))); wid uuid; ref uuid; c text; recent int;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null or cfg is null or not coalesce((cfg->'waitlist'->>'on')::boolean, false) then return jsonb_build_object('error', 'closed'); end if;
  if e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(e) > 254 then return jsonb_build_object('error', 'details'); end if;
  select id into wid from public.waitlist where site_id = p_site and email = e;
  if wid is not null then return private.waitlist_place(wid) || jsonb_build_object('already', true); end if;
  select count(*) into recent from public.waitlist w where w.site_id = p_site and w.created_at > now() - interval '10 minutes';
  if recent >= 60 then raise exception 'RATE_LIMIT'; end if;
  if coalesce(p_ref, '') ~ '^[a-z0-9]{8}$' then select id into ref from public.waitlist where site_id = p_site and code = p_ref; end if;
  for i in 1..8 loop
    c := (select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 8));
    begin
      insert into public.waitlist(site_id, workspace_id, email, name, code, referred_by) values (p_site, ws, e, private.clean_text(p_name, 200), c, ref) returning id into wid;
      exit;
    exception when unique_violation then
      select id into wid from public.waitlist where site_id = p_site and email = e;
      if wid is not null then return private.waitlist_place(wid) || jsonb_build_object('already', true); end if;
    end;
  end loop;
  if wid is null then raise exception 'WAITLIST'; end if;
  if ref is not null then update public.waitlist set referrals = referrals + 1 where id = ref; end if;
  perform private.after_event(p_site, ws, 'waitlist', wid, jsonb_build_object('email', e, 'name', private.clean_text(p_name, 200)));
  return private.waitlist_place(wid);
end; $$;

create or replace function public.waitlist_status(p_site uuid, p_code text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare wid uuid;
begin
  if coalesce(p_code, '') !~ '^[a-z0-9]{8}$' or private.app_settings(p_site, 'saas') is null then return null; end if;
  select id into wid from public.waitlist where site_id = p_site and code = p_code;
  if wid is null then return null; end if;
  return private.waitlist_place(wid);
end; $$;

-- One vote per browser per idea; voting again takes it back.
create or replace function public.vote_roadmap(p_site uuid, p_item uuid, p_voter uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare recent int; n int; voted boolean;
begin
  if private.app_settings(p_site, 'saas') is null or not exists (
    select 1 from public.app_items i join public.sites s on s.id = i.site_id
    where i.id = p_item and i.site_id = p_site and s.status = 'published' and i.app_id = 'saas' and i.kind = 'roadmap' and i.status = 'published') then
    return jsonb_build_object('error', 'gone');
  end if;
  select count(*) into recent from public.roadmap_votes v where v.site_id = p_site and v.created_at > now() - interval '10 minutes';
  if recent >= 300 then raise exception 'RATE_LIMIT'; end if;
  perform 1 from public.app_items where id = p_item for update;
  delete from public.roadmap_votes where item_id = p_item and voter = p_voter;
  if found then voted := false; else
    insert into public.roadmap_votes(item_id, site_id, voter) values (p_item, p_site, p_voter);
    voted := true;
  end if;
  select count(*) into n from public.roadmap_votes where item_id = p_item;
  update public.app_items set votes = n where id = p_item;
  return jsonb_build_object('ok', true, 'votes', n, 'voted', voted);
end; $$;

create or replace function public.suggest_idea(p_site uuid, p_title text, p_body text, p_email text)
returns text language plpgsql security definer set search_path = '' as $$
declare ws uuid; cfg jsonb := private.app_settings(p_site, 'saas'); recent int; e text := lower(trim(coalesce(p_email, '')));
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null or cfg is null or not coalesce((cfg->'roadmap'->>'ideas')::boolean, false) then return 'closed'; end if;
  if coalesce(trim(p_title), '') = '' or (e <> '' and (e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' or length(e) > 254)) then return 'invalid'; end if;
  select count(*) into recent from public.app_items i where i.site_id = p_site and i.status = 'pending' and i.created_at > now() - interval '10 minutes';
  if recent >= 10 then raise exception 'RATE_LIMIT'; end if;
  insert into public.app_items(site_id, workspace_id, app_id, kind, slug, status, data, submitter_email)
  values (p_site, ws, 'saas', 'roadmap', private.slugify(p_title) || '-' || substr(md5(random()::text), 1, 5), 'pending',
    jsonb_strip_nulls(jsonb_build_object('title', private.clean_text(p_title, 120), 'description', private.clean_text(p_body, 1000), 'stage', 'idea')), nullif(e, ''));
  return 'ok';
end; $$;

-- ---------------------------------------------------------------- grants
revoke all on function public.get_app_items(text, text) from public;
revoke all on function public.place_order(uuid, jsonb, text, text, text, text, text, text, text) from public;
revoke all on function public.set_order_status(uuid, text) from public, anon;
revoke all on function public.submit_listing(uuid, text, text, text, text, text, text, text) from public;
revoke all on function public.rsvp_event(uuid, uuid, text, text, int) from public;
revoke all on function public.cancel_rsvp(uuid) from public, anon;
revoke all on function public.join_waitlist(uuid, text, text, text) from public;
revoke all on function public.waitlist_status(uuid, text) from public;
revoke all on function public.vote_roadmap(uuid, uuid, uuid) from public;
revoke all on function public.suggest_idea(uuid, text, text, text) from public;
grant execute on function public.get_app_items(text, text) to anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.set_order_status(uuid, text) to authenticated;
grant execute on function public.submit_listing(uuid, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.rsvp_event(uuid, uuid, text, text, int) to anon, authenticated;
grant execute on function public.cancel_rsvp(uuid) to authenticated;
grant execute on function public.join_waitlist(uuid, text, text, text) to anon, authenticated;
grant execute on function public.waitlist_status(uuid, text) to anon, authenticated;
grant execute on function public.vote_roadmap(uuid, uuid, uuid) to anon, authenticated;
grant execute on function public.suggest_idea(uuid, text, text, text) to anon, authenticated;
