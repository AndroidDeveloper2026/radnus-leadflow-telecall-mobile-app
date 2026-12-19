import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, StatusBar, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Bell, Menu, User } from 'lucide-react-native';
import { C } from '../utils/theme';
import { get, patch } from '../services/api';
import { useSocketEvent } from '../hooks/hooks';
import { fmtDate } from '../utils/format';
import { GradFill, Logo, T } from './ui';

const Btn40 = ({ children, onPress, label }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
    {children}
  </Pressable>
);

/** Bell with unread badge; tap opens the notification list (same API as the web). */
export function BellButton() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const load = useCallback(
    () =>
      get('/notifications')
        .then((r) => {
          setItems(r.items || []);
          setUnread(r.unread || 0);
        })
        .catch(() => {}),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);
  useSocketEvent('notification.new', load);
  const readAll = async () => {
    try {
      await patch('/notifications/read-all');
    } catch {}
    load();
  };
  return (
    <>
      <Btn40 label="Notifications" onPress={() => setOpen(true)}>
        <Bell color="#fff" size={25} strokeWidth={1.8} />
        {unread > 0 && (
          <View style={{ position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
            <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{unread > 99 ? '99+' : unread}</Text>
          </View>
        )}
      </Btn40>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: '#1e0b3a99', justifyContent: 'flex-end' }} onPress={() => setOpen(false)}>
          <Pressable style={{ backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '70%', paddingBottom: 24 }} onPress={() => {}}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: C.lineSoft }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>Notifications</Text>
              <Pressable onPress={readAll} hitSlop={10}>
                <Text style={{ color: C.primary, fontWeight: '700' }}>Mark all read</Text>
              </Pressable>
            </View>
            <FlatList
              data={items}
              keyExtractor={(n) => n._id}
              ListEmptyComponent={<T style={{ color: C.mute, textAlign: 'center', padding: 32 }}>No notifications</T>}
              renderItem={({ item: n }) => (
                <View style={{ paddingHorizontal: 20, paddingVertical: 12, backgroundColor: n.read ? '#fff' : C.purpleBg + '88', borderBottomWidth: 1, borderBottomColor: C.lineSoft }}>
                  <T style={{ fontWeight: '700' }}>{n.title}</T>
                  <T style={{ color: C.mute, fontSize: 13 }}>{n.message}</T>
                  <T style={{ color: C.mute, fontSize: 11, marginTop: 4 }}>{fmtDate(n.createdAt)}</T>
                </View>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/** Dashboard header: menu · centred logo · bell · avatar. Solid so the page gradient continues from it. */
export function BrandHeader({ navigation }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: C.headerTop, paddingTop: insets.top }}>
      <StatusBar barStyle="light-content" backgroundColor={C.headerTop} />
      <View style={{ height: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 }}>
        <View style={{ width: 88, alignItems: 'flex-start' }}>
          <Btn40 label="Open profile and settings" onPress={() => navigation.navigate('Profile')}>
            <Menu color="#fff" size={27} strokeWidth={1.8} />
          </Btn40>
        </View>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Logo light size={34} />
        </View>
        <View style={{ width: 88, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 6 }}>
          <BellButton />
          <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => navigation.navigate('Profile')} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            <User color={C.primary} size={22} strokeWidth={2} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** Title header for the other tabs: purple gradient, title, optional right action, rounded sheet edge below. */
export function TitleHeader({ title, right, sheetColor = C.bg, navigation }) {
  const insets = useSafeAreaInsets();
  const back = navigation?.canGoBack?.();
  return (
    <View style={{ paddingTop: insets.top, overflow: 'hidden' }}>
      <GradFill colors={[C.headerTop, C.headerEnd]} />
      <StatusBar barStyle="light-content" backgroundColor={C.headerTop} />
      <View style={{ height: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10 }}>
        {back && (
          <Btn40 label="Back" onPress={() => navigation.goBack()}>
            <ArrowLeft color="#fff" size={26} />
          </Btn40>
        )}
        <Text style={{ flex: 1, color: '#fff', fontSize: 24, fontWeight: '800' }} numberOfLines={1}>
          {title}
        </Text>
        {right}
        {!right && <BellButton />}
      </View>
      <View style={{ height: 24, backgroundColor: sheetColor, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: 4 }} />
    </View>
  );
}
