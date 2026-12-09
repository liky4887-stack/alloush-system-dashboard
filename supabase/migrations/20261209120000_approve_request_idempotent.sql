-- ================================================================
-- V27: approving an addition request no longer gets stuck when the
-- employee is already in the list.
-- Apply AFTER 20261207120000_soft_delete_keep_all_data.sql
--
-- Symptom (live, 2026-12-09, employee 00302 B8): HR clicks
-- "Approve and execute" on an addition request and gets
-- "This employee number is already in use." The request stays pending
-- forever. Cause: the employee was added through another path (direct
-- add) while the supervisor's request was still pending, so approving
-- would insert a duplicate and the function correctly refused - but
-- there was no way to close the now-pointless request except Reject,
-- and the alert did not say who holds the number.
--
-- Fix: hr_approve_employee_request now returns a small jsonb outcome:
--   ADD, same number + same name already in the list -> approve and
--       close the request, insert nothing (outcome 'already_present')
--   ADD, same number but a DIFFERENT person -> 23505 whose message
--       names the current holder and their rig
--   otherwise -> unchanged behavior ('added' / 'removed' / 'noop')
-- No employee row is deleted or altered; the only write in the new
-- path is the request's own status flip (same as every approval).
-- ================================================================

drop function if exists public.hr_approve_employee_request(uuid);

create function public.hr_approve_employee_request(p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_req record; v_holder record;
begin
  if not (select public.is_hr()) then raise exception 'not authorized' using errcode = '42501'; end if;
  select * into v_req from public.employee_requests where id = p_request_id and deleted_at is null;
  if not found then raise exception 'request not found'; end if;
  if v_req.status != 'pending' then raise exception 'request already processed'; end if;
  if v_req.request_type = 'ADD' then
    select name, rig into v_holder from public.employees
      where employee_number = v_req.employee_number and deleted_at is null limit 1;
    if found then
      if lower(btrim(v_holder.name)) = lower(btrim(v_req.name)) then
        -- The same person is already in the list (added directly while
        -- the request was pending): close the request, add nothing.
        update public.employee_requests set status = 'approved' where id = p_request_id;
        return jsonb_build_object('outcome', 'already_present', 'employee_number', v_req.employee_number);
      end if;
      raise exception 'employee_number % already in use by % (rig %)', v_req.employee_number, v_holder.name, v_holder.rig using errcode = '23505';
    end if;
    insert into public.employees (employee_number, name, position, nationality, rig)
    values (v_req.employee_number, v_req.name, v_req.position, v_req.nationality, v_req.rig);
    update public.employee_requests set status = 'approved' where id = p_request_id;
    return jsonb_build_object('outcome', 'added', 'employee_number', v_req.employee_number);
  elsif v_req.request_type = 'REMOVE' then
    delete from public.employees where employee_number = v_req.employee_number and deleted_at is null; -- soft via trigger
    update public.employee_requests set status = 'approved' where id = p_request_id;
    return jsonb_build_object('outcome', 'removed', 'employee_number', v_req.employee_number);
  end if;
  return jsonb_build_object('outcome', 'noop');
end $$;
revoke all on function public.hr_approve_employee_request(uuid) from public;
grant execute on function public.hr_approve_employee_request(uuid) to authenticated;
