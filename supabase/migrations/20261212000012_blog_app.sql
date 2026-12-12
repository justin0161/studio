-- Blog app: owners write posts for their own website. Posts are app_items of kind 'post'
-- under the 'blog' app, so they share the same security, cleaning and public functions as
-- the other site-builder apps. Posts can be long, so they get a larger size allowance.
do $$
declare c record;
begin
  for c in select conname from pg_constraint
    where conrelid = 'public.app_items'::regclass and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%app_id%' or pg_get_constraintdef(oid) ilike '%kind%' or pg_get_constraintdef(oid) ilike '%pg_column_size%')
  loop
    execute format('alter table public.app_items drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.app_items add constraint app_items_app_id_check
  check (app_id in ('store','directory','properties','saas','events','jobs','blog'));
alter table public.app_items add constraint app_items_kind_check
  check (kind in ('product','listing','property','roadmap','changelog','event','job','post'));
alter table public.app_items add constraint app_items_data_check
  check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= case when kind = 'post' then 262144 else 65536 end);

-- Visitors get the Blog's settings (menu label, title, introduction) like the other apps.
create or replace function public.get_published_apps(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(a.app_id, a.settings), '{}'::jsonb)
  from public.site_apps a join public.sites s on s.id = a.site_id
  where s.slug = lower(p_slug) and s.status = 'published' and s.published is not null and a.enabled
    and a.app_id in ('seo', 'bookings', 'reviews', 'signups', 'store', 'directory', 'properties', 'saas', 'events', 'jobs', 'blog');
$$;

-- AI writing help in the Blog editor is logged so it counts towards the plan's AI allowance.
alter table public.ai_usage drop constraint if exists ai_usage_kind_check;
alter table public.ai_usage add constraint ai_usage_kind_check
  check (kind in ('generate_prompt','generate_url','generate_image','edit','help','translate','employee','blog'));
