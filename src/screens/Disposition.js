
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { CommonActions, useNavigation, useRoute } from '@react-navigation/native';
import { get, patch } from '../services/api';
import { cacheGet, cacheSet, submitCallLog } from '../services/offline';
import { Btn, Card, Chip, H, Loading, T } from '../components/ui';
import { errMsg, fmtDuration, uuid } from '../utils/format';
import { followUpOptions } from './ContactDetails';
import { inp } from './Login';
import { parseLocal } from '../components/extra';
import { C } from '../utils/theme';
const DEFAULTS = [
  'INTERESTED:Interested:COMPLETED',
  'NOT_INTERESTED:Not Interested:COMPLETED',
  'FOLLOW_UP_REQUIRED:Follow-up Required:FOLLOW_UP',
  'NO_ANSWER:No Answer:RETRY',
  'BUSY:Busy:RETRY',
  'NOT_REACHABLE:Not Reachable:RETRY',
  'WRONG_NUMBER:Wrong Number:COMPLETED',
  'CALL_BACK_LATER:Call Back Later:FOLLOW_UP',
  'COMPLETED:Completed:COMPLETED',
].map((s) => {
  const [key, label, outcome] = s.split(':');
  return { key, label, outcome: outcome, success: false };
});
const STATUS = { NO_ANSWER: 'NO_ANSWER', BUSY: 'BUSY', NOT_REACHABLE: 'NOT_REACHABLE', WRONG_NUMBER: 'WRONG_NUMBER' };
export default function Disposition() {
  const p = useRoute().params;
  const nav = useNavigation();
  const [list, setList] = useState(null);
  const [sel, setSel] = useState(p.suggested || '');
  const [notes, setNotes] = useState('');
  const [fu, setFu] = useState(1);
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState('');
  const opts = followUpOptions();
  // Lift the form above the keyboard: pad by however much the keyboard actually covers this screen.
  const [kb, setKb] = useState(0);
  const box = useRef(null);
  const scroller = useRef(null);
  const typingNotes = useRef(false);
  const toNotes = () => setTimeout(() => typingNotes.current && scroller.current?.scrollToEnd({ animated: true }), 150);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      box.current?.measureInWindow((x, y, w, h) => {
        const covered = y + h - e.endCoordinates.screenY;
        setKb(covered > 0 ? covered + 24 : 0);
        toNotes();
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKb(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  useEffect(() => {
    (async () => {
      try {
        const s = await get('/settings');
        cacheSet('dispositions', s.dispositions);
        setList(s.dispositions);
      } catch {
        setList((await cacheGet('dispositions')) || DEFAULTS);
      }
    })();
  }, []);
  const cur = list?.find((x) => x.key === sel);
  const save = async () => {
    if (!sel) return Alert.alert('Select a call status');
    if (!notes.trim()) return Alert.alert('Add call notes');
    let followAt;
    if (cur?.outcome === 'FOLLOW_UP') {
      if (fu === -1) {
        const d = parseLocal(custom);
        if (!d) return Alert.alert('Invalid date', 'Use the format YYYY-MM-DD HH:mm, e.g. 2026-11-20 15:30');
        followAt = d;
      } else followAt = opts[fu][1];
    }
    setBusy(true);
    try {
      const synced = await submitCallLog({
        clientId: uuid(),
        contactId: p.contact._id,
        contactName: p.contact.name,
        startTime: p.startTime,
        endTime: p.endTime,
        duration: p.duration,
        durationSource: p.durationSource,
        callStatus: STATUS[sel] || 'CONNECTED',
        disposition: sel,
        notes: notes.trim(),
        followUpAt: followAt ? followAt.toISOString() : undefined,
      });
      patch('/auth/presence', { presence: 'AVAILABLE' }).catch(() => {});
      if (!synced) Alert.alert('Saved offline', 'This call will sync automatically when you are back online.');
      let next;
      try {
        next = (await get('/contacts/queue')).items.find((c) => c._id !== p.contact._id);
      } catch {
        /* offline: go home */
      }
      nav.dispatch(
        CommonActions.reset({
          index: next ? 1 : 0,
          routes: next ? [{ name: 'Tabs' }, { name: 'Call', params: { contact: next } }] : [{ name: 'Tabs' }],
        }),
      );
    } catch (e) {
      Alert.alert('Could not save', errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  if (!list) return <Loading />;
  return (
    <View ref={box} collapsable={false} style={{ flex: 1, backgroundColor: C.bg, paddingBottom: kb }}>
    <ScrollView ref={scroller} contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
      <Card style={{ gap: 4 }}>
        <H>{p.contact.name}</H>
        <T style={{ color: C.mute }}>
          {p.contact.phone} · {fmtDuration(p.duration)} · {p.durationSource === 'DEVICE' ? 'from call log' : 'app timer'}
        </T>
      </Card>
      <Card style={{ gap: 8 }}>
        <T style={{ fontWeight: '800' }}>Call status *</T>
        {list.map((d) => (
          <Pressable
            key={d.key}
            onPress={() => setSel(d.key)}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel === d.key }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              padding: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: sel === d.key ? C.primary : C.line,
              backgroundColor: sel === d.key ? C.purpleBg : '#fff',
            }}
          >
            <View
              style={{
                width: 18,
                height: 18,
                borderRadius: 9,
                borderWidth: 2,
                borderColor: sel === d.key ? C.primary : C.mute,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {sel === d.key && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary }} />}
            </View>
            <Text style={{ fontSize: 15, color: C.ink, fontWeight: '600' }}>{d.label}</Text>
          </Pressable>
        ))}
      </Card>
      {cur?.outcome === 'FOLLOW_UP' && (
        <Card style={{ gap: 8 }}>
          <T style={{ fontWeight: '800' }}>Follow-up</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
            {opts.map(([l], i) => (
              <Chip key={l} label={l} active={fu === i} onPress={() => setFu(i)} />
            ))}
            <Chip label="Custom" active={fu === -1} onPress={() => setFu(-1)} />
          </View>
          {fu === -1 && (
            <TextInput style={inp} placeholder="YYYY-MM-DD HH:mm" placeholderTextColor={C.mute} value={custom} onChangeText={setCustom} autoCorrect={false} />
          )}
        </Card>
      )}
      <Card style={{ gap: 8 }}>
        <T style={{ fontWeight: '800' }}>Notes *</T>
        <TextInput
          style={[inp, { minHeight: 100, textAlignVertical: 'top' }]}
          multiline
          maxLength={2000}
          placeholder="Add call summary here…"
          placeholderTextColor={C.mute}
          value={notes}
          onChangeText={setNotes}
          onFocus={() => {
            typingNotes.current = true;
            toNotes();
          }}
          onBlur={() => (typingNotes.current = false)}
        />
      </Card>
      <Btn label="Save & get next contact" loading={busy} onPress={save} />
    </ScrollView>
    </View>
  );
}

//------------- 17.12.2026 ----------------

// import React, { useEffect, useState } from 'react';
// import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
// import { CommonActions, useNavigation, useRoute } from '@react-navigation/native';
// import { get, patch } from '../services/api';
// import { cacheGet, cacheSet, submitCallLog } from '../services/offline';
// import { Btn, Card, Chip, H, Loading, T } from '../components/ui';
// import { errMsg, fmtDuration, uuid } from '../utils/format';
// import { followUpOptions } from './ContactDetails';
// import { inp } from './Login';
// import { parseLocal } from '../components/extra';
// import { C } from '../utils/theme';
// const DEFAULTS = [
//   'INTERESTED:Interested:COMPLETED',
//   'NOT_INTERESTED:Not Interested:COMPLETED',
//   'FOLLOW_UP_REQUIRED:Follow-up Required:FOLLOW_UP',
//   'NO_ANSWER:No Answer:RETRY',
//   'BUSY:Busy:RETRY',
//   'NOT_REACHABLE:Not Reachable:RETRY',
//   'WRONG_NUMBER:Wrong Number:COMPLETED',
//   'CALL_BACK_LATER:Call Back Later:FOLLOW_UP',
//   'COMPLETED:Completed:COMPLETED',
// ].map((s) => {
//   const [key, label, outcome] = s.split(':');
//   return { key, label, outcome: outcome, success: false };
// });
// const STATUS = { NO_ANSWER: 'NO_ANSWER', BUSY: 'BUSY', NOT_REACHABLE: 'NOT_REACHABLE', WRONG_NUMBER: 'WRONG_NUMBER' };
// export default function Disposition() {
//   const p = useRoute().params;
//   const nav = useNavigation();
//   const [list, setList] = useState(null);
//   const [sel, setSel] = useState(p.suggested || '');
//   const [notes, setNotes] = useState('');
//   const [fu, setFu] = useState(1);
//   const [busy, setBusy] = useState(false);
//   const [custom, setCustom] = useState('');
//   const opts = followUpOptions();
//   useEffect(() => {
//     (async () => {
//       try {
//         const s = await get('/settings');
//         cacheSet('dispositions', s.dispositions);
//         setList(s.dispositions);
//       } catch {
//         setList((await cacheGet('dispositions')) || DEFAULTS);
//       }
//     })();
//   }, []);
//   const cur = list?.find((x) => x.key === sel);
//   const save = async () => {
//     if (!sel) return Alert.alert('Select a call status');
//     if (!notes.trim()) return Alert.alert('Add call notes');
//     let followAt;
//     if (cur?.outcome === 'FOLLOW_UP') {
//       if (fu === -1) {
//         const d = parseLocal(custom);
//         if (!d) return Alert.alert('Invalid date', 'Use the format YYYY-MM-DD HH:mm, e.g. 2026-11-20 15:30');
//         followAt = d;
//       } else followAt = opts[fu][1];
//     }
//     setBusy(true);
//     try {
//       const synced = await submitCallLog({
//         clientId: uuid(),
//         contactId: p.contact._id,
//         contactName: p.contact.name,
//         startTime: p.startTime,
//         endTime: p.endTime,
//         duration: p.duration,
//         durationSource: p.durationSource,
//         callStatus: STATUS[sel] || 'CONNECTED',
//         disposition: sel,
//         notes: notes.trim(),
//         followUpAt: followAt ? followAt.toISOString() : undefined,
//       });
//       patch('/auth/presence', { presence: 'AVAILABLE' }).catch(() => {});
//       if (!synced) Alert.alert('Saved offline', 'This call will sync automatically when you are back online.');
//       let next;
//       try {
//         next = (await get('/contacts/queue')).items.find((c) => c._id !== p.contact._id);
//       } catch {
//         /* offline: go home */
//       }
//       nav.dispatch(
//         CommonActions.reset({
//           index: next ? 1 : 0,
//           routes: next ? [{ name: 'Tabs' }, { name: 'Call', params: { contact: next } }] : [{ name: 'Tabs' }],
//         }),
//       );
//     } catch (e) {
//       Alert.alert('Could not save', errMsg(e));
//     } finally {
//       setBusy(false);
//     }
//   };
//   if (!list) return <Loading />;
//   return (
//     <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
//       <Card style={{ gap: 4 }}>
//         <H>{p.contact.name}</H>
//         <T style={{ color: C.mute }}>
//           {p.contact.phone} · {fmtDuration(p.duration)} · {p.durationSource === 'DEVICE' ? 'from call log' : 'app timer'}
//         </T>
//       </Card>
//       <Card style={{ gap: 8 }}>
//         <T style={{ fontWeight: '800' }}>Call status *</T>
//         {list.map((d) => (
//           <Pressable
//             key={d.key}
//             onPress={() => setSel(d.key)}
//             accessibilityRole="radio"
//             accessibilityState={{ selected: sel === d.key }}
//             style={{
//               flexDirection: 'row',
//               alignItems: 'center',
//               gap: 10,
//               padding: 12,
//               borderRadius: 12,
//               borderWidth: 1,
//               borderColor: sel === d.key ? C.primary : C.line,
//               backgroundColor: sel === d.key ? C.purpleBg : '#fff',
//             }}
//           >
//             <View
//               style={{
//                 width: 18,
//                 height: 18,
//                 borderRadius: 9,
//                 borderWidth: 2,
//                 borderColor: sel === d.key ? C.primary : C.mute,
//                 alignItems: 'center',
//                 justifyContent: 'center',
//               }}
//             >
//               {sel === d.key && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary }} />}
//             </View>
//             <Text style={{ fontSize: 15, color: C.ink, fontWeight: '600' }}>{d.label}</Text>
//           </Pressable>
//         ))}
//       </Card>
//       {cur?.outcome === 'FOLLOW_UP' && (
//         <Card style={{ gap: 8 }}>
//           <T style={{ fontWeight: '800' }}>Follow-up</T>
//           <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
//             {opts.map(([l], i) => (
//               <Chip key={l} label={l} active={fu === i} onPress={() => setFu(i)} />
//             ))}
//             <Chip label="Custom" active={fu === -1} onPress={() => setFu(-1)} />
//           </View>
//           {fu === -1 && (
//             <TextInput style={inp} placeholder="YYYY-MM-DD HH:mm" placeholderTextColor={C.mute} value={custom} onChangeText={setCustom} autoCorrect={false} />
//           )}
//         </Card>
//       )}
//       <Card style={{ gap: 8 }}>
//         <T style={{ fontWeight: '800' }}>Notes *</T>
//         <TextInput
//           style={[inp, { minHeight: 100, textAlignVertical: 'top' }]}
//           multiline
//           maxLength={2000}
//           placeholder="Add call summary here…"
//           placeholderTextColor={C.mute}
//           value={notes}
//           onChangeText={setNotes}
//         />
//       </Card>
//       <Btn label="Save & get next contact" loading={busy} onPress={save} />
//     </ScrollView>
//   );
// }
