import React, { useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { C, STATUS_TONE, TONE } from '../utils/theme';
import { BRAND } from '../utils/brand';
import { title } from '../utils/format';

export const Screen = ({ children, style }) => <View style={[{ flex: 1, backgroundColor: C.bg }, style]}>{children}</View>;
export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;
export const H = ({ children, style }) => <Text style={[{ fontSize: 18, fontWeight: '800', color: C.ink }, style]}>{children}</Text>;
export const T = ({ children, style, ...p }) => (
  <Text style={[{ fontSize: 14, color: C.ink }, style]} {...p}>
    {children}
  </Text>
);

/** Gradient fill drawn with react-native-svg (no extra native dependency). Place inside a View with overflow:'hidden'. */
let gid = 0;
export function GradFill({ colors = C.gradient, vertical }) {
  const id = useRef(`rwg${++gid}`).current;
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 1 1" preserveAspectRatio="none" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2={vertical ? '0' : '1'} y2={vertical ? '1' : '0'}>
          {colors.map((c, i) => (
            <Stop key={i} offset={i / (colors.length - 1)} stopColor={c} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="1" height="1" fill={`url(#${id})`} />
    </Svg>
  );
}
export const Grad = ({ colors, vertical, radius = 0, style, children }) => (
  <View style={[{ overflow: 'hidden', borderRadius: radius }, style]}>
    <GradFill colors={colors} vertical={vertical} />
    {children}
  </View>
);

/** Primary button = purple→pink gradient. Pass `color` for a solid one (green / red / amber), or `ghost` for outlined. */
export function Btn({ label, onPress, color, disabled, loading, style, ghost }) {
  const grad = !ghost && !color;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        ghost ? { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line } : color ? { backgroundColor: color } : null,
        (disabled || loading) && { opacity: 0.55 },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {grad && <GradFill />}
      {loading ? (
        <ActivityIndicator color={ghost ? C.primary : '#fff'} />
      ) : (
        <Text style={{ color: ghost ? C.ink : '#fff', fontWeight: '700', fontSize: 16 }}>{label}</Text>
      )}
    </Pressable>
  );
}
export const Loading = () => (
  <View style={s.center}>
    <ActivityIndicator size="large" color={C.primary} />
  </View>
);
export const ErrorView = ({ msg, retry }) => (
  <View style={s.center}>
    <T style={{ color: C.mute, textAlign: 'center', marginBottom: 12 }}>{msg}</T>
    {retry && <Btn label="Try again" ghost onPress={retry} />}
  </View>
);
export const Empty = ({ text, hint }) => (
  <View style={s.center}>
    <T style={{ fontWeight: '700' }}>{text}</T>
    {hint && <T style={{ color: C.mute, marginTop: 4, textAlign: 'center' }}>{hint}</T>}
  </View>
);
export const Chip = ({ label, active, onPress }) => (
  <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: C.primary, borderColor: C.primary }]}>
    <Text style={{ color: active ? '#fff' : C.ink, fontWeight: '600', fontSize: 13 }}>{label}</Text>
  </Pressable>
);
export const Pill = ({ label, color, bg }) => (
  <View style={{ backgroundColor: bg, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 99, alignSelf: 'flex-start' }}>
    <Text style={{ color, fontSize: 13, fontWeight: '700' }}>{label}</Text>
  </View>
);
export const StatusPill = ({ status }) => {
  const x = STATUS_TONE[status] || { color: C.mute, bg: '#ececf2' };
  return <Pill label={title(status)} color={x.color} bg={x.bg} />;
};
export const Banner = ({ text, color = C.amber }) => (
  <View style={{ backgroundColor: color, padding: 8 }}>
    <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '600', fontSize: 13 }}>{text}</Text>
  </View>
);

