-- Website chat (Poppy): the questions visitors ask the chat on a live website, so the owner can
-- see what people want to know and teach the chat anything it couldn't answer. Only the question
-- is kept, never who asked it. Visitors write through log_site_chat, which also caps how many
-- questions one website can take, so nobody can run up AI costs by spamming the chat.
create table public.site_chat_questions (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  question text not null,
  answered boolean not null default true,
  page_path text,
  created_at timestamptz not null default now()
);
create index site_chat_questions_site_idx on public.site_chat_questions(site_id, created_at desc);
create index site_chat_questions_workspace_idx on public.site_chat_questions(workspace_id);
alter table public.site_chat_questions enable row level security;
create policy site_chat_questions_read on public.site_chat_questions for select to authenticated using ((select private.is_member(workspace_id)));
create policy site_chat_questions_delete on public.site_chat_questions for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));

-- Returns the new row's id, or raises RATE_LIMIT. Only for published sites with the chat switched on.
create or replace function public.log_site_chat(p_site uuid, p_question text, p_path text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare ws uuid; cfg jsonb := private.app_settings(p_site, 'popups'); recent int; qid uuid;
begin
  select s.workspace_id into ws from public.sites s where s.id = p_site and s.status = 'published';
  if ws is null or cfg is null or coalesce((cfg->'chat'->>'on')::boolean, false) is not true then return null; end if;
  select count(*) into recent from public.site_chat_questions q where q.site_id = p_site and q.created_at > now() - interval '10 minutes';
  if recent >= 150 then raise exception 'RATE_LIMIT'; end if;
  insert into public.site_chat_questions(site_id, workspace_id, question, page_path)
  values (p_site, ws, left(trim(p_question), 500), left(p_path, 300)) returning id into qid;
  return qid;
end; $$;

-- Marks a logged question as one the chat couldn't answer (set right after the answer is worked out).
create or replace function public.mark_site_chat_unanswered(p_site uuid, p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.site_chat_questions set answered = false
  where id = p_id and site_id = p_site and created_at > now() - interval '5 minutes';
$$;

revoke all on function public.log_site_chat(uuid, text, text) from public;
revoke all on function public.mark_site_chat_unanswered(uuid, uuid) from public;
grant execute on function public.log_site_chat(uuid, text, text) to anon, authenticated;
grant execute on function public.mark_site_chat_unanswered(uuid, uuid) to anon, authenticated;
