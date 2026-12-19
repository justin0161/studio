-- Ziggy works with every platform the owner uses, not only the first four.
alter table public.social_settings drop constraint if exists social_settings_platforms_check;
alter table public.social_settings add constraint social_settings_platforms_check
  check (cardinality(platforms) between 1 and 7 and platforms <@ array['instagram','facebook','linkedin','tiktok','youtube','x','pinterest']);
