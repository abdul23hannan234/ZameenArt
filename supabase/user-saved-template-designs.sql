-- Per-user bookmarks for template images shown on the Design History page.
create table if not exists public.user_saved_template_designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  template_id uuid not null references public.templates(id) on delete cascade,
  template_image_id uuid not null references public.template_images(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, template_image_id)
);

alter table public.user_saved_template_designs enable row level security;
grant select, insert, update, delete on public.user_saved_template_designs to authenticated;

drop policy if exists "Users manage their saved template designs" on public.user_saved_template_designs;
create policy "Users manage their saved template designs"
  on public.user_saved_template_designs
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
