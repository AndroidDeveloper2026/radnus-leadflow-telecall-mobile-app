import React, { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView } from 'react-native';
import { Btn, Card, T } from '../components/ui';
import { Screen } from '../components/ui';
import { canReadCallLog, requestCallLogPermission } from '../utils/callTracker';
import { API_URL } from '../config';
import { useAuth } from '../contexts/AuthContext';
import AccountForms from './AccountForms';
import { C } from '../utils/theme';
export default function Settings() {
  const { user } = useAuth();
  const employee = user?.role !== 'COORDINATOR';
  const [on, setOn] = useState(false);
  const refresh = () => canReadCallLog().then(setOn);
  useEffect(() => {
    refresh();
  }, []);
  const enable = async () => {
    const ok = await requestCallLogPermission();
    setOn(ok);
    if (!ok)
      Alert.alert('Permission needed', 'Open app settings to allow Call logs.', [
        { text: 'Cancel' },
        { text: 'Open settings', onPress: () => Linking.openSettings() },
      ]);
  };
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <AccountForms />
        {employee && <Card style={{ gap: 10 }}>
          <T style={{ fontWeight: '800' }}>Call duration tracking</T>
          <T style={{ color: C.mute }}>
            {on
              ? 'On. After each call the app reads its start time and duration from your phone’s call log.'
              : 'Off. Duration is measured by an in-app timer and includes ring time.'}
          </T>
          <T style={{ color: C.mute, fontSize: 12 }}>
            Only call metadata is read. Calls are never recorded. Some Android versions and manufacturers restrict call-log access.
          </T>
          {!on && <Btn label="Allow call log access" onPress={enable} />}
        </Card>}
        <Card style={{ gap: 4 }}>
          <T style={{ fontWeight: '800' }}>Server</T>
          <T style={{ color: C.mute }} selectable>
            {API_URL}
          </T>
        </Card>
      </ScrollView>
    </Screen>
  );
}
