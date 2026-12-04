begin;

select plan(16);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.consultation_leads'::regclass),
  'consultation leads has row-level security enabled'
);

select ok(
  (select prosecdef from pg_proc where oid = 'public.submit_consultation_lead(text,text,text,text,text,text,boolean,text,timestamp with time zone)'::regprocedure),
  'public lead submission runs as SECURITY DEFINER'
);

select ok(
  (select coalesce(proconfig @> array['search_path=""'], false)
   from pg_proc
   where oid = 'public.submit_consultation_lead(text,text,text,text,text,text,boolean,text,timestamp with time zone)'::regprocedure),
  'lead submission function uses an empty search_path'
);

select ok(
  has_function_privilege('anon', 'public.submit_consultation_lead(text,text,text,text,text,text,boolean,text,timestamp with time zone)', 'EXECUTE'),
  'anonymous visitor can submit through the validated function'
);

select ok(
  not has_table_privilege('anon', 'public.consultation_leads', 'SELECT'),
  'anonymous visitor cannot read consultation leads directly'
);

select ok(
  not has_table_privilege('anon', 'public.consultation_leads', 'INSERT'),
  'anonymous visitor cannot insert consultation leads directly'
);

set local role anon;

select lives_ok(
  $select public.submit_consultation_lead(
    'Test Client', '09123456789', 'اهواز', 'دعاوی ملکی',
    '/', 'whatsapp', true, '', now() - interval '5 seconds'
  )$,
  'valid consented request inserts a minimal lead'
);

reset role;

select is(
  (select count(*)::bigint from public.consultation_leads where phone = '09123456789'),
  1::bigint,
  'valid request stores exactly one lead'
);

set local role anon;

select throws_ok(
  $$select public.submit_consultation_lead(
    'Test Client', '09123456780', 'اهواز', 'دعاوی ملکی',
    '/', 'whatsapp', false, '', now() - interval '5 seconds'
  )$$,
  '22023',
  'invalid_request',
  'request without explicit consent is rejected'
);

select throws_ok(
  $$select public.submit_consultation_lead(
    'Test Client', '09123456781', 'اهواز', 'دعاوی ملکی',
    '/', 'whatsapp', true, 'bot-filled-field', now() - interval '5 seconds'
  )$$,
  '22023',
  'invalid_request',
  'honeypot-filled request is rejected'
);

select lives_ok(
  $$select public.submit_consultation_lead(
    'Rate Test', '09123456782', 'اهواز', 'دعاوی کیفری',
    '/', 'bale', true, '', now() - interval '5 seconds'
  )$$,
  'first request from a phone is accepted'
);

select lives_ok(
  $$select public.submit_consultation_lead(
    'Rate Test', '09123456782', 'اهواز', 'دعاوی کیفری',
    '/', 'bale', true, '', now() - interval '5 seconds'
  )$$,
  'second request from the same phone is accepted'
);

select throws_ok(
  $$select public.submit_consultation_lead(
    'Rate Test', '09123456782', 'اهواز', 'دعاوی کیفری',
    '/', 'bale', true, '', now() - interval '5 seconds'
  )$$,
  'P0001',
  'rate_limited',
  'third request from the same phone in ten minutes is rate limited'
);

reset role;

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at
)
values
  ('00000000-0000-4000-8000-000000000011', 'authenticated', 'authenticated', 'lead-editor@example.invalid', '', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000012', 'authenticated', 'authenticated', 'lead-admin@example.invalid', '', now(), now(), now());

insert into public.profiles (id, role)
values
  ('00000000-0000-4000-8000-000000000011', 'editor'),
  ('00000000-0000-4000-8000-000000000012', 'admin');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000011';

select is(
  (select count(*)::bigint from public.consultation_leads),
  0::bigint,
  'non-admin editor cannot read consultation leads'
);

reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000000012';

select is(
  (select count(*)::bigint from public.consultation_leads where phone = '09123456789'),
  1::bigint,
  'site administrator can read submitted leads'
);

update public.consultation_leads
   set status = 'contacted',
       admin_notes = 'Initial callback completed',
       updated_at = now(),
       updated_by = '00000000-0000-4000-8000-000000000012'
 where phone = '09123456789';

select is(
  (select status from public.consultation_leads where phone = '09123456789'),
  'contacted',
  'site administrator can update lead status'
);

select * from finish();
rollback;
