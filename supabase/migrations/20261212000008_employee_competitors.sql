-- Scout joins the AI team: competitor checks are kept in the work history like every other job.
alter table public.employee_work drop constraint if exists employee_work_employee_check;
alter table public.employee_work add constraint employee_work_employee_check check (employee in ('enquiry','review','social','seo','email','competitors'));
