-- Removes the workspace created while testing that new workspaces copy the plan (guest accounts only).
delete from public.workspaces w
using auth.users u
where u.id = w.owner_id and u.is_anonymous and w.name = 'Bright Spark Electrical' and w.created_at >= '2026-12-16';
