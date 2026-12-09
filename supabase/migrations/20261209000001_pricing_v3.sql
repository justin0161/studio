-- Caspa Studio pricing v3: Free, Starter, Business, Agency and Enterprise (US dollars).
-- Starter is the one-business plan; Business unlocks every app; Agency is priced per site.
-- Professional ('pro') is retired but kept, unchanged in what it includes, for anyone already on it.

alter table public.plans add column if not exists monthly_visits integer not null default 0 check (monthly_visits >= 0);
alter table public.plans add column if not exists app_level smallint not null default 0 check (app_level between 0 and 2);
alter table public.plans add column if not exists price_yearly_pennies integer check (price_yearly_pennies >= 0);
alter table public.plans add column if not exists extra_site_pennies integer check (extra_site_pennies >= 0);

update public.plans set name = 'Free', price_pennies = 0, price_yearly_pennies = null, extra_site_pennies = null, currency = 'usd',
  max_websites = 1, ai_generations_per_month = 3, ai_cost_cap_usd = 1, custom_domains = false, remove_branding = false,
  team_members = 1, monthly_visits = 2000, app_level = 0, sort = 0, active = true, custom_pricing = false,
  features = array['1 website','Free Caspa address','3 AI generations a month','Contacts, sign-ups and QR codes'], updated_at = now()
  where id = 'free';

insert into public.plans (id, name, price_pennies, price_yearly_pennies, currency, max_websites, ai_generations_per_month, ai_cost_cap_usd,
  custom_domains, remove_branding, team_members, monthly_visits, app_level, features, sort, active, custom_pricing)
values
  ('starter', 'Starter', 1900, 18000, 'usd', 1, 20, 3, true, true, 1, 25000, 1,
    array['1 website','Your own domain','No Caspa branding','SEO, reviews and automations'], 1, true, false),
  ('business', 'Business', 3900, 38400, 'usd', 3, 60, 8, true, true, 3, 100000, 2,
    array['3 websites','Your own domains','Every app, including shop and bookings','Priority support'], 2, true, false)
on conflict (id) do update set name = excluded.name, price_pennies = excluded.price_pennies, price_yearly_pennies = excluded.price_yearly_pennies,
  currency = 'usd', max_websites = excluded.max_websites, ai_generations_per_month = excluded.ai_generations_per_month,
  ai_cost_cap_usd = excluded.ai_cost_cap_usd, custom_domains = true, remove_branding = true, team_members = excluded.team_members,
  monthly_visits = excluded.monthly_visits, app_level = excluded.app_level, features = excluded.features, sort = excluded.sort,
  active = true, custom_pricing = false, updated_at = now();

update public.plans set name = 'Agency', price_pennies = 14900, price_yearly_pennies = 148800, extra_site_pennies = 500, currency = 'usd',
  max_websites = 25, ai_generations_per_month = 300, ai_cost_cap_usd = 35, custom_domains = true, remove_branding = true,
  team_members = 10, monthly_visits = 500000, app_level = 2, sort = 3, active = true, custom_pricing = false,
  features = array['25 client websites','Extra sites $5 each','White-label branding','Every app'], updated_at = now()
  where id = 'agency';

update public.plans set monthly_visits = 5000000, app_level = 2, sort = 4, active = true, updated_at = now() where id = 'enterprise';

-- Professional: hidden from the pricing page; existing workspaces keep what they had.
update public.plans set active = false, sort = 9, monthly_visits = 100000, app_level = 2, updated_at = now() where id = 'pro';

-- Caspa Points now buy time on Business (Professional is retired).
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
    'plan_upgrade_cost', 1500, 'plan_upgrade_days', 30, 'plan_upgrade_plan', 'business', 'plan_upgrade_max_days', 365
  );
$$;
-- Anyone already holding points time on Professional moves to Business for the rest of it.
update public.workspaces set plan_id = 'business' where plan_id = 'pro' and points_plan_until is not null;

-- Which plans can install which apps. 0: every plan. 1: Starter and up. 2: Business and up.
-- Must match APP_LEVEL in src/lib/apps/catalog.ts.
create or replace function private.app_min_level(p_app text)
returns smallint language sql immutable set search_path = '' as $$
  select case
    when p_app in ('qr', 'contacts', 'signups') then 0
    when p_app in ('seo', 'reviews', 'automations') then 1
    else 2
  end::smallint;
$$;

-- New installs are checked against the workspace's plan. Apps installed before this stay installed.
create or replace function private.check_app_plan()
returns trigger language plpgsql security definer set search_path = '' as $$
declare lvl smallint;
begin
  select p.app_level into lvl from public.workspaces w join public.plans p on p.id = w.plan_id where w.id = new.workspace_id;
  if coalesce(lvl, 0) < private.app_min_level(new.app_id) and not private.is_admin() then
    raise exception 'This app is not included in your plan' using errcode = 'P0001', hint = 'upgrade';
  end if;
  return new;
end; $$;

drop trigger if exists site_apps_plan_check on public.site_apps;
create trigger site_apps_plan_check before insert on public.site_apps
  for each row execute function private.check_app_plan();
