import { useCallback, useEffect, useRef, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { errMsg } from '../utils/format';
import { useAuth } from '../contexts/AuthContext';
export function useDebounce(v, ms = 350) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}
export function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => NetInfo.addEventListener((s) => setOn(!!s.isConnected && s.isInternetReachable !== false)), []);
  return on;
}
export function useFetch(fn, deps) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const seq = useRef(0);
  const run = useCallback(async (silent = false) => {
    const id = ++seq.current;
    if (!silent) setLoading(true);
    setError('');
    try {
      const r = await fn();
      if (id === seq.current) setData(r);
    } catch (e) {
      if (id === seq.current) setError(errMsg(e));
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, deps); // eslint-disable-line
  useEffect(() => {
    run();
  }, [run]);
  return { data, loading, error, reload: run };
}
export function useSocketEvent(event, fn) {
  const { socket } = useAuth();
  const h = useRef(fn);
  h.current = fn;
  useEffect(() => {
    if (!socket) return;
    const f = (d) => h.current(d);
    socket.on(event, f);
    return () => {
      socket.off(event, f);
    };
  }, [socket, event]);
}
