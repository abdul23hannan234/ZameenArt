-- Create private, unlisted links for one active design at a time.
-- Recipients need no account. The Edge Function validates the random token
-- with its service role, while the share table itself remains private.

create table if not exists public.template_public_shares (
  share_token uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists template_public_shares_template_id_idx
  on public.template_public_shares (template_id);

alter table public.template_public_shares enable row level security;
revoke all on table public.template_public_shares from public, anon, authenticated;

create or replace function public.create_template_public_share(p_template_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_share_token uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in to create a design share link.' using errcode = '42501';
  end if;

  insert into public.template_public_shares (template_id, created_by)
  select template.id, auth.uid()
  from public.templates as template
  where template.id = p_template_id
    and template.is_active = true
  returning share_token into v_share_token;

  if v_share_token is null then
    raise exception 'This design is unavailable to share.' using errcode = 'P0002';
  end if;

  return v_share_token;
end;
$$;

revoke all on function public.create_template_public_share(uuid) from public, anon;
grant execute on function public.create_template_public_share(uuid) to authenticated;
