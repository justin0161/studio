-- Live "is this web address free?" check for the address picker. Website rows are private to
-- their workspace, so this answers only available / taken / yours for up to 12 names at a time,
-- and reveals nothing else about the website that holds a name. Signed-in users only.
create or replace function public.site_name_status(p_names text[], p_site uuid default null)
returns table (name text, status text)
language sql stable security definer set search_path = '' as $$
  select n.name,
         case
           when s.id is null then 'available'
           when s.id = p_site and private.is_member(s.workspace_id) then 'yours'
           else 'taken'
         end
  from (select distinct lower(x) as name from unnest(p_names[1:12]) as x where x is not null) n
  left join public.sites s on s.slug = n.name
  where auth.uid() is not null;
$$;

revoke all on function public.site_name_status(text[], uuid) from public, anon;
grant execute on function public.site_name_status(text[], uuid) to authenticated;
