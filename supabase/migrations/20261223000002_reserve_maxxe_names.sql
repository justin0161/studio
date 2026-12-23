-- The product is now Maxxe: website names that would look official (maxxe, maxxe-studio) are reserved too.
-- Keep this list in step with RESERVED_SITE_NAMES in src/lib/domains.ts (a test checks they match).
create or replace function private.check_site_name()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.slug is distinct from old.slug then
    if new.slug ~ '^xn--' or new.slug = any (array['www','app','api','admin','administrator','mail','email','webmail','smtp','imap','pop','ftp','mx','ns1','ns2','press','blog','help','support','docs','status','dashboard','login','signin','signup','register','auth','account','accounts','billing','pay','payments','checkout','cdn','static','assets','media','img','images','files','dev','staging','test','demo','preview','sandbox','caspa','caspastudio','caspa-studio','studio','official','maxxe','maxxe-studio','security','abuse','postmaster','hostmaster','webmaster','root','team','news','legal','privacy','terms']::text[]) then
      raise exception 'That address is reserved. Please choose another.' using errcode = '23514';
    end if;
  end if;
  return new;
end; $$;
