import { useDepartments } from '../utils/dept';
import React, { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { flushPending, readPending } from '../services/offline';
import { Avatar, Btn, Card, H, Screen, T } from '../components/ui';
import { C } from '../utils/theme';
import { deptList } from '../utils/dept';
export default function Profile() {
  useDepartments();
  const { user, logout } = useAuth();
  const nav = useNavigation();
  const [pending, setPending] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    readPending().then((p) => setPending(p.length));
  }, []);
  const sync = async () => {
    setBusy(true);
    await flushPending();
    setPending((await readPending()).length);
    setBusy(false);
  };
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Card style={{ gap: 4, alignItems: 'center' }}>
          <Avatar name={user?.name || ''} size={72} />
          <H style={{ marginTop: 6 }}>{user?.name}</H>
          <T style={{ color: C.mute }}>{user?.email}</T>
          {!!user?.phone && <T style={{ color: C.mute }}>{user.phone}</T>}
          {!!user?.departments?.length && <T style={{ color: C.primary, fontWeight: '700' }}>Department{user.departments.length > 1 ? 's' : ''}: {deptList(user)}</T>}
        </Card>
        {user?.role === 'COORDINATOR' && <Card><T style={{ color: C.mute }}>Operations Coordinator</T></Card>}
        {user?.role !== 'COORDINATOR' && <Card style={{ gap: 10 }}>
          <T style={{ fontWeight: '800' }}>Sync</T>
          <T style={{ color: C.mute }}>
            {pending ? `${pending} call${pending > 1 ? 's' : ''} saved on this device, not yet uploaded.` : 'Everything is synced.'}
          </T>
          <Btn label="Sync now" ghost loading={busy} disabled={!pending} onPress={sync} />
        </Card>}
        {user?.role !== 'COORDINATOR' && <Btn label="My Stats" ghost onPress={() => nav.navigate('Stats')} />}
        {user?.role !== 'COORDINATOR' && <Btn label="Follow-ups" ghost onPress={() => nav.navigate('FollowUps')} />}
        {user?.role === 'COORDINATOR' && <Btn label="Assignments" ghost onPress={() => nav.navigate('Assignments')} />}
        <Btn label="Settings" ghost onPress={() => nav.navigate('Settings')} />
        <Btn label="Log out" color={C.red} onPress={logout} />
      </ScrollView>
    </Screen>
  );
}
 

//---- 14.11.2026 ----------
// import React, { useEffect, useState } from 'react';
// import { ScrollView } from 'react-native';
// import { useNavigation } from '@react-navigation/native';
// import { useAuth } from '../contexts/AuthContext';
// import { flushPending, readPending } from '../services/offline';
// import { Btn, Card, H, Screen, T } from '../components/ui';
// import { C } from '../utils/theme';
// export default function Profile() {
//   const { user, logout } = useAuth();
//   const nav = useNavigation();
//   const [pending, setPending] = useState(0);
//   const [busy, setBusy] = useState(false);
//   useEffect(() => {
//     readPending().then((p) => setPending(p.length));
//   }, []);
//   const sync = async () => {
//     setBusy(true);
//     await flushPending();
//     setPending((await readPending()).length);
//     setBusy(false);
//   };
//   return (
//     <Screen>
//       <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
//         <Card style={{ gap: 4 }}>
//           <H>{user?.name}</H>
//           <T style={{ color: C.mute }}>{user?.email}</T>
//           {!!user?.phone && <T style={{ color: C.mute }}>{user.phone}</T>}
//         </Card>
//         <Card style={{ gap: 10 }}>
//           <T style={{ fontWeight: '800' }}>Sync</T>
//           <T style={{ color: C.mute }}>
//             {pending ? `${pending} call${pending > 1 ? 's' : ''} saved on this device, not yet uploaded.` : 'Everything is synced.'}
//           </T>
//           <Btn label="Sync now" ghost loading={busy} disabled={!pending} onPress={sync} />
//         </Card>
//         <Btn label="Settings" ghost onPress={() => nav.navigate('Settings')} />
//         <Btn label="Log out" color={C.red} onPress={logout} />
//       </ScrollView>
//     </Screen>
//   );
// }
