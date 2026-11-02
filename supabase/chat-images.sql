-- Run in Supabase SQL Editor to enable chat image uploads.
-- Public URLs are used by the chat UI to render shared images.
insert into storage.buckets (id, name, public)
values ('chat-images', 'chat-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Conversation members can upload chat images" on storage.objects;
create policy "Conversation members can upload chat images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'chat-images'
  and exists (
    select 1
    from public.conversations c
    where c.id::text = (storage.foldername(name))[1]
      and (c.user1 = auth.uid() or c.user2 = auth.uid())
  )
);

drop policy if exists "Conversation members can update chat images" on storage.objects;
create policy "Conversation members can update chat images"
on storage.objects for update to authenticated
using (
  bucket_id = 'chat-images'
  and exists (
    select 1
    from public.conversations c
    where c.id::text = (storage.foldername(name))[1]
      and (c.user1 = auth.uid() or c.user2 = auth.uid())
  )
)
with check (
  bucket_id = 'chat-images'
  and exists (
    select 1
    from public.conversations c
    where c.id::text = (storage.foldername(name))[1]
      and (c.user1 = auth.uid() or c.user2 = auth.uid())
  )
);
