-- A new workspace gets the same plan as the workspace you're in when you create it, as long as
-- you own that one (a plan bought with Ghozio Points keeps the same end date). Otherwise it
-- starts on the Free plan.
create or replace function public.create_workspace(p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); clean text; ws uuid; from_plan text := 'free'; from_until timestamptz;
begin
  if me is null then raise exception 'Not signed in'; end if;
  clean := left(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), 80);
  if clean = '' then raise exception 'NAME_REQUIRED: Please enter a name.' using errcode = 'P0001'; end if;
  select w.plan_id, w.points_plan_until into from_plan, from_until
    from public.profiles p join public.workspaces w on w.id = p.current_workspace_id
    where p.id = me and w.owner_id = me;
  if from_plan is null or (from_until is not null and from_until <= now()) then
    from_plan := 'free'; from_until := null;
  end if;
  insert into public.workspaces(name, owner_id, plan_id, points_plan_until) values (clean, me, from_plan, from_until) returning id into ws;
  -- on_workspace_created has added the owner membership
  update public.profiles set current_workspace_id = ws where id = me;
  return ws;
end; $$;
revoke all on function public.create_workspace(text) from public, anon;
grant execute on function public.create_workspace(text) to authenticated;
