import AsyncStorage from '@react-native-async-storage/async-storage';
import { isNetworkError } from '../utils/format';
import { post } from './api';
const Q = 'pending_call_logs';
export const readPending = async () => JSON.parse((await AsyncStorage.getItem(Q)) || '[]');
const write = (l) => AsyncStorage.setItem(Q, JSON.stringify(l));
const body = ({ contactName, ...rest }) => rest;
/** Try to send now; on network failure keep it queued. Returns true when saved on the server. */
export async function submitCallLog(log) {
  try {
    await post('/call-logs', body(log));
    return true;
  } catch (e) {
    if (!isNetworkError(e)) throw e;
    await write([...(await readPending()), log]);
    return false;
  }
}
let flushing = false;
/** Re-send queued logs. Server de-duplicates by clientId, so retries are safe. */
export async function flushPending() {
  if (flushing) return 0;
  flushing = true;
  let sent = 0;
  try {
    const keep = [];
    for (const l of await readPending()) {
      try {
        await post('/call-logs', body(l));
        sent++;
      } catch (e) {
        if (isNetworkError(e) || e.response?.status >= 500) keep.push(l); /* 4xx: entry is invalid, drop it */
      }
    }
    await write(keep);
  } finally {
    flushing = false;
  }
  return sent;
}
export const cacheSet = (k, v) => AsyncStorage.setItem(`cache:${k}`, JSON.stringify(v));
export const cacheGet = async (k) => {
  const s = await AsyncStorage.getItem(`cache:${k}`);
  return s ? JSON.parse(s) : null;
};
