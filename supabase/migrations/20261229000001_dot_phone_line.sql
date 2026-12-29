-- Dot's phone line: a UK number that missed calls are forwarded to. Dot texts the caller
-- straight away and keeps the conversation going by text until the team takes over.
-- Webhooks from the phone provider write with the server key; owners read and manage their own.

create table public.phone_lines (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  site_id uuid not null unique references public.sites(id) on delete cascade,
  business_number text not null,
  dot_number text unique,
  provider_sid text,
  status text not null default 'pending' check (status in ('pending', 'active', 'paused')),
  auto_reply boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index phone_lines_workspace_idx on public.phone_lines(workspace_id);

create table public.phone_threads (
  id uuid primary key default gen_random_uuid(),
  line_id uuid not null references public.phone_lines(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,
  caller text not null,
  state jsonb not null default '{}',
  lead_id uuid references public.leads(id) on delete set null,
  last_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (line_id, caller)
);
create index phone_threads_site_idx on public.phone_threads(site_id, last_at desc);

create table public.phone_messages (
  id bigint generated always as identity primary key,
  thread_id uuid not null references public.phone_threads(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,
  direction text not null check (direction in ('in', 'out')),
  kind text not null default 'sms' check (kind in ('call', 'sms')),
  body text not null default '',
  provider_sid text,
  status text not null default 'sent',
  created_at timestamptz not null default now()
);
create index phone_messages_thread_idx on public.phone_messages(thread_id, created_at);
create unique index phone_messages_sid_idx on public.phone_messages(provider_sid) where provider_sid is not null;

alter table public.phone_lines enable row level security;
alter table public.phone_threads enable row level security;
alter table public.phone_messages enable row level security;

create policy phone_lines_read on public.phone_lines for select to authenticated using ((select private.is_member(workspace_id)));
create policy phone_lines_insert on public.phone_lines for insert to authenticated with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy phone_lines_update on public.phone_lines for update to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor']))) with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy phone_lines_delete on public.phone_lines for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy phone_threads_read on public.phone_threads for select to authenticated using ((select private.is_member(workspace_id)));
create policy phone_messages_read on public.phone_messages for select to authenticated using ((select private.is_member(workspace_id)));
