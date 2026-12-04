-- One-off: give existing users the points they'd have earned for websites they
-- already created and published before Caspa Points existed.
insert into public.point_events(user_id, kind, ref, points, note, created_at)
select distinct on (s.created_by) s.created_by, 'first_site', 'once', 50, 'Created your first website', s.created_at
from public.sites s where s.created_by is not null
order by s.created_by, s.created_at
on conflict do nothing;

insert into public.point_events(user_id, kind, ref, points, note, created_at)
select created_by, 'publish', id::text, 100, 'Published ' || name, published_at
from (
  select s.*, row_number() over (partition by s.created_by order by s.published_at) n
  from public.sites s where s.created_by is not null and s.published_at is not null
) x where n <= 5
on conflict do nothing;
