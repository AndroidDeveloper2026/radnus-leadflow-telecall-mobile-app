import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Briefcase, Coffee, Laptop, Phone, Play, Smartphone, Square, Timer, Hourglass, Clock } from 'lucide-react-native';
import { Card } from '../components/ui';
import { C } from '../utils/theme';
import { useWorkPulse } from './WorkPulseContext';
import { allowedActions } from './engine';

const WORK = ['DESKTOP_ACTIVE', 'MOBILE_APP', 'MOBILE_CALL'];
const hms = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const ago = (d) => { if (!d) return '—'; const x = Math.max(0, Math.round((Date.now() - new Date(d)) / 1000)); return x < 60 ? 'just now' : x < 3600 ? `${Math.floor(x / 60)} min ago` : `${Math.floor(x / 3600)} h ago`; };
const STATUS = { NotStarted: ['Ready to start', '#6b6585', '#ececf2'], Working: ['Working', '#16a34a', '#dcfce7'], OnBreak: ['On break', '#d97706', '#fef3c7'], Idle: ['Idle', '#d97706', '#fef3c7'], Offline: ['Offline', '#dc2626', '#fee2e2'], DayEnded: ['Day ended', '#6b6585', '#ececf2'] };
const DEV = { ONLINE: ['Online', '#16a34a'], BACKGROUND: ['Online (background)', '#d97706'], OFFLINE: ['Offline', '#dc2626'], NONE: ['Not connected', '#6b6585'] };
const BTN = [['START_DAY', 'Start Day', Play, '#16a34a'], ['TAKE_BREAK', 'Take Break', Coffee, '#d97706'], ['END_BREAK', 'End Break', Play, '#2563eb'], ['END_DAY', 'End Day', Square, '#dc2626']];

/** Live totals: the backend's unified numbers plus the time elapsed since they were fetched, added to whatever the employee is doing now. */
export function liveTotals(today, fetchedAt, now) {
  if (!today) return { att: 0, work: 0, brk: 0, idle: 0, call: 0 };
  const u = today.unified, dt = fetchedAt ? Math.min(Math.max(0, now - fetchedAt), 60000) : 0, last = today.segments && today.segments.length ? today.segments[today.segments.length - 1].kind : null;
  const open = !!today.startAt && !today.endAt, k = open ? last : null;
  return { att: u.attendanceMs + (open ? dt : 0), work: u.workMs + (WORK.includes(k) ? dt : 0), brk: u.breakMs + (k === 'BREAK' ? dt : 0), idle: u.idleMs + (k === 'IDLE' ? dt : 0), call: u.callMs + (k === 'MOBILE_CALL' ? dt : 0) };
}

