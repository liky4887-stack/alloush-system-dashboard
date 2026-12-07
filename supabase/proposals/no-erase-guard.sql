-- PROPOSAL, NOT APPLIED. Needs the owner's OK because it changes existing behavior.
-- Rule from the owner (2026-12-07): never delete customer data (legal risk).
-- The current schema has HR-triggered erase paths. This file only turns ONE of them
-- (the 6-month purge of archived requests) into a refusal. It deletes nothing and
-- touches no rows. Other erase paths (delete employee, clear ended vacations) are listed
-- in docs/data-retention-plan.md and are left as they are until he decides.

create or replace function public.hr_purge_old_archives(p_months_old int default 6)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not (select public.is_hr()) then raise exception 'not authorized'; end if;
  raise exception 'purging archived requests is disabled: data is kept permanently';
end $$;

-- ROLLBACK: restore the original body from supabase/migrations/20261124120000_crew_change_timesheet.sql
-- (function hr_purge_old_archives, lines ~444-451) by running that create or replace again.
