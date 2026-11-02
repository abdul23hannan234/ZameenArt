-- Allow signed-in clients to read active design templates and their images.
-- The admin template editor can keep its existing insert/update/delete policies.

grant select on public.templates, public.template_images to authenticated;

drop policy if exists "Clients can read active templates" on public.templates;
create policy "Clients can read active templates"
  on public.templates
  for select
  to authenticated
  using (is_active = true);

drop policy if exists "Clients can read images for active templates" on public.template_images;
create policy "Clients can read images for active templates"
  on public.template_images
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.templates as template
      where template.id = template_images.template_id
        and template.is_active = true
    )
  );
