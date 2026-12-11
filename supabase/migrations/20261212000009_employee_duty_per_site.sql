-- The dashboard now shows one website at a time, so "on duty" (Pip and Millie drafting replies
-- by themselves) is switched on or off for each website rather than for the whole workspace.
-- Existing workspace-wide choices are copied to every website in that workspace.

alter table public.employee_duty drop constraint if exists employee_duty_pkey;
alter table public.employee_duty add column if not exists site_id uuid references public.sites(id) on delete cascade;

insert into public.employee_duty (workspace_id, employee, on_duty, updated_at, site_id)
select d.workspace_id, d.employee, d.on_duty, d.updated_at, s.id
from public.employee_duty d
join public.sites s on s.workspace_id = d.workspace_id
where d.site_id is null;

delete from public.employee_duty where site_id is null;

alter table public.employee_duty alter column site_id set not null;
-- Keyed by workspace too, so a row can never claim another workspace's website.
alter table public.employee_duty add primary key (workspace_id, site_id, employee);
create index if not exists employee_duty_site_idx on public.employee_duty (site_id);

-- The website must belong to the workspace the row is filed under.
create or replace function private.employee_duty_site_check() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.sites s where s.id = new.site_id and s.workspace_id = new.workspace_id) then
    raise exception 'That website is not in this workspace';
  end if;
  return new;
end $$;

drop trigger if exists employee_duty_site_check on public.employee_duty;
create trigger employee_duty_site_check before insert or update on public.employee_duty
  for each row execute function private.employee_duty_site_check();
