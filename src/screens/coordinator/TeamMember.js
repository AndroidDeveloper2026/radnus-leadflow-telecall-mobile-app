import React, { useLayoutEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { get } from '../../services/api';
import { useFetch, useSocketEvent } from '../../hooks/hooks';
import { Clock, Hourglass, PhoneCall, TrendingUp } from 'lucide-react-native';
import { Avatar, Btn, Card, ErrorView, H, Loading, Pill, Screen, Stat, T } from '../../components/ui';
import { fmtDuration, fmtTalk, title } from '../../utils/format';
import { C } from '../../utils/theme';
import { PresencePill } from './common';
export default function TeamMember() {
  const nav = useNavigation();
  const { id, name } = useRoute().params;
  useLayoutEffect(() => nav.setOptions({ title: name || 'Team member' }), [nav, name]);
  const { data, loading, error, reload } = useFetch(() => get(`/team/members/${id}`), [id]);
  useSocketEvent('presence.updated', () => reload(true));
  useSocketEvent('call.updated', () => reload(true));
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView msg={error} retry={reload} />;
  const p = data.performance;
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Card style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Avatar name={data.name} size={46} />
            <H style={{ flex: 1, marginLeft: 10 }}>{data.name}</H>
            <PresencePill p={data.presence} />
          </View>
          <T style={{ color: C.mute }}>{data.email}</T>
          {!!data.phone && <T style={{ color: C.mute }}>{data.phone}</T>}
        </Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Stat label="Calls today" value={p.callsToday} tone="blue" icon={PhoneCall} />
          <Stat label="Talk time today" value={fmtTalk(p.talkTimeToday)} tone="green" icon={Clock} />
          <Stat label="Success rate" value={`${p.successRate}%`} tone="purple" icon={TrendingUp} />
          <Stat label="Pending" value={p.pending} tone="yellow" icon={Hourglass} />
        </View>
        <Card style={{ gap: 6 }}>
          <T style={{ color: C.mute }}>Assigned {p.assigned} · Completed {p.completed} · Follow-ups {p.followUps}</T>
          <T style={{ color: C.mute }}>Total calls {p.totalCalls} · Avg duration {fmtDuration(p.avgDuration)}</T>
        </Card>
        {!!p.dispositions?.length && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {p.dispositions.map((d) => <Pill key={d.key} label={`${title(d.key)}: ${d.count}`} color={C.ink} bg={C.purpleBg} />)}
          </View>
        )}
        <Btn label="View calls" onPress={() => nav.navigate('MemberCalls', { employeeId: id, name: data.name })} />
        <Btn label="Allocate contacts to this member" ghost onPress={() => nav.navigate('AllocateFor', { employeeId: id })} />
      </ScrollView>
    </Screen>
  );
}
