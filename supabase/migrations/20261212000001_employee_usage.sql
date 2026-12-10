-- AI employees (reply writer, review replies, social posts, SEO, email campaigns)
-- are logged in ai_usage so they count towards the monthly cost cap.
alter table public.ai_usage drop constraint if exists ai_usage_kind_check;
alter table public.ai_usage add constraint ai_usage_kind_check
  check (kind in ('generate_prompt','generate_url','generate_image','edit','help','translate','employee'));
