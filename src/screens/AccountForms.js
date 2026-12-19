import React, { useState } from 'react';
import { Alert, TextInput } from 'react-native';
import { patch, post } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Btn, Card, T } from '../components/ui';
import { errMsg } from '../utils/format';
import { C } from '../utils/theme';
import { inp } from './Login';

/** Profile + change-password cards (web Settings page), shared by telecaller and coordinator. */
export default function AccountForms() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [cur, setCur] = useState('');
  const [nw, setNw] = useState('');
  const [b1, setB1] = useState(false);
  const [b2, setB2] = useState(false);
  const saveProfile = async () => {
    if (name.trim().length < 2) return Alert.alert('Name must be at least 2 characters');
    setB1(true);
    try {
      setUser(await patch('/auth/me', { name: name.trim(), phone: phone.trim() || undefined }));
      Alert.alert('Profile saved');
    } catch (e) {
      Alert.alert('Could not save', errMsg(e));
    } finally {
      setB1(false);
    }
  };
  const changePw = async () => {
    if (!cur) return Alert.alert('Enter your current password');
    if (nw.length < 8) return Alert.alert('New password must be at least 8 characters');
    setB2(true);
    try {
      await post('/auth/change-password', { currentPassword: cur, newPassword: nw });
      setCur('');
      setNw('');
      Alert.alert('Password changed');
    } catch (e) {
      Alert.alert('Could not change password', errMsg(e));
    } finally {
      setB2(false);
    }
  };
  return (
    <>
      <Card style={{ gap: 10 }}>
        <T style={{ fontWeight: '800' }}>Profile</T>
        <TextInput style={inp} placeholder="Name" placeholderTextColor={C.mute} value={name} onChangeText={setName} />
        <TextInput style={inp} placeholder="Phone" placeholderTextColor={C.mute} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <TextInput style={[inp, { backgroundColor: C.bg, color: C.mute }]} editable={false} value={user?.email} />
        <Btn label="Save profile" loading={b1} onPress={saveProfile} />
      </Card>
      <Card style={{ gap: 10 }}>
        <T style={{ fontWeight: '800' }}>Change password</T>
        <TextInput style={inp} placeholder="Current password" placeholderTextColor={C.mute} secureTextEntry autoCapitalize="none" value={cur} onChangeText={setCur} />
        <TextInput style={inp} placeholder="New password (min 8 characters)" placeholderTextColor={C.mute} secureTextEntry autoCapitalize="none" value={nw} onChangeText={setNw} />
        <Btn label="Change password" loading={b2} onPress={changePw} />
      </Card>
    </>
  );
}
