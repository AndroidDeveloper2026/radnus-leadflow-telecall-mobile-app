import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Alert, FlatList, Pressable, Share, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { get, getText } from '../../services/api';
import { useDebounce, useSocketEvent } from '../../hooks/hooks';
import { Btn, Card, Empty, ErrorView, Loading, Pill, Screen, T } from '../../components/ui';
import { Choice, Sheet, validDate } from '../../components/extra';
import { errMsg, fmtDate, fmtDuration, title } from '../../utils/format';
import { C } from '../../utils/theme';
import { inp } from '../Login';

const CALL_STATUSES = ['CONNECTED', 'NO_ANSWER', 'BUSY', 'NOT_REACHABLE', 'WRONG_NUMBER'];

/** Team call logs with the same filters as the web page: search, telecaller, disposition, call status, dates. Tap a call for details. */
export default function TeamCalls() {
  const route = useRoute();
  const nav = useNavigation();
  const [emp, setEmp] = useState(route.params?.employeeId || '');
  const [search, setSearch] = useState('');
  const q = useDebounce(search);
  const [disp, setDisp] = useState('');
  const [cs, setCs] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [members, setMembers] = useState([]);
  const [dispos, setDispos] = useState([]);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);
  const [exporting, setExporting] = useState(false);
  const f = validDate(from);
  const t = validDate(to);
  const params = { employeeId: emp || undefined, search: q || undefined, disposition: disp || undefined, callStatus: cs || undefined, from: f || undefined, to: t || undefined };
  useEffect(() => { if (route.params?.employeeId !== undefined) setEmp(route.params.employeeId || ''); }, [route.params?.employeeId]);
  useEffect(() => {
    get('/team/members').then((r) => setMembers(r.items)).catch(() => {});
    get('/settings').then((s) => setDispos(s.dispositions)).catch(() => {});
  }, []);
  const load = useCallback(async (p, reset) => {
    try {
      setError('');
      const r = await get('/call-logs', { page: p, limit: 20, ...params });
      setItems((o) => (reset ? r.items : [...o, ...r.items]));
      setPage(p); setPages(r.pages);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emp, q, disp, cs, f, t]);
  useEffect(() => { setLoading(true); load(1, true); }, [load]);
  useSocketEvent('call.updated', () => load(1, true));

  const exportCsv = async () => {
    setExporting(true);
    try {
      const csv = await getText('/reports/calls/export', { ...params, format: 'csv' });
      await Share.share({ title: 'call-report.csv', message: csv });
    } catch (e) { if (e?.message !== 'User did not share') Alert.alert('Export failed', errMsg(e)); } finally { setExporting(false); }
  };
  useLayoutEffect(() => {
    nav.setOptions({
      headerRight: () => (
        <Pressable onPress={exportCsv} disabled={exporting} hitSlop={10}>
          <T style={{ color: '#fff', fontWeight: '800', opacity: exporting ? 0.5 : 1 }}>Export CSV</T>
        </Pressable>
      ),
    });
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const header = (
    <View style={{ gap: 8, paddingBottom: 8 }}>
      <TextInput style={[inp, { paddingVertical: 10, fontSize: 14 }]} placeholder="Search contact, phone or notes" placeholderTextColor={C.mute} value={search} onChangeText={setSearch} autoCorrect={false} />
      <Choice options={[['', 'All team'], ...members.map((m) => [m._id, m.name])]} value={emp} onChange={setEmp} />
      <Choice options={[['', 'All dispositions'], ...dispos.map((d) => [d.key, d.label])]} value={disp} onChange={setDisp} />
      <Choice options={[['', 'All call statuses'], ...CALL_STATUSES.map((s) => [s, title(s)])]} value={cs} onChange={setCs} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput style={[inp, { flex: 1, paddingVertical: 9, fontSize: 14 }]} placeholder="From YYYY-MM-DD" placeholderTextColor={C.mute} value={from} onChangeText={setFrom} autoCorrect={false} />
        <TextInput style={[inp, { flex: 1, paddingVertical: 9, fontSize: 14 }]} placeholder="To YYYY-MM-DD" placeholderTextColor={C.mute} value={to} onChangeText={setTo} autoCorrect={false} />
      </View>
    </View>
  );
  const d = open;
  return (
    <Screen>
      {loading && !items.length ? <Loading /> : error && !items.length ? <ErrorView msg={error} retry={() => load(1, true)} /> : (
        <FlatList
          data={items}
          keyExtractor={(l) => l._id}
          ListHeaderComponent={header}
          contentContainerStyle={{ padding: 12, gap: 10, flexGrow: 1 }}
          onEndReachedThreshold={0.4}
          onEndReached={() => page < pages && load(page + 1, false)}
          onRefresh={() => load(1, true)}
          refreshing={false}
          ListEmptyComponent={loading ? <Loading /> : <Empty text="No calls match these filters" hint="Calls made by your team will show up here." />}
          renderItem={({ item: l }) => (
            <Pressable onPress={() => setOpen(l)}>
              <Card style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <T style={{ fontWeight: '700', flex: 1 }} numberOfLines={1}>{l.contact?.name}</T>
                  <T style={{ color: C.mute }}>{fmtDuration(l.duration)}</T>
                </View>
                <T style={{ color: C.mute, fontSize: 12 }}>{l.employee?.name} · {fmtDate(l.startTime)}</T>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {!!l.disposition && <Pill label={title(l.disposition)} color={C.ink} bg={C.purpleBg} />}
                  <Pill label={title(l.callStatus)} color={l.callStatus === 'CONNECTED' ? C.green : C.mute} bg={l.callStatus === 'CONNECTED' ? C.greenBg : '#ececf2'} />
                </View>
                {!!l.notes && <T style={{ color: C.mute, fontStyle: 'italic' }} numberOfLines={2}>“{l.notes}”</T>}
              </Card>
            </Pressable>
          )}
        />
      )}
      <Sheet visible={!!d} onClose={() => setOpen(null)} title="Call details">
        {d && (
          <>
            {[
              ['Contact', `${d.contact?.name} · ${d.contact?.phone}`],
              ['Company', d.contact?.company || '—'],
              ['Telecaller', d.employee?.name],
              ['Started', fmtDate(d.startTime)],
              ['Ended', fmtDate(d.endTime)],
              ['Duration', fmtDuration(d.duration)],
              ['Call status', title(d.callStatus)],
              ['Disposition', title(d.disposition)],
              ['Follow-up', fmtDate(d.followUpAt)],
              ['Notes', d.notes || '—'],
            ].map(([k, v]) => (
              <View key={k} style={{ flexDirection: 'row', gap: 10 }}>
                <T style={{ width: 92, color: C.mute }}>{k}</T>
                <T style={{ flex: 1, fontWeight: '600' }} selectable>{v}</T>
              </View>
            ))}
            <Btn label="Close" ghost onPress={() => setOpen(null)} />
          </>
        )}
      </Sheet>
    </Screen>
  );
}
