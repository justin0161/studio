-- Caspa Points: earned for building websites, bringing friends and teammates, and
-- giving feedback; spent on extra website slots or AI generations.
-- Every award happens in the database (triggers and security-definer functions),
-- so nobody can grant themselves points from the browser.

-- ---------------------------------------------------------------- tables
create table public.point_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('first_site','publish','referral','referred','team_join','feedback','redeem')),
  ref text not null,
  points integer not null check (points <> 0),
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
create index point_events_user_idx on public.point_events(user_id, created_at desc);

create table public.referral_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{6,12}$'),
  created_at timestamptz not null default now()
);

create table public.referrals (
  referred_id uuid primary key references auth.users(id) on delete cascade,
  referrer_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  rewarded_at timestamptz,
  check (referred_id <> referrer_id)
);
create index referrals_referrer_idx on public.referrals(referrer_id);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  workspace_id uuid references public.workspaces(id) on delete set null,
  kind text not null check (kind in ('idea','problem','love','other')),
  message text not null check (char_length(message) between 10 and 4000),
  page text,
  created_at timestamptz not null default now()
);
create index feedback_time_idx on public.feedback(created_at desc);

create table public.workspace_rewards (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  reward text not null check (reward in ('website_slot','ai_boost')),
  amount integer not null check (amount > 0),
  month date,
  created_at timestamptz not null default now()
);
create index workspace_rewards_ws_idx on public.workspace_rewards(workspace_id, reward);

alter table public.point_events enable row level security;
alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;
alter table public.feedback enable row level security;
alter table public.workspace_rewards enable row level security;

-- Read-only from the browser. All writes go through the functions below.
create policy point_events_read on public.point_events for select to authenticated using (user_id = (select auth.uid()));
create policy referral_codes_read on public.referral_codes for select to authenticated using (user_id = (select auth.uid()));
create policy referrals_read on public.referrals for select to authenticated using (referrer_id = (select auth.uid()));
create policy feedback_read on public.feedback for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy workspace_rewards_read on public.workspace_rewards for select to authenticated using ((select private.is_member(workspace_id)));

-- ---------------------------------------------------------------- rules
-- The single source of truth for what earns and costs what. The app reads it through get_rewards().
create or replace function private.points_rules()
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'first_site', 50,
    'publish', 100, 'publish_max', 5,
    'referral', 200, 'referred', 100, 'referral_max', 20,
    'team_join', 50, 'team_join_max', 10,
    'feedback', 25, 'feedback_days', 7,
    'website_slot_cost', 600, 'website_slot_max', 2,
    'ai_boost_cost', 200, 'ai_boost_amount', 10, 'ai_boost_max', 5
  );
$$;

