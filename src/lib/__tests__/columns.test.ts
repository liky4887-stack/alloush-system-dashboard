import { describe, it, expect } from 'vitest';
import { EMPLOYEE_COLUMNS } from '../columns';

describe('EMPLOYEE_COLUMNS', () => {
  const cols = EMPLOYEE_COLUMNS.split(',');
  it('has every field the Employee type declares', () => {
    for (const c of ['id', 'employee_number', 'name', 'position', 'nationality', 'rig', 'phone', 'is_suspended', 'joining_date', 'auth_expiry_date', 'health_cert_expiry_date', 'auth_status']) {
      expect(cols).toContain(c);
    }
  });
  it('never downloads identity documents or addresses in the list load', () => {
    for (const c of ['passport_id', 'national_id', 'address', 'emergency_phone', 'birth_date_location', 'missing_documents']) {
      expect(cols).not.toContain(c);
    }
  });
  it('has no spaces or duplicates', () => {
    expect(EMPLOYEE_COLUMNS).not.toMatch(/\s/);
    expect(new Set(cols).size).toBe(cols.length);
  });
});
