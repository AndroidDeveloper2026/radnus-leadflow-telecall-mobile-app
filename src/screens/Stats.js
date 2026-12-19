import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { CalendarClock, CheckCircle2, Clock, Hourglass, Phone, PhoneCall, Timer, TrendingUp } from 'lucide-react-native';
import { get } from '../services/api';
import { useFetch } from '../hooks/hooks';
import { Card, ErrorView, H, Loading, Screen, Stat, StatGrid, T } from '../components/ui';
import { Bars, Breakdown } from '../components/extra';
import { fmtDuration, fmtTalk, title } from '../utils/format';
import { C } from '../utils/theme';

export default function Stats() {
  const { data: s, loading, error, reload } = useFetch(() => get('/dashboard/employee'), []);
  const [refreshing, setRefreshing] = useState(false);
  useFocusEffect(useCallback(() => { reload(true); }, [reload])); // eslint-disable-line react-hooks/exhaustive-deps
  if (loading && !s) return <Loading />;
  if (error && !s) return <ErrorView msg={error} retry={reload} />;
  const refresh = async () => { setRefreshing(true); await reload(true); setRefreshing(false); };
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingVertical: 16, gap: 14 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[C.primary]} />}>
        <StatGrid>
          <Stat label="Calls today" value={s.callsToday} tone="blue" icon={PhoneCall} />
          <Stat label="Talk time today" value={fmtTalk(s.talkTimeToday)} tone="green" icon={Clock} />
          <Stat label="Success rate" value={`${s.successRate}%`} tone="purple" icon={TrendingUp} />
          <Stat label="Pending" value={s.pending} tone="yellow" icon={Hourglass} />
          <Stat label="Total calls" value={s.totalCalls} tone="blue" icon={Phone} />
          <Stat label="Completed contacts" value={s.completed} tone="green" icon={CheckCircle2} />
          <Stat label="Follow-ups" value={s.followUps} tone="yellow" icon={CalendarClock} />
          <Stat label="Avg call duration" value={fmtDuration(s.avgDuration)} tone="red" icon={Timer} />
        </StatGrid>
        <View style={{ paddingHorizontal: 16, gap: 14 }}>
          <Card style={{ gap: 10 }}>
            <H style={{ fontSize: 16 }}>Calls — last 7 days</H>
            <Bars data={(s.daily || []).map((d) => ({ label: d.date.slice(5), value: d.calls }))} />
          </Card>
          <Card style={{ gap: 10 }}>
            <H style={{ fontSize: 16 }}>Outcomes</H>
            {s.dispositions?.length ? <Breakdown items={s.dispositions.map((d) => ({ label: title(d.key), count: d.count }))} /> : <T style={{ color: C.mute }}>No calls yet</T>}
          </Card>
        </View>
      </ScrollView>
    </Screen>
  );
}
