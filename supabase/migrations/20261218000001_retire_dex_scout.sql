-- Dex and Scout retired: checking the website for Google and checking competitors
-- are now part of Ace's marketing page. Their chat history moves to Ace's chat.
update public.employee_chats set member = 'ace' where member in ('dex', 'scout');
delete from public.team_hires where member in ('dex', 'scout');

alter table public.employee_chats drop constraint if exists employee_chats_member_check;
alter table public.employee_chats add constraint employee_chats_member_check
  check (member in ('caspa','pip','bruno','millie','ziggy','dot','ace','penny'));

alter table public.team_hires drop constraint if exists team_hires_member_check;
alter table public.team_hires add constraint team_hires_member_check
  check (member in ('pip','bruno','millie','ziggy','dot','ace','penny'));
