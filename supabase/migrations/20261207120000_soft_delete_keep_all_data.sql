-- ================================================================
-- Soft delete: nothing is ever physically deleted (owner rule 2026-12-07,
-- customer data, legal risk).
-- Apply AFTER 20261206020000_safety_and_scope_fixes.sql
--
-- What it does (additive, no row is touched or removed):
--  1. adds deleted_at to employees, vacation_requests, employee_requests, health_cert_requests
--  2. a BEFORE DELETE trigger turns every DELETE (RPCs, API calls, cascades) into
--     "set deleted_at = now()" and cancels the physical delete
--  3. a BEFORE TRUNCATE trigger refuses TRUNCATE on those tables
--  4. a RESTRICTIVE select policy hides soft-deleted rows from the app (HR and supervisors),
--     views are security_invoker so they hide them too
--  5. employee_number uniqueness and the one-pending-health-cert rule only count live rows,
--     so HR can add a removed employee again exactly as before
--  6. supervisor_search_employees skips soft-deleted employees
--  7. HR-only hr_restore_row() brings a row back (an employee comes back with the rows
--     removed in the same action)
-- ROLLBACK: supabase/proposals/rollback-20261207120000_soft_delete.sql (restores nothing is lost:
-- soft-deleted rows stay in the tables with deleted_at set).
-- ================================================================

-- 1. Columns
alter table public.employees           add column if not exists deleted_at timestamptz;
alter table public.vacation_requests   add column if not exists deleted_at timestamptz;
alter table public.employee_requests   add column if not exists deleted_at timestamptz;
alter table public.health_cert_requests add column if not exists deleted_at timestamptz;

-- 2. DELETE becomes soft delete.
create or replace function public.soft_delete_instead_of_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  execute format('update public.%I set deleted_at = coalesce(deleted_at, now()) where id = $1', tg_table_name)
    using old.id;
  return null; -- cancels the physical delete
end $$;
revoke all on function public.soft_delete_instead_of_delete() from public;

drop trigger if exists trg_soft_delete on public.employees;
create trigger trg_soft_delete before delete on public.employees
  for each row execute function public.soft_delete_instead_of_delete();
drop trigger if exists trg_soft_delete on public.vacation_requests;
create trigger trg_soft_delete before delete on public.vacation_requests
  for each row execute function public.soft_delete_instead_of_delete();
drop trigger if exists trg_soft_delete on public.employee_requests;
create trigger trg_soft_delete before delete on public.employee_requests
  for each row execute function public.soft_delete_instead_of_delete();
drop trigger if exists trg_soft_delete on public.health_cert_requests;
create trigger trg_soft_delete before delete on public.health_cert_requests
  for each row execute function public.soft_delete_instead_of_delete();

-- 3. TRUNCATE is refused
create or replace function public.refuse_truncate()
returns trigger language plpgsql set search_path = public as $$
begin
  raise exception 'TRUNCATE is disabled on %: data is kept permanently', tg_table_name;
end $$;
drop trigger if exists trg_no_truncate on public.employees;
create trigger trg_no_truncate before truncate on public.employees
  for each statement execute function public.refuse_truncate();
drop trigger if exists trg_no_truncate on public.vacation_requests;
create trigger trg_no_truncate before truncate on public.vacation_requests
  for each statement execute function public.refuse_truncate();
drop trigger if exists trg_no_truncate on public.employee_requests;
create trigger trg_no_truncate before truncate on public.employee_requests
  for each statement execute function public.refuse_truncate();
drop trigger if exists trg_no_truncate on public.health_cert_requests;
create trigger trg_no_truncate before truncate on public.health_cert_requests
  for each statement execute function public.refuse_truncate();

-- 4. Hide soft-deleted rows from the app. RESTRICTIVE = ANDed with the existing policies.
drop policy if exists hide_soft_deleted on public.employees;
create policy hide_soft_deleted on public.employees as restrictive for select to authenticated using (deleted_at is null);
drop policy if exists hide_soft_deleted on public.vacation_requests;
create policy hide_soft_deleted on public.vacation_requests as restrictive for select to authenticated using (deleted_at is null);
drop policy if exists hide_soft_deleted on public.employee_requests;
create policy hide_soft_deleted on public.employee_requests as restrictive for select to authenticated using (deleted_at is null);
drop policy if exists hide_soft_deleted on public.health_cert_requests;
create policy hide_soft_deleted on public.health_cert_requests as restrictive for select to authenticated using (deleted_at is null);

