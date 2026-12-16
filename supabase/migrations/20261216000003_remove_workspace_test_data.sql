-- Removes the workspaces created while testing the workspace switcher (guest accounts only).
delete from public.workspaces w
using auth.users u
where u.id = w.owner_id and u.is_anonymous and w.name = 'Bright Spark Electrical' and w.created_at >= '2026-12-16';
