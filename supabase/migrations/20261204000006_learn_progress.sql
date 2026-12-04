-- Which Learn lessons each person has finished. People only ever see and change their own rows.
create table if not exists public.learn_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson text not null check (lesson ~ '^[a-z0-9-]{1,40}/[a-z0-9-]{1,40}$'),
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson)
);

alter table public.learn_progress enable row level security;

create policy "learn_progress_select_own" on public.learn_progress
  for select to authenticated using (user_id = (select auth.uid()));
create policy "learn_progress_insert_own" on public.learn_progress
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "learn_progress_delete_own" on public.learn_progress
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, delete on public.learn_progress to authenticated;
