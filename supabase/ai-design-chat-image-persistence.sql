-- Store generated chat revision image paths with the conversation.
-- Image files remain private in the ai-designs Storage bucket.
alter table public.ai_design_chat_messages
  add column if not exists image_path text;

-- Owners already have a SELECT policy. Add admin-only access to all AI design
-- chat records so the admin dashboard can review text and image_path metadata.
drop policy if exists "Admins can read AI design chat history"
  on public.ai_design_chat_messages;
create policy "Admins can read AI design chat history"
  on public.ai_design_chat_messages
  for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Keep the bucket private; admins receive short-lived signed URLs only after
-- this role-checked policy authorizes access to the stored object.
drop policy if exists "Admins can read all AI design images" on storage.objects;
create policy "Admins can read all AI design images"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'ai-designs'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );
