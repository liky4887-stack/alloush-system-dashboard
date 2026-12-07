// Columns the UI reads from public.employees (see the Employee type).
// Sensitive and heavy columns the screens never show (passport_id, national_id,
// address, emergency_phone, birth_date_location, missing_documents, name_en,
// created_at, updated_at) are intentionally not downloaded in the list load.
export const EMPLOYEE_COLUMNS =
  'id,employee_number,name,position,nationality,rig,phone,is_suspended,joining_date,auth_expiry_date,health_cert_expiry_date,auth_status';
