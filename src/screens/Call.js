import React, { useEffect, useRef, useState } from 'react';
import { Alert, AppState, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { get, patch } from '../services/api';
import { Btn, Card, H, Screen, T } from '../components/ui';
import { canReadCallLog, dial, readCall, requestCallLogPermission } from '../utils/callTracker';
import { useWorkPulse } from '../workpulse/WorkPulseContext';
import { fmtDuration } from '../utils/format';
import { C } from '../utils/theme';
export default function Call() {
  const { contact } = useRoute().params;
  const nav = useNavigation();
  const wp = useWorkPulse();
  const [phase, setPhase] = useState('idle');
  const [secs, setSecs] = useState(0);
  const [tracking, setTracking] = useState(null);
  const [block, setBlock] = useState(''); // set when pending follow-ups must be attended before this contact
  const started = useRef(0);
  const wentBackground = useRef(false);
  const phaseRef = useRef('idle');
  phaseRef.current = phase;
  useEffect(() => {
    canReadCallLog().then(setTracking);
  }, []);
  // pending follow-ups come first: ask the server whether this contact may be called now (offline: allow, the call is still logged)
  const checkAllowed = async () => {
    try {
      const g = await get(`/contacts/${contact._id}/can-call`);
      setBlock(g.allowed ? '' : g.reason || 'Attend your pending calls first');
      return !!g.allowed;
    } catch {
      return true;
    }
  };
  useEffect(() => {
    checkAllowed();
  }, []); // eslint-disable-line
  useEffect(() => {
    if (phase !== 'dialing') return;
    const t = setInterval(() => setSecs(Math.round((Date.now() - started.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [phase]);
  const finish = async () => {
    wp.callEnded();
    setPhase('reading');
    const end = Date.now();
    const log = await readCall(contact.phone, started.current);
    const base = { contact, durationSource: 'MANUAL' };
    if (log)
      nav.replace('Disposition', {
        ...base,
        durationSource: 'DEVICE',
        startTime: new Date(log.startTime).toISOString(),
        endTime: new Date(log.startTime + log.duration * 1000).toISOString(),
        duration: log.duration,
        suggested: log.duration > 0 ? undefined : 'NO_ANSWER',
      });
    else
      nav.replace('Disposition', {
        ...base,
        startTime: new Date(started.current).toISOString(),
        endTime: new Date(end).toISOString(),
        duration: Math.round((end - started.current) / 1000),
      });
  };
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (phaseRef.current !== 'dialing') return;
      if (st !== 'active') wentBackground.current = true;
      else if (wentBackground.current) finish(); // user came back from the dialer
    });
    return () => sub.remove();
  }, []); // eslint-disable-line
  const start = async () => {
    if (!(await checkAllowed())) return Alert.alert('Pending calls first', 'Attend your pending calls before this contact.');
    if (tracking === false) {
      const ok = await requestCallLogPermission();
      setTracking(ok);
    }
    started.current = Date.now();
    wentBackground.current = false;
    setSecs(0);
    try {
      if (!(await dial(contact.phone))) return Alert.alert('Cannot place call', 'The phone app could not be opened on this device. Make sure the device has a SIM and a phone/dialer app enabled. If the call was made another way, use "Log without calling".');
    } catch {
      return Alert.alert('Cannot place call', 'The dialer could not be opened.');
    }
    setPhase('dialing');
    wp.callStarted(); // WorkPulse: call marker (no number, no audio)
    patch('/auth/presence', { presence: 'ON_CALL' }).catch(() => {});
  };
  return (
    <Screen style={{ padding: 16, justifyContent: 'center', gap: 16 }}>
      <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 28 }}>
        <View
          style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.purpleBg, alignItems: 'center', justifyContent: 'center' }}
        >
          <H style={{ fontSize: 32, color: C.primary }}>{contact.name.charAt(0).toUpperCase()}</H>
        </View>
        <H style={{ fontSize: 22 }}>{contact.name}</H>
        {!!contact.company && <T style={{ color: C.mute }}>{contact.company}</T>}
        {contact.loanAmount != null && <T style={{ color: C.mute }}>Loan: ₹{Number(contact.loanAmount).toLocaleString('en-IN')}</T>}
        <T style={{ fontSize: 22, fontWeight: '800', marginTop: 4 }} selectable>
          {contact.phone}
        </T>
        {!!contact.lastNote && (
          <T style={{ color: C.mute, fontStyle: 'italic', marginTop: 8, textAlign: 'center' }}>Last note: “{contact.lastNote}”</T>
        )}
        {phase !== 'idle' && <T style={{ fontSize: 28, fontWeight: '800', marginTop: 12, color: C.green }}>{fmtDuration(secs)}</T>}
      </Card>
      {phase === 'idle' && !!block && (
        <Card style={{ backgroundColor: '#fff0cf', gap: 4 }}>
          <T style={{ fontWeight: '800', color: C.amber }}>Pending calls first</T>
          <T style={{ color: C.amber }}>{block}. This contact unlocks once your pending calls are done.</T>
        </Card>
      )}
      {phase === 'idle' && (
        <>
          <Btn label="Call" color={C.green} disabled={!!block} style={{ minHeight: 64 }} onPress={start} />
          <T style={{ textAlign: 'center', color: C.mute, fontSize: 12 }}>
            {tracking
              ? 'Call duration will be read from your call log.'
              : 'Call log access is off: duration is measured by the app timer, including ring time. Enable it in Settings.'}
          </T>
        </>
      )}
      {phase === 'dialing' && (
        <>
          <T style={{ textAlign: 'center', color: C.mute }}>Return to this app when the call ends.</T>
          <Btn label="Call ended — log it" color={C.red} style={{ minHeight: 60 }} onPress={finish} />
        </>
      )}
      {phase === 'reading' && <T style={{ textAlign: 'center', color: C.mute }}>Reading call details…</T>}
      {phase === 'idle' && (
        <Btn
          label="Log without calling"
          ghost
          onPress={() =>
            nav.replace('Disposition', {
              contact,
              startTime: new Date().toISOString(),
              endTime: new Date().toISOString(),
              duration: 0,
              durationSource: 'MANUAL',
            })
          }
        />
      )}
    </Screen>
  );
}

