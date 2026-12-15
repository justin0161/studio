-- Ace joins the AI team for paid ads. His drafts live in the work history like every other
-- job, and he has his own chat.
alter table public.employee_work drop constraint if exists employee_work_employee_check;
alter table public.employee_work add constraint employee_work_employee_check check (employee in ('enquiry','review','social','seo','email','competitors','reception','ads'));

alter table public.employee_chats drop constraint if exists employee_chats_member_check;
alter table public.employee_chats add constraint employee_chats_member_check check (member in ('caspa','pip','bruno','millie','dex','ziggy','scout','dot','ace'));
