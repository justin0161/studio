-- Caspa Points can buy time on the Professional plan.
-- A free workspace can swap points for 30 days of Professional. Buying again adds another 30 days.
-- When the time runs out the workspace goes back to Free the next time anyone opens it,
-- and published sites go back to showing Caspa branding straight away.
alter table public.workspaces add column if not exists points_plan_until timestamptz;

alter table public.workspace_rewards drop constraint if exists workspace_rewards_reward_check;
alter table public.workspace_rewards add constraint workspace_rewards_reward_check
  check (reward = any (array['website_slot', 'ai_boost', 'plan_upgrade']));

create or replace function private.points_rules()
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'first_site', 50,
    'publish', 100, 'publish_max', 5,
    'referral', 200, 'referred', 100, 'referral_max', 20,
    'team_join', 50, 'team_join_max', 10,
    'feedback', 25, 'feedback_days', 7,
    'website_slot_cost', 600, 'website_slot_max', 2,
    'ai_boost_cost', 200, 'ai_boost_amount', 10, 'ai_boost_max', 5,
    'plan_upgrade_cost', 1500, 'plan_upgrade_days', 30, 'plan_upgrade_plan', 'pro', 'plan_upgrade_max_days', 365
  );
$$;

-- Plan changes stay admin-only, except the two points paths below, which set a transaction-local flag.
-- An admin changing the plan by hand ends any points time, so the two never get mixed up.
create or replace function private.protect_workspace_columns()
returns trigger language plpgsql security definer set search_path = '' as $$
declare via_points boolean := coalesce(current_setting('caspa.points_plan', true), '') = 'on';
begin
  if (new.owner_id is distinct from old.owner_id) and not private.is_admin() then
    raise exception 'Not allowed';
  end if;
  if (new.plan_id is distinct from old.plan_id or new.points_plan_until is distinct from old.points_plan_until) then
    if via_points then return new; end if;
    if not private.is_admin() then raise exception 'Not allowed'; end if;
    if new.plan_id is distinct from old.plan_id then new.points_plan_until := null; end if;
  end if;
  return new;
end; $$;

