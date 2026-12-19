-- Ziggy's content library: favourites, tags, size and where each picture came from.
alter table public.social_photos
  add column favourite boolean not null default false,
  add column tags text[] not null default '{}' check (cardinality(tags) <= 12),
  add column width integer check (width is null or width between 1 and 20000),
  add column height integer check (height is null or height between 1 and 20000),
  add column duration real check (duration is null or duration between 0 and 3600),
  add column bytes integer check (bytes is null or bytes >= 0),
  add column source text not null default 'upload' check (source in ('upload', 'design'));
