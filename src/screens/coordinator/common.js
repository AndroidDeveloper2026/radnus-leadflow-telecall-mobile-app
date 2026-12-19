import React from 'react';
import { Pill } from '../../components/ui';
import { DEPT_LABEL, DEPT_TONE } from '../../utils/dept';
export const PRES = {
  AVAILABLE: { label: 'Available', color: '#2f4fd0', bg: '#e1e9ff' },
  ON_CALL: { label: 'On call', color: '#15803d', bg: '#dff7e8' },
  BREAK: { label: 'Break', color: '#b7791f', bg: '#fff0cf' },
  OFFLINE: { label: 'Offline', color: '#c2185b', bg: '#ffe3ea' },
};
export const PresencePill = ({ p }) => {
  const x = PRES[p] || PRES.OFFLINE;
  return <Pill label={x.label} color={x.color} bg={x.bg} />;
};
export const DeptPill = ({ d }) => (d ? <Pill label={DEPT_LABEL[d] || d} {...(DEPT_TONE[d] || DEPT_TONE.ADMISSION)} /> : null);
