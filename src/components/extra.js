import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../utils/theme';
import { T } from './ui';

/** Bottom sheet used for forms / details. */
export function Sheet({ visible, onClose, title, children }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: '#1e0b3a99', justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88%', paddingBottom: 12 + bottom }} onPress={() => {}}>
          <View style={{ padding: 18, borderBottomWidth: 1, borderBottomColor: C.lineSoft }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>{title}</Text>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12 }}>
            {children}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Simple vertical bar chart (no chart library). data = [{ label, value }] */
export function Bars({ data, color = C.primary, height = 120 }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: height + 34 }}>
      {data.map((d, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
          <T style={{ fontSize: 11, color: C.mute, marginBottom: 2 }}>{d.value}</T>
          <View style={{ width: '70%', height: Math.max(3, (d.value / max) * height), backgroundColor: color, borderTopLeftRadius: 6, borderTopRightRadius: 6 }} />
          <T style={{ fontSize: 10, color: C.mute, marginTop: 4 }}>{d.label}</T>
        </View>
      ))}
    </View>
  );
}

const PALETTE = ['#16a34a', '#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#14b8a6', '#64748b', '#ec4899', '#0ea5e9'];
/** Horizontal share bars, used instead of a pie chart. items = [{ label, count }] */
export function Breakdown({ items }) {
  const total = items.reduce((a, b) => a + b.count, 0) || 1;
  return (
    <View style={{ gap: 10 }}>
      {items.map((d, i) => (
        <View key={d.label}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
            <T style={{ fontWeight: '600' }}>{d.label}</T>
            <T style={{ color: C.mute }}>{d.count} · {Math.round((d.count / total) * 100)}%</T>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: C.lineSoft }}>
            <View style={{ height: 8, borderRadius: 4, width: `${(d.count / total) * 100}%`, backgroundColor: PALETTE[i % PALETTE.length] }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Row of single-choice chips. options = [[value, label], ...] */
export function Choice({ options, value, onChange }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
      {options.map(([v, l]) => {
        const on = v === value;
        return (
          <Pressable key={String(v)} onPress={() => onChange(v)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: on ? C.primary : C.line, backgroundColor: on ? C.primary : '#fff' }}>
            <Text style={{ color: on ? '#fff' : C.ink, fontWeight: '600', fontSize: 13 }}>{l}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Parses "YYYY-MM-DD HH:mm" (local time). Returns Date or null. */
export function parseLocal(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})$/.exec((s || '').trim());
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return isNaN(d) ? null : d;
}
/** Parses "YYYY-MM-DD". Returns the same string if valid, else ''. */
export const validDate = (s) => (/^\d{4}-\d{2}-\d{2}$/.test((s || '').trim()) && !isNaN(new Date(s)) ? s.trim() : '');
