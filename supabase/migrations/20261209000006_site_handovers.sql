-- Website handover: an agency (or anyone) hands a website over to a client's own account.
-- The agency makes a single-use link locked to the client's email address. Only a hash of the
-- link's secret is stored. When the client accepts, the website and everything that belongs to it
-- (versions, apps and their data, enquiries, stats, domains) moves to the client's workspace in
-- one transaction, so the agency no longer has access. Billing history (ai_usage) stays put.

create table public.site_handovers (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  from_workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  client_email text not null check (client_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(client_email) <= 254),
  client_name text check (char_length(client_name) <= 80),
  message text check (char_length(message) <= 600),
  keep_copy boolean not null default false,
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending','accepted','cancelled')),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_by uuid references auth.users(id) on delete set null,
  to_workspace_id uuid references public.workspaces(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index site_handovers_one_pending on public.site_handovers(site_id) where status = 'pending';
create index site_handovers_from_idx on public.site_handovers(from_workspace_id, created_at desc);

alter table public.site_handovers enable row level security;
-- Read only for the sending workspace's owners and admins. All writes go through the functions below.
create policy handovers_read on public.site_handovers for select to authenticated
  using ((select private.has_role(from_workspace_id, array['owner','admin'])));

create or replace function private.handover_hash(p_token text)
returns text language sql immutable set search_path = '' as $$
  select encode(extensions.digest(convert_to(coalesce(p_token, ''), 'UTF8'), 'sha256'), 'hex');
$$;

create or replace function private.caller_email()
returns text language sql stable security definer set search_path = '' as $$
  select lower(u.email) from auth.users u where u.id = auth.uid() and coalesce(u.is_anonymous, false) = false;
$$;

-- Start a handover (replaces any pending one for the same website). Returns the link secret once.
create or replace function public.create_site_handover(p_site uuid, p_email text, p_name text default null, p_message text default null, p_keep_copy boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare ws uuid; tok text; mail text := lower(trim(coalesce(p_email, '')));
begin
  if private.caller_email() is null then raise exception 'HANDOVER: Create a free account before handing a website over.'; end if;
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status <> 'archived';
  if ws is null or not private.has_role(ws, array['owner','admin']) then raise exception 'HANDOVER: Only the owner or an admin can hand this website over.'; end if;
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'HANDOVER: Please enter your client''s email address.'; end if;
  if mail = private.caller_email() then raise exception 'HANDOVER: Enter your client''s email address, not your own.'; end if;
  update public.site_handovers set status = 'cancelled' where site_id = p_site and status = 'pending';
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.site_handovers(site_id, from_workspace_id, created_by, client_email, client_name, message, keep_copy, token_hash)
  values (p_site, ws, auth.uid(), mail, nullif(left(trim(coalesce(p_name, '')), 80), ''), nullif(left(trim(coalesce(p_message, '')), 600), ''), coalesce(p_keep_copy, false), private.handover_hash(tok));
  insert into public.audit_log(actor_id, workspace_id, action, target, meta) values (auth.uid(), ws, 'site.handover.start', p_site::text, jsonb_build_object('email', mail));
  return tok;
end; $$;

-- Make a fresh link for a pending handover (the old link stops working) and restart the 14 days.
create or replace function public.renew_site_handover(p_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare h public.site_handovers; tok text;
begin
  select * into h from public.site_handovers where id = p_id and status = 'pending';
  if h.id is null or not private.has_role(h.from_workspace_id, array['owner','admin']) then raise exception 'HANDOVER: This handover can''t be changed.'; end if;
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  update public.site_handovers set token_hash = private.handover_hash(tok), expires_at = now() + interval '14 days' where id = p_id;
  return tok;
end; $$;

create or replace function public.cancel_site_handover(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare h public.site_handovers;
begin
  select * into h from public.site_handovers where id = p_id and status = 'pending';
  if h.id is null or not private.has_role(h.from_workspace_id, array['owner','admin']) then raise exception 'HANDOVER: This handover can''t be changed.'; end if;
  update public.site_handovers set status = 'cancelled' where id = p_id;
  insert into public.audit_log(actor_id, workspace_id, action, target) values (auth.uid(), h.from_workspace_id, 'site.handover.cancel', h.site_id::text);
end; $$;

-- Every uploaded file the website uses or keeps in its folder, so the app can copy them into the client's folder first.
create or replace function private.handover_files(p_site uuid, p_ws uuid)
returns text[] language sql stable security definer set search_path = '' as $$
  with blobs as (
    select s.draft::text as t from public.sites s where s.id = p_site
    union all select coalesce(s.published::text, '') from public.sites s where s.id = p_site
    union all select v.document::text from public.site_versions v where v.site_id = p_site
    union all select a.settings::text from public.site_apps a where a.site_id = p_site
    union all select i.data::text from public.app_items i where i.site_id = p_site
  ), refs as (
    select (regexp_matches(b.t, 'site-assets/' || p_ws::text || '/([A-Za-z0-9._%/-]{1,300})', 'g'))[1] as path from blobs b
    union select substr(o.name, char_length(p_ws::text) + 2) from storage.objects o
      where o.bucket_id = 'site-assets' and o.name like p_ws::text || '/' || p_site::text || '/%'
  )
  select coalesce(array_agg(distinct path) filter (where path not like '%..%'), '{}') from (select path from refs limit 1000) r;
$$;

-- What the client sees before accepting. Anyone holding the link can read this summary.
create or replace function public.get_site_handover(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare h public.site_handovers; s public.sites; from_name text; sender text;
begin
  select * into h from public.site_handovers where token_hash = private.handover_hash(p_token);
  if h.id is null then return null; end if;
  select * into s from public.sites where id = h.site_id;
  select w.name into from_name from public.workspaces w where w.id = h.from_workspace_id;
  select p.full_name into sender from public.profiles p where p.id = h.created_by;
  return jsonb_build_object(
    'id', h.id, 'status', case when h.status = 'pending' and h.expires_at <= now() then 'expired' else h.status end,
    'clientEmail', h.client_email, 'clientName', h.client_name, 'message', h.message, 'expiresAt', h.expires_at,
    'fromName', coalesce(nullif(sender, ''), from_name), 'workspaceName', from_name,
    'site', jsonb_build_object('id', s.id, 'name', s.name, 'slug', s.slug, 'status', s.status, 'doc', coalesce(s.published, s.draft)),
    'fromWorkspaceId', h.from_workspace_id,
    'files', case when h.status = 'pending' then to_jsonb(private.handover_files(h.site_id, h.from_workspace_id)) else '[]'::jsonb end,
    'emailMatches', private.caller_email() = h.client_email
  );
end; $$;

-- Accept: moves the website into p_workspace (which the caller must own or administer).
create or replace function public.accept_site_handover(p_token text, p_workspace uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare h public.site_handovers; s public.sites; old_ws uuid; t record; c record; lim integer; cnt integer; new_slug text; copy_id uuid;
  old_prefix text; new_prefix text;
begin
  select * into h from public.site_handovers where token_hash = private.handover_hash(p_token) for update;
  if h.id is null or h.status <> 'pending' then raise exception 'HANDOVER: This handover link is no longer valid.'; end if;
  if h.expires_at <= now() then raise exception 'HANDOVER: This handover link has expired. Ask for a new one.'; end if;
  if private.caller_email() is null then raise exception 'HANDOVER: Create a free account to take over this website.'; end if;
  if private.caller_email() <> h.client_email then raise exception 'HANDOVER: This website is being handed over to a different email address.'; end if;
  if not private.has_role(p_workspace, array['owner','admin']) then raise exception 'HANDOVER: You need to own the workspace you move this website into.'; end if;
  select * into s from public.sites where id = h.site_id for update;
  old_ws := s.workspace_id;
  if old_ws <> h.from_workspace_id then raise exception 'HANDOVER: This handover link is no longer valid.'; end if;
  if old_ws = p_workspace then raise exception 'HANDOVER: This website is already in that workspace.'; end if;

  if private.site_limit_enabled() then
    select p.max_websites into lim from public.workspaces w join public.plans p on p.id = w.plan_id where w.id = p_workspace;
    lim := coalesce(lim, 1) + coalesce((select sum(amount) from public.workspace_rewards where workspace_id = p_workspace and reward = 'website_slot'), 0);
    select count(*) into cnt from public.sites where workspace_id = p_workspace and status <> 'archived';
    if cnt >= lim then raise exception 'PLAN_LIMIT: Your plan allows % website(s). Upgrade or archive a website to take over this one.', lim using errcode = 'P0001'; end if;
  end if;

  -- Optional copy for the agency's own records (a draft, skipped quietly if their plan is full).
  if h.keep_copy then
    begin
      new_slug := left(s.slug, 38) || '-' || substr(encode(extensions.gen_random_bytes(3), 'hex'), 1, 5);
      insert into public.sites(workspace_id, name, slug, status, draft, source_type, created_by)
      values (old_ws, left(s.name || ' (copy)', 120), new_slug, 'draft', s.draft, 'duplicate', h.created_by) returning id into copy_id;
      insert into public.site_versions(site_id, workspace_id, document, kind, label, created_by)
      values (copy_id, old_ws, s.draft, 'save', 'Copy kept when handed over', h.created_by);
    exception when others then copy_id := null;
    end;
  end if;

  -- Move every row that belongs to the website (except billing history).
  for t in
    select c1.table_name from information_schema.columns c1
    join information_schema.columns c2 on c2.table_schema = c1.table_schema and c2.table_name = c1.table_name and c2.column_name = 'workspace_id'
    join information_schema.tables tt on tt.table_schema = c1.table_schema and tt.table_name = c1.table_name and tt.table_type = 'BASE TABLE'
    where c1.table_schema = 'public' and c1.column_name = 'site_id' and c1.table_name not in ('ai_usage', 'site_handovers')
  loop
    execute format('update public.%I set workspace_id = $1 where site_id = $2', t.table_name) using p_workspace, s.id;
  end loop;

  -- Point uploaded files at the client's folder (the app copies the files there before calling this).
  old_prefix := 'site-assets/' || old_ws::text || '/';
  new_prefix := 'site-assets/' || p_workspace::text || '/';
  update public.sites set workspace_id = p_workspace, created_by = auth.uid(),
    draft = replace(draft::text, old_prefix, new_prefix)::jsonb,
    published = case when published is null then null else replace(published::text, old_prefix, new_prefix)::jsonb end
  where id = s.id;
  for c in
    select c1.table_name, c1.column_name from information_schema.columns c1
    join information_schema.columns c2 on c2.table_schema = c1.table_schema and c2.table_name = c1.table_name and c2.column_name = 'site_id'
    join information_schema.tables tt on tt.table_schema = c1.table_schema and tt.table_name = c1.table_name and tt.table_type = 'BASE TABLE'
    where c1.table_schema = 'public' and c1.data_type = 'jsonb' and c1.table_name not in ('ai_usage', 'site_handovers', 'audit_log')
  loop
    execute format('update public.%I set %I = replace(%I::text, $1, $2)::jsonb where site_id = $3 and strpos(%I::text, $1) > 0', c.table_name, c.column_name, c.column_name, c.column_name)
      using old_prefix, new_prefix, s.id;
  end loop;

  update public.site_handovers set status = 'accepted', accepted_by = auth.uid(), accepted_at = now(), to_workspace_id = p_workspace where id = h.id;
  update public.site_handovers set status = 'cancelled' where site_id = s.id and status = 'pending' and id <> h.id;
  insert into public.audit_log(actor_id, workspace_id, action, target, meta) values
    (auth.uid(), old_ws, 'site.handover.done', s.id::text, jsonb_build_object('email', h.client_email, 'name', s.name, 'copy', copy_id)),
    (auth.uid(), p_workspace, 'site.handover.received', s.id::text, jsonb_build_object('name', s.name));
  return s.id;
end; $$;

revoke all on function private.handover_hash(text) from public, anon;
revoke all on function private.caller_email() from public, anon;
revoke all on function private.handover_files(uuid, uuid) from public, anon, authenticated;
revoke all on function public.create_site_handover(uuid, text, text, text, boolean) from public, anon;
revoke all on function public.renew_site_handover(uuid) from public, anon;
revoke all on function public.cancel_site_handover(uuid) from public, anon;
revoke all on function public.accept_site_handover(text, uuid) from public, anon;
grant execute on function public.create_site_handover(uuid, text, text, text, boolean) to authenticated;
grant execute on function public.renew_site_handover(uuid) to authenticated;
grant execute on function public.cancel_site_handover(uuid) to authenticated;
grant execute on function public.accept_site_handover(text, uuid) to authenticated;
grant execute on function public.get_site_handover(text) to anon, authenticated;
