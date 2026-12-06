-- ================================================================
-- Safety and scope fixes (review round 2)
-- Apply AFTER 20261124120000_crew_change_timesheet.sql
-- 1. Duplicate employee_number fails loudly instead of overwriting
-- 2. hr_approve_employee_request ADD fails on duplicate
-- 3. Supervisors read only their own rig
-- 4. New-user trigger trusts app_metadata only (admin-set), not user metadata
-- 5. Supervisors may only change auth_expiry_date on employees
-- 6. Atomic HR RPCs for multi-row writes (bulk delete/transfer, clear, approve)
-- 7. Supervisor employee search limited to minimal columns via RPC
-- ================================================================

-- ----------------------------------------------------------------
-- 1. Duplicate employee_number raises instead of silent overwrite
-- ----------------------------------------------------------------
create or replace function public.handle_duplicate_employee_insert()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.employees where employee_number = new.employee_number) then
    raise exception 'employee_number % already exists', new.employee_number using errcode = '23505';
  end if;
  return new;
end;
$$;

-- ----------------------------------------------------------------
-- 2. hr_approve_employee_request: ADD no longer overwrites on conflict
-- ----------------------------------------------------------------
create or replace function public.hr_approve_employee_request(p_request_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_req record;
begin
  if not (select public.is_hr()) then raise exception 'not authorized' using errcode = '42501'; end if;
  select * into v_req from public.employee_requests where id = p_request_id;
  if not found then raise exception 'request not found'; end if;
  if v_req.status != 'pending' then raise exception 'request already processed'; end if;
  if v_req.request_type = 'ADD' then
    if exists (select 1 from public.employees where employee_number = v_req.employee_number) then
      raise exception 'employee_number % already exists', v_req.employee_number using errcode = '23505';
    end if;
    insert into public.employees (employee_number, name, position, nationality, rig)
    values (v_req.employee_number, v_req.name, v_req.position, v_req.nationality, v_req.rig);
    update public.employee_requests set status = 'approved' where id = p_request_id;
  elsif v_req.request_type = 'REMOVE' then
    delete from public.employees where employee_number = v_req.employee_number;
    update public.employee_requests set status = 'approved' where id = p_request_id;
  end if;
end $$;
revoke all on function public.hr_approve_employee_request(uuid) from public;
grant execute on function public.hr_approve_employee_request(uuid) to authenticated;

-- ----------------------------------------------------------------
-- 3. Supervisors read only employees of their own rig
-- ----------------------------------------------------------------
drop policy if exists employees_supervisor_select on public.employees;
create policy employees_supervisor_select on public.employees for select to authenticated
using ((select public.is_supervisor_of(rig)));

-- v_hr_dashboard exists only in the live database (not in repo migrations).
-- Harden it if present so it runs with the caller's RLS, not the owner's.
do $$
begin
  if exists (select 1 from pg_views where schemaname = 'public' and viewname = 'v_hr_dashboard') then
    execute 'alter view public.v_hr_dashboard set (security_invoker = true)';
  end if;
end $$;

-- ----------------------------------------------------------------
-- 4. New-user profile: role/rig only from app_metadata (admin-set).
--    raw_user_meta_data is controlled by whoever signs up.
-- ----------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_profiles (id, role, rig)
  values (new.id, 'SUPERVISOR', nullif(new.raw_app_meta_data ->> 'rig', ''))
  on conflict (id) do nothing;
  return new;
end $$;

-- ----------------------------------------------------------------
-- 5. Supervisors may only change auth_expiry_date on employees
-- ----------------------------------------------------------------
create or replace function public.guard_employee_protected_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select public.is_hr()) then return new; end if;
  if new.name is distinct from old.name then
    raise exception 'Supervisors cannot modify name.' using errcode = '42501';
  end if;
  if new.employee_number is distinct from old.employee_number then
    raise exception 'Supervisors cannot modify employee_number.' using errcode = '42501';
  end if;
  if new.position is distinct from old.position then
    raise exception 'Supervisors cannot modify position.' using errcode = '42501';
  end if;
  if new.nationality is distinct from old.nationality then
    raise exception 'Supervisors cannot modify nationality.' using errcode = '42501';
  end if;
  if new.rig is distinct from old.rig then
    raise exception 'Supervisors cannot modify rig.' using errcode = '42501';
  end if;
  if new.joining_date is distinct from old.joining_date then
    raise exception 'Supervisors cannot modify joining_date.' using errcode = '42501';
  end if;
  if new.phone is distinct from old.phone then
    raise exception 'Supervisors cannot modify phone.' using errcode = '42501';
  end if;
  if new.health_cert_expiry_date is distinct from old.health_cert_expiry_date then
    raise exception 'Supervisors cannot modify health_cert_expiry_date directly. Submit a health certificate request.' using errcode = '42501';
  end if;
  if new.is_suspended is distinct from old.is_suspended then
    raise exception 'Supervisors cannot modify is_suspended.' using errcode = '42501';
  end if;
  if new.auth_status is distinct from old.auth_status then
    raise exception 'Supervisors cannot modify auth_status.' using errcode = '42501';
  end if;
  return new;
