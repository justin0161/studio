-- "My business brain": notes the owner writes about their business. The AI team reads them before every job.
-- A note with no website applies to every website in the workspace.
create table public.business_brain (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  site_id uuid references public.sites(id) on delete cascade,
  kind text not null default 'other' check (kind in ('about','products','faq','policies','voice','customers','offers','team','other')),
  title text not null default '' check (char_length(title) <= 120),
  body text not null check (char_length(body) between 1 and 20000),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index business_brain_idx on public.business_brain(workspace_id, updated_at desc);
create index business_brain_site_idx on public.business_brain(site_id);
create index business_brain_created_by_idx on public.business_brain(created_by);
alter table public.business_brain enable row level security;
create policy business_brain_read on public.business_brain for select to authenticated using ((select private.is_member(workspace_id)));
create policy business_brain_insert on public.business_brain for insert to authenticated with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy business_brain_update on public.business_brain for update to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor']))) with check ((select private.has_role(workspace_id, array['owner','admin','editor'])));
create policy business_brain_delete on public.business_brain for delete to authenticated using ((select private.has_role(workspace_id, array['owner','admin','editor'])));
