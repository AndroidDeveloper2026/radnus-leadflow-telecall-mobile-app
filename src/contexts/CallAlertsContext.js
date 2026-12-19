import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { get } from '../services/api';
import { useAuth } from './AuthContext';
import { nextCheckDelay, shouldOpenPopup } from '../utils/callAlerts';

const Ctx = createContext({ alerts: null, open: false, close: () => {}, show: () => {}, reload: async () => {} });
export const useCallAlerts = () => useContext(Ctx);

/** Live pending / fresh call counts for a telecaller, and whether the popup should be showing. */
export function CallAlertsProvider({ children }) {
  const { user, socket } = useAuth();
  const enabled = user?.role === 'EMPLOYEE';
  const [alerts, setAlerts] = useState(null);
  const [open, setOpen] = useState(false);
  const prev = useRef(null);
  const timer = useRef(null);
  const alive = useRef(true);
  const load = useCallback(async () => {
    if (!enabled) return;
    clearTimeout(timer.current);
    try {
      const n = await get('/contacts/call-alerts');
      if (!alive.current) return;
      if (shouldOpenPopup(prev.current, n)) setOpen(true);
      if (n.mode === 'NONE') setOpen(false);
      prev.current = n;
      setAlerts(n);
    } catch {
      /* keep the last known state; retry on the next tick */
    }
    timer.current = setTimeout(load, nextCheckDelay(prev.current));
  }, [enabled]);
  useEffect(() => {
    alive.current = true;
    if (!enabled) {
      prev.current = null;
      setAlerts(null);
      setOpen(false);
      return;
    }
    load();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && load());
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
      sub.remove();
    };
  }, [enabled, load]);
  useEffect(() => {
    if (!socket || !enabled) return;
    const f = () => load();
    const events = ['assignment.updated', 'contact.updated', 'call.updated'];
    events.forEach((e) => socket.on(e, f));
    return () => events.forEach((e) => socket.off(e, f));
  }, [socket, enabled, load]);
  return <Ctx.Provider value={{ alerts, open, close: () => setOpen(false), show: () => setOpen(true), reload: load }}>{children}</Ctx.Provider>;
}
