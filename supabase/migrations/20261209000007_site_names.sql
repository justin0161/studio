-- Customer websites get their own address (name.caspa.website), so a website's name is now a
-- web address. Names that would look official or clash with services can't be chosen, and
-- punycode-style names (xn--...) are refused. Checked only when a name is set or changed, so
-- existing websites keep working whatever they're called. Keep this list in step with
-- RESERVED_SITE_NAMES in src/lib/domains.ts (a test checks they match).
create or replace function private.check_site_name()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.slug is distinct from old.slug then
    if new.slug ~ '^xn--' or new.slug = any (array['www','app','api','admin','administrator','mail','email','webmail','smtp','imap','pop','ftp','mx','ns1','ns2','press','blog','help','support','docs','status','dashboard','login','signin','signup','register','auth','account','accounts','billing','pay','payments','checkout','cdn','static','assets','media','img','images','files','dev','staging','test','demo','preview','sandbox','caspa','caspastudio','caspa-studio','studio','official','security','abuse','postmaster','hostmaster','webmaster','root','team','news','legal','privacy','terms']::text[]) then
      raise exception 'That address is reserved. Please choose another.' using errcode = '23514';
    end if;
  end if;
  return new;
end; $$;

create trigger sites_name_allowed before insert or update of slug on public.sites
  for each row execute function private.check_site_name();