const Tile = ({ icon: Icon, label, value, sub, tint }) => (
  <View style={{ flexBasis: '31%', flexGrow: 1, backgroundColor: tint + '14', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: tint + '33' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon size={14} color={tint} /><Text style={{ color: C.mute, fontSize: 11, fontWeight: '700' }} numberOfLines={1}>{label}</Text></View>
    <Text style={{ color: C.ink, fontSize: 17, fontWeight: '800', marginTop: 4, fontVariant: ['tabular-nums'] }}>{value}</Text>
    {!!sub && <Text style={{ color: C.mute, fontSize: 10, marginTop: 1 }} numberOfLines={1}>{sub}</Text>}
  </View>
);

export default function WorkPulseCard() {
  const wp = useWorkPulse(), snap = wp.snap, [, tick] = useState(0), [busy, setBusy] = useState('');
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  if (!snap) return null;
  const today = snap.today, st = snap.status, S = STATUS[st] || STATUS.NotStarted, allowed = allowedActions(st);
  const L = liveTotals(today, snap.lastSync, Date.now()), emp = today && today.employee, u = today && today.unified;
  const press = async (type) => { setBusy(type); try { await wp.attendance(type); } catch (e) { Alert.alert('WorkPulse', e.message || 'Could not update attendance'); } finally { setBusy(''); } };
  const mob = u ? u.mobile : null, desk = u ? u.desktop : null, mS = DEV[snap.online ? (mob && mob.status !== 'NONE' ? mob.status : 'ONLINE') : 'OFFLINE'], dS = DEV[(desk && desk.status) || 'NONE'];
  return (
    <Card style={{ marginHorizontal: 16, marginTop: 12, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={{ color: C.ink, fontSize: 16, fontWeight: '800' }}>RADNUS WorkPulse</Text>
          {!!emp && <Text style={{ color: C.mute, fontSize: 11.5, marginTop: 2 }} numberOfLines={2}>{[emp.code, emp.department, emp.category === 'TELECALLING' ? 'Telecalling' : emp.category === 'OC' ? 'OC' : 'Backend', emp.coordinator ? `Coordinator: ${emp.coordinator.name}` : ''].filter(Boolean).join(' · ')}</Text>}
        </View>
        <View style={{ backgroundColor: S[2], borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5 }}><Text style={{ color: S[1], fontSize: 12.5, fontWeight: '800' }}>{S[0]}</Text></View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {BTN.map(([type, label, Icon, color]) => { const on = allowed.includes(type); return (
          <Pressable key={type} accessibilityRole="button" accessibilityLabel={label} disabled={!on || !!busy} onPress={() => press(type)} style={{ flexBasis: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11, borderRadius: 12, backgroundColor: on ? color : '#e5e1ee', opacity: busy && busy !== type ? 0.6 : 1 }}>
            <Icon size={15} color={on ? '#fff' : '#9b97ab'} /><Text style={{ color: on ? '#fff' : '#9b97ab', fontWeight: '800', fontSize: 13 }}>{busy === type ? '…' : label}</Text>
          </Pressable>); })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Tile icon={Clock} label="Attendance" value={hms(L.att)} tint="#e11d2e" />
        <Tile icon={Briefcase} label="Work time" value={hms(L.work)} sub="desktop + mobile" tint="#16a34a" />
        <Tile icon={Coffee} label="Break" value={hms(L.brk)} tint="#d97706" />
        <Tile icon={Hourglass} label="Idle" value={hms(L.idle)} tint="#7c3aed" />
        <Tile icon={Phone} label="Customer calls" value={hms(L.call)} sub={L.work ? `${Math.round((L.call / Math.max(L.work, 1)) * 100)}% of work` : 'part of work'} tint="#c026d3" />
        <Tile icon={Timer} label="Mobile active" value={hms(mob ? mob.activeMs : 0)} tint="#2563eb" />
      </View>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Smartphone size={15} color={mS[1]} /><Text style={{ color: C.ink, fontSize: 12.5, fontWeight: '700' }}>This phone</Text><Text style={{ color: mS[1], fontSize: 12, fontWeight: '700' }}>{mS[0]}</Text><Text style={{ color: C.mute, fontSize: 11, marginLeft: 'auto' }}>synced {ago(snap.lastSync)}</Text></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Laptop size={15} color={dS[1]} /><Text style={{ color: C.ink, fontSize: 12.5, fontWeight: '700' }}>Desktop</Text><Text style={{ color: dS[1], fontSize: 12, fontWeight: '700' }}>{dS[0]}</Text>{!!(desk && desk.lastHeartbeat) && <Text style={{ color: C.mute, fontSize: 11, marginLeft: 'auto' }}>heartbeat {ago(desk.lastHeartbeat)}</Text>}</View>
      </View>
      {(snap.pendingEvents > 0 || snap.pendingAttendance > 0) && <Text style={{ color: C.primary, fontSize: 11.5, fontWeight: '700' }}>{snap.pendingEvents + snap.pendingAttendance} item{snap.pendingEvents + snap.pendingAttendance === 1 ? '' : 's'} waiting to sync — they will upload automatically when you are online.</Text>}
      <Text style={{ color: C.mute, fontSize: 10.5 }}>WorkPulse records attendance, app activity times and call durations. It never records call audio, numbers, messages or your screen.</Text>
    </Card>
  );
}
