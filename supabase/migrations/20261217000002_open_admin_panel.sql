-- The admin panel is open to everyone for now. The server does the admin work with its own
-- service key (never sent to the browser), so the checks below also accept that key.
-- Making someone a platform admin still needs an admin account (protect_profile_columns is unchanged).
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not (private.is_admin() or coalesce(auth.role(), '') = 'service_role') then raise exception 'Not allowed'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'new_users_30d', (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'workspaces', (select count(*) from public.workspaces),
    'free_workspaces', (select count(*) from public.workspaces where plan_id = 'free'),
    'sites', (select count(*) from public.sites),
    'published_sites', (select count(*) from public.sites where status = 'published'),
    'active_subscriptions', (select count(*) from public.subscriptions where status in ('active','trialing')),
    'mrr_pennies', (select coalesce(sum(p.price_pennies), 0) from public.subscriptions s join public.plans p on p.id = s.plan_id where s.status in ('active','trialing')),
    'ai_requests_30d', (select count(*) from public.ai_usage where created_at > now() - interval '30 days'),
    'ai_cost_usd_30d', (select coalesce(sum(cost_usd), 0) from public.ai_usage where created_at > now() - interval '30 days'),
    'page_views_30d', (select count(*) from public.page_views where created_at > now() - interval '30 days'),
    'leads_30d', (select count(*) from public.leads where created_at > now() - interval '30 days')
  );
end; $$;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated, service_role;

create or replace function private.protect_workspace_columns()
returns trigger language plpgsql security definer set search_path = '' as $$
declare via_points boolean := coalesce(current_setting('caspa.points_plan', true), '') = 'on';
  trusted boolean := private.is_admin() or coalesce(auth.role(), '') = 'service_role';
begin
  if (new.owner_id is distinct from old.owner_id) and not trusted then
    raise exception 'Not allowed';
  end if;
  if (new.plan_id is distinct from old.plan_id or new.points_plan_until is distinct from old.points_plan_until) then
    if via_points then return new; end if;
    if not trusted then raise exception 'Not allowed'; end if;
    if new.plan_id is distinct from old.plan_id then new.points_plan_until := null; end if;
  end if;
  return new;
end; $$;
