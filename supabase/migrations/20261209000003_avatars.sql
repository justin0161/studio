-- Profile photos: a public bucket (photos show in the app's sidebar and to teammates), where each person
-- can only add, replace or remove files in their own folder, named after their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/webp','image/jpeg','image/png'];

drop policy if exists "avatars: own insert" on storage.objects;
drop policy if exists "avatars: own update" on storage.objects;
drop policy if exists "avatars: own delete" on storage.objects;
create policy "avatars: own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: own update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- A profile photo can only point at that person's own folder in the avatars bucket.
alter table public.profiles drop constraint if exists profiles_avatar_url_own;
update public.profiles set avatar_url = null
  where avatar_url is not null and avatar_url not like '%/storage/v1/object/public/avatars/' || id::text || '/%';
alter table public.profiles add constraint profiles_avatar_url_own
  check (avatar_url is null or (avatar_url like 'https://%/storage/v1/object/public/avatars/' || id::text || '/%' and char_length(avatar_url) < 500));
