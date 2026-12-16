-- Removes the sticky notes written while testing "My notes" (guest accounts only, before launch).
delete from public.personal_notes n
using auth.users u
where u.id = n.user_id and u.is_anonymous and n.created_at < '2026-12-17';
