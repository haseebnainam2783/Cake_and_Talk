
create policy "admin manage media" on storage.objects for all to authenticated
  using (bucket_id = 'media' and public.has_role(auth.uid(),'admin'))
  with check (bucket_id = 'media' and public.has_role(auth.uid(),'admin'));
create policy "anyone upload references" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'references' and (storage.foldername(name))[1] = 'uploads'
    and lower(storage.extension(name)) in ('jpg','jpeg','png','webp','heic','gif'));
create policy "admin read references" on storage.objects for select to authenticated
  using (bucket_id = 'references' and public.has_role(auth.uid(),'admin'));
