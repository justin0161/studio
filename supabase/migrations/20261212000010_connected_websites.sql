-- Connected websites: a business keeps its existing website (built anywhere) and connects it,
-- so visits, enquiries, apps, workflows and the AI team work for it.
--
-- A connected site is a normal row in public.sites with source_type = 'connected' and
-- source_url = the address of the owner's own website. It stays a draft until the owner proves
-- the website is theirs by adding the install code (checked server-side); then it is published
-- so the visit counter, the enquiry button and app pages on name.caspa.website accept data.

alter table public.sites drop constraint if exists sites_source_type_check;
alter table public.sites add constraint sites_source_type_check
  check (source_type in ('blank','prompt','url','image','template','duplicate','connected'));

alter table public.sites add column if not exists connected_at timestamptz;

-- The public lookup also says where a connected website really lives, so its Caspa address
-- can send visitors there (the return type changes, so the function is recreated).
drop function if exists public.get_published_site(text);
create function public.get_published_site(p_slug text)
returns table(id uuid, name text, slug text, document jsonb, show_branding boolean, external_url text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.name, s.slug, s.published,
    not (p.remove_branding and (w.points_plan_until is null or w.points_plan_until > now())),
    case when s.source_type = 'connected' then s.source_url end
  from public.sites s join public.workspaces w on w.id = s.workspace_id join public.plans p on p.id = w.plan_id
  where s.slug = lower(p_slug) and s.status = 'published' and s.published is not null;
$$;
revoke all on function public.get_published_site(text) from public;
grant execute on function public.get_published_site(text) to anon, authenticated;

-- The address of a live connected website, so the visit counter and enquiry button only
-- accept requests sent from that website's own pages.
create or replace function public.get_connected_url(p_site uuid)
returns text language sql stable security definer set search_path = '' as $$
  select s.source_url from public.sites s
  where s.id = p_site and s.source_type = 'connected' and s.status = 'published' and s.connected_at is not null;
$$;
revoke all on function public.get_connected_url(uuid) from public;
grant execute on function public.get_connected_url(uuid) to anon, authenticated;
