import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';
let access = null;
let refresh = null;
let onLogout = () => {};
export const setLogoutHandler = (f) => {
  onLogout = f;
};
export const loadTokens = async () => {
  [access, refresh] = await Promise.all([AsyncStorage.getItem('at'), AsyncStorage.getItem('rt')]);
  return !!access;
};
export const saveTokens = async (a, r) => {
  access = a;
  refresh = r;
  await AsyncStorage.multiSet([
    ['at', a],
    ['rt', r],
  ]);
};
export const clearTokens = async () => {
  access = refresh = null;
  await AsyncStorage.multiRemove(['at', 'rt']);
};
export const accessToken = () => access;
export const api = axios.create({ baseURL: API_URL, timeout: 60000 });
// Wake a sleeping host (Render free tier takes ~30-60s to cold start).
export const warmUp = () => axios.get(`${API_URL}/health`, { timeout: 90000 }).catch(() => {});
api.interceptors.request.use((c) => {
  if (access) c.headers.Authorization = `Bearer ${access}`;
  return c;
});
let refreshing = null;
api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const cfg = err.config;
    const st = err.response?.status;
    if (cfg && (!err.response || st === 502 || st === 503 || st === 504) && (cfg._net || 0) < 2) {
      cfg._net = (cfg._net || 0) + 1;
      await new Promise((r) => setTimeout(r, 3000 * cfg._net));
      return api(cfg);
    }
    if (err.response?.status === 401 && !cfg._retry && refresh && !String(cfg.url).includes('/auth/')) {
      cfg._retry = true;
      refreshing ||= axios
        .post(`${API_URL}/auth/refresh`, { refreshToken: refresh })
        .then(async (r) => {
          await saveTokens(r.data.accessToken, r.data.refreshToken);
          return r.data.accessToken;
        })
        .finally(() => {
          refreshing = null;
        });
      try {
        const t = await refreshing;
        cfg.headers.Authorization = `Bearer ${t}`;
        return api(cfg);
      } catch {
        await clearTokens();
        onLogout();
      }
    }
    return Promise.reject(err);
  },
);
export const get = (u, params) => api.get(u, { params }).then((r) => r.data);
export const post = (u, b) => api.post(u, b).then((r) => r.data);
export const patch = (u, b) => api.patch(u, b).then((r) => r.data);
export const put = (u, b) => api.put(u, b).then((r) => r.data);
export const getText = (u, params) => api.get(u, { params, responseType: 'text', transformResponse: (d) => d }).then((r) => r.data);
export const upload = (u, form) => api.post(u, form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000, transformRequest: (d) => d }).then((r) => r.data);
