import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { Phone, Plus, Search } from 'lucide-react-native';
import AddLeadSheet from '../components/AddLeadSheet';
import { useNavigation, useRoute } from '@react-navigation/native';
import { get } from '../services/api';
import { cacheGet, cacheSet } from '../services/offline';
import { useDebounce, useSocketEvent } from '../hooks/hooks';
import { Avatar, Banner, Empty, ErrorView, Loading, Pill, Segmented, StatusPill, T } from '../components/ui';
import { errMsg, isNetworkError, title } from '../utils/format';
import { C, PRIORITY } from '../utils/theme';
import { inp } from './Login';
const FILTERS = [
  ['', 'All'],
  ['ASSIGNED', 'Not called'],
  ['IN_PROGRESS', 'In progress'],
  ['FOLLOW_UP', 'Follow-up'],
  ['COMPLETED', 'Completed'],
];
export default function Contacts() {
  const nav = useNavigation();
  const route = useRoute();
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [status, setStatus] = useState('');
  const q = useDebounce(search);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [cached, setCached] = useState(false);
  const seq = useRef(0);
  // Dashboard shortcuts ("Follow-ups", "Completed"…) open this tab with a filter preselected.
  useEffect(() => {
    if (route.params?.ts) setStatus(route.params.status || '');
  }, [route.params?.ts]); // eslint-disable-line react-hooks/exhaustive-deps
  // Search icon in the purple header toggles the search field.
  useLayoutEffect(() => {
    nav.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Add lead" hitSlop={10} onPress={() => setAddOpen(true)}>
            <Plus color="#fff" size={27} strokeWidth={2} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search contacts"
            hitSlop={10}
            onPress={() => {
              if (showSearch) setSearch('');
              setShowSearch(!showSearch);
            }}
          >
            <Search color="#fff" size={25} strokeWidth={1.9} />
          </Pressable>
        </View>
      ),
    });
  }, [nav, showSearch]);
  const load = useCallback(
    async (p, reset) => {
      const id = ++seq.current;
      p === 1 ? setLoading(true) : setMore(true);
      setError('');
      try {
        const r = await get('/contacts', {
          search: q || undefined,
          status: status || undefined,
          page: p,
          limit: 20,
          sort: 'name',
          order: 'asc',
        });
        if (id !== seq.current) return;
        setItems((o) => (reset ? r.items : [...o, ...r.items]));
        setTotal(r.total);
        setPage(p);
        setPages(r.pages);
        setCached(false);
        if (p === 1 && !q && !status) cacheSet('contacts', r.items);
      } catch (e) {
        if (id !== seq.current) return;
        if (isNetworkError(e) && p === 1) {
          const c = await cacheGet('contacts');
          if (c) {
            setItems(c.filter((x) => !q || (x.name + x.phone).toLowerCase().includes(q.toLowerCase())));
            setTotal(null);
            setCached(true);
            return;
          }
        }
        setError(errMsg(e));
      } finally {
        if (id === seq.current) {
          setLoading(false);
          setMore(false);
        }
      }
    },
    [q, status],
  );
  useEffect(() => {
    load(1, true);
  }, [load]);
  useSocketEvent('assignment.updated', () => load(1, true));
  useSocketEvent('call.updated', () => load(1, true));
  // The selected tab shows its live count, e.g. "All (5,420)".
  const tabs = FILTERS.map(([v, l]) => [v, v === status && total != null ? `${l} (${total.toLocaleString()})` : l]);
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <AddLeadSheet visible={addOpen} onClose={() => setAddOpen(false)} onDone={() => load(1, true)} />
      {cached && <Banner text="Offline — showing saved contacts" />}
      <View style={{ paddingHorizontal: 16, paddingTop: 2, paddingBottom: 6, gap: 10 }}>
        {showSearch && (
          <TextInput
            style={inp}
            autoFocus
            placeholder="Search name, phone or company"
            value={search}
            onChangeText={setSearch}
            placeholderTextColor={C.mute}
            autoCorrect={false}
          />
        )}
        <Segmented items={tabs} value={status} onChange={setStatus} />
      </View>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorView msg={error} retry={() => load(1, true)} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(c) => c._id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, flexGrow: 1 }}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: C.lineSoft }} />}
          ListEmptyComponent={<Empty text="No contacts found" hint="Try a different search or filter." />}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (!more && !cached && page < pages) load(page + 1, false);
          }}
          ListFooterComponent={more ? <Loading /> : null}
          renderItem={({ item: c }) => (
            <Pressable
              onPress={() => nav.navigate('ContactDetails', { id: c._id })}
              accessibilityRole="button"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}
            >
              <Avatar name={c.name} size={56} />
              <View style={{ flex: 1, gap: 2 }}>
                <T style={{ fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
                  {c.name}
                </T>
                <T style={{ color: C.mute, fontSize: 14 }} numberOfLines={1}>
                  {c.company || c.phone}
                </T>
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                  <Pill label={PRIORITY[c.priority].label} color={PRIORITY[c.priority].color} bg={PRIORITY[c.priority].bg} />
                  <StatusPill status={c.status} />
                </View>
                {!!c.lastDisposition && <T style={{ color: C.mute, fontSize: 12, marginTop: 4 }}>Last: {title(c.lastDisposition)}</T>}
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Call ${c.name}`} hitSlop={12} onPress={() => nav.navigate('Call', { contact: c })} style={{ padding: 6 }}>
                <Phone size={26} color={C.primary} strokeWidth={1.8} />
              </Pressable>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
