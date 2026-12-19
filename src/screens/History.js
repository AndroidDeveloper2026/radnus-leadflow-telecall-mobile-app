import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, TextInput, View } from 'react-native';
import { get, patch } from '../services/api';
import { readPending } from '../services/offline';
import { Banner, Btn, Card, Empty, ErrorView, Loading, Pill, Screen, T } from '../components/ui';
import { Choice, Sheet, validDate } from '../components/extra';
import { errMsg, fmtDate, fmtDuration, title } from '../utils/format';
import { C } from '../utils/theme';
import { inp } from './Login';

export default function History() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [queued, setQueued] = useState([]);
  const [dispos, setDispos] = useState([]);
  const [disp, setDisp] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [edit, setEdit] = useState(null);
  const [nd, setNd] = useState('');
  const [nn, setNn] = useState('');
  const [busy, setBusy] = useState(false);
  const f = validDate(from);
  const t = validDate(to);
  useEffect(() => { get('/settings').then((s) => setDispos(s.dispositions)).catch(() => {}); }, []);
  const load = useCallback(async (p, reset) => {
    try {
      setError('');
      const r = await get('/call-logs', { page: p, limit: 20, disposition: disp || undefined, from: f || undefined, to: t || undefined });
      setItems((o) => (reset ? r.items : [...o, ...r.items]));
      setPage(p);
      setPages(r.pages);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [disp, f, t]);
  useEffect(() => { setLoading(true); load(1, true); readPending().then(setQueued); }, [load]);
  const save = async () => {
    setBusy(true);
    try {
      await patch(`/call-logs/${edit._id}`, { disposition: nd, notes: nn });
      setEdit(null);
      load(1, true);
    } catch (e) {
      Alert.alert('Could not save', errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  if (loading && !items.length) return <Loading />;
  if (error && !items.length) return <ErrorView msg={error} retry={() => load(1, true)} />;
  return (
    <Screen>
      {queued.length > 0 && <Banner text={`${queued.length} call${queued.length > 1 ? 's' : ''} waiting to sync`} />}
      <View style={{ padding: 12, gap: 8 }}>
        <Choice options={[['', 'All dispositions'], ...dispos.map((d) => [d.key, d.label])]} value={disp} onChange={setDisp} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput style={[inp, { flex: 1, paddingVertical: 9, fontSize: 14 }]} placeholder="From YYYY-MM-DD" placeholderTextColor={C.mute} value={from} onChangeText={setFrom} autoCorrect={false} />
          <TextInput style={[inp, { flex: 1, paddingVertical: 9, fontSize: 14 }]} placeholder="To YYYY-MM-DD" placeholderTextColor={C.mute} value={to} onChangeText={setTo} autoCorrect={false} />
        </View>
      </View>
      <FlatList
        data={items}
        keyExtractor={(l) => l._id}
        contentContainerStyle={{ padding: 12, paddingTop: 0, gap: 10, flexGrow: 1 }}
        refreshing={refreshing}
        onRefresh={() => { setRefreshing(true); load(1, true); readPending().then(setQueued); }}
        onEndReachedThreshold={0.4}
        onEndReached={() => page < pages && load(page + 1, false)}
        ListEmptyComponent={<Empty text="No calls yet" hint="Calls you make will show up here." />}
        renderItem={({ item: l }) => (
          <Pressable onPress={() => { setEdit(l); setNd(l.disposition); setNn(l.notes || ''); }}>
            <Card style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T style={{ fontWeight: '700', flex: 1 }} numberOfLines={1}>{l.contact?.name}</T>
                <T style={{ color: C.mute }}>{fmtDuration(l.duration)}</T>
              </View>
              <T style={{ color: C.mute, fontSize: 12 }}>{l.contact?.phone} · {fmtDate(l.startTime)}</T>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Pill label={title(l.disposition)} color={C.primary} bg={C.purpleBg} />
                <Pill label={title(l.callStatus)} color={l.callStatus === 'CONNECTED' ? C.green : C.mute} bg={l.callStatus === 'CONNECTED' ? C.greenBg : '#ececf2'} />
              </View>
              {!!l.notes && <T numberOfLines={2} style={{ marginTop: 2 }}>{l.notes}</T>}
              <T style={{ color: C.primary, fontSize: 12, marginTop: 2 }}>Tap to edit</T>
            </Card>
          </Pressable>
        )}
      />
      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={`Call with ${edit?.contact?.name || ''}`}>
        <T style={{ fontWeight: '800' }}>Disposition</T>
        <Choice options={dispos.map((d) => [d.key, d.label])} value={nd} onChange={setNd} />
        <T style={{ fontWeight: '800' }}>Notes</T>
        <TextInput style={[inp, { minHeight: 100, textAlignVertical: 'top' }]} multiline maxLength={2000} value={nn} onChangeText={setNn} />
        <Btn label="Save changes" loading={busy} onPress={save} />
        <Btn label="Cancel" ghost onPress={() => setEdit(null)} />
      </Sheet>
    </Screen>
  );
}
