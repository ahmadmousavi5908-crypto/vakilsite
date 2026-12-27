-- RLS does not protect TRUNCATE, REFERENCES, TRIGGER, or MAINTAIN privileges.
-- Public and authenticated API roles must not receive table-maintenance capabilities.
REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
  ON ALL TABLES IN SCHEMA public
  FROM PUBLIC, anon, authenticated;

-- Prevent future tables created by the application migration role from inheriting
-- maintenance privileges that bypass row-level security.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLES
  FROM PUBLIC, anon, authenticated;
