-- Non-admin users need to read the configured AI model (not edit it).
create or replace function public.ai_settings()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select value from public.platform_settings where key = 'ai'), '{}'::jsonb);
$$;
revoke all on function public.ai_settings() from public, anon;
grant execute on function public.ai_settings() to authenticated;
