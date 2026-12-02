-- Let the API join workspace members to their profiles, and create the
-- profile before the membership so the new foreign key is always satisfied.
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare ws uuid; display text;
begin
  display := coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1));
  insert into public.profiles(id, email, full_name) values (new.id, new.email, display);
  insert into public.workspaces(name, owner_id) values (left(display || '''s workspace', 80), new.id) returning id into ws;
  insert into public.workspace_members(workspace_id, user_id, role) values (ws, new.id, 'owner') on conflict do nothing;
  update public.profiles set current_workspace_id = ws where id = new.id;
  return new;
end; $$;

alter table public.workspace_members
  add constraint workspace_members_user_profile_fk foreign key (user_id) references public.profiles(id) on delete cascade;