-- Moves a workspace whose points time has ended back to Free. Safe for anyone to call: it only ever downgrades expired time.
create or replace function private.expire_points_plan(p_ws uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare pid text; until_at timestamptz;
begin
  select plan_id, points_plan_until into pid, until_at from public.workspaces where id = p_ws for update;
  if until_at is not null and until_at <= now() then
    perform set_config('caspa.points_plan', 'on', true);
    update public.workspaces set plan_id = case when pid = (private.points_rules()->>'plan_upgrade_plan') then 'free' else plan_id end,
      points_plan_until = null where id = p_ws;
    perform set_config('caspa.points_plan', 'off', true);
    select plan_id into pid from public.workspaces where id = p_ws;
  end if;
  return pid;
end; $$;

create or replace function public.refresh_points_plan()
returns text language plpgsql security definer set search_path = '' as $$
declare ws uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select current_workspace_id into ws from public.profiles where id = auth.uid();
  if ws is null or not exists (select 1 from public.workspace_members where workspace_id = ws and user_id = auth.uid()) then return null; end if;
  return private.expire_points_plan(ws);
end; $$;
revoke all on function public.refresh_points_plan() from public, anon;
grant execute on function public.refresh_points_plan() to authenticated;

create or replace function public.redeem_reward(p_reward text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); ws uuid; rules jsonb := private.points_rules(); bal integer; cost integer; rid uuid;
  v_month date := date_trunc('month', now())::date; pid text; until_at timestamptz; new_until timestamptz; note text;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select current_workspace_id into ws from public.profiles where id = me;
  if ws is null or not private.has_role(ws, array['owner','admin']) then
    return jsonb_build_object('error', 'Only workspace owners and admins can use points on this workspace.');
  end if;
  perform pg_advisory_xact_lock(hashtext('points:' || me::text));
  select coalesce(sum(points), 0) into bal from public.point_events where user_id = me;
  if p_reward = 'website_slot' then
    cost := (rules->>'website_slot_cost')::int;
    if (select coalesce(sum(amount), 0) from public.workspace_rewards where workspace_id = ws and reward = 'website_slot') >= (rules->>'website_slot_max')::int then
      return jsonb_build_object('error', 'This workspace already has the most bonus website slots.');
    end if;
  elsif p_reward = 'ai_boost' then
    cost := (rules->>'ai_boost_cost')::int;
    if (select count(*) from public.workspace_rewards where workspace_id = ws and reward = 'ai_boost' and workspace_rewards.month = v_month) >= (rules->>'ai_boost_max')::int then
      return jsonb_build_object('error', 'You''ve used the most AI boosts for this month.');
    end if;
  elsif p_reward = 'plan_upgrade' then
    cost := (rules->>'plan_upgrade_cost')::int;
    pid := private.expire_points_plan(ws);
    select points_plan_until into until_at from public.workspaces where id = ws;
    if pid <> 'free' and until_at is null then
      return jsonb_build_object('error', 'This workspace is already on a paid plan, so it has everything Professional includes.');
    end if;
    new_until := greatest(coalesce(until_at, now()), now()) + make_interval(days => (rules->>'plan_upgrade_days')::int);
    if new_until > now() + make_interval(days => (rules->>'plan_upgrade_max_days')::int) then
      return jsonb_build_object('error', 'You can only add up to a year of Professional at a time.');
    end if;
  else
    return jsonb_build_object('error', 'Unknown reward.');
  end if;
  if bal < cost then return jsonb_build_object('error', 'You don''t have enough points for this yet.'); end if;
  insert into public.workspace_rewards(workspace_id, user_id, reward, amount, month)
  values (ws, me, p_reward,
    case p_reward when 'website_slot' then 1 when 'ai_boost' then (rules->>'ai_boost_amount')::int else (rules->>'plan_upgrade_days')::int end,
    case when p_reward = 'ai_boost' then v_month end)
  returning id into rid;
  if p_reward = 'plan_upgrade' then
    perform set_config('caspa.points_plan', 'on', true);
    update public.workspaces set plan_id = rules->>'plan_upgrade_plan', points_plan_until = new_until where id = ws;
    perform set_config('caspa.points_plan', 'off', true);
  end if;
  note := case p_reward when 'website_slot' then 'Unlocked an extra website slot'
    when 'ai_boost' then 'Unlocked ' || (rules->>'ai_boost_amount') || ' extra AI generations'
    else 'Unlocked ' || (rules->>'plan_upgrade_days') || ' days of Professional' end;
  perform private.award(me, 'redeem', rid::text, -cost, note);
  return jsonb_build_object('ok', true, 'balance', bal - cost, 'until', new_until);
end; $$;

-- Rewards page: how long the workspace has left on points-paid Professional.
create or replace function public.get_rewards()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); my_code text; ws uuid; rules jsonb := private.points_rules(); last_fb timestamptz;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select code into my_code from public.referral_codes where user_id = me;
  if my_code is null then
    for i in 1..8 loop
      begin
        my_code := (select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 8));
        insert into public.referral_codes(user_id, code) values (me, my_code);
        exit;
      exception when unique_violation then my_code := null;
      end;
    end loop;
  end if;
  select current_workspace_id into ws from public.profiles where id = me;
  select max(created_at) into last_fb from public.point_events where user_id = me and kind = 'feedback';
  return jsonb_build_object(
    'rules', rules,
    'balance', (select coalesce(sum(points), 0) from public.point_events where user_id = me),
    'earned', (select coalesce(sum(points), 0) from public.point_events where user_id = me and points > 0),
    'code', my_code,
    'first_site', exists (select 1 from public.point_events where user_id = me and kind = 'first_site'),
    'published', (select count(*) from public.point_events where user_id = me and kind = 'publish'),
    'team_joins', (select count(*) from public.point_events where user_id = me and kind = 'team_join'),
    'friends_joined', (select count(*) from public.referrals where referrer_id = me),
    'friends_rewarded', (select count(*) from public.point_events where user_id = me and kind = 'referral'),
    'next_feedback_reward', case when last_fb is null then null else last_fb + make_interval(days => (rules->>'feedback_days')::int) end,
    'website_slots', (select coalesce(sum(amount), 0) from public.workspace_rewards where workspace_id = ws and reward = 'website_slot'),
    'ai_boosts_this_month', (select count(*) from public.workspace_rewards where workspace_id = ws and reward = 'ai_boost' and month = date_trunc('month', now())::date),
    'plan_id', (select plan_id from public.workspaces where id = ws),
    'points_plan_until', (select points_plan_until from public.workspaces where id = ws and points_plan_until > now()),
    'can_redeem', private.has_role(ws, array['owner','admin']),
    'events', coalesce((select jsonb_agg(e order by e.created_at desc) from (
      select id, kind, points, note, created_at from public.point_events where user_id = me order by created_at desc limit 30) e), '[]'::jsonb)
  );
end; $$;

-- Published sites: points time that has run out no longer removes the branding, even before the workspace is downgraded.
create or replace function public.get_published_site(p_slug text)
returns table(id uuid, name text, slug text, document jsonb, show_branding boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.name, s.slug, s.published,
    not (p.remove_branding and (w.points_plan_until is null or w.points_plan_until > now()))
  from public.sites s join public.workspaces w on w.id = s.workspace_id join public.plans p on p.id = w.plan_id
  where s.slug = lower(p_slug) and s.status = 'published' and s.published is not null;
$$;
