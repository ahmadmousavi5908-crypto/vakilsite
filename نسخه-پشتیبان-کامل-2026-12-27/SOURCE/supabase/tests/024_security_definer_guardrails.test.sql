BEGIN;

SELECT plan(5);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_proc AS function
    JOIN pg_namespace AS namespace ON namespace.oid = function.pronamespace
    WHERE namespace.nspname = 'public'
      AND function.prosecdef
      AND NOT (COALESCE(function.proconfig, ARRAY[]::text[]) @> ARRAY['search_path=""'])
  ),
  'Every public SECURITY DEFINER function pins an empty search_path'
);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_proc AS function
    JOIN pg_namespace AS namespace ON namespace.oid = function.pronamespace
    WHERE namespace.nspname = 'public'
      AND function.prosecdef
      AND has_function_privilege('authenticated', function.oid, 'EXECUTE')
      AND function.proname NOT IN (
        'get_mavis_published_articles',
        'get_public_mavis_article_sources',
        'is_site_admin'
      )
      AND (
        position('auth.uid()' IN pg_get_functiondef(function.oid)) = 0
        OR position('public.is_site_admin()' IN pg_get_functiondef(function.oid)) = 0
      )
  ),
  'Every authenticated administrative SECURITY DEFINER RPC checks the caller and site-admin role'
);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_proc AS function
    JOIN pg_namespace AS namespace ON namespace.oid = function.pronamespace
    WHERE namespace.nspname = 'public'
      AND function.prosecdef
      AND has_function_privilege('anon', function.oid, 'EXECUTE')
      AND function.proname NOT IN (
        'get_mavis_published_articles',
        'get_public_mavis_article_sources'
      )
  )
  AND position('article.status = ''published''' IN pg_get_functiondef('public.get_mavis_published_articles()'::regprocedure)) > 0
  AND position('article.published_content is not null' IN pg_get_functiondef('public.get_mavis_published_articles()'::regprocedure)) > 0
  AND position('article.status = ''published''' IN pg_get_functiondef('public.get_public_mavis_article_sources(uuid)'::regprocedure)) > 0
  AND position('primary_authority' IN pg_get_functiondef('public.get_public_mavis_article_sources(uuid)'::regprocedure)) > 0,
  'The only anonymous SECURITY DEFINER RPCs are read-only published-content readers'
);

SELECT ok(
  position('auth.uid()' IN pg_get_functiondef('public.is_site_admin()'::regprocedure)) > 0
  AND position('role = ''admin''' IN pg_get_functiondef('public.is_site_admin()'::regprocedure)) > 0,
  'The site-admin predicate is tied to the authenticated user profile role'
);

SELECT ok(
  position('public.is_site_admin()' IN pg_get_functiondef('public.get_mavis_search_console_connection()'::regprocedure)) > 0
  AND position('encryptedRefreshToken' IN pg_get_functiondef('public.get_mavis_search_console_connection()'::regprocedure)) > 0
  AND NOT has_function_privilege('anon', 'public.get_mavis_search_console_connection()', 'EXECUTE'),
  'Search Console connection metadata is admin-only and returns the encrypted token field'
);

SELECT * FROM finish();

ROLLBACK;
