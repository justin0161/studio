-- Caspa Studio pricing: Free, Professional, Agency and Enterprise, in US dollars.
alter table public.plans add column if not exists custom_pricing boolean not null default false;

update public.plans set name = 'Free', price_pennies = 0, currency = 'usd', max_websites = 1, sort = 0, active = true,
  features = array['1 website','AI website builder','Website editor','Caspa branding'], updated_at = now()
  where id = 'free';

update public.plans set name = 'Professional', price_pennies = 9900, currency = 'usd', max_websites = 5,
  custom_domains = true, remove_branding = true, sort = 1, active = true, stripe_price_id = null,
  features = array['5 websites','Custom domains','Website hosting','Remove Caspa branding'], updated_at = now()
  where id = 'pro';

update public.plans set name = 'Agency', price_pennies = 29900, currency = 'usd', max_websites = 30,
  custom_domains = true, remove_branding = true, sort = 2, active = true, stripe_price_id = null,
  features = array['30 websites','Custom domains','Website hosting','White-label branding','Client management'], updated_at = now()
  where id = 'agency';

insert into public.plans (id, name, price_pennies, currency, max_websites, ai_generations_per_month, ai_cost_cap_usd,
  custom_domains, remove_branding, team_members, features, sort, active, custom_pricing)
values ('enterprise', 'Enterprise', 0, 'usd', 1000, 2000, 200, true, true, 10000,
  array['Custom website limits','Unlimited team members','Dedicated support','Custom solutions'], 3, true, true)
on conflict (id) do update set name = excluded.name, price_pennies = 0, currency = 'usd', custom_pricing = true,
  features = excluded.features, sort = 3, active = true, updated_at = now();

-- Starter and Business are retired (no workspace uses them). Kept, but hidden, so history stays intact.
update public.plans set active = false, sort = 9, updated_at = now() where id in ('starter', 'business');

-- Enterprise enquiries from the pricing page. Anyone can send one; only platform admins can read them.
create table if not exists public.sales_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 200),
  company text check (char_length(company) <= 120),
  websites text check (char_length(websites) <= 40),
  message text not null check (char_length(message) between 1 and 3000),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists sales_enquiries_time_idx on public.sales_enquiries(created_at desc);
alter table public.sales_enquiries enable row level security;
create policy sales_enquiries_read on public.sales_enquiries for select to authenticated using ((select private.is_admin()));

create or replace function public.submit_sales_enquiry(p_name text, p_email text, p_company text, p_websites text, p_message text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare em text := lower(trim(coalesce(p_email, '')));
begin
  if char_length(trim(coalesce(p_name, ''))) < 1 then return jsonb_build_object('error', 'Please add your name.'); end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(em) > 200 then return jsonb_build_object('error', 'Please add a valid email address.'); end if;
  if char_length(trim(coalesce(p_message, ''))) < 10 then return jsonb_build_object('error', 'Please tell us a little about what you need.'); end if;
  if (select count(*) from public.sales_enquiries where email = em and created_at > now() - interval '1 day') >= 3 then
    return jsonb_build_object('error', 'We''ve already got your enquiry. We''ll be in touch soon.');
  end if;
  if (select count(*) from public.sales_enquiries where created_at > now() - interval '1 hour') >= 60 then
    return jsonb_build_object('error', 'We''re getting a lot of enquiries right now. Please try again in a little while.');
  end if;
  insert into public.sales_enquiries (name, email, company, websites, message, user_id)
  values (left(trim(p_name), 100), em, nullif(left(trim(coalesce(p_company, '')), 120), ''), nullif(left(trim(coalesce(p_websites, '')), 40), ''),
          left(trim(p_message), 3000), auth.uid());
  return jsonb_build_object('ok', true);
end; $$;

revoke all on function public.submit_sales_enquiry(text, text, text, text, text) from public;
grant execute on function public.submit_sales_enquiry(text, text, text, text, text) to anon, authenticated;
