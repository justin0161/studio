-- Workspaces as separate businesses: create a new one from the sidebar and switch between them.
-- Each workspace keeps its own websites, business notes, enquiries, AI team work and plan.

-- 1. Someone can only point their profile at a workspace they belong to. The security-definer
--    functions that read profiles.current_workspace_id (points, plan upgrades) rely on this.
create or replace function private.protect_profile_columns()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.is_admin is distinct from old.is_admin and not private.is_admin() then
    raise exception 'Not allowed';
  end if;
  if new.current_workspace_id is distinct from old.current_workspace_id
     and new.current_workspace_id is not null
     and not exists (select 1 from public.workspace_members m where m.workspace_id = new.current_workspace_id and m.user_id = new.id)
     and not private.is_admin() then
    raise exception 'NOT_MEMBER: You are not a member of that workspace.' using errcode = 'P0001';
  end if;
  return new;
end; $$;

-- 2. A sensible cap on how many workspaces one person can own, so free workspaces can't be
--    used to get round the website limit at scale.
create or replace function private.enforce_workspace_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.workspaces w where w.owner_id = new.owner_id) >= 10 then
    raise exception 'WORKSPACE_LIMIT: You can have up to 10 workspaces.' using errcode = 'P0001';
  end if;
  return new;
end; $$;
drop trigger if exists workspaces_limit on public.workspaces;
create trigger workspaces_limit before insert on public.workspaces for each row execute function private.enforce_workspace_limit();

-- 3. Create a workspace (on the Free plan) and make it the current one.
create or replace function public.create_workspace(p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); clean text; ws uuid;
begin
  if me is null then raise exception 'Not signed in'; end if;
  clean := left(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), 80);
  if clean = '' then raise exception 'NAME_REQUIRED: Please enter a name.' using errcode = 'P0001'; end if;
  insert into public.workspaces(name, owner_id) values (clean, me) returning id into ws;
  -- on_workspace_created has added the owner membership
  update public.profiles set current_workspace_id = ws where id = me;
  return ws;
end; $$;

-- 4. Switch to another workspace you belong to.
create or replace function public.switch_workspace(p_workspace uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  if not exists (select 1 from public.workspace_members m where m.workspace_id = p_workspace and m.user_id = me) then
    raise exception 'NOT_MEMBER: You are not a member of that workspace.' using errcode = 'P0001';
  end if;
  update public.profiles set current_workspace_id = p_workspace where id = me;
end; $$;

revoke all on function public.create_workspace(text) from public, anon;
revoke all on function public.switch_workspace(uuid) from public, anon;
grant execute on function public.create_workspace(text) to authenticated;
grant execute on function public.switch_workspace(uuid) to authenticated;
