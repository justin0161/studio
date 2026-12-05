-- Website limit switch. Returns false for now, so workspaces can create as many websites as they like.
-- To turn the limit back on, change this to `select true` (and WEBSITE_LIMIT_ENABLED in src/lib/limits.ts).
create or replace function private.site_limit_enabled()
returns boolean language sql immutable set search_path = '' as $$ select false $$;

create or replace function private.enforce_site_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare lim integer; cnt integer;
begin
  if not private.site_limit_enabled() then return new; end if;
  select p.max_websites into lim from public.workspaces w join public.plans p on p.id = w.plan_id where w.id = new.workspace_id;
  lim := coalesce(lim, 1) + coalesce((select sum(amount) from public.workspace_rewards where workspace_id = new.workspace_id and reward = 'website_slot'), 0);
  select count(*) into cnt from public.sites s where s.workspace_id = new.workspace_id and s.status <> 'archived';
  if cnt >= lim then
    raise exception 'PLAN_LIMIT: Your plan allows % website(s). Upgrade or archive a website to create another.', lim
      using errcode = 'P0001';
  end if;
  return new;
end; $$;

revoke all on function private.site_limit_enabled() from public;
