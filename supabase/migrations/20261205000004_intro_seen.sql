-- The welcome intro (Caspa flies in, then the intro video) shows once per person.
alter table public.profiles add column if not exists intro_seen_at timestamptz;

create or replace function public.mark_intro_seen()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  update public.profiles set intro_seen_at = coalesce(intro_seen_at, now()) where id = auth.uid();
end; $$;
revoke all on function public.mark_intro_seen() from public, anon;
grant execute on function public.mark_intro_seen() to authenticated;
