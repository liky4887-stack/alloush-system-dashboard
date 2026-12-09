-- ================================================================
-- V28: a vacation can be CANCELLED after approval (owner request
-- 2026-12-09: the flight gets cancelled, or the employee never goes).
-- Apply AFTER 20261207120000_soft_delete_keep_all_data.sql
--
-- What changes: the status check on vacation_requests gains 'cancelled'.
-- Nothing else: no row is touched, cancelled rows simply disappear from
-- the crew-change view (it only shows approved) and from the "on
-- vacation now" counters, exactly like denied ones do. Cancelling is a
-- status change and is reversible from the app (restore to approved).
-- ================================================================

alter table public.vacation_requests drop constraint if exists vacation_requests_status_check;
alter table public.vacation_requests add constraint vacation_requests_status_check
  check (status in ('pending','approved','denied','completed','cancelled'));
