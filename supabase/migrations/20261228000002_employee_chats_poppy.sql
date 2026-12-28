-- Poppy (popups) can chat: her messages were refused by the member check.
-- The c_<uuid> pattern stays so old chats with owner-made employees (feature removed) still validate.
alter table public.employee_chats drop constraint employee_chats_member_check;
alter table public.employee_chats add constraint employee_chats_member_check check (
  member = any (array['caspa','pip','bruno','millie','ziggy','dot','ace','penny','maxxe','scout','quinn','poppy']::text[])
  or member ~ '^c_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
);
