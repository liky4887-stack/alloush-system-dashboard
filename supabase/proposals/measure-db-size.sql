-- READ-ONLY. Safe to run in the Supabase SQL Editor. Changes nothing.
-- Free plan quota is 500 MB database size per project (https://supabase.com/pricing,
-- https://supabase.com/docs/guides/platform/billing-on-supabase).

-- 1. Whole database size
select pg_size_pretty(pg_database_size(current_database())) as database_size;

-- 2. Biggest tables (data + indexes + TOAST)
select n.nspname as schema, c.relname as table_name,
       pg_size_pretty(pg_total_relation_size(c.oid)) as total,
       pg_size_pretty(pg_relation_size(c.oid)) as table_only,
       pg_size_pretty(pg_indexes_size(c.oid)) as indexes,
       c.reltuples::bigint as approx_rows
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where c.relkind = 'r' and n.nspname in ('public','auth','storage','realtime')
order by pg_total_relation_size(c.oid) desc
limit 15;

-- 3. Indexes never used since stats reset (candidates only, review before dropping anything)
select * from public.v_unused_indexes;

-- 4. Dead rows (bloat) per table: high n_dead_tup relative to n_live_tup means autovacuum is behind
select relname, n_live_tup, n_dead_tup, last_autovacuum
from pg_stat_user_tables order by n_dead_tup desc limit 10;
