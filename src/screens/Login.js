import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StatusBar, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Lock, Mail } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { C } from '../utils/theme';
import { errMsg } from '../utils/format';
import { BRAND } from '../utils/brand';
import { Btn, GradFill, Logo, T } from '../components/ui';
import Illustration from '../components/Illustration';
import { Choice } from '../components/extra';
import { DEPT_LABEL, useDepartments } from '../utils/dept';
import AsyncStorage from '@react-native-async-storage/async-storage';
const PORTALS = [['EMPLOYEE', 'Telecaller'], ['COORDINATOR', 'Operations Coordinator']];

const Field = ({ icon: Icon, ...p }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#dcc9ee', borderRadius: 16, paddingHorizontal: 16, height: 56, gap: 12 }}>
    <Icon size={20} color={C.primary} />
    <TextInput style={{ flex: 1, fontSize: 16, color: C.ink, paddingVertical: 0 }} placeholderTextColor={C.mute} {...p} />
  </View>
);

export default function Login() {
  const { login } = useAuth();
  const depts = useDepartments();
  const [dept, setDept] = useState('');
  const { width } = useWindowDimensions();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [role, setRole] = useState('EMPLOYEE');
  React.useEffect(() => {
    AsyncStorage.getItem('portal').then((p) => p && PORTALS.some(([v]) => v === p) && setRole(p)).catch(() => {});
  }, []);
  const submit = async () => {
    setBusy(true);
    setErr('');
    try {
      AsyncStorage.setItem('portal', role).catch(() => {});
      await login(email.trim(), password, role, dept || undefined);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <StatusBar barStyle="dark-content" backgroundColor="#f3e3fb" />
      <GradFill colors={['#f3e3fb', '#fcf5fe', '#ffffff']} vertical />
      <Svg style={{ position: 'absolute', top: 0, left: 0 }} width={width} height={320} pointerEvents="none">
        <Circle cx={-30} cy={20} r={150} fill="#ecd9f8" fillOpacity={0.7} />
        <Circle cx={width + 20} cy={250} r={110} fill="#f6d9ee" fillOpacity={0.5} />
      </Svg>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: 48, paddingBottom: 32 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          <View style={{ alignItems: 'center' }}>
            <Logo size={68} />
          </View>
          <Text style={{ textAlign: 'center', fontSize: 19, fontWeight: '500', color: C.ink, marginTop: 18, lineHeight: 27 }}>{BRAND.tagline}</Text>
          <View style={{ marginVertical: 8 }}>
            <Illustration width={Math.min(width - 48, 300)} />
          </View>
          <View style={{ gap: 12 }}>
            {!!err && (
              <View style={{ backgroundColor: C.redBg, borderRadius: 12, padding: 10 }} accessibilityRole="alert">
                <T style={{ color: C.red, textAlign: 'center' }}>{err}</T>
              </View>
            )}
            <Choice options={PORTALS} value={role} onChange={(v) => { setRole(v); setErr(''); }} />
            <T style={{ fontWeight: '800' }}>Department</T>
            <Choice options={depts.map((d) => [d, DEPT_LABEL[d]])} value={dept} onChange={(v) => { setDept(v); setErr(''); }} />
            <Field icon={Mail} placeholder="Email" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="username" value={email} onChangeText={setEmail} />
            <Field icon={Lock} placeholder="Password" secureTextEntry autoComplete="password" textContentType="password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
            <Btn label="Login" onPress={submit} loading={busy} disabled={!email || !password || !dept} style={{ borderRadius: 28, minHeight: 58, marginTop: 6 }} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
// Shared text-input style (used by Contacts search and the Disposition note field).
export const inp = {
  borderWidth: 1,
  borderColor: C.line,
  backgroundColor: '#fff',
  borderRadius: 14,
  paddingHorizontal: 14,
  paddingVertical: 13,
  fontSize: 16,
  color: C.ink,
};
