-- ROLLBACK for 20261207120000_soft_delete_keep_all_data.sql. Deletes no data.
-- Soft-deleted rows stay in the tables (deleted_at set). Once the hiding policy is dropped below,
-- they show up again as normal rows in the app. If you do not want that, keep the policy.

drop function if exists public.hr_restore_row(text, uuid);

drop policy if exists hide_soft_deleted on public.employees;
drop policy if exists hide_soft_deleted on public.vacation_requests;
drop policy if exists hide_soft_deleted on public.employee_requests;
drop policy if exists hide_soft_deleted on public.health_cert_requests;

drop trigger if exists trg_soft_delete on public.employees;
drop trigger if exists trg_soft_delete on public.vacation_requests;
drop trigger if exists trg_soft_delete on public.employee_requests;
drop trigger if exists trg_soft_delete on public.health_cert_requests;
drop trigger if exists trg_no_truncate on public.employees;
drop trigger if exists trg_no_truncate on public.vacation_requests;
drop trigger if exists trg_no_truncate on public.employee_requests;
drop trigger if exists trg_no_truncate on public.health_cert_requests;
drop function if exists public.soft_delete_instead_of_delete();
drop function if exists public.refuse_truncate();

-- Unique rules back to the original (fails loudly if live+deleted duplicates exist; resolve those by hand).
drop index if exists public.uniq_employees_employee_number_live;
alter table public.employees add constraint employees_employee_number_key unique (employee_number);
drop index if exists public.uniq_hcr_pending_per_employee_live;
create unique index if not exists uniq_hcr_pending_per_employee on public.health_cert_requests (employee_id) where status = 'pending';

-- Functions: re-run the original definitions from 20261206020000_safety_and_scope_fixes.sql
-- (handle_duplicate_employee_insert, hr_approve_employee_request, supervisor_search_employees).
-- The deleted_at columns are left in place (harmless, additive).
