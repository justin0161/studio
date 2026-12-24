-- Pricing in pounds, three simple plans: Free, Starter £12 a month, Business £29 a month.
-- Paying yearly gets 2 months free. Agency and Enterprise come off sale; anyone on them keeps what they have.
update public.plans set price_pennies = 0, price_yearly_pennies = null, currency = 'gbp', sort = 0, active = true, updated_at = now()
  where id = 'free';
update public.plans set price_pennies = 1200, price_yearly_pennies = 12000, currency = 'gbp', sort = 1, active = true,
  features = array['Everything in Free','Your own domain name','No Maxxe badge','20 AI requests a month'], updated_at = now()
  where id = 'starter';
update public.plans set price_pennies = 2900, price_yearly_pennies = 29000, currency = 'gbp', sort = 2, active = true,
  features = array['Everything in Starter','Up to 3 websites','60 AI requests a month','Priority support'], updated_at = now()
  where id = 'business';
update public.plans set active = false, currency = 'gbp', updated_at = now()
  where id in ('agency', 'enterprise');
