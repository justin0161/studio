-- The product is now called Ghozio (it was Caspa Studio). Plan features are shown to customers,
-- so rename the brand in them. Domains and internal ids are unchanged.
update public.plans
set features = array(select replace(replace(f, 'Caspa Studio', 'Ghozio'), 'Caspa', 'Ghozio') from unnest(features) as f),
    updated_at = now()
where exists (select 1 from unnest(features) as f where f like '%Caspa%');
