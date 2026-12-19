// RADNUS WorkPulse for the mobile app: device registration, heartbeat, foreground/background + interaction activity,
// call markers, attendance and an offline queue. Pure logic (no React / React Native imports) so it can be tested.
//
// Privacy: only event types, timestamps and the NAME of the app screen are sent. No call audio, no phone numbers,
// no messages, no screen content, no location. Android permissions: none beyond what the app already uses.
export const APP_VERSION = '3.5.0';
const HEARTBEAT_MS = 30000, FLUSH_MS = 20000, PULSE_MS = 30000, MAX_QUEUE = 3000, BATCH = 200;
const NEXT = { START_DAY: 'Working', TAKE_BREAK: 'OnBreak', END_BREAK: 'Working', END_DAY: 'DayEnded' };
const ALLOWED = { NotStarted: ['START_DAY'], Working: ['TAKE_BREAK', 'END_DAY'], Idle: ['TAKE_BREAK', 'END_DAY'], OnBreak: ['END_BREAK'], Offline: [], DayEnded: [] };
export const allowedActions = (status) => ALLOWED[status] || [];
const rid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;

export class WorkPulseEngine {
  /** deps: { get(url), post(url, body), storage:{getItem,setItem,removeItem}, appState:{currentState, addEventListener(type, fn)->{remove}}, device:{name, os, model}, userId, now?, timers? } */
  constructor(d) {
    this.d = d; this.now = d.now || Date.now; this.t = d.timers || { setInterval, clearInterval };
    this.q = []; this.att = []; this.deviceKey = null; this.today = null; this.listeners = new Set(); this.lastPulse = 0; this.running = false; this.registered = false; this.online = true; this.lastSync = null; this.fg = false;
    this.key = (k) => `wp.${k}.${d.userId}`;
  }
  /* ---------- persistence ---------- */
  async load() {
    const s = this.d.storage; let dk = await s.getItem('wp.deviceKey'); if (!dk) { dk = `mob-${rid()}`; await s.setItem('wp.deviceKey', dk); } this.deviceKey = dk;
    try { this.q = JSON.parse((await s.getItem(this.key('q'))) || '[]'); } catch { this.q = []; }
    try { this.att = JSON.parse((await s.getItem(this.key('att'))) || '[]'); } catch { this.att = []; }
  }
  save() { const s = this.d.storage; return Promise.all([s.setItem(this.key('q'), JSON.stringify(this.q)), s.setItem(this.key('att'), JSON.stringify(this.att))]).catch(() => {}); }
  /* ---------- lifecycle ---------- */
  async start() {
    if (this.running) return; await this.load(); this.running = true;
    const as = this.d.appState; this.fg = as.currentState === 'active';
    this.sub = as.addEventListener('change', (st) => this.onAppState(st));
    this.timers = [this.t.setInterval(() => this.heartbeat().catch(() => {}), HEARTBEAT_MS), this.t.setInterval(() => this.flush().catch(() => {}), FLUSH_MS)];
    if (this.fg) this.push('APP_FOREGROUND');
    await this.register(); await this.flush(); await this.refresh(); this.emit();
  }
  async stop() { if (!this.running) return; this.running = false; this.sub && this.sub.remove && this.sub.remove(); (this.timers || []).forEach((x) => this.t.clearInterval(x)); if (this.fg) this.push('APP_BACKGROUND'); await this.flush().catch(() => {}); await this.save(); this.today = null; this.emit(); }
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { const s = this.snapshot(); this.listeners.forEach((f) => f(s)); }
  snapshot() { return { today: this.today, online: this.online, lastSync: this.lastSync, pendingEvents: this.q.length, pendingAttendance: this.att.length, status: this.status(), deviceKey: this.deviceKey }; }
  /** Attendance state: the backend's, plus any taps still waiting to sync. */
  status() { let st = this.today ? this.today.status : 'NotStarted'; for (const a of this.att) st = NEXT[a.type] || st; return st; }
  /* ---------- server calls ---------- */
  async register() {
    const dv = this.d.device;
    try { await this.d.post('/workpulse/devices/register', { deviceKey: this.deviceKey, type: 'MOBILE', name: dv.name, os: dv.os, version: APP_VERSION, model: dv.model }); this.registered = true; this.online = true; } catch (e) { this.net(e); }
  }
  async heartbeat() {
    if (!this.running) return;
    if (!this.registered) await this.register();
    try { await this.d.post('/workpulse/heartbeat', { deviceKey: this.deviceKey, type: 'MOBILE', appState: this.fg ? 'FOREGROUND' : 'BACKGROUND' }); this.online = true; } catch (e) { this.net(e); }
  }
  async refresh() {
    try { this.today = await this.d.get('/workpulse/me/today'); this.online = true; this.lastSync = this.now(); } catch (e) { this.net(e); }
    this.emit();
  }
  net(e) { if (!e || !e.response) { this.online = false; } }
  /* ---------- events ---------- */
  push(type, screen) {
    this.q.push({ id: rid(), type, ts: new Date(this.now()).toISOString(), ...(screen ? { screen: String(screen).slice(0, 40) } : {}) });
    if (this.q.length > MAX_QUEUE) { const i = this.q.findIndex((x) => x.type === 'ACTIVITY'); this.q.splice(i >= 0 ? i : 0, 1); } // never drop foreground/background/call markers before activity pulses
    this.save();
  }
  onAppState(st) {
    const fg = st === 'active'; if (fg === this.fg) return; this.fg = fg;
    this.push(fg ? 'APP_FOREGROUND' : 'APP_BACKGROUND'); this.heartbeat().then(() => this.flush()).catch(() => {});
    if (fg) this.refresh().catch(() => {});
  }
  /** Call on user interaction (touch / screen change). Sent at most every 30 s. */
  pulse(screen) { if (!this.running || !this.fg) return; const n = this.now(); if (n - this.lastPulse < PULSE_MS) return; this.lastPulse = n; this.push('ACTIVITY', screen || 'App'); }
  callStarted() { if (this.running) { this.push('CALL_START'); this.flush().catch(() => {}); } }
  callEnded() { if (this.running) { this.push('CALL_END'); this.flush().catch(() => {}); } }
  /** Sends queued events (oldest first). Safe to retry: the backend ignores event ids it already has. */
  async flush() {
    if (this.flushing) return this.flushing;
    this.flushing = (async () => {
      await this.flushAttendance();
      while (this.q.length) {
        const batch = this.q.slice(0, BATCH);
        try { const r = await this.d.post('/workpulse/mobile/events', { deviceKey: this.deviceKey, events: batch }); const done = new Set([...(r.accepted || []), ...(r.rejected || [])]); this.q = this.q.filter((x) => !done.has(x.id)); this.online = true; this.lastSync = this.now(); await this.save(); if (!done.size) break; }
        catch (e) { this.net(e); if (e && e.response && e.response.status === 400) { this.q = this.q.filter((x) => !batch.includes(x)); await this.save(); continue; } break; } // 400 = malformed batch: drop it, never block the queue
      }
      this.emit();
    })().finally(() => { this.flushing = null; });
    return this.flushing;
  }
  async flushAttendance() {
    while (this.att.length) {
      const a = this.att[0];
      try { await this.d.post('/workpulse/events', { events: [{ ...a, source: 'MOBILE', deviceKey: this.deviceKey }] }); this.att.shift(); await this.save(); this.online = true; await this.refresh(); }
      catch (e) { this.net(e); if (e && e.response) { this.att.shift(); await this.save(); continue; } break; } // a definite server "no" is dropped, a network failure is retried later
    }
  }
  /** Start Day / Take Break / End Break / End Day. Works offline (queued, applied to the screen immediately). */
  async attendance(type) {
    if (!allowedActions(this.status()).includes(type)) throw new Error('This action is not available in the current state');
    const ev = { id: rid(), type, ts: new Date(this.now()).toISOString() };
    try {
      const r = await this.d.post('/workpulse/events', { events: [{ ...ev, source: 'MOBILE', deviceKey: this.deviceKey }] }); this.online = true;
      if (r.rejected && r.rejected.length) { await this.refresh(); throw new Error('The server did not accept this action. Your status has been refreshed.'); }
      this.pulse('Attendance'); await this.refresh();
    } catch (e) {
      if (e && e.response) throw new Error((e.response.data && e.response.data.message) || 'The server did not accept this action');
      if (e && /server did not accept/.test(e.message)) throw e;
      this.net(e); this.att.push(ev); await this.save(); this.emit(); // offline: keep it and apply on reconnect
    }
  }
}
