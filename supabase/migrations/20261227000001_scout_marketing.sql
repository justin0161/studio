-- Scout returns as the marketing expert, one of the AI employees, with their own chat.
alter table public.employee_chats drop constraint if exists employee_chats_member_check;
alter table public.employee_chats add constraint employee_chats_member_check
  check (member in ('caspa','pip','bruno','millie','ziggy','dot','ace','penny','maxxe','scout'));
