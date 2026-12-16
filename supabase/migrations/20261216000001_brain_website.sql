-- "From your website": notes Ghozio writes after reading the owner's website.
alter table public.business_brain drop constraint if exists business_brain_kind_check;
alter table public.business_brain add constraint business_brain_kind_check
  check (kind in ('website','about','products','faq','policies','voice','customers','offers','team','other'));
