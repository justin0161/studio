-- Testing: anyone can move their own workspace to Business (or back to Free) for free. No card, no payment.
-- Turn it off by making private.free_upgrades_on() return false (and FREE_UPGRADES in src/lib/features.ts).
create or replace function private.free_upgrades_on()
returns boolean language sql immutable set search_path = '' as $$ select true $$;

create or replace function public.free_test_plan(p_ws uuid, p_plan text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not private.free_upgrades_on() then return jsonb_build_object('error', 'Free upgrades have ended.'); end if;
  if p_plan not in ('business', 'free') then return jsonb_build_object('error', 'That plan can''t be switched to for free.'); end if;
  if p_ws is null or not private.has_role(p_ws, array['owner','admin']) then
    return jsonb_build_object('error', 'Only workspace owners and admins can change the plan.');
  end if;
  perform set_config('caspa.points_plan', 'on', true);
  update public.workspaces set plan_id = p_plan, points_plan_until = null where id = p_ws;
  perform set_config('caspa.points_plan', 'off', true);
  return jsonb_build_object('ok', true, 'plan', p_plan);
end; $$;
revoke all on function public.free_test_plan(uuid, text) from public, anon;
grant execute on function public.free_test_plan(uuid, text) to authenticated;
