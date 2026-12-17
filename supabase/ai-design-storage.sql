-- Private storage for generated AI designs. Owners can read their designs;
-- trusted admins can review all designs.

alter table public.ai_generated_designs
  add column if not exists generated_design_url text;

alter table public.ai_generated_designs
  add column if not exists generated_design_urls jsonb not null default '[]'::jsonb;

alter table public.ai_generated_designs enable row level security;
grant select, update on public.ai_generated_designs to authenticated;

drop policy if exists "Users can create their own AI designs" on public.ai_generated_designs;
create policy "Users can create their own AI designs"
  on public.ai_generated_designs
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can read their own AI designs" on public.ai_generated_designs;
create policy "Users can read their own AI designs"
  on public.ai_generated_designs
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Admins can read all AI designs" on public.ai_generated_designs;
create policy "Admins can read all AI designs"
  on public.ai_generated_designs
  for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Users can update their own AI designs" on public.ai_generated_designs;
create policy "Users can update their own AI designs"
  on public.ai_generated_designs
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ai-designs', 'ai-designs', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can read their own AI design images" on storage.objects;
create policy "Users can read their own AI design images"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'ai-designs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Admins can read all AI design images" on storage.objects;
create policy "Admins can read all AI design images"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'ai-designs'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Users can upload their own AI design images" on storage.objects;
create policy "Users can upload their own AI design images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'ai-designs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can replace their own AI design images" on storage.objects;
create policy "Users can replace their own AI design images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'ai-designs'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'ai-designs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
