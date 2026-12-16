-- "My notes": sticky notes a person keeps for themselves. Private to the person who wrote them
-- (not even workspace owners can read them) and never read by the AI team. They live in the
-- workspace that was open when they were written.
create table public.personal_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  color text not null default 'yellow' check (color in ('yellow','pink','blue','green','orange','purple')),
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index personal_notes_owner_idx on public.personal_notes(user_id, workspace_id, sort);
create index personal_notes_workspace_idx on public.personal_notes(workspace_id);
create trigger personal_notes_touch before update on public.personal_notes for each row execute function private.touch_updated_at();

-- No more than 200 notes per person in a workspace.
create or replace function private.enforce_personal_note_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.personal_notes n where n.user_id = new.user_id and n.workspace_id = new.workspace_id) >= 200 then
    raise exception 'NOTE_LIMIT: You can keep up to 200 notes in a workspace.' using errcode = 'P0001';
  end if;
  return new;
end; $$;
create trigger personal_notes_limit before insert on public.personal_notes for each row execute function private.enforce_personal_note_limit();

alter table public.personal_notes enable row level security;
create policy personal_notes_read on public.personal_notes for select to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member(workspace_id)));
create policy personal_notes_insert on public.personal_notes for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_member(workspace_id)));
create policy personal_notes_update on public.personal_notes for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_member(workspace_id)))
  with check (user_id = (select auth.uid()) and (select private.is_member(workspace_id)));
create policy personal_notes_delete on public.personal_notes for delete to authenticated
  using (user_id = (select auth.uid()));
