# Private server access to app_data

The Supabase Security Advisor reported `rls_disabled_in_public` for
`public.app_data`. The application authenticates users and checks their
permissions in its Node server; browsers do not query this table directly.

The shared server client now prefers the already configured
`SUPABASE_ADMINISTRATION_KEY`. Its value remains in the server environment.
Legacy deployments can still use a private `SUPABASE_KEY`; deployments with no
Supabase configuration continue to use local files.

Production must run this server change before restricting table access.
Production and preview deployments that use Supabase need a private server key;
public/publishable keys cannot access the protected application records.

## Database protection

The `secure_app_data_server_only` Supabase migration enables RLS and restricts
the existing table without changing record values or application schemas:

```sql
ALTER TABLE public.app_data ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.app_data FROM PUBLIC, anon, authenticated;
REVOKE SELECT (key, value, updated_at), INSERT (key, value, updated_at),
  UPDATE (key, value, updated_at), REFERENCES (key, value, updated_at)
  ON TABLE public.app_data FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.app_data TO service_role;
CREATE POLICY app_data_server_access ON public.app_data
  FOR ALL TO service_role USING (true) WITH CHECK (true);
```

The migration locks the table briefly and checks its record count and content
checksum in the same transaction. Any unexpected data difference aborts it.
No policy grants browser roles access. The existing Node authorization remains
responsible for each user's permitted application operations.

## Verification

- A rolled-back production transaction verified denied SELECT, INSERT, UPDATE,
  and DELETE for both public API roles, including column-level permissions.
- The same test verified service-role read, insert, update, and delete using a
  temporary probe record. No probe data was committed.
- All 83 existing records, including timestamps and JSON values, were identical
  before and after the test.
- 109 automated checks passed across server configuration, Maintenance,
  Administration, Estimation, and Sales CRM tests.

After applying the migration, rerun the Security Advisor and check authenticated
application pages. If an old deployment loses access, repair its private server
key configuration; do not restore public table grants or disable RLS.

References: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
and [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).
