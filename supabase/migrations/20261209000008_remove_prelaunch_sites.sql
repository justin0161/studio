-- Pre-launch clean-up requested by the owner: remove every website made before customer
-- websites moved to their own <name>.caspa.website address. Everything that belongs to a
-- website (versions, apps, items, enquiries, orders, stats, handovers) is removed with it.
delete from public.sites;
