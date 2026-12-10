-- Remove the websites created while testing the AI team page.
delete from public.sites where id in (
  '69d97d56-c733-4f7e-bdfa-59b14491fdc7', '6b77d727-29cc-419f-b86b-8073f960752a', '69239645-3b31-4f92-8e7d-e4b85d7da8a0',
  '1ed599da-3b71-4734-b1b2-81668a2dc4b8', '1d8c5858-5de3-4518-8861-9e2581b5f005'
);
