-- Hosting control panel support.

-- Workspace members can list (not just upload/delete) their own site media,
-- so the hosting file manager can show what's stored for each website.
create policy "assets: members list" on storage.objects for select to authenticated
  using (bucket_id = 'site-assets' and (select private.is_member(((storage.foldername(name))[1])::uuid)));

-- Records the result of a DNS check made by the server. Owners/admins only.
-- It can only mark a domain verified (DNS points at us) or pending; never
-- "active", which is reserved for when routing and SSL are actually live.
create or replace function public.record_domain_check(p_domain uuid, p_dns_ok boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ws uuid;
  v_status text;
begin
  select workspace_id into v_ws from public.domains where id = p_domain;
  if v_ws is null or not (select private.has_role(v_ws, array['owner','admin'])) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.domains
     set status = case when status = 'active' then 'active' when p_dns_ok then 'verified' else 'pending' end,
         last_checked_at = now()
   where id = p_domain
  returning status into v_status;
  return v_status;
end;
$$;

revoke all on function public.record_domain_check(uuid, boolean) from public, anon;
grant execute on function public.record_domain_check(uuid, boolean) to authenticated;
