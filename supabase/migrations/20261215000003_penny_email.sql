-- Penny joins the AI team for email marketing. She takes over the email job (its drafts stay
-- in the work history under 'email'), and she has her own chat.
alter table public.employee_chats drop constraint if exists employee_chats_member_check;
alter table public.employee_chats add constraint employee_chats_member_check check (member in ('caspa','pip','bruno','millie','dex','ziggy','scout','dot','ace','penny'));
