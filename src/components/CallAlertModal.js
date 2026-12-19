import React from 'react';
import { Modal, View } from 'react-native';
import { AlertTriangle, PhoneIncoming } from 'lucide-react-native';
import { Btn, T } from './ui';
import { useCallAlerts } from '../contexts/CallAlertsContext';
import { REASON_LABEL, plural } from '../utils/callAlerts';
import { C } from '../utils/theme';

/** Pending follow-ups must be attended first; once cleared the popup switches to fresh calls. Counts update live. */
export default function CallAlertModal({ onGo }) {
  const { alerts: a, open, close } = useCallAlerts();
  if (!open || !a || a.mode === 'NONE') return null;
  const pending = a.mode === 'PENDING';
  const tone = pending ? C.amber : C.green;
  const Icon = pending ? AlertTriangle : PhoneIncoming;
  const go = () => {
    close();
    onGo?.();
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={pending ? undefined : close}>
      <View style={{ flex: 1, backgroundColor: '#1e0b3a99', justifyContent: 'center', padding: 24 }}>
        <View accessibilityRole="alert" style={{ backgroundColor: '#fff', borderRadius: 24, padding: 24, alignItems: 'center', gap: 10 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: tone + '22', alignItems: 'center', justifyContent: 'center' }}>
            <Icon color={tone} size={30} />
          </View>
          <T style={{ fontSize: 20, fontWeight: '800', textAlign: 'center' }}>{pending ? 'Pending calls' : 'Fresh calls ready'}</T>
          <T style={{ fontSize: 48, fontWeight: '900', color: tone }}>{pending ? a.pending : a.fresh}</T>
          <T style={{ color: C.mute, textAlign: 'center' }}>
            {pending
              ? `${plural(a.pending, 'pending call')} waiting. Please attend ${a.pending === 1 ? 'it' : 'all of them'} first.`
              : `You have cleared all pending calls. ${plural(a.fresh, 'fresh call')} ${a.fresh === 1 ? 'is' : 'are'} ready.`}
          </T>
          {pending && !!a.pendingBy && (
            <T style={{ color: C.mute, fontSize: 12, textAlign: 'center' }}>
              {[a.pendingBy.followUp && `${a.pendingBy.followUp} follow-up due`, a.pendingBy.retry && `${a.pendingBy.retry} retry`, a.pendingBy.carriedOver && `${a.pendingBy.carriedOver} carried over from earlier imports`].filter(Boolean).join(' · ')}
            </T>
          )}
          {!!a.next && (
            <T style={{ textAlign: 'center' }}>
              <T style={{ color: C.mute }}>Next: </T>
              <T style={{ fontWeight: '800' }}>{a.next.name}</T>
              <T style={{ color: C.mute }}> · {a.next.phone}{a.next.reason ? ` · ${REASON_LABEL[a.next.reason]}` : ''}</T>
            </T>
          )}
          {pending && a.fresh > 0 && <T style={{ color: C.mute, fontSize: 12, textAlign: 'center' }}>{plural(a.fresh, 'fresh call')} will unlock after your pending calls.</T>}
          <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 6 }}>
            <Btn label={pending ? 'Attend pending calls' : 'Start fresh calls'} color={pending ? C.primary : C.green} onPress={go} />
            {!pending && <Btn label="Later" ghost onPress={close} />}
          </View>
        </View>
      </View>
    </Modal>
  );
}
