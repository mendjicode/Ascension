-- Increase Supabase Storage object limit to match client-side media limits.
begin;
update storage.buckets
set file_size_limit=31457280,
    allowed_mime_types=array['image/jpeg','image/png','image/webp','video/mp4','video/webm']
where id='ascension-media';
commit;
