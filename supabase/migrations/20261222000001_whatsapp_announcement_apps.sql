-- WhatsApp Chat and Announcement Bar: settings-only apps shown on published websites.
-- Adds them to the apps a published website may read. (SaaS Kit and Automations are parked in the
-- app catalogue; their rows stay so they can come back.)
create or replace function public.get_published_apps(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(a.app_id, a.settings), '{}'::jsonb)
  from public.site_apps a join public.sites s on s.id = a.site_id
  where s.slug = lower(p_slug) and s.status = 'published' and s.published is not null and a.enabled
    and a.app_id in ('seo', 'bookings', 'reviews', 'signups', 'store', 'directory', 'properties', 'saas', 'events', 'jobs', 'blog', 'whatsapp', 'announcement');
$$;
