-- The welcome intro plays by itself only on a person's first sign-in. Everyone who already has a real
-- account has been using the app, so mark it as seen for them. New accounts (and guests who later
-- sign up) start unseen.
update public.profiles p set intro_seen_at = now()
where p.intro_seen_at is null
  and exists (select 1 from auth.users u where u.id = p.id and coalesce(u.is_anonymous, false) = false);
