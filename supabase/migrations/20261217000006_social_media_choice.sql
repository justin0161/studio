-- Ziggy: the owner chooses whether posts use their own photos and videos or Ziggy's designs,
-- and can keep short videos from their phone. Videos live in their own public bucket, under <workspace>/<site>/social/.
alter table public.social_settings add column media text check (media in ('mine', 'ziggy'));

alter table public.social_photos add column kind text not null default 'photo' check (kind in ('photo', 'video'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('social-videos', 'social-videos', true, 52428800, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do nothing;

create policy "social videos: editors upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'social-videos' and (storage.foldername(name))[3] = 'social'
    and (select private.has_role(((storage.foldername(name))[1])::uuid, array['owner','admin','editor']))
    and (select private.site_in_workspace(((storage.foldername(name))[2])::uuid, ((storage.foldername(name))[1])::uuid)));
create policy "social videos: editors delete" on storage.objects for delete to authenticated
  using (bucket_id = 'social-videos' and (select private.has_role(((storage.foldername(name))[1])::uuid, array['owner','admin','editor'])));
