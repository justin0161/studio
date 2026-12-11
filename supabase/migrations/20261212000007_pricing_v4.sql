-- Pricing v4: Starter $29 a month, Business $99 a month. Paying yearly gets 2 months free.
-- Business now includes the AI team.
update public.plans set price_pennies = 2900, price_yearly_pennies = 29000,
  features = array['1 website','Your own domain','No Caspa branding','SEO, reviews and automations'], updated_at = now()
  where id = 'starter';
update public.plans set price_pennies = 9900, price_yearly_pennies = 99000,
  features = array['3 websites','Your own domains','Every app','Your AI team'], updated_at = now()
  where id = 'business';
