import { useDepartments } from '../../utils/dept';
import React, { useCallback } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { get } from '../../services/api';
import { useFetch, useSocketEvent } from '../../hooks/hooks';
import { Card, Empty, ErrorView, Loading, Screen, T } from '../../components/ui';
import { fmtTalk } from '../../utils/format';
import { C } from '../../utils/theme';
import { DeptPill, PresencePill } from './common';
export default function TeamList() {
  useDepartments();
  const nav = useNavigation();
  const { data, loading, error, reload } = useFetch(() => get('/team/members'), []);
  useFocusEffect(useCallback(() => { reload(true); }, [reload])); // eslint-disable-line react-hooks/exhaustive-deps
  useSocketEvent('presence.updated', () => reload(true));
  useSocketEvent('call.updated', () => reload(true));
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView msg={error} retry={reload} />;
  return (
    <Screen>
      <FlatList
        data={data.items}
        keyExtractor={(m) => m._id}
        contentContainerStyle={{ padding: 12, gap: 10, flexGrow: 1 }}
        refreshing={loading}
        onRefresh={() => reload(true)}
        ListEmptyComponent={<Empty text="No team members yet" hint="Ask your admin to add telecallers to your team." />}
        renderItem={({ item: m }) => {
          const s = m.performance || {};
          return (
            <Pressable onPress={() => nav.navigate('TeamMember', { id: m._id, name: m.name })}>
              <Card style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <T style={{ fontWeight: '700', fontSize: 16 }} numberOfLines={1}>{m.name}</T>
                    <T style={{ color: C.mute, fontSize: 12 }}>{m.phone || m.email}</T>
                    <View style={{ marginTop: 4 }}><DeptPill d={m.departments?.[0]} /></View>
                  </View>
                  <PresencePill p={m.presence} />
                </View>
                <T style={{ color: C.mute }}>Calls today {s.callsToday ?? 0} · Talk {fmtTalk(s.talkTimeToday)} · Pending {s.pending ?? 0} · Success {s.successRate ?? 0}%</T>
              </Card>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}