//---------- 10-12-2026 ---------------
// import React, { useEffect, useRef, useState } from 'react';
// import { Alert, AppState, View } from 'react-native';
// import { useNavigation, useRoute } from '@react-navigation/native';
// import { get, patch } from '../services/api';
// import { Btn, Card, H, Screen, T } from '../components/ui';
// import { canReadCallLog, dial, readCall, requestCallLogPermission } from '../utils/callTracker';
// import { fmtDuration } from '../utils/format';
// import { C } from '../utils/theme';
// export default function Call() {
//   const { contact } = useRoute().params;
//   const nav = useNavigation();
//   const [phase, setPhase] = useState('idle');
//   const [secs, setSecs] = useState(0);
//   const [tracking, setTracking] = useState(null);
//   const [block, setBlock] = useState(''); // set when pending follow-ups must be attended before this contact
//   const started = useRef(0);
//   const wentBackground = useRef(false);
//   const phaseRef = useRef('idle');
//   phaseRef.current = phase;
//   useEffect(() => {
//     canReadCallLog().then(setTracking);
//   }, []);
//   // pending follow-ups come first: ask the server whether this contact may be called now (offline: allow, the call is still logged)
//   const checkAllowed = async () => {
//     try {
//       const g = await get(`/contacts/${contact._id}/can-call`);
//       setBlock(g.allowed ? '' : g.reason || 'Attend your pending calls first');
//       return !!g.allowed;
//     } catch {
//       return true;
//     }
//   };
//   useEffect(() => {
//     checkAllowed();
//   }, []); // eslint-disable-line
//   useEffect(() => {
//     if (phase !== 'dialing') return;
//     const t = setInterval(() => setSecs(Math.round((Date.now() - started.current) / 1000)), 1000);
//     return () => clearInterval(t);
//   }, [phase]);
//   const finish = async () => {
//     setPhase('reading');
//     const end = Date.now();
//     const log = await readCall(contact.phone, started.current);
//     const base = { contact, durationSource: 'MANUAL' };
//     if (log)
//       nav.replace('Disposition', {
//         ...base,
//         durationSource: 'DEVICE',
//         startTime: new Date(log.startTime).toISOString(),
//         endTime: new Date(log.startTime + log.duration * 1000).toISOString(),
//         duration: log.duration,
//         suggested: log.duration > 0 ? undefined : 'NO_ANSWER',
//       });
//     else
//       nav.replace('Disposition', {
//         ...base,
//         startTime: new Date(started.current).toISOString(),
//         endTime: new Date(end).toISOString(),
//         duration: Math.round((end - started.current) / 1000),
//       });
//   };
//   useEffect(() => {
//     const sub = AppState.addEventListener('change', (st) => {
//       if (phaseRef.current !== 'dialing') return;
//       if (st !== 'active') wentBackground.current = true;
//       else if (wentBackground.current) finish(); // user came back from the dialer
//     });
//     return () => sub.remove();
//   }, []); // eslint-disable-line
//   const start = async () => {
//     if (!(await checkAllowed())) return Alert.alert('Pending calls first', 'Attend your pending calls before this contact.');
//     if (tracking === false) {
//       const ok = await requestCallLogPermission();
//       setTracking(ok);
//     }
//     started.current = Date.now();
//     wentBackground.current = false;
//     setSecs(0);
//     try {
//       if (!(await dial(contact.phone))) return Alert.alert('Cannot place call', 'This device has no phone app that can dial.');
//     } catch {
//       return Alert.alert('Cannot place call', 'The dialer could not be opened.');
//     }
//     setPhase('dialing');
//     patch('/auth/presence', { presence: 'ON_CALL' }).catch(() => {});
//   };
//   return (
//     <Screen style={{ padding: 16, justifyContent: 'center', gap: 16 }}>
//       <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 28 }}>
//         <View
//           style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.purpleBg, alignItems: 'center', justifyContent: 'center' }}
//         >
//           <H style={{ fontSize: 32, color: C.primary }}>{contact.name.charAt(0).toUpperCase()}</H>
//         </View>
//         <H style={{ fontSize: 22 }}>{contact.name}</H>
//         {!!contact.company && <T style={{ color: C.mute }}>{contact.company}</T>}
//         {contact.loanAmount != null && <T style={{ color: C.mute }}>Loan: ₹{Number(contact.loanAmount).toLocaleString('en-IN')}</T>}
//         <T style={{ fontSize: 22, fontWeight: '800', marginTop: 4 }} selectable>
//           {contact.phone}
//         </T>
//         {!!contact.lastNote && (
//           <T style={{ color: C.mute, fontStyle: 'italic', marginTop: 8, textAlign: 'center' }}>Last note: “{contact.lastNote}”</T>
//         )}
//         {phase !== 'idle' && <T style={{ fontSize: 28, fontWeight: '800', marginTop: 12, color: C.green }}>{fmtDuration(secs)}</T>}
//       </Card>
//       {phase === 'idle' && !!block && (
//         <Card style={{ backgroundColor: '#fff0cf', gap: 4 }}>
//           <T style={{ fontWeight: '800', color: C.amber }}>Pending calls first</T>
//           <T style={{ color: C.amber }}>{block}. This contact unlocks once your pending calls are done.</T>
//         </Card>
//       )}
//       {phase === 'idle' && (
//         <>
//           <Btn label="Call" color={C.green} disabled={!!block} style={{ minHeight: 64 }} onPress={start} />
//           <T style={{ textAlign: 'center', color: C.mute, fontSize: 12 }}>
//             {tracking
//               ? 'Call duration will be read from your call log.'
//               : 'Call log access is off: duration is measured by the app timer, including ring time. Enable it in Settings.'}
//           </T>
//         </>
//       )}
//       {phase === 'dialing' && (
//         <>
//           <T style={{ textAlign: 'center', color: C.mute }}>Return to this app when the call ends.</T>
//           <Btn label="Call ended — log it" color={C.red} style={{ minHeight: 60 }} onPress={finish} />
//         </>
//       )}
//       {phase === 'reading' && <T style={{ textAlign: 'center', color: C.mute }}>Reading call details…</T>}
//       {phase === 'idle' && (
//         <Btn
//           label="Log without calling"
//           ghost
//           onPress={() =>
//             nav.replace('Disposition', {
//               contact,
//               startTime: new Date().toISOString(),
//               endTime: new Date().toISOString(),
//               duration: 0,
//               durationSource: 'MANUAL',
//             })
//           }
//         />
//       )}
//     </Screen>
//   );
// }
