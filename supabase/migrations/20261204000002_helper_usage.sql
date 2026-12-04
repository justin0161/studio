-- Caspa helper answers are logged in ai_usage so they share the rate limit and the
-- monthly cost cap, but they don't count as website generations.
do $$
declare c text;
begin
  select conname into c from pg_constraint
  where conrelid = 'public.ai_usage'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%kind%';
  if c is not null then execute format('alter table public.ai_usage drop constraint %I', c); end if;
end $$;
alter table public.ai_usage add constraint ai_usage_kind_check
  check (kind in ('generate_prompt','generate_url','generate_image','edit','help'));
