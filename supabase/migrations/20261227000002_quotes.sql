-- Quotes: an owner writes a quote, sends the customer a private link (WhatsApp, text, email),
-- and the customer accepts or declines it on a page made for them. After accepting they see how
-- to pay the deposit (the owner's own payment link or bank details); the owner then marks the
-- deposit paid and confirms the job. Customers only ever reach quotes through the two
-- security-definer functions below, by the quote's unguessable link token.

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  number integer not null check (number between 1 and 999999),
  title text not null default '' check (length(title) <= 120),
  customer_name text not null check (length(customer_name) between 1 and 120),
  customer_email text not null default '' check (length(customer_email) <= 254),
  customer_phone text not null default '' check (length(customer_phone) <= 40),
  items jsonb not null default '[]' check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 40 and pg_column_size(items) < 40000),
  notes text not null default '' check (length(notes) <= 3000),
  total_pence integer not null default 0 check (total_pence between 0 and 100000000),
  deposit_pence integer not null default 0 check (deposit_pence >= 0 and deposit_pence <= total_pence),
  valid_until date,
  status text not null default 'draft' check (status in ('draft','sent','viewed','accepted','declined','deposit_paid','confirmed','completed','cancelled')),
  sent_via text[] not null default '{}' check (cardinality(sent_via) <= 6),
  sent_at timestamptz,
  viewed_at timestamptz,
  accepted_at timestamptz,
  accepted_name text check (length(accepted_name) <= 120),
  preferred_date text check (length(preferred_date) <= 80),
  customer_note text check (length(customer_note) <= 1000),
  declined_at timestamptz,
  deposit_paid_at timestamptz,
  job_date timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site_id, number)
);
create index quotes_ws_idx on public.quotes(workspace_id, created_at desc);
create index quotes_site_idx on public.quotes(site_id, created_at desc);

alter table public.quotes enable row level security;
create policy quotes_read on public.quotes for select to authenticated using ((select private.is_member(workspace_id)));
create policy quotes_insert on public.quotes for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor']))
    and exists (select 1 from public.sites s where s.id = site_id and s.workspace_id = quotes.workspace_id));
create policy quotes_update on public.quotes for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor']))
    and exists (select 1 from public.sites s where s.id = site_id and s.workspace_id = quotes.workspace_id));
create policy quotes_delete on public.quotes for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

-- The customer's view of a quote: what it's for, the business that sent it and how to pay the
-- deposit. The first open marks a sent quote as viewed.
create or replace function public.get_quote(p_token uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare q public.quotes; s public.sites; cfg jsonb; doc jsonb;
begin
  select * into q from public.quotes where token = p_token and status <> 'draft';
  if not found then return null; end if;
  select * into s from public.sites where id = q.site_id;
  select coalesce(a.settings, '{}'::jsonb) into cfg from public.site_apps a where a.site_id = q.site_id and a.app_id = 'quotes';
  cfg := coalesce(cfg, '{}'::jsonb);
  doc := coalesce(s.published, s.draft, '{}'::jsonb);
  if q.status = 'sent' then
    update public.quotes set status = 'viewed', viewed_at = now(), updated_at = now() where id = q.id;
    q.status := 'viewed';
  end if;
  return jsonb_build_object(
    'number', q.number, 'title', q.title, 'customerName', q.customer_name, 'items', q.items, 'notes', q.notes,
    'totalPence', q.total_pence, 'depositPence', q.deposit_pence, 'validUntil', q.valid_until, 'status', q.status,
    'createdAt', q.created_at, 'acceptedAt', q.accepted_at, 'acceptedName', q.accepted_name, 'preferredDate', q.preferred_date,
    'depositPaidAt', q.deposit_paid_at, 'jobDate', q.job_date,
    'business', jsonb_build_object(
      'name', coalesce(nullif(doc #>> '{brand,name}', ''), s.name), 'logoUrl', coalesce(doc #>> '{brand,logoUrl}', ''),
      'color', coalesce(doc #>> '{theme,primary}', '#2563eb'),
      'phone', coalesce(nullif(cfg ->> 'phone', ''), doc #>> '{footer,phone}', ''),
      'email', coalesce(nullif(cfg ->> 'email', ''), doc #>> '{footer,email}', ''),
      'slug', case when s.status = 'published' then s.slug else null end),
    'pay', jsonb_build_object(
      'link', coalesce(cfg ->> 'payLink', ''), 'accountName', coalesce(cfg ->> 'accountName', ''),
      'sortCode', coalesce(cfg ->> 'sortCode', ''), 'accountNumber', coalesce(cfg ->> 'accountNumber', ''),
      'terms', coalesce(cfg ->> 'terms', '')));
end $$;

-- The customer accepts (with their name and, optionally, a preferred date) or declines.
create or replace function public.respond_quote(p_token uuid, p_action text, p_name text, p_date text, p_note text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare q public.quotes;
begin
  select * into q from public.quotes where token = p_token for update;
  if not found or q.status = 'draft' then return jsonb_build_object('ok', false, 'error', 'This quote could not be found.'); end if;
  if q.status not in ('sent', 'viewed') then return jsonb_build_object('ok', false, 'error', 'This quote has already been answered.'); end if;
  if q.valid_until is not null and q.valid_until < (now() at time zone 'Europe/London')::date then
    return jsonb_build_object('ok', false, 'error', 'This quote has expired. Get in touch and they can send a new one.');
  end if;
  if p_action = 'accept' then
    if length(trim(coalesce(p_name, ''))) < 2 then return jsonb_build_object('ok', false, 'error', 'Type your name to accept.'); end if;
    update public.quotes set status = 'accepted', accepted_at = now(), accepted_name = left(trim(p_name), 120),
      preferred_date = nullif(left(trim(coalesce(p_date, '')), 80), ''), customer_note = nullif(left(trim(coalesce(p_note, '')), 1000), ''), updated_at = now()
      where id = q.id;
  elsif p_action = 'decline' then
    update public.quotes set status = 'declined', declined_at = now(), customer_note = nullif(left(trim(coalesce(p_note, '')), 1000), ''), updated_at = now()
      where id = q.id;
  else
    return jsonb_build_object('ok', false, 'error', 'Unknown answer.');
  end if;
  return jsonb_build_object('ok', true, 'siteId', q.site_id, 'id', q.id);
end $$;

revoke all on function public.get_quote(uuid) from public;
revoke all on function public.respond_quote(uuid, text, text, text, text) from public;
grant execute on function public.get_quote(uuid) to anon, authenticated;
grant execute on function public.respond_quote(uuid, text, text, text, text) to anon, authenticated;

-- Quinn, the quotes manager, gets a chat.
alter table public.employee_chats drop constraint if exists employee_chats_member_check;
alter table public.employee_chats add constraint employee_chats_member_check
  check (member in ('caspa','pip','bruno','millie','ziggy','dot','ace','penny','maxxe','scout','quinn'));
