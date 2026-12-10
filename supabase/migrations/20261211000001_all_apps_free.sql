-- For now every plan, including Free, can use every app (workflows included).
-- The Online Store is parked: it isn't offered anywhere, so new installs of it are refused.
-- Must match APP_LEVEL in src/lib/apps/catalog.ts.
create or replace function private.app_min_level(p_app text)
returns smallint language sql immutable set search_path = '' as $$
  select case when p_app = 'store' then 99 else 0 end::smallint;
$$;
