import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { get, post } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { WorkPulseEngine } from './engine';

export const WorkPulseCtx = createContext({ snap: null, engine: null, pulse: () => {}, callStarted: () => {}, callEnded: () => {}, attendance: async () => {} });
export const useWorkPulse = () => useContext(WorkPulseCtx);

const deviceInfo = () => {
  const c = Platform.constants || {};
  return { name: [c.Brand, c.Model].filter(Boolean).join(' ') || 'Mobile phone', model: c.Model || undefined, os: Platform.OS === 'android' ? `Android ${c.Release || Platform.Version}` : `${Platform.OS} ${Platform.Version}` };
};

/** Starts WorkPulse for signed-in employees and operations coordinators; stops it on sign-out. Wraps the app and reports touches as activity. */
export function WorkPulseProvider({ children, currentScreen }) {
  const { user } = useAuth();
  const [snap, setSnap] = useState(null), ref = useRef(null), screen = useRef('App');
  screen.current = currentScreen ? currentScreen() : 'App';
  const monitored = !!user && (user.role === 'EMPLOYEE' || user.role === 'COORDINATOR');
  useEffect(() => {
    if (!monitored) return undefined;
    const e = new WorkPulseEngine({ get, post, storage: AsyncStorage, appState: AppState, device: deviceInfo(), userId: user._id || user.id });
    ref.current = e; const off = e.subscribe(setSnap); e.start().catch(() => {});
    return () => { off(); e.stop().catch(() => {}); ref.current = null; setSnap(null); };
  }, [monitored, user && (user._id || user.id)]); // eslint-disable-line react-hooks/exhaustive-deps
  const api = useMemo(() => ({
    snap, engine: ref.current,
    pulse: (s) => ref.current && ref.current.pulse(s || screen.current), callStarted: () => ref.current && ref.current.callStarted(), callEnded: () => ref.current && ref.current.callEnded(),
    attendance: (t) => (ref.current ? ref.current.attendance(t) : Promise.reject(new Error('WorkPulse is not active'))), refresh: () => ref.current && ref.current.refresh(),
  }), [snap]);
  // any touch is an interaction; we never consume it (return false)
  return <WorkPulseCtx.Provider value={api}><View style={{ flex: 1 }} onStartShouldSetResponderCapture={() => { api.pulse(); return false; }}>{children}</View></WorkPulseCtx.Provider>;
}
