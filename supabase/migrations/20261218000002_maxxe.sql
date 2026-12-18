-- Maxxe, the web designer, joins the team chat. Maxxe looks after the website on every
-- plan and can't be let go, so team_hires stays as it is.
alter table public.employee_chats drop constraint if exists employee_chats_member_check;
alter table public.employee_chats add constraint employee_chats_member_check
  check (member in ('caspa','pip','bruno','millie','ziggy','dot','ace','penny','maxxe'));
