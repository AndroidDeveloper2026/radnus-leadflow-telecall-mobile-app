import React, { useState } from 'react';
import { Alert, ScrollView, TextInput, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { get, patch } from '../services/api';
import { useFetch } from '../hooks/hooks';
import { Avatar, Btn, Card, Chip, ErrorView, H, Loading, Screen, T } from '../components/ui';
import { errMsg, fmtDate, fmtDuration, title } from '../utils/format';
import { C } from '../utils/theme';
import { parseLocal } from '../components/extra';
import { inp } from './Login';
export const followUpOptions = () => {
  const h = 3600e3,
    d = 24 * h;
  const at10 = (days) => {
    const t = new Date(Date.now() + days * d);
    t.setHours(10, 0, 0, 0);
    return t;
  };
  return [
    ['In 2 hours', new Date(Date.now() + 2 * h)],
    ['Tomorrow 10 AM', at10(1)],
    ['In 3 days', at10(3)],
    ['Next week', at10(7)],
  ];
};
export default function ContactDetails() {
  const { params } = useRoute();
  const nav = useNavigation();
  const c = useFetch(() => get(`/contacts/${params.id}`), [params.id]);
  const h = useFetch(() => get('/call-logs', { contactId: params.id, limit: 20 }), [params.id]);
  const [busy, setBusy] = useState(false);
  const [fu, setFu] = useState(0);
  const [custom, setCustom] = useState('');
  const opts = followUpOptions();
  const schedule = () => {
    let when = opts[fu][1];
    if (fu === -1) {
      const d = parseLocal(custom);
      if (!d) return Alert.alert('Invalid date', 'Use the format YYYY-MM-DD HH:mm, e.g. 2026-11-20 15:30');
      if (d < new Date()) return Alert.alert('Pick a time in the future');
      when = d;
    }
    run(() => patch(`/contacts/${c.data._id}/follow-up`, { followUpAt: when.toISOString() }), 'Follow-up scheduled');
  };
  const run = async (fn, ok) => {
    setBusy(true);
    try {
      await fn();
      Alert.alert(ok);
      c.reload(true);
    } catch (e) {
      Alert.alert('Could not save', errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  if (c.loading && !c.data) return <Loading />;
  if (c.error || !c.data) return <ErrorView msg={c.error} retry={c.reload} />;
  const d = c.data;
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={d.name} size={52} />
            <H style={{ flex: 1 }}>{d.name}</H>
          </View>
          <T style={{ fontSize: 18, fontWeight: '700' }} selectable>
            {d.phone}
          </T>
          {!!d.company && <T style={{ color: C.mute }}>{d.company}</T>}
          {!!d.email && <T style={{ color: C.mute }}>{d.email}</T>}
          {!!d.city && <T style={{ color: C.mute }}>District: {d.city}</T>}
          {d.loanAmount != null && <T style={{ color: C.mute }}>Loan amount: ₹{Number(d.loanAmount).toLocaleString('en-IN')}</T>}
          <T style={{ color: C.mute }}>
            Status: {title(d.status)}
            {d.followUpAt ? ` · follow-up ${fmtDate(d.followUpAt)}` : ''}
          </T>
        </Card>
        <Btn label="Call customer" color={C.green} style={{ minHeight: 60 }} onPress={() => nav.navigate('Call', { contact: d })} />
        <Card style={{ gap: 10 }}>
          <T style={{ fontWeight: '800' }}>Schedule follow-up</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
            {opts.map(([l], i) => (
              <Chip key={l} label={l} active={fu === i} onPress={() => setFu(i)} />
            ))}
            <Chip label="Custom" active={fu === -1} onPress={() => setFu(-1)} />
          </View>
          {fu === -1 && (
            <TextInput style={inp} placeholder="YYYY-MM-DD HH:mm" placeholderTextColor={C.mute} value={custom} onChangeText={setCustom} autoCorrect={false} />
          )}
          <Btn label="Schedule" ghost loading={busy} onPress={schedule} />
        </Card>
        <Btn
          label="Mark as completed"
          ghost
          disabled={d.status === 'COMPLETED' || busy}
          onPress={() =>
            Alert.alert('Mark completed?', 'This removes the contact from your queue.', [
              { text: 'Cancel' },
              { text: 'Complete', onPress: () => run(() => patch(`/contacts/${d._id}/complete`), 'Marked as completed') },
            ])
          }
        />
        <Card style={{ gap: 8 }}>
          <T style={{ fontWeight: '800' }}>Call history</T>
          {h.loading ? (
            <Loading />
          ) : h.data?.items.length ? (
            h.data.items.map((l) => (
              <View key={l._id} style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 }}>
                <T style={{ fontWeight: '600' }}>
                  {title(l.disposition)} · {fmtDuration(l.duration)}
                </T>
                <T style={{ color: C.mute, fontSize: 12 }}>{fmtDate(l.startTime)}</T>
                {!!l.notes && <T style={{ marginTop: 2 }}>{l.notes}</T>}
              </View>
            ))
          ) : (
            <T style={{ color: C.mute }}>No calls yet</T>
          )}
        </Card>
      </ScrollView>
    </Screen>
  );
}
