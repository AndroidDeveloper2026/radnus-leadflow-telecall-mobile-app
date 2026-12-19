
export const fmtDuration = (s = 0) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
export const fmtTalk = (s = 0) => `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`;
export const fmtDate = (d) =>
  d ? new Date(d).toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
export const title = (k) =>
  k
    ? k
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : '—';
export const errMsg = (e) => {
  if (!e?.response) return `Server is not responding (${e?.config?.baseURL || ''}). It may be waking up — wait a few seconds and try again.`;
  const m = e.response.data?.message;
  return Array.isArray(m) ? m.join(', ') : m || 'Something went wrong';
};
export const isNetworkError = (e) => !e?.response;
export const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });