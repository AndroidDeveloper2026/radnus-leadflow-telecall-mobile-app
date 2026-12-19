// Call priority for telecallers: pending follow-ups first, then fresh calls. Mirrors GET /contacts/call-alerts.
// Should the popup (re)open after the counts changed?
//  - first load -> yes (when something needs attention)
//  - mode changed (pending cleared -> fresh, or a follow-up became due again) -> yes
//  - more pending calls than before -> yes
//  - more fresh calls (new leads) while in fresh mode -> yes
// Completing a call within the same mode only updates the numbers.
export function shouldOpenPopup(prev, next) {
  if (next.mode === 'NONE') return false;
  if (!prev) return true;
  if (prev.mode !== next.mode) return true;
  return next.mode === 'PENDING' ? next.pending > prev.pending : next.fresh > prev.fresh;
}

// Milliseconds until the next re-check: at the next follow-up due time or the day change (fresh -> pending), but at least every minute.
export function nextCheckDelay(a, now = Date.now()) {
  const MAX = 60000;
  const MIN = 2000;
  const at = a?.nextChangeAt || a?.nextFollowUpAt;
  if (!at) return MAX;
  return Math.max(MIN, Math.min(MAX, new Date(at).getTime() - now + 1500));
}

export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const REASON_LABEL = { FOLLOW_UP: 'follow-up due', RETRY: 'retry', CARRIED_OVER: 'carried over' };
