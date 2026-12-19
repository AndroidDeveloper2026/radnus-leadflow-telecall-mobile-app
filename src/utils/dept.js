// Business departments, loaded from the API. A telecaller works in exactly one.
import { useEffect, useState } from 'react';
import { get } from '../services/api';

export const DEPARTMENTS = ['ADMISSION', 'LOAN']; // active codes
export const DEPT_LABEL = { ADMISSION: 'Admission', LOAN: 'Loan' };
export const DEPT_TONE = { ADMISSION: { color: '#0f766e', bg: '#d9f5f3' }, LOAN: { color: '#b7791f', bg: '#fff0cf' } };
export const deptList = (u) => (u?.departments || []).map((d) => DEPT_LABEL[d] || d).join(' + ');

const subs = new Set();
export async function loadDepartments() {
  const { items } = await get('/departments');
  DEPARTMENTS.splice(0, DEPARTMENTS.length, ...items.filter((d) => d.active).map((d) => d.code));
  items.forEach((d) => { DEPT_LABEL[d.code] = d.name; });
  subs.forEach((f) => f({}));
}
export function useDepartments() {
  const [, set] = useState();
  useEffect(() => {
    subs.add(set);
    loadDepartments().catch(() => {});
    return () => { subs.delete(set); };
  }, []);
  return DEPARTMENTS;
}