end $$;

-- ----------------------------------------------------------------
-- 6. Atomic HR RPCs (one transaction instead of many client calls)
-- ----------------------------------------------------------------

-- Bulk delete employees with their related requests, atomically.
create or replace function public.hr_bulk_delete_employees(p_employee_ids uuid[])
returns void language plpgsql security definer set search_path = public as $$
declare v_emp_num text; v_id uuid;
begin
  if not (select public.is_hr()) then raise exception 'not authorized' using errcode = '42501'; end if;
  foreach v_id in array p_employee_ids loop
    select employee_number into v_emp_num from public.employees where id = v_id;
    if not found then raise exception 'employee not found: %', v_id; end if;
    delete from public.vacation_requests where employee_number = v_emp_num;
    delete from public.employee_requests where employee_number = v_emp_num;
    delete from public.health_cert_requests where employee_id = v_id;
    delete from public.employees where id = v_id;
  end loop;
end $$;
revoke all on function public.hr_bulk_delete_employees(uuid[]) from public;
grant execute on function public.hr_bulk_delete_employees(uuid[]) to authenticated;

-- Bulk transfer employees to a rig, atomically.
create or replace function public.hr_bulk_transfer_employees(p_employee_ids uuid[], p_target_rig text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not (select public.is_hr()) then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.employees set rig = p_target_rig where id = any(p_employee_ids);
end $$;
revoke all on function public.hr_bulk_transfer_employees(uuid[], text) from public;
grant execute on function public.hr_bulk_transfer_employees(uuid[], text) to authenticated;

-- Remove every employee from a rig (mark UNASSIGNED).
create or replace function public.hr_remove_all_from_rig(p_rig text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not (select public.is_hr()) then raise exception 'not authorized' using errcode = '42501'; end if;
  update public.employees set rig = 'UNASSIGNED' where rig = p_rig;
end $$;
revoke all on function public.hr_remove_all_from_rig(text) from public;
grant execute on function public.hr_remove_all_from_rig(text) to authenticated;

-- Clear vacation requests of one status (denied or completed only).
create or replace function public.hr_clear_vacation_requests(p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not (select public.is_hr()) then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_status not in ('denied', 'completed') then
    raise exception 'only denied or completed requests can be cleared';
  end if;
  delete from public.vacation_requests where status = p_status;
end $$;
revoke all on function public.hr_clear_vacation_requests(text) from public;
grant execute on function public.hr_clear_vacation_requests(text) to authenticated;

-- Approve a vacation request: details + schedule in one transaction.
create or replace function public.hr_approve_vacation(
  p_request_id uuid,
  p_final_destination text,
  p_travel_mode text,
  p_flight_confirmed boolean,
  p_hotel_confirmed boolean,
  p_start_date date,
  p_end_date date
) returns void language plpgsql security definer set search_path = public as $$
declare v_rig text; v_route text[];
begin
  if not (select public.is_hr()) then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_final_destination is null or btrim(p_final_destination) = '' then
    raise exception 'destination is required';
  end if;
  if p_end_date < p_start_date then
    raise exception 'end_date must be >= start_date';
  end if;

  select rig into v_rig from public.vacation_requests where id = p_request_id;
  if not found then raise exception 'request not found'; end if;

  if p_travel_mode = 'car' or v_rig in ('LAHEEB', 'ساحة اللهيب', 'الهيب', 'لهيب', 'laheeb') then
    v_route := array['الهيب', 'طرابلس', p_final_destination];
  else
    v_route := array['الهيب', 'طرابلس', 'تونس', p_final_destination];
  end if;

  update public.vacation_requests
  set status = 'approved',
      destination = 'الهيب',
      travel_mode = p_travel_mode,
      flight_ticket_confirmed = p_flight_confirmed,
      hotel_confirmed = p_hotel_confirmed,
      route_stops = v_route,
      start_date = p_start_date,
      end_date = p_end_date::timestamptz
  where id = p_request_id
    and status = 'pending';
  if not found then raise exception 'request is not pending'; end if;
end $$;
revoke all on function public.hr_approve_vacation(uuid, text, text, boolean, boolean, date, date) from public;
grant execute on function public.hr_approve_vacation(uuid, text, text, boolean, boolean, date, date) to authenticated;

-- ----------------------------------------------------------------
-- 7. Supervisor search: minimal columns only, any rig, for the
--    "request add employee" picker (table itself stays rig-scoped)
-- ----------------------------------------------------------------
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
    where e.name ilike '%' || btrim(p_query) || '%'
       or e.employee_number ilike '%' || btrim(p_query) || '%'
    order by e.employee_number
    limit 20;
end $$;
revoke all on function public.supervisor_search_employees(text) from public;
grant execute on function public.supervisor_search_employees(text) to authenticated;

-- ----------------------------------------------------------------
-- 8. No silent or automatic deletes (owner rule: only HR deletes,
--    always by an explicit action, never by cascade/trigger/schedule)
-- ----------------------------------------------------------------

-- delete_employee_cascade: delete health cert requests explicitly
-- instead of relying on the FK cascade.
create or replace function public.delete_employee_cascade(p_employee_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_emp_num text;
begin
  if not (select public.is_hr()) then raise exception 'not authorized' using errcode = '42501'; end if;
  select employee_number into v_emp_num from public.employees where id = p_employee_id;
  if not found then raise exception 'employee not found'; end if;
  delete from public.vacation_requests where employee_number = v_emp_num;
  delete from public.employee_requests where employee_number = v_emp_num;
  delete from public.health_cert_requests where employee_id = p_employee_id;
  delete from public.employees where id = p_employee_id;
end $$;
revoke all on function public.delete_employee_cascade(uuid) from public;
grant execute on function public.delete_employee_cascade(uuid) to authenticated;

-- Remove the ON DELETE CASCADE on health_cert_requests: deleting an
-- employee must no longer delete other rows by itself.
do $$
begin
  if exists (select 1 from pg_constraint where conname = 'health_cert_requests_employee_id_fkey') then
    alter table public.health_cert_requests drop constraint health_cert_requests_employee_id_fkey;
  end if;
end $$;
alter table public.health_cert_requests
  add constraint health_cert_requests_employee_id_fkey
  foreign key (employee_id) references public.employees(id);

-- Remove the archive purge function entirely (owner: no purge, even manual).
drop function if exists public.hr_purge_old_archives(int);

-- Remaining cascades in the schema, kept intentionally (auth account
-- lifecycle, not HR data): user_profiles.id -> auth.users and
-- hr_roles.user_id -> auth.users, both ON DELETE CASCADE from the
-- earlier migrations. They fire only when an auth user is removed.
