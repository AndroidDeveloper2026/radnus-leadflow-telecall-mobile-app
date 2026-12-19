import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Phone } from 'lucide-react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { get } from '../services/api';
import { useSocketEvent } from '../hooks/hooks';
import { Avatar, Empty, ErrorView, Loading, Pill, Screen, StatusPill, T } from '../components/ui';
import { errMsg, fmtDate } from '../utils/format';
import { C, PRIORITY } from '../utils/theme';

/** Customers the telecaller promised to call back, soonest first (web: Follow-ups page). */
export default function FollowUps() {
  const nav = useNavigation();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const seq = useRef(0);
  const load = useCallback(async (p, reset) => {
    const id = ++seq.current;
    try {
      setError('');
      const r = await get('/contacts', { followUps: 'true', sort: 'followUpAt', order: 'asc', page: p, limit: 20 });
      if (id !== seq.current) return;
      setItems((o) => (reset ? r.items : [...o, ...r.items]));
      setPage(p);
      setPages(r.pages);
    } catch (e) {
      if (id === seq.current) setError(errMsg(e));
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, []);
  useFocusEffect(useCallback(() => { load(1, true); }, [load]));
  useEffect(() => { setLoading(true); }, []);
  useSocketEvent('assignment.updated', () => load(1, true));
  useSocketEvent('contact.updated', () => load(1, true));
  if (loading) return <Loading />;
  if (error && !items.length) return <ErrorView msg={error} retry={() => load(1, true)} />;
  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(c) => c._id}
        contentContainerStyle={{ padding: 16, paddingBottom: 24, flexGrow: 1 }}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: C.lineSoft }} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => page < pages && load(page + 1, false)}
        ListEmptyComponent={<Empty text="No follow-ups scheduled" hint="Customers you promised to call back appear here." />}
        renderItem={({ item: c }) => (
          <Pressable onPress={() => nav.navigate('ContactDetails', { id: c._id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}>
            <Avatar name={c.name} size={52} />
            <View style={{ flex: 1, gap: 2 }}>
              <T style={{ fontSize: 16, fontWeight: '800' }} numberOfLines={1}>{c.name}</T>
              <T style={{ color: C.mute }} numberOfLines={1}>{c.company || c.phone}</T>
              <T style={{ color: C.amber, fontWeight: '700', marginTop: 2 }}>Follow-up: {fmtDate(c.followUpAt)}</T>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                <Pill label={PRIORITY[c.priority].label} color={PRIORITY[c.priority].color} bg={PRIORITY[c.priority].bg} />
                <StatusPill status={c.status} />
              </View>
            </View>
            <Pressable hitSlop={12} accessibilityLabel={`Call ${c.name}`} onPress={() => nav.navigate('Call', { contact: c })} style={{ padding: 6 }}>
              <Phone size={26} color={C.primary} strokeWidth={1.8} />
            </Pressable>
          </Pressable>
        )}
      />
    </Screen>
  );
}
