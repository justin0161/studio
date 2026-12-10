-- The AI team was renamed (Pip, Bruno, Millie, Dex and Ziggy, with Caspa as the manager), so work and
-- duty rows are now stored by the job rather than by a teammate's old name.
alter table public.employee_work drop constraint if exists employee_work_employee_check;
update public.employee_work set employee = case employee
  when 'ivy' then 'enquiry' when 'rex' then 'review' when 'juno' then 'social' when 'ollie' then 'seo' when 'mae' then 'email' else employee end;
alter table public.employee_work add constraint employee_work_employee_check check (employee in ('enquiry','review','social','seo','email'));

alter table public.employee_duty drop constraint if exists employee_duty_employee_check;
update public.employee_duty set employee = case employee when 'ivy' then 'enquiry' when 'rex' then 'review' else employee end;
alter table public.employee_duty add constraint employee_duty_employee_check check (employee in ('enquiry','review'));
