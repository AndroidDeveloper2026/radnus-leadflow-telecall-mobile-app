import React, { useCallback, useState } from 'react';
import { Alert, FlatList, View } from 'react-native';
import { get, post } from '../../services/api';
import { useFetch, useSocketEvent } from '../../hooks/hooks';
import { Btn, Card, Empty, ErrorView, H, Loading, Screen, StatusPill, T } from '../../components/ui';
import { Choice } from '../../components/extra';
import { errMsg, fmtDate } from '../../utils/format';
import { C } from '../../utils/theme';

/** Employee-wise workload + assignment history (web Assignments page, coordinator view). */
export default function Assignments() {
  const [emp, setEmp] = useState('');
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [hLoading, setHLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const sum = useFetch(() => get('/assignments/summary'), []);
  const load = useCallback(async (p, reset) => {
    try {
      const r = await get('/assignments', { employeeId: emp || undefined, page: p, limit: 20 });
      setItems((o) => (reset ? r.items : [...o, ...r.items]));
      setPage(p); setPages(r.pages);
    } catch { /* keep what we have */ } finally { setHLoading(false); }
  }, [emp]);
  React.useEffect(() => { setHLoading(true); load(1, true); }, [load]);
  useSocketEvent('dashboard.refresh', () => { sum.reload(true); load(1, true); });
  const unassigned = sum.data?.unassigned || 0;
  const distribute = () =>
    Alert.alert('Distribute equally', `Split ${unassigned} unassigned contacts equally across your team?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Distribute', onPress: async () => {
        setBusy(true);
        try { const r = await post('/assignments/distribute', {}); Alert.alert('Done', `${r.total} contacts distributed equally.`); sum.reload(true); load(1, true); }
        catch (e) { Alert.alert('Could not distribute', errMsg(e)); } finally { setBusy(false); }
      } },
    ]);
  if (sum.loading && !sum.data) return <Loading />;
  if (sum.error && !sum.data) return <ErrorView msg={sum.error} retry={sum.reload} />;
  const header = (
    <View style={{ gap: 12, paddingBottom: 8 }}>
      <Btn label={`Distribute ${unassigned} unassigned equally`} color={C.green} disabled={!unassigned} loading={busy} onPress={distribute} />
      <H style={{ fontSize: 16 }}>Workload</H>
      {sum.data.items.map((r) => (
        <Card key={r.employeeId} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <T style={{ fontWeight: '800', fontSize: 16, flex: 1 }} numberOfLines={1}>{r.name}</T>
            <StatusPill status={r.status} />
          </View>
          <View style={{ flexDirection: 'row', backgroundColor: C.bg, borderRadius: 14, paddingVertical: 10 }}>
            {[['Total', r.total], ['Not called', r.pending], ['In progress', r.inProgress], ['Follow-up', r.followUp], ['Done', r.completed]].map(([l, v], i) => (
              <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: C.line }}>
                <T style={{ fontSize: 16, fontWeight: '800' }}>{v}</T>
                <T style={{ fontSize: 10, color: C.mute }}>{l}</T>
              </View>
            ))}
          </View>
        </Card>
      ))}
      {!sum.data.items.length && <Empty text="No team members yet" hint="Ask your admin to add telecallers to your team." />}
      <H style={{ fontSize: 16, marginTop: 6 }}>Assignment history</H>
      <Choice options={[['', 'All telecallers'], ...sum.data.items.map((e) => [e.employeeId, e.name])]} value={emp} onChange={setEmp} />
    </View>
  );
  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(r) => r._id}
        ListHeaderComponent={header}
        contentContainerStyle={{ padding: 12, gap: 8, flexGrow: 1 }}
        onEndReachedThreshold={0.4}
        onEndReached={() => page < pages && load(page + 1, false)}
        refreshing={false}
        onRefresh={() => { sum.reload(true); load(1, true); }}
        ListEmptyComponent={hLoading ? <Loading /> : <Empty text="No assignments yet" />}
        renderItem={({ item: r }) => (
          <Card style={{ gap: 3 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T style={{ fontWeight: '700', flex: 1 }} numberOfLines={1}>{r.contact?.name || 'Deleted contact'}</T>
              <StatusPill status={r.status === 'ACTIVE' ? 'ASSIGNED' : r.status} />
            </View>
            <T style={{ color: C.mute, fontSize: 12 }}>{r.contact?.phone || '—'}</T>
            <T style={{ color: C.mute, fontSize: 12 }}>To {r.employee?.name} · by {r.assignedBy?.name} · {fmtDate(r.assignedAt)}</T>
          </Card>
        )}
      />
    </Screen>
  );
}
