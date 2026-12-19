-- Ziggy posts by himself: every post the owner scheduled to connected accounts waits here until it's due.
create table public.social_queue (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,
  work_id uuid not null references public.employee_work(id) on delete cascade,
  piece_id text not null check (piece_id ~ '^[A-Za-z0-9]{2,30}$'),
  due_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'posting', 'done', 'failed')),
  attempts integer not null default 0,
  error text not null default '' check (char_length(error) <= 1000),
  updated_at timestamptz not null default now(),
  unique (work_id, piece_id)
);
create index social_queue_due on public.social_queue (due_at) where status in ('pending', 'posting');
create index social_queue_site on public.social_queue (site_id);

alter table public.social_queue enable row level security;
create policy social_queue_read on public.social_queue for select to authenticated
  using ((select private.is_member(workspace_id)));
create policy social_queue_insert on public.social_queue for insert to authenticated
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy social_queue_update on public.social_queue for update to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_role(workspace_id, array['owner','admin','editor'])) and (select private.site_in_workspace(site_id, workspace_id)));
create policy social_queue_delete on public.social_queue for delete to authenticated
  using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

-- Every minute, when something is due, ask the app to post it. The app's address and the shared
-- secret live in Supabase Vault (ziggy_cron_url, ziggy_cron_secret); until both are saved, nothing runs.
create extension if not exists pg_cron;

create or replace function private.ziggy_post_due() returns void
language plpgsql security definer set search_path = '' as $$
declare
  u text;
  s text;
begin
  if not exists (
    select 1 from public.social_queue
    where (status = 'pending' and due_at <= now()) or (status = 'posting' and updated_at < now() - interval '15 minutes')
  ) then return; end if;
  select decrypted_secret into u from vault.decrypted_secrets where name = 'ziggy_cron_url';
  select decrypted_secret into s from vault.decrypted_secrets where name = 'ziggy_cron_secret';
  if u is null or s is null or u !~ '^https://' then return; end if;
  perform net.http_post(
    url := u,
    headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || s),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
end $$;
revoke all on function private.ziggy_post_due() from public, anon, authenticated;

select cron.schedule('ziggy-post-due', '* * * * *', 'select private.ziggy_post_due()');
