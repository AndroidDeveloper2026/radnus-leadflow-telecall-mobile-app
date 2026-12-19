import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { AlertTriangle, BarChart3, CalendarClock, CheckCircle2, Clock, Hourglass, Lock, Phone, PhoneCall, PhoneIncoming, TrendingUp, User } from 'lucide-react-native';
import { get } from '../services/api';
import { flushPending, readPending } from '../services/offline';
import { useAuth } from '../contexts/AuthContext';
import { useCallAlerts } from '../contexts/CallAlertsContext';
import AddLeadSheet from '../components/AddLeadSheet';
import { useFetch, useOnline, useSocketEvent } from '../hooks/hooks';
import { ActivityRow, Avatar, Banner, Btn, Card, ErrorView, Greeting, H, HeroBg, Loading, Pill, Screen, Stat, StatGrid, T } from '../components/ui';
import { fmtTalk } from '../utils/format';
import WorkPulseCard from '../workpulse/WorkPulseCard';
import { C, PRIORITY } from '../utils/theme';

export default function Dashboard() {
  const nav = useNavigation();
  const { user } = useAuth();
  const online = useOnline();
  const ca = useCallAlerts();
  const [addOpen, setAddOpen] = useState(false);
  const stats = useFetch(() => get('/dashboard/employee'), []);
  const queue = useFetch(() => get('/contacts/queue'), []);
  const [pending, setPending] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const sync = useCallback(async () => {
    if (online) await flushPending();
    setPending((await readPending()).length);
  }, [online]);
  useFocusEffect(
    useCallback(() => {
      sync().then(() => {
        stats.reload(true);
        queue.reload(true);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sync]),
  );
  useEffect(() => {
    if (online) sync();
  }, [online, sync]);
  useSocketEvent('assignment.updated', () => {
    queue.reload(true);
    stats.reload(true);
  });
  useSocketEvent('call.updated', () => queue.reload(true));
  useSocketEvent('contact.updated', () => queue.reload(true));
  const refresh = async () => {
    setRefreshing(true);
    await sync();
    await Promise.all([stats.reload(true), queue.reload(true)]);
    setRefreshing(false);
  };
  const next = queue.data?.items[0];
  const upcoming = (queue.data?.items || []).slice(1, 5);
  const s = stats.data;
  const goContacts = (status) => nav.navigate('Contacts', { status, ts: Date.now() });
  return (
    <Screen>
      {!online && <Banner text="You're offline — calls will sync when you reconnect" />}
      {pending > 0 && online && <Banner color={C.primary} text={`Syncing ${pending} saved call${pending > 1 ? 's' : ''}…`} />}
      {stats.loading && !s ? (
        <Loading />
      ) : stats.error && !s ? (
        <ErrorView msg={stats.error} retry={stats.reload} />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 28 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#fff" colors={[C.primary]} />}>
          <HeroBg />
          <Greeting name={user?.name} sub="Here’s what’s happening today." />
        <WorkPulseCard />
          <StatGrid>
            <Stat label="Calls today" value={s?.callsToday ?? 0} tone="blue" icon={PhoneCall} />
            <Stat label="Talk time" value={fmtTalk(s?.talkTimeToday)} tone="green" icon={Clock} />
            <Stat label="Success rate" value={`${s?.successRate ?? 0}%`} tone="purple" icon={TrendingUp} />
            <Stat label="Pending" value={s?.pending ?? 0} tone="yellow" icon={Hourglass} />
          </StatGrid>
          <View style={{ padding: 16, gap: 14 }}>
            {!!ca.alerts && (ca.alerts.pending > 0 || ca.alerts.fresh > 0) && (
              <Pressable accessibilityRole="button" accessibilityLabel="Show call alert" onPress={ca.show}>
                <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  {ca.alerts.pending > 0 ? <AlertTriangle color={C.amber} size={26} /> : <PhoneIncoming color={C.green} size={26} />}
                  <View style={{ flex: 1 }}>
                    <T style={{ fontWeight: '800' }}>{ca.alerts.pending > 0 ? `${ca.alerts.pending} pending call${ca.alerts.pending === 1 ? '' : 's'}` : `${ca.alerts.fresh} fresh call${ca.alerts.fresh === 1 ? '' : 's'} ready`}</T>
                    <T style={{ color: C.mute, fontSize: 12 }}>{ca.alerts.pending > 0 ? `Attend these first · ${ca.alerts.fresh} fresh call${ca.alerts.fresh === 1 ? '' : 's'} locked until then` : 'All pending calls are done'}</T>
                  </View>
                </Card>
              </Pressable>
            )}
            <Card style={{ gap: 12 }}>
              <H style={{ fontSize: 18 }}>Next in queue</H>
              {next ? (
                <>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Avatar name={next.name} size={52} />
                    <View style={{ flex: 1 }}>
                      <T style={{ fontSize: 18, fontWeight: '800' }}>{next.name}</T>
                      <T style={{ color: C.mute }}>{next.company || next.phone}</T>
                      {next.callType === 'PENDING' && <Pill label={`Pending · ${next.pendingReason === 'FOLLOW_UP' ? 'follow-up due' : next.pendingReason === 'RETRY' ? 'retry' : 'carried over'}`} color={C.amber} bg="#fff0cf" />}
                      {next.callType === 'FRESH' && <Pill label="Fresh call" color={C.green} bg="#dcfce7" />}
                      {!!next.lastNote && <T style={{ color: C.mute, fontStyle: 'italic', marginTop: 4 }}>“{next.lastNote}”</T>}
                    </View>
                  </View>
                  <Btn label={`Call ${next.name.split(' ')[0]}`} color={C.green} onPress={() => nav.navigate('Call', { contact: next })} />
                </>
              ) : (
                <T style={{ color: C.mute }}>Your queue is empty. New contacts appear here when your admin assigns them.</T>
              )}
              <Btn label="Add lead" ghost onPress={() => setAddOpen(true)} />
            </Card>
            {upcoming.length > 0 && (
              <Card style={{ gap: 4 }}>
                <H style={{ fontSize: 18 }}>Next in Queue</H>
                {upcoming.map((c, i) => (
                  <Pressable key={c._id} onPress={() => (c.locked ? Alert.alert('Pending calls first', 'Attend your pending calls before fresh calls.') : nav.navigate('Call', { contact: c }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.lineSoft, opacity: c.locked ? 0.5 : 1 }}>
                    {c.locked ? <Lock color={C.mute} size={14} /> : <T style={{ width: 16, color: C.mute }}>{i + 1}</T>}
                    <View style={{ flex: 1 }}>
                      <T style={{ fontWeight: '700' }} numberOfLines={1}>{c.name}</T>
                      <T style={{ color: C.mute, fontSize: 12 }}>{c.phone}</T>
                    </View>
                    <Pill label={PRIORITY[c.priority].label} color={PRIORITY[c.priority].color} bg={PRIORITY[c.priority].bg} />
                  </Pressable>
                ))}
              </Card>
            )}
            <Card style={{ paddingVertical: 8 }}>
              <H style={{ fontSize: 18, paddingTop: 8 }}>Today’s Activity</H>
              <ActivityRow icon={Phone} label="Call Logs" count={s?.totalCalls} onPress={() => nav.navigate('History')} />
              <ActivityRow icon={User} label="Pending Contacts" count={s?.pending} onPress={() => goContacts('')} />
              <ActivityRow icon={CalendarClock} label="Follow-ups" count={s?.followUps} onPress={() => nav.navigate('FollowUps')} />
              <ActivityRow icon={CheckCircle2} label="Completed" count={s?.completed} onPress={() => goContacts('COMPLETED')} />
              <ActivityRow icon={BarChart3} label="My Stats" count={s?.totalCalls} onPress={() => nav.navigate('Stats')} last />
            </Card>
          </View>
        </ScrollView>
      )}
      <AddLeadSheet visible={addOpen} onClose={() => setAddOpen(false)} onDone={() => { queue.reload(true); stats.reload(true); }} />
    </Screen>
  );
}
