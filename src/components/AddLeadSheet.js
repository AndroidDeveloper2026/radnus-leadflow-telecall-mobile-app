import { useDepartments } from '../utils/dept';
import React, { useState } from 'react';
import { Alert, TextInput } from 'react-native';
import { post } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useCallAlerts } from '../contexts/CallAlertsContext';
import { Btn, T } from './ui';
import { Choice, Sheet } from './extra';
import { inp } from '../screens/Login';
import { DEPT_LABEL } from '../utils/dept';
import { errMsg } from '../utils/format';
import { C } from '../utils/theme';

const EMPTY = { name: '', phone: '', email: '', company: '', city: '', priority: 2 };
/** A telecaller adds a lead of their own department; it is assigned to them automatically and shows up as a fresh call. */
export default function AddLeadSheet({ visible, onClose, onDone }) {
  useDepartments();
  const { user } = useAuth();
  const { reload } = useCallAlerts();
  const dept = user?.departments?.[0];
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!dept) return Alert.alert('No department', 'Your account has no department yet. Ask your admin to set one.');
    if (!f.name.trim() || !f.phone.trim()) return Alert.alert('Missing details', 'Name and phone are required.');
    setBusy(true);
    try {
      await post('/contacts', { department: dept, name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim() || undefined, company: f.company.trim() || undefined, city: f.city.trim() || undefined, priority: Number(f.priority) });
      setF(EMPTY);
      reload();
      onDone?.();
      onClose();
      Alert.alert('Lead added', 'The lead is in your queue as a fresh call.');
    } catch (e) {
      Alert.alert('Could not add lead', errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Add lead">
      <T style={{ color: C.mute }}>Department: {DEPT_LABEL[dept] || '—'} · assigned to you automatically</T>
      {[['name', 'Name *'], ['phone', 'Phone *'], ['email', 'Email'], ['company', 'Company'], ['city', 'District']].map(([k, l]) => (
        <TextInput key={k} style={inp} placeholder={l} placeholderTextColor={C.mute} value={f[k]} onChangeText={(v) => setF({ ...f, [k]: v })} autoCapitalize={k === 'email' ? 'none' : 'words'} keyboardType={k === 'phone' ? 'phone-pad' : k === 'email' ? 'email-address' : 'default'} />
      ))}
      <T style={{ fontWeight: '800' }}>Priority</T>
      <Choice options={[[1, 'High'], [2, 'Medium'], [3, 'Low']]} value={f.priority} onChange={(v) => setF({ ...f, priority: v })} />
      <Btn label="Save lead" loading={busy} onPress={save} />
      <Btn label="Cancel" ghost onPress={onClose} />
    </Sheet>
  );
}