create or replace function private.award(p_user uuid, p_kind text, p_ref text, p_points integer, p_note text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null then return false; end if;
  insert into public.point_events(user_id, kind, ref, points, note)
  values (p_user, p_kind, left(p_ref, 120), p_points, left(p_note, 200))
  on conflict (user_id, kind, ref) do nothing;
  return found;
end; $$;

-- A referred friend earns both people points once they have a real account and a published website.
create or replace function private.reward_referral(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.referrals; rules jsonb := private.points_rules(); anon boolean;
begin
  select * into r from public.referrals where referred_id = p_user and rewarded_at is null for update;
  if r.referred_id is null then return; end if;
  select coalesce(is_anonymous, false) into anon from auth.users where id = p_user;
  if anon then return; end if;
  if not exists (select 1 from public.sites where created_by = p_user and published_at is not null) then return; end if;
  if (select count(*) from public.point_events where user_id = r.referrer_id and kind = 'referral') < (rules->>'referral_max')::int then
    perform private.award(r.referrer_id, 'referral', p_user::text, (rules->>'referral')::int, 'A friend you invited published their first website');
  end if;
  perform private.award(p_user, 'referred', 'once', (rules->>'referred')::int, 'Welcome bonus for joining through a friend');
  update public.referrals set rewarded_at = now() where referred_id = p_user;
end; $$;

-- ---------------------------------------------------------------- triggers
create or replace function private.points_site_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin
    perform private.award(new.created_by, 'first_site', 'once', (private.points_rules()->>'first_site')::int, 'Created your first website');
  exception when others then null; -- points must never block creating a website
  end;
  return new;
end; $$;
create trigger sites_points_created after insert on public.sites for each row execute function private.points_site_created();

create or replace function private.points_site_published()
returns trigger language plpgsql security definer set search_path = '' as $$
declare u uuid; rules jsonb := private.points_rules();
begin
  if old.published_at is not null or new.published_at is null then return new; end if;
  begin
    u := coalesce(auth.uid(), new.created_by);
    if (select count(*) from public.point_events where user_id = u and kind = 'publish') < (rules->>'publish_max')::int then
      perform private.award(u, 'publish', new.id::text, (rules->>'publish')::int, 'Published ' || new.name);
    end if;
    perform private.reward_referral(u);
  exception when others then null; -- points must never block publishing
  end;
  return new;
end; $$;
create trigger sites_points_published after update of published_at on public.sites for each row execute function private.points_site_published();

-- Record who referred a new account (the code travels in the sign-up metadata).
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare ws uuid; display text; ref_user uuid;
begin
  display := coalesce(
    nullif(new.raw_user_meta_data->>'full_name', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Guest');
  insert into public.profiles(id, email, full_name) values (new.id, new.email, display);
  insert into public.workspaces(name, owner_id) values (left(display || '''s workspace', 80), new.id) returning id into ws;
  insert into public.workspace_members(workspace_id, user_id, role) values (ws, new.id, 'owner') on conflict do nothing;
  update public.profiles set current_workspace_id = ws where id = new.id;
  begin
    select user_id into ref_user from public.referral_codes where code = lower(left(new.raw_user_meta_data->>'referral', 12));
    if ref_user is not null and ref_user <> new.id then
      insert into public.referrals(referred_id, referrer_id) values (new.id, ref_user) on conflict do nothing;
    end if;
  exception when others then null; -- a bad referral code must never block sign-up
  end;
  return new;
end; $$;

-- Teammates: the person who sent the invitation earns points when it's accepted.
create or replace function public.accept_invitation(p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare inv public.workspace_invitations; my_email text; rules jsonb := private.points_rules();
begin
  select email into my_email from auth.users where id = auth.uid();
  select * into inv from public.workspace_invitations where token = p_token and accepted_at is null and expires_at > now();
  if inv.id is null then raise exception 'Invitation not found or expired'; end if;
  if lower(inv.email) <> lower(my_email) then raise exception 'This invitation was sent to a different email address'; end if;
  insert into public.workspace_members(workspace_id, user_id, role) values (inv.workspace_id, auth.uid(), inv.role)
    on conflict (workspace_id, user_id) do nothing;
  update public.workspace_invitations set accepted_at = now() where id = inv.id;
  update public.profiles set current_workspace_id = inv.workspace_id where id = auth.uid();
  begin
    if inv.invited_by is not null and inv.invited_by <> auth.uid()
       and (select count(*) from public.point_events where user_id = inv.invited_by and kind = 'team_join') < (rules->>'team_join_max')::int then
      perform private.award(inv.invited_by, 'team_join', inv.id::text, (rules->>'team_join')::int, 'A teammate joined your workspace');
    end if;
  exception when others then null;
  end;
  return inv.workspace_id;
end; $$;

-- Bonus website slots bought with points raise the plan's limit.
create or replace function private.enforce_site_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare lim integer; cnt integer;
begin
  select p.max_websites into lim from public.workspaces w join public.plans p on p.id = w.plan_id where w.id = new.workspace_id;
  lim := coalesce(lim, 1) + coalesce((select sum(amount) from public.workspace_rewards where workspace_id = new.workspace_id and reward = 'website_slot'), 0);
  select count(*) into cnt from public.sites s where s.workspace_id = new.workspace_id and s.status <> 'archived';
  if cnt >= lim then
    raise exception 'PLAN_LIMIT: Your plan allows % website(s). Upgrade or archive a website to create another.', lim
      using errcode = 'P0001';
  end if;
  return new;
end; $$;

-- ---------------------------------------------------------------- API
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
    'can_redeem', private.has_role(ws, array['owner','admin']),
    'events', coalesce((select jsonb_agg(e order by e.created_at desc) from (
      select id, kind, points, note, created_at from public.point_events where user_id = me order by created_at desc limit 30) e), '[]'::jsonb)
  );
end; $$;

create or replace function public.submit_feedback(p_kind text, p_message text, p_page text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); ws uuid; fid uuid; rules jsonb := private.points_rules(); msg text := btrim(coalesce(p_message, '')); got boolean := false;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if p_kind not in ('idea','problem','love','other') then return jsonb_build_object('error', 'Pick what kind of feedback this is.'); end if;
  if char_length(msg) < 10 then return jsonb_build_object('error', 'Tell us a little more (at least 10 characters).'); end if;
  if (select count(*) from public.feedback where user_id = me and created_at > now() - interval '1 day') >= 5 then
    return jsonb_build_object('error', 'Thanks for all the feedback today! Please send more tomorrow.');
  end if;
  select current_workspace_id into ws from public.profiles where id = me;
  insert into public.feedback(user_id, workspace_id, kind, message, page) values (me, ws, p_kind, left(msg, 4000), left(p_page, 200)) returning id into fid;
  if char_length(msg) >= 20 and not exists (
    select 1 from public.point_events where user_id = me and kind = 'feedback'
      and created_at > now() - make_interval(days => (rules->>'feedback_days')::int)) then
    got := private.award(me, 'feedback', fid::text, (rules->>'feedback')::int, 'Shared feedback');
  end if;
  return jsonb_build_object('points', case when got then (rules->>'feedback')::int else 0 end);
end; $$;

create or replace function public.redeem_reward(p_reward text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); ws uuid; rules jsonb := private.points_rules(); bal integer; cost integer; rid uuid; v_month date := date_trunc('month', now())::date;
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
  else
    return jsonb_build_object('error', 'Unknown reward.');
  end if;
  if bal < cost then return jsonb_build_object('error', 'You don''t have enough points for this yet.'); end if;
  insert into public.workspace_rewards(workspace_id, user_id, reward, amount, month)
  values (ws, me, p_reward, case when p_reward = 'website_slot' then 1 else (rules->>'ai_boost_amount')::int end, case when p_reward = 'ai_boost' then v_month end)
  returning id into rid;
  perform private.award(me, 'redeem', rid::text, -cost, case when p_reward = 'website_slot' then 'Unlocked an extra website slot' else 'Unlocked ' || (rules->>'ai_boost_amount') || ' extra AI generations' end);
  return jsonb_build_object('ok', true, 'balance', bal - cost);
end; $$;

revoke all on function public.get_rewards() from public, anon;
revoke all on function public.submit_feedback(text, text, text) from public, anon;
revoke all on function public.redeem_reward(text) from public, anon;
grant execute on function public.get_rewards() to authenticated;
grant execute on function public.submit_feedback(text, text, text) to authenticated;
grant execute on function public.redeem_reward(text) to authenticated;
revoke all on function private.award(uuid, text, text, integer, text) from public, anon, authenticated;
revoke all on function private.reward_referral(uuid) from public, anon, authenticated;
