create table if not exists public.consultation_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 80),
  phone text not null check (phone ~ '^09[0-9]{9}$'),
  city text not null default '' check (char_length(city) <= 80),
  practice_area text not null check (char_length(btrim(practice_area)) between 2 and 120),
  source_path text not null check (source_path ~ '^/[A-Za-z0-9._/-]{0,180}$'),
  preferred_channel text not null check (preferred_channel in ('whatsapp', 'bale', 'rubika')),
  consent_at timestamptz not null default now(),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'consultation_scheduled', 'consulted', 'retained', 'not_qualified')),
  admin_notes text not null default '' check (char_length(admin_notes) <= 2000),
  updated_by uuid references auth.users(id) on delete set null
);

create index if not exists consultation_leads_created_at_idx
  on public.consultation_leads (created_at desc);
create index if not exists consultation_leads_status_created_at_idx
  on public.consultation_leads (status, created_at desc);
create index if not exists consultation_leads_phone_created_at_idx
  on public.consultation_leads (phone, created_at desc);

alter table public.consultation_leads enable row level security;

revoke all on table public.consultation_leads from public, anon, authenticated;
grant select on table public.consultation_leads to authenticated;
grant update (status, admin_notes, updated_at, updated_by)
  on table public.consultation_leads to authenticated;

drop policy if exists "site admins can read consultation leads" on public.consultation_leads;
create policy "site admins can read consultation leads"
  on public.consultation_leads
  for select
  to authenticated
  using (public.is_site_admin());

drop policy if exists "site admins can update consultation leads" on public.consultation_leads;
create policy "site admins can update consultation leads"
  on public.consultation_leads
  for update
  to authenticated
  using (public.is_site_admin())
  with check (public.is_site_admin());

create or replace function public.submit_consultation_lead(
  p_full_name text,
  p_phone text,
  p_city text,
  p_practice_area text,
  p_source_path text,
  p_preferred_channel text,
  p_consent boolean,
  p_honeypot text,
  p_started_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_phone text := pg_catalog.btrim(coalesce(p_phone, ''));
  v_recent_count integer;
begin
  if p_consent is distinct from true
    or pg_catalog.char_length(pg_catalog.btrim(coalesce(p_full_name, ''))) not between 2 and 80
    or v_phone !~ '^09[0-9]{9}$'
    or pg_catalog.char_length(pg_catalog.btrim(coalesce(p_city, ''))) > 80
    or pg_catalog.char_length(pg_catalog.btrim(coalesce(p_practice_area, ''))) not between 2 and 120
    or coalesce(p_source_path, '') !~ '^/[A-Za-z0-9._/-]{0,180}$'
    or coalesce(p_preferred_channel, '') not in ('whatsapp', 'bale', 'rubika')
    or pg_catalog.btrim(coalesce(p_honeypot, '')) <> ''
    or p_started_at is null
    or p_started_at > pg_catalog.now() - interval '3 seconds'
    or p_started_at < pg_catalog.now() - interval '1 hour'
  then
    raise exception using errcode = '22023', message = 'invalid_request';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_phone, 0));

  select count(*)::integer
    into v_recent_count
    from public.consultation_leads
   where phone = v_phone
     and created_at > pg_catalog.now() - interval '10 minutes';

  if v_recent_count >= 2 then
    raise exception using errcode = 'P0001', message = 'rate_limited';
  end if;

  insert into public.consultation_leads (
    full_name, phone, city, practice_area, source_path, preferred_channel, consent_at
  )
  values (
    pg_catalog.btrim(p_full_name),
    v_phone,
    pg_catalog.btrim(coalesce(p_city, '')),
    pg_catalog.btrim(p_practice_area),
    p_source_path,
    p_preferred_channel,
    pg_catalog.now()
  )
  returning id into v_id;

  return v_id;
end;
$function$;

revoke all on function public.submit_consultation_lead(text, text, text, text, text, text, boolean, text, timestamptz)
  from public, service_role;
grant execute on function public.submit_consultation_lead(text, text, text, text, text, text, boolean, text, timestamptz)
  to anon, authenticated;
