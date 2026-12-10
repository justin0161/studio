-- Upserts need a plain unique index (PostgREST can't target a partial one).
-- Rows without a source have NULLs, which never clash, so this keeps the same rule.
drop index if exists public.employee_work_source_idx;
create unique index employee_work_source_idx on public.employee_work(workspace_id, source, source_id);
