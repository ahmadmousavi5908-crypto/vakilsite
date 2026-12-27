BEGIN;

SELECT plan(4);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_class AS relation
    JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
    WHERE namespace.nspname = 'public'
      AND relation.relkind IN ('r', 'p')
      AND (
        has_table_privilege('anon', relation.oid, 'TRUNCATE')
        OR has_table_privilege('authenticated', relation.oid, 'TRUNCATE')
        OR has_table_privilege('anon', relation.oid, 'MAINTAIN')
        OR has_table_privilege('authenticated', relation.oid, 'MAINTAIN')
        OR has_table_privilege('anon', relation.oid, 'REFERENCES')
        OR has_table_privilege('authenticated', relation.oid, 'REFERENCES')
        OR has_table_privilege('anon', relation.oid, 'TRIGGER')
        OR has_table_privilege('authenticated', relation.oid, 'TRIGGER')
      )
  ),
  'Public API roles have no table-maintenance privileges on public tables'
);

SELECT ok(
  NOT has_table_privilege('anon', 'public.profiles', 'TRUNCATE')
    AND NOT has_table_privilege('authenticated', 'public.profiles', 'TRUNCATE'),
  'Profiles cannot be truncated by public API roles'
);

SELECT ok(
  NOT has_table_privilege('anon', 'public.site_settings', 'TRUNCATE')
    AND NOT has_table_privilege('authenticated', 'public.site_settings', 'TRUNCATE')
    AND NOT has_table_privilege('anon', 'public.social_links', 'TRUNCATE')
    AND NOT has_table_privilege('authenticated', 'public.social_links', 'TRUNCATE'),
  'Site settings and social links cannot be truncated by public API roles'
);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_default_acl AS defaults
    JOIN pg_namespace AS namespace ON namespace.oid = defaults.defaclnamespace
    CROSS JOIN LATERAL aclexplode(defaults.defaclacl) AS privilege
    WHERE namespace.nspname = 'public'
      AND defaults.defaclrole = 'postgres'::regrole
      AND defaults.defaclobjtype = 'r'
      AND privilege.grantee IN (
        0,
        'anon'::regrole,
        'authenticated'::regrole
      )
      AND privilege.privilege_type IN (
        'TRUNCATE',
        'REFERENCES',
        'TRIGGER',
        'MAINTAIN'
      )
  ),
  'Future public tables created by postgres do not grant maintenance privileges'
);

SELECT * FROM finish();

ROLLBACK;