/** Stat card: tinted icon circle, big value, label, optional trend chip. Use inside <StatGrid>. */
export const Stat = ({ label, value, tone = 'purple', icon: Icon, trend }) => {
  const t = TONE[tone] || TONE.purple;
  return (
    <View style={s.stat}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {!!Icon && (
          <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
            <Icon color={t.fg} size={18} strokeWidth={2} />
          </View>
        )}
        <T style={{ flex: 1, color: C.mute, fontSize: 13, fontWeight: '600' }} numberOfLines={2}>
          {label}
        </T>
      </View>
      <Text style={{ fontSize: 24, fontWeight: '800', color: C.ink, marginTop: 12 }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {trend !== undefined && (
        <View style={{ alignSelf: 'flex-start', marginTop: 8, backgroundColor: trend >= 0 ? C.greenBg : C.redBg, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
          <Text style={{ color: trend >= 0 ? C.green : C.red, fontSize: 12, fontWeight: '700' }}>
            {trend >= 0 ? '↗ +' : '↘ '}
            {trend}%
          </Text>
        </View>
      )}
    </View>
  );
};

/** Lays stat cards out two per row with explicit rows (flex-wrap was collapsing to one per row on Android). */
export const StatGrid = ({ children }) => {
  const kids = React.Children.toArray(children);
  const rows = [];
  for (let i = 0; i < kids.length; i += 2) rows.push(kids.slice(i, i + 2));
  return (
    <View style={{ gap: 12, paddingHorizontal: 16 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          {r}
          {r.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
};

/** Purple gradient that fades into the page; place first inside the dashboard ScrollView. */
export const HeroBg = () => (
  <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 440, overflow: 'hidden' }}>
    <GradFill vertical colors={[C.headerTop, '#8a24ad', '#b83bb8', C.bg]} />
  </View>
);

/** "Good Afternoon," / big first name / subtitle — never wraps awkwardly. */
export const Greeting = ({ name = '', sub }) => {
  const h = new Date().getHours();
  const g = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 18 }}>
      <Text style={{ color: '#ffffffe6', fontSize: 16, fontWeight: '500' }}>{g},</Text>
      <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {name.split(' ')[0]} 👋
      </Text>
      {!!sub && <Text style={{ color: '#ffffffcc', fontSize: 15, marginTop: 4 }}>{sub}</Text>}
    </View>
  );
};

/** Row for "Today's Activity" style lists: icon, label, count, chevron. */
export const ActivityRow = ({ icon: Icon, label, count, onPress, last }) => (
  <Pressable onPress={onPress} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.lineSoft }}>
    <Icon size={22} color={C.primary} strokeWidth={1.8} />
    <T style={{ flex: 1, fontSize: 16, fontWeight: '500' }}>{label}</T>
    <T style={{ fontSize: 16, fontWeight: '700' }}>{count ?? 0}</T>
    <ChevronRight size={18} color={C.mute} />
  </Pressable>
);

/** Segmented tabs: rounded container, active segment is solid purple. items = [[value, label], ...] */
export const Segmented = ({ items, value, onChange }) => (
  <View style={s.segWrap}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 4, gap: 4 }}>
      {items.map(([v, l]) => {
        const on = v === value;
        return (
          <Pressable key={String(v)} onPress={() => onChange(v)} style={[s.seg, on && { backgroundColor: C.tab }]}>
            <Text style={{ color: on ? '#fff' : C.ink, fontWeight: on ? '700' : '600', fontSize: 14 }}>{l}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  </View>
);

/** Initial-letter avatar, like the web contacts table. */
export const Avatar = ({ name = '', size = 42, bg = C.purpleBg, fg = C.primary }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ color: fg, fontWeight: '800', fontSize: size * 0.4 }}>{name.trim().charAt(0).toUpperCase()}</Text>
  </View>
);

/** Headset-ring mark + wordmark. `light` = white version for purple headers. */
export const Logo = ({ size = 46, light }) => {
  const mark = light ? '#fff' : 'url(#rwlogo)';
  const fs = Math.round(size * 0.42);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Math.round(size * 0.2) }}>
      <Svg width={size} height={size} viewBox="0 0 46 46" fill="none">
        <Defs>
          <LinearGradient id="rwlogo" x1="4" y1="4" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#5b2bb8" />
            <Stop offset="1" stopColor="#e8317a" />
          </LinearGradient>
        </Defs>
        <Path d="M8.5 25a14.5 14.5 0 1 1 29 0" stroke={mark} strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Rect x={3.5} y={23} width={8} height={13} rx={4} fill={mark} />
        <Rect x={34.5} y={23} width={8} height={13} rx={4} fill={mark} />
        <Path d="M38.5 35.5c0 4.2-4.2 6-9 6h-3" stroke={mark} strokeWidth={3} strokeLinecap="round" fill="none" />
        <SvgText x={23} y={32} textAnchor="middle" fontSize={21} fontWeight="800" fill={light ? '#fff' : '#4a1a78'}>
          R
        </SvgText>
      </Svg>
      <View>
        <Text style={{ fontSize: fs, fontWeight: '800', letterSpacing: 0.8, color: light ? '#fff' : C.ink, lineHeight: fs * 1.1 }}>{BRAND.company}</Text>
        <Text style={{ fontSize: fs, fontWeight: '800', color: light ? '#fff' : C.primary, lineHeight: fs * 1.1 }}>
          {BRAND.productA}
          <Text style={{ color: light ? '#fff' : C.accent }}>{BRAND.productB}</Text>
        </Text>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 16,
    shadowColor: '#6e2aa8',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  btn: { minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: '#fff',
    marginRight: 8,
  },
  stat: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 14,
    shadowColor: '#6e2aa8',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  statIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  segWrap: { borderWidth: 1, borderColor: C.line, borderRadius: 16, backgroundColor: '#fff' },
  seg: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
});