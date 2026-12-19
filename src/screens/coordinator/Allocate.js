import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CheckCircle2, Clock, Phone, Users } from 'lucide-react-native';
import { get, post, upload } from '../../services/api';
import { useDebounce, useSocketEvent } from '../../hooks/hooks';
import { Btn, Card, Chip, Empty, ErrorView, Loading, Pill, Screen, Stat, StatGrid, StatusPill, T } from '../../components/ui';
import { Choice, Sheet } from '../../components/extra';
import { errMsg, title } from '../../utils/format';
import { C, PRIORITY } from '../../utils/theme';
import { inp } from '../Login';
import { DEPARTMENTS, DEPT_LABEL, loadDepartments, useDepartments } from '../../utils/dept';
import { DeptPill } from './common';
import { useAuth } from '../../contexts/AuthContext';

const STATUSES = [['', 'All statuses'], ['NEW', 'New'], ['ASSIGNED', 'Assigned'], ['IN_PROGRESS', 'In progress'], ['FOLLOW_UP', 'Follow-up'], ['COMPLETED', 'Completed']];
const EMPTY_FORM = { department: '', name: '', phone: '', email: '', company: '', city: '', priority: 2 };

/** Coordinator "Contacts": stats, filters, add contact, upload file, select & assign, distribute equally. */
export default function Allocate() {
  const route = useRoute();
  const { user } = useAuth();
  useDepartments();
  const [newDept, setNewDept] = useState(null); // null = sheet closed
  const addDept = async () => {
    try {
      await post('/departments', { name: newDept.trim() });
      await loadDepartments().catch(() => {});
      setNewDept(null);
      Alert.alert('Done', 'Department added.');
    } catch (e) {
      Alert.alert('Could not add', errMsg(e));
    }
  };
  const myDept = user?.departments?.length === 1 ? user.departments[0] : ''; // a coordinator works one department
  const nav = useNavigation();
  const [tab, setTab] = useState('unassigned'); // unassigned | all
  const [status, setStatus] = useState('');
  const [dept, setDept] = useState(myDept); // '' = both departments
  const [upDept, setUpDept] = useState(myDept); // department for an upload: ADMISSION | LOAN | FILE (read from file column)
  const [emp, setEmp] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebounce(search);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sel, setSel] = useState(new Set());
  const [members, setMembers] = useState([]);
  const [stats, setStats] = useState(null);
  const [pick, setPick] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(null);
  const [up, setUp] = useState(false);
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState('equal');
  const [result, setResult] = useState(null);
  const preset = route.params?.employeeId;

  const loadStats = useCallback(() => get('/dashboard/team', { range: 'all', department: dept || undefined }).then((r) => setStats(r.cards)).catch(() => {}), [dept]);
  useEffect(() => { get('/team/members').then((r) => setMembers(r.items.filter((m) => m.status === 'ACTIVE'))).catch(() => {}); loadStats(); }, [loadStats]);
  const load = useCallback(async (p, reset) => {
    try {
      setError('');
      const r = await get('/contacts', { page: p, limit: 30, search: q || undefined, status: status || undefined, department: dept || undefined, ...(tab === 'unassigned' ? { unassigned: 'true' } : emp ? { assignedTo: emp } : {}) });
      setItems((o) => (reset ? r.items : [...o, ...r.items]));
      setPage(p); setPages(r.pages); setTotal(r.total);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, [tab, q, status, emp, dept]);
  useEffect(() => { setLoading(true); setSel(new Set()); load(1, true); }, [load]);
  useSocketEvent('dashboard.refresh', () => { load(1, true); loadStats(); });
  const refreshAll = () => { setLoading(true); load(1, true); loadStats(); };
  // a telecaller only takes contacts of their own department
  const selDepts = [...new Set(items.filter((c) => sel.has(c._id)).map((c) => c.department).filter(Boolean))];
  const eligible = selDepts.length === 1 ? members.filter((m) => m.departments?.includes(selDepts[0])) : [];
  const flip = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const assignTo = async (m) => {
    setPick(false); setBusy(true);
    try {
      const r = await post('/assignments/assign', { employeeId: m._id, contactIds: [...sel] });
      Alert.alert('Done', `${r.assigned} contact${r.assigned === 1 ? '' : 's'} assigned to ${m.name}${r.skipped ? `, ${r.skipped} skipped (completed)` : ''}${r.wrongDepartment ? `, ${r.wrongDepartment} skipped (other department)` : ''}.`);
      setSel(new Set()); refreshAll();
    } catch (e) { Alert.alert('Could not assign', errMsg(e)); } finally { setBusy(false); }
  };
  const distributeAll = () =>
    Alert.alert('Distribute equally', `Split all unassigned ${dept ? DEPT_LABEL[dept] + ' ' : ''}contacts equally across your active ${dept ? DEPT_LABEL[dept] + ' ' : ''}team members? Admission contacts only go to Admission telecallers and Loan to Loan.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Distribute', onPress: async () => {
        setBusy(true);
        try { const r = await post('/assignments/distribute', dept ? { department: dept } : {}); Alert.alert('Done', `${r.total ?? 0} contacts distributed.`); refreshAll(); }
        catch (e) { Alert.alert('Could not distribute', errMsg(e)); } finally { setBusy(false); }
      } },
    ]);

  const saveContact = async () => {
    if (!form.name.trim() || !form.phone.trim()) return Alert.alert('Name and phone are required');
    if (!form.department) return Alert.alert('Choose a department', 'Select a department.');
    setBusy(true);
    try {
      await post('/contacts', { department: form.department, name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() || undefined, company: form.company.trim() || undefined, city: form.city.trim() || undefined, priority: Number(form.priority) });
      setForm(null); refreshAll();
      Alert.alert('Contact added');
    } catch (e) { Alert.alert('Could not add contact', errMsg(e)); } finally { setBusy(false); }
  };

  const chooseFile = async () => {
    let Picker;
    try { Picker = require('react-native-document-picker'); } catch { Picker = null; }
    if (!Picker) return Alert.alert('File picker not installed', 'Run: npm i react-native-document-picker  then rebuild the app.');
    try {
      const pk = Picker.default || Picker;
      const f = (await pk.pick({ type: [Picker.types?.csv || 'text/csv', Picker.types?.xls || 'application/vnd.ms-excel', Picker.types?.xlsx || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'].filter(Boolean), copyTo: 'cachesDirectory' }))[0];
      if (!/\.(csv|xlsx|xls)$/i.test(f.name || '')) return Alert.alert('Only .csv, .xls and .xlsx files are supported');
      if (f.size && f.size > 10 * 1024 * 1024) return Alert.alert('File must be under 10 MB');
      setFile({ uri: f.fileCopyUri || f.uri, name: f.name, type: f.type || 'application/octet-stream' }); setResult(null);
    } catch (e) { if (!(Picker.isCancel && Picker.isCancel(e)) && !(Picker.isErrorWithCode && Picker.isErrorWithCode(e) && e.code === 'DOCUMENT_PICKER_CANCELED')) Alert.alert('Could not open file', errMsg(e)); }
  };
  const doUpload = async () => {
    if (!file) return Alert.alert('Choose a file first');
    if (!upDept) return Alert.alert('Choose a department', 'Select a department, or use the Department column in the file.');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('distribute', String(mode === 'equal'));
      if (upDept !== 'FILE') fd.append('department', upDept);
      const r = await upload('/uploads/contacts', fd);
      setResult(r); setFile(null); refreshAll();
    } catch (e) { Alert.alert('Upload failed', errMsg(e)); } finally { setBusy(false); }
  };

  const unassignedN = stats?.unassignedContacts ?? 0;
  const assignedN = stats?.assignedContacts ?? 0;
  const header = (
    <View style={{ gap: 10, paddingBottom: 6 }}>
      <StatGrid>
        <Stat label="Total" value={stats ? (assignedN + unassignedN).toLocaleString() : '—'} tone="purple" icon={Users} />
        <Stat label="Assigned" value={stats ? assignedN.toLocaleString() : '—'} tone="blue" icon={Phone} />
        <Stat label="Unassigned" value={stats ? unassignedN.toLocaleString() : '—'} tone="yellow" icon={Clock} />
        <Stat label="Completed" value={stats ? (stats.completedContacts ?? 0).toLocaleString() : '—'} tone="green" icon={CheckCircle2} />
      </StatGrid>
      <View style={{ paddingHorizontal: 10, gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn label="Add contact" ghost style={{ flex: 1, minHeight: 44 }} onPress={() => setForm({ ...EMPTY_FORM, department: dept })} />
          <Btn label="Upload file" ghost style={{ flex: 1, minHeight: 44 }} onPress={() => { setFile(null); setResult(null); setUpDept(dept); setUp(true); }} />
        </View>
        <Btn label="Add department" ghost style={{ minHeight: 44 }} onPress={() => setNewDept('')} />
        <Btn label="Assignments & workload" ghost style={{ minHeight: 44 }} onPress={() => nav.navigate('Assignments')} />
        <TextInput value={search} onChangeText={setSearch} placeholder="Search name, phone, company, city" placeholderTextColor={C.mute} style={[inp, { paddingVertical: 10, fontSize: 14 }]} autoCorrect={false} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Chip label="Unassigned" active={tab === 'unassigned'} onPress={() => setTab('unassigned')} />
          <Chip label="All my contacts" active={tab === 'all'} onPress={() => setTab('all')} />
          <T style={{ color: C.mute, marginLeft: 4 }}>{total.toLocaleString()} shown</T>
        </View>
        {!myDept && <Choice options={[['', 'All departments'], ...DEPARTMENTS.map((d) => [d, DEPT_LABEL[d]])]} value={dept} onChange={setDept} />}
        <Choice options={STATUSES} value={status} onChange={setStatus} />
        {tab === 'all' && <Choice options={[['', 'All telecallers'], ...members.map((m) => [m._id, m.name])]} value={emp} onChange={setEmp} />}
        {tab === 'unassigned' && total > 0 && <Btn label="Distribute all equally" ghost loading={busy} onPress={distributeAll} style={{ minHeight: 44 }} />}
      </View>
    </View>
  );

  return (
    <Screen>
      {loading && !items.length ? <Loading /> : error && !items.length ? <ErrorView msg={error} retry={() => load(1, true)} /> : (
        <FlatList
          data={items}
          keyExtractor={(c) => c._id}
          ListHeaderComponent={header}
          contentContainerStyle={{ paddingVertical: 10, gap: 8, paddingBottom: 110, flexGrow: 1 }}
          onEndReachedThreshold={0.4}
          onEndReached={() => page < pages && load(page + 1, false)}
          refreshing={false}
          onRefresh={refreshAll}
          ListEmptyComponent={loading ? <Loading /> : <Empty text={tab === 'unassigned' ? 'Nothing to allocate' : 'No contacts found'} hint="Add a contact or upload a CSV/Excel file above." />}
          renderItem={({ item: c }) => {
            const on = sel.has(c._id);
            return (
              <Pressable onPress={() => flip(c._id)} style={{ paddingHorizontal: 10 }}>
                <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: on ? C.primary : 'transparent' }}>
                  <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: on ? C.primary : C.line, backgroundColor: on ? C.primary : '#fff', alignItems: 'center', justifyContent: 'center' }}>
                    {on && <T style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>✓</T>}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T style={{ fontWeight: '700' }} numberOfLines={1}>{c.name}</T>
                    <T style={{ color: C.mute, fontSize: 12 }}>{c.phone}{c.company ? ` · ${c.company}` : ''}</T>
                    <T style={{ color: c.assignedTo ? C.primary : C.amber, fontSize: 12 }}>{c.assignedTo ? `With ${c.assignedTo.name}` : 'Unassigned'}{c.lastDisposition ? ` · Last: ${title(c.lastDisposition)}` : ''}</T>
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                      <Pill label={PRIORITY[c.priority].label} color={PRIORITY[c.priority].color} bg={PRIORITY[c.priority].bg} />
                      <StatusPill status={c.status} />
                      <DeptPill d={c.department} />
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          }}
        />
      )}
      {sel.size > 0 && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderColor: C.line }}>
          <Btn label={`Assign ${sel.size} selected`} loading={busy} onPress={() => { if (preset) { const m = members.find((x) => x._id === preset); if (m) return assignTo(m); } setPick(true); }} />
        </View>
      )}
      <Sheet visible={pick} onClose={() => setPick(false)} title={`Assign ${sel.size} to…`}>
        {selDepts.length > 1 && <T style={{ color: C.amber }}>Your selection mixes departments. Telecallers only work their own department — select contacts from one department (use the department filter).</T>}
        {eligible.map((m) => (
          <Pressable key={m._id} onPress={() => assignTo(m)} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}>
            <T style={{ fontWeight: '700' }}>{m.name}</T>
          </Pressable>
        ))}
        {selDepts.length === 1 && !eligible.length && <T style={{ color: C.mute }}>No active {DEPT_LABEL[selDepts[0]]} telecallers in your team.</T>}
        <Btn label="Cancel" ghost onPress={() => setPick(false)} />
      </Sheet>
      <Sheet visible={!!form} onClose={() => setForm(null)} title="Add contact">
        {form && (
          <>
            {myDept ? <T style={{ color: C.mute }}>Department: {DEPT_LABEL[myDept]}</T> : <><T style={{ fontWeight: '800' }}>Department *</T>
            <Choice options={DEPARTMENTS.map((d) => [d, DEPT_LABEL[d]])} value={form.department} onChange={(v) => setForm({ ...form, department: v })} /></>}
            {[['name', 'Name *'], ['phone', 'Phone *'], ['email', 'Email'], ['company', 'Company'], ['city', 'City']].map(([k, l]) => (
              <TextInput key={k} style={inp} placeholder={l} placeholderTextColor={C.mute} value={form[k]} onChangeText={(v) => setForm({ ...form, [k]: v })} autoCapitalize={k === 'email' ? 'none' : 'words'} keyboardType={k === 'phone' ? 'phone-pad' : k === 'email' ? 'email-address' : 'default'} />
            ))}
            <T style={{ fontWeight: '800' }}>Priority</T>
            <Choice options={[[1, 'High'], [2, 'Medium'], [3, 'Low']]} value={form.priority} onChange={(v) => setForm({ ...form, priority: v })} />
            <Btn label="Save" loading={busy} onPress={saveContact} />
            <Btn label="Cancel" ghost onPress={() => setForm(null)} />
          </>
        )}
      </Sheet>
      <Sheet visible={newDept !== null} onClose={() => setNewDept(null)} title="Add department">
        <TextInput style={inp} placeholder="Department name" placeholderTextColor={C.mute} value={newDept || ''} onChangeText={setNewDept} maxLength={40} />
        <Btn label="Save" disabled={(newDept || '').trim().length < 2} onPress={addDept} />
        <Btn label="Cancel" ghost onPress={() => setNewDept(null)} />
      </Sheet>
      <Sheet visible={up} onClose={() => setUp(false)} title="Upload contacts">
        <T style={{ color: C.mute }}>CSV or Excel file. Columns: S.no, Date, Customer Name, Phone Number, Business, Loan amount, District, Assigned person. Rows with an Assigned person go to that telecaller automatically (same department only).</T>
        {myDept ? <T style={{ color: C.mute }}>Department: {DEPT_LABEL[myDept]}</T> : <><T style={{ fontWeight: '800' }}>Department *</T>
        <Choice options={[...DEPARTMENTS.map((d) => [d, DEPT_LABEL[d]]), ['FILE', 'From file column']]} value={upDept} onChange={setUpDept} /></>}
        <Btn label={file ? file.name : 'Choose file'} ghost onPress={chooseFile} />
        <T style={{ fontWeight: '800' }}>Distribution</T>
        <Choice options={[['equal', 'Distribute equally'], ['manual', 'Manual assignment']]} value={mode} onChange={setMode} />
        <Btn label={mode === 'equal' ? 'Distribute contacts' : 'Import contacts'} color={C.green} loading={busy} disabled={!file || !upDept} onPress={doUpload} />
        {result && (
          <Card style={{ gap: 2, backgroundColor: C.bg }}>
            <T><T style={{ fontWeight: '800', color: C.green }}>{result.inserted}</T> imported · <T style={{ fontWeight: '800', color: C.amber }}>{result.duplicates}</T> duplicates · <T style={{ fontWeight: '800', color: C.red }}>{result.invalid}</T> invalid</T>
            {!!result.existing && (
              <T style={{ color: C.mute, fontSize: 12 }}>
                {result.newCustomers} new customers (fresh today) · {result.existingCustomers} already in the system. Existing: {result.existing.pending} pending ({result.existing.pendingBy.carriedOver} carried over, {result.existing.pendingBy.retry} retry, {result.existing.pendingBy.followUp} follow-up due), {result.existing.completed} completed. Their assignments and call history were kept.
              </T>
            )}
            {(result.errors || []).slice(0, 4).map((e) => <T key={e.row} style={{ color: C.red, fontSize: 12 }}>Row {e.row}: {e.reason}</T>)}
          </Card>
        )}
        <Btn label="Close" ghost onPress={() => setUp(false)} />
      </Sheet>
    </Screen>
  );
}
