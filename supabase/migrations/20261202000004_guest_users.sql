-- Guest (anonymous) sessions have no email: give them a sensible display name.
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare ws uuid; display text;
begin
  display := coalesce(
    nullif(new.raw_user_meta_data->>'full_name', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Guest');
  insert into public.profiles(id, email, full_name) values (new.id, new.email, display);
  insert into public.workspaces(name, owner_id) values (left(display || '''s workspace', 80), new.id) returning id into ws;
  insert into public.workspace_members(workspace_id, user_id, role) values (ws, new.id, 'owner') on conflict do nothing;
  update public.profiles set current_workspace_id = ws where id = new.id;
  return new;
end; $$;
