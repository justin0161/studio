-- Remove the two websites created while testing the address picker.
delete from public.sites where slug in ('my-business-123', 'my-business-123-online') or id = '588c0399-880f-4720-be12-fe35984ab2c1';
