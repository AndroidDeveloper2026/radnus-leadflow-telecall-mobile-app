import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Activity, FileText, Hourglass, ListChecks, Phone, PhoneCall, Timer, TrendingUp, UserCheck, Users } from 'lucide-react-native';
import { get } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useFetch, useSocketEvent } from '../../hooks/hooks';
import { ActivityRow, Avatar, Btn, Card, ErrorView, Greeting, H, HeroBg, Loading, Screen, Segmented, Stat, StatGrid, T } from '../../components/ui';
import { Bars, Breakdown } from '../../components/extra';
import { fmtDuration, title } from '../../utils/format';
import { C } from '../../utils/theme';
import { PresencePill } from './common';
import WorkPulseCard from '../../workpulse/WorkPulseCard';

export default function CoordDashboard() {
  const nav = useNavigation();
  const { user } = useAuth();
  const [range, setRange] = useState('today');
  const [feed, setFeed] = useState([]);
  const { data, loading, error, reload } = useFetch(() => get('/dashboard/team', { range }), [range]);
  const [refreshing, setRefreshing] = useState(false);
  useFocusEffect(useCallback(() => { reload(true); }, [reload])); // eslint-disable-line react-hooks/exhaustive-deps
  useSocketEvent('dashboard.refresh', () => reload(true));
  useSocketEvent('presence.updated', () => reload(true));
  useSocketEvent('call.updated', (e) => {
    reload(true);
    if (e?.employeeName) setFeed((f) => [{ ...e, at: e.at || new Date().toISOString() }, ...f].slice(0, 15));
  });
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView msg={error} retry={reload} />;
  const c = data.cards;
  const waiting = c.unassignedContacts || 0;
  const team = data.performance;
  const refresh = async () => { setRefreshing(true); await reload(true); setRefreshing(false); };
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#fff" colors={[C.primary]} />}>
        <HeroBg />
        <Greeting name={user?.name} sub="Here’s what’s happening with your team today." />
        <WorkPulseCard />
        <StatGrid>
          <Stat label="Team contacts" value={(c.totalContacts ?? 0).toLocaleString()} tone="blue" icon={Users} />
          <Stat label="Active telecallers" value={c.activeEmployees} tone="green" icon={UserCheck} />
          <Stat label="Calls today" value={c.todayCalls} tone="blue" icon={PhoneCall} />
          <Stat label="Success rate" value={`${c.successRate}%`} tone="purple" icon={TrendingUp} />
          <Stat label="Pending contacts" value={c.pendingContacts} tone="yellow" icon={Hourglass} />
          <Stat label="Assigned contacts" value={c.assignedContacts} tone="blue" icon={ListChecks} />
          <Stat label="Total · connected calls" value={`${c.totalCalls} · ${c.completedCalls}`} tone="blue" icon={FileText} />
          <Stat label="Avg call" value={fmtDuration(c.avgDuration)} tone="green" icon={Timer} />
        </StatGrid>
        <View style={{ padding: 16, gap: 14 }}>
          <Segmented items={[['today', 'Today'], ['all', 'All time']]} value={range} onChange={setRange} />
          {waiting > 0 && (
            <Card style={{ gap: 10, backgroundColor: C.yellowBg }}>
              <T style={{ fontWeight: '800' }}>{waiting} contact{waiting > 1 ? 's' : ''} waiting to be allocated</T>
              <Btn label="Allocate now" color={C.amber} onPress={() => nav.navigate('Allocate')} />
            </Card>
          )}
          <Card style={{ paddingVertical: 8 }}>
            <H style={{ fontSize: 18, paddingTop: 8 }}>Today’s Activity</H>
            <ActivityRow icon={Phone} label="Team Calls" count={c.todayCalls} onPress={() => nav.navigate('TeamCalls')} />
            <ActivityRow icon={ListChecks} label="Waiting to Allocate" count={waiting} onPress={() => nav.navigate('Allocate')} />
            <ActivityRow icon={FileText} label="Assignments" count={c.assignedContacts} onPress={() => nav.navigate('Assignments')} />
            <ActivityRow icon={Users} label="My Team" count={team.length} onPress={() => nav.navigate('Team')} last />
          </Card>
          <Card style={{ gap: 10 }}>
            <H style={{ fontSize: 16 }}>Daily calling activity</H>
            <Bars data={(data.daily || []).map((d) => ({ label: d.date.slice(5), value: d.calls }))} />
          </Card>
          <Card style={{ gap: 10 }}>
            <H style={{ fontSize: 16 }}>Call dispositions</H>
            {data.dispositions?.length ? <Breakdown items={data.dispositions.map((d) => ({ label: title(d.key), count: d.count }))} /> : <T style={{ color: C.mute }}>No calls logged yet</T>}
          </Card>
          {!!data.monthly?.length && (
            <Card style={{ gap: 10 }}>
              <H style={{ fontSize: 16 }}>Monthly calling activity</H>
              <Bars color={C.accent} data={data.monthly.map((m) => ({ label: String(m.month).slice(-5), value: m.calls }))} />
            </Card>
          )}
          <Card style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Activity size={18} color={C.green} />
              <H style={{ fontSize: 16 }}>Live activity</H>
            </View>
            {feed.length ? feed.map((f, i) => (
              <View key={`${f.id}${i}`} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: C.lineSoft }}>
                <T><T style={{ fontWeight: '700' }}>{f.employeeName}</T> called {f.contactName}</T>
                <T style={{ color: C.mute, fontSize: 12 }}>{title(f.disposition)}{f.duration ? ` · ${fmtDuration(f.duration)}` : ''} · {new Date(f.at).toLocaleTimeString()}</T>
              </View>
            )) : <T style={{ color: C.mute }}>New calls from your team appear here live.</T>}
          </Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
            <H style={{ fontSize: 18 }}>My Team</H>
            {team.length > 0 && (
              <Pressable onPress={() => nav.navigate('Team')} hitSlop={10}>
                <T style={{ color: C.primary, fontWeight: '700' }}>View all</T>
              </Pressable>
            )}
          </View>
          {!team.length && <Card><T style={{ color: C.mute }}>No telecallers are assigned to you yet. Ask your admin to add them to your team.</T></Card>}
          {team.map((p) => (
            <Pressable key={p.employeeId} onPress={() => nav.navigate('TeamMember', { id: p.employeeId, name: p.name })} accessibilityRole="button">
              <Card style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={p.name} size={46} />
                  <T style={{ fontWeight: '800', fontSize: 16, flex: 1 }} numberOfLines={1}>{p.name}</T>
                  <PresencePill p={p.presence} />
                </View>
                <View style={{ flexDirection: 'row', backgroundColor: C.bg, borderRadius: 14, paddingVertical: 10 }}>
                  {[['Assigned', p.assigned], ['Called', p.called], ['Pending', p.pending], ['Success', `${p.successRate}%`]].map(([l, v], i) => (
                    <View key={l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: C.line }}>
                      <T style={{ fontSize: 17, fontWeight: '800' }}>{v}</T>
                      <T style={{ fontSize: 11, color: C.mute }}>{l}</T>
                    </View>
                  ))}
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
