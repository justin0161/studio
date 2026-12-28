-- Popups (Poppy's app): live websites can read its settings like the other on-site apps.
-- Leads from popups go through public.submit_lead, so no new table is needed.
CREATE OR REPLACE FUNCTION public.get_published_apps(p_slug text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_object_agg(a.app_id, a.settings), '{}'::jsonb)
  from public.site_apps a join public.sites s on s.id = a.site_id
  where s.slug = lower(p_slug) and s.status = 'published' and s.published is not null and a.enabled
    and a.app_id in ('seo', 'bookings', 'reviews', 'signups', 'store', 'directory', 'properties', 'saas', 'events', 'jobs', 'blog', 'whatsapp', 'announcement', 'popups');
$function$;
