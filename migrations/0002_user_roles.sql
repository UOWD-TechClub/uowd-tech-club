-- Roles: what each portal user may change. A comma-separated list of
-- admin, teams, events, news, gallery and inbox (lib/auth/roles.ts); "admin"
-- may change everything. Accounts made before roles keep full access.
ALTER TABLE admins ADD COLUMN roles TEXT NOT NULL DEFAULT 'admin';
