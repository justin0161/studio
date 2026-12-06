-- Fixes for the site-builder apps: event times may be written with a space instead of a "T",
-- and web addresses made from names keep accented letters (Café becomes cafe, not caf).
create or replace function private.slugify(p text)
returns text language sql immutable set search_path = '' as $$
  select coalesce(nullif(left(trim(both '-' from regexp_replace(
    translate(lower(coalesce(p, '')), 'àáâãäåāèéêëēìíîïīòóôõöøōùúûüūýÿñçćčśšžźżłđ', 'aaaaaaaeeeeeiiiiiooooooouuuuuyyncccsszzzld'),
    '[^a-z0-9]+', '-', 'g')), 60), ''), 'item');
$$;
revoke all on function private.slugify(text) from public, anon, authenticated;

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
  starts := case when ev.data->>'starts' ~ '^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}' then (ev.data->>'starts')::timestamptz end;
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

