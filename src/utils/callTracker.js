
import { Linking, NativeModules, PermissionsAndroid, Platform } from 'react-native';
const Native = NativeModules.CallLogModule;
/**
 * Opens the native dialer. Returns false only if the system really could not open a phone app.
 * Do NOT gate this on Linking.canOpenURL('tel:'): on Android 11+ it returns false for apps that did not declare
 * <queries> for tel (package visibility) even though the phone app exists, which wrongly showed "no phone app".
 */
export async function dial(phone) {
  try {
    await Linking.openURL(`tel:${String(phone).replace(/[^\d+]/g, '')}`);
    return true;
  } catch {
    return false;
  }
}
export async function canReadCallLog() {
  return Platform.OS === 'android' && !!Native && (await Native.hasPermission());
}
/** Asks once; the user may decline — the app then falls back to timer-based duration. */
export async function requestCallLogPermission() {
  if (Platform.OS !== 'android') return false;
  const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG, {
    title: 'Track call duration',
    message: 'Allow access to your call log so the app can record how long each customer call lasted. Call audio is never accessed.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  return r === PermissionsAndroid.RESULTS.GRANTED;
}
/** Reads the real duration from the device call log. The entry can appear a moment after the call ends, so retry briefly. */
export async function readCall(phone, since) {
  if (!(await canReadCallLog())) return null;
  for (let i = 0; i < 4; i++) {
    try {
      const c = await Native.getLatestOutgoingCall(phone, since);
      if (c) return c;
    } catch {
      return null;
    }
    await new Promise((r) => setTimeout(() => r(), 700));
  }
  return null;
}

//----- 10-12-2026 -------------------
// import { Linking, NativeModules, PermissionsAndroid, Platform } from 'react-native';
// const Native = NativeModules.CallLogModule;
// /** Opens the native dialer. Returns false if the device cannot place calls. */
// export async function dial(phone) {
//   const url = `tel:${phone}`;
//   if (!(await Linking.canOpenURL(url))) return false;
//   await Linking.openURL(url);
//   return true;
// }
// export async function canReadCallLog() {
//   return Platform.OS === 'android' && !!Native && (await Native.hasPermission());
// }
// /** Asks once; the user may decline — the app then falls back to timer-based duration. */
// export async function requestCallLogPermission() {
//   if (Platform.OS !== 'android') return false;
//   const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG, {
//     title: 'Track call duration',
//     message: 'Allow access to your call log so the app can record how long each customer call lasted. Call audio is never accessed.',
//     buttonPositive: 'Allow',
//     buttonNegative: 'Not now',
//   });
//   return r === PermissionsAndroid.RESULTS.GRANTED;
// }
// /** Reads the real duration from the device call log. The entry can appear a moment after the call ends, so retry briefly. */
// export async function readCall(phone, since) {
//   if (!(await canReadCallLog())) return null;
//   for (let i = 0; i < 4; i++) {
//     try {
//       const c = await Native.getLatestOutgoingCall(phone, since);
//       if (c) return c;
//     } catch {
//       return null;
//     }
//     await new Promise((r) => setTimeout(() => r(), 700));
//   }
//   return null;
// }
