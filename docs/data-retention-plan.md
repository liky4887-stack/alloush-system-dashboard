# Data retention plan (keep everything, stay on the Supabase Free plan)

Owner rule (2026-12-07): never delete customer data. This plan only measures, indexes
and maintains. It deletes nothing.

## What counts against the limits
- Free plan database size: 500 MB per project, https://supabase.com/pricing
- At 95% disk the project goes read-only; over the quota the org can get HTTP 402:
  https://supabase.com/docs/guides/platform/database-size
- Egress 5 GB/month and realtime caps are separate: https://supabase.com/docs/guides/platform/manage-your-usage/egress

## Why moving old rows to "archive tables" does NOT save space
A row copied into an archive table in the same database still counts. It only helps
query speed. Without deletion there is no space win from archiving inside Postgres, so
this plan does not add archive copies (they would double the storage).

## What the data looks like (schema, not measured size)
public.employees (about 1,148 rows, about 20 short columns), vacation_requests,
employee_requests, health_cert_requests, cpo_requests, user_profiles, keepalive.
Rows are small text/date columns, no files or images in the DB. Rough inference
(NOT measured): the whole dataset is a few MB, so 500 MB gives decades of headroom
at this growth. Run supabase/proposals/measure-db-size.sql to replace this guess with numbers.

## Plan
1. Measure now and monthly: measure-db-size.sql (read-only). Alert threshold: 250 MB (half the quota).
2. Keep reads cheap (already patched): narrow column selects, one realtime channel,
   debounced refetch, hidden-tab pause. Indexes already exist for rig, status, created_at and
   the vacation date filters (migration 20261124120000); add none without query plans.
3. Maintenance that deletes nothing: `ANALYZE` is automatic. If dead rows are high in step 4 of the
   measure file, run `VACUUM (ANALYZE) public.vacation_requests;` (reclaims dead-row space, keeps all live rows).
   Index bloat: `REINDEX INDEX CONCURRENTLY <name>;` rebuilds an index, no data change.
4. If size ever nears the threshold: first look at what is big (measure file). Options that keep all data:
   drop nothing, move non-core bulky columns to a side table (additive), or upgrade to Pro ($25/month,
   8 GB) as a business choice. Postgres already compresses large values (TOAST).
5. Backups: Free plan has no automatic backups to rely on for restore. Take a periodic export of
   all tables (Dashboard > Database > Backups or `pg_dump`) and store it privately. This is an extra copy, not a deletion.

## Existing erase paths in the schema (found by reading the migrations) - need the owner's decision
- hr_purge_old_archives(): permanently deletes archived employee requests older than N months (guard proposed in supabase/proposals/no-erase-guard.sql).
- hr_archive_processed_employee_requests(): moves approved/denied requests to archived_employee_requests (copy then delete from the live table; the row stays in the archive, so nothing is lost).
- delete_employee_cascade(): deletes an employee and their vacation/requests/health-cert rows (HR button).
- Bulk delete of ended vacations by status ("clear all" in Ended Vacations) and REMOVE employee requests.
These are HR-triggered features from earlier decisions (HR is the only role that may delete). They were not changed.