-- 5. Uniqueness only among live rows (a removed employee number can be added again).
do $$
declare c text;
begin
  select conname into c from pg_constraint
  where conrelid = 'public.employees'::regclass and contype = 'u'
    and conkey = array[(select attnum from pg_attribute where attrelid = 'public.employees'::regclass and attname = 'employee_number')];
  if c is not null then execute format('alter table public.employees drop constraint %I', c); end if;
end $$;
create unique index if not exists uniq_employees_employee_number_live
  on public.employees (employee_number) where deleted_at is null;

drop index if exists public.uniq_hcr_pending_per_employee;
create unique index if not exists uniq_hcr_pending_per_employee_live
  on public.health_cert_requests (employee_id) where status = 'pending' and deleted_at is null;

create or replace function public.handle_duplicate_employee_insert()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.employees where employee_number = new.employee_number and deleted_at is null and id is distinct from new.id) then
    raise exception 'employee_number % already exists', new.employee_number using errcode = '23505';
  end if;
  return new;
end;
$$;

create or replace function public.hr_approve_employee_request(p_request_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_req record;
begin
  if not (select public.is_hr()) then raise exception 'not authorized' using errcode = '42501'; end if;
  select * into v_req from public.employee_requests where id = p_request_id and deleted_at is null;
  if not found then raise exception 'request not found'; end if;
  if v_req.status != 'pending' then raise exception 'request already processed'; end if;
  if v_req.request_type = 'ADD' then
    if exists (select 1 from public.employees where employee_number = v_req.employee_number and deleted_at is null) then
      raise exception 'employee_number % already exists', v_req.employee_number using errcode = '23505';
    end if;
    insert into public.employees (employee_number, name, position, nationality, rig)
    values (v_req.employee_number, v_req.name, v_req.position, v_req.nationality, v_req.rig);
    update public.employee_requests set status = 'approved' where id = p_request_id;
  elsif v_req.request_type = 'REMOVE' then
    delete from public.employees where employee_number = v_req.employee_number and deleted_at is null; -- soft via trigger
    update public.employee_requests set status = 'approved' where id = p_request_id;
  end if;
end $$;
revoke all on function public.hr_approve_employee_request(uuid) from public;
grant execute on function public.hr_approve_employee_request(uuid) to authenticated;

-- 6. Supervisor search skips soft-deleted employees
create or replace function public.supervisor_search_employees(p_query text)
returns table (id uuid, name text, employee_number text, "position" text, nationality text, rig text)
language plpgsql security definer set search_path = public as $$
begin
  if not (select public.is_any_supervisor()) and not (select public.is_hr()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_query is null or length(btrim(p_query)) < 2 then
    raise exception 'query too short';
  end if;
  return query
    select e.id, e.name, e.employee_number, e.position, e.nationality, e.rig
    from public.employees e
    where e.deleted_at is null
      and (e.name ilike '%' || btrim(p_query) || '%'
        or e.employee_number ilike '%' || btrim(p_query) || '%')
    order by e.employee_number
    limit 20;
end $$;
revoke all on function public.supervisor_search_employees(text) from public;
grant execute on function public.supervisor_search_employees(text) to authenticated;

-- 7. Restore (HR only). An employee comes back together with the rows removed in the same action
--    (same transaction = same deleted_at).
create or replace function public.hr_restore_row(p_table text, p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_ts timestamptz; v_num text;
begin
  if not (select public.is_hr()) then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_table = 'employees' then
    select deleted_at, employee_number into v_ts, v_num from public.employees where id = p_id and deleted_at is not null;
    if not found then raise exception 'no soft-deleted employee with that id'; end if;
    update public.employees set deleted_at = null where id = p_id;
    update public.vacation_requests set deleted_at = null where employee_number = v_num and deleted_at = v_ts;
    update public.employee_requests set deleted_at = null where employee_number = v_num and deleted_at = v_ts;
    update public.health_cert_requests set deleted_at = null where employee_id = p_id and deleted_at = v_ts;
  elsif p_table in ('vacation_requests', 'employee_requests', 'health_cert_requests') then
    execute format('update public.%I set deleted_at = null where id = $1 and deleted_at is not null', p_table) using p_id;
    if not found then raise exception 'no soft-deleted row with that id'; end if;
  else
    raise exception 'unsupported table %', p_table;
  end if;
end $$;
revoke all on function public.hr_restore_row(text, uuid) from public;
grant execute on function public.hr_restore_row(text, uuid) to authenticated;
