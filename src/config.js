// // import Config from 'react-native-config';
// // export const API_URL = Config.API_URL || 'http://localhost:3000/api';
// // export const SOCKET_URL = Config.SOCKET_URL || 'http://localhost:3000';

// import Config from 'react-native-config';
// // Set this to your PC's LAN IP (same Wi-Fi as the phone). Run `ipconfig` / `ifconfig` to find it.
// // Emulator: use 10.0.2.2. USB device with `adb reverse tcp:3000 tcp:3000`: use localhost.
// const HOST = '192.168.1.10:3000';
// export const API_URL = Config.API_URL || `http://${HOST}/api`;
// export const SOCKET_URL = Config.SOCKET_URL || `http://${HOST}`;
import { NativeModules } from 'react-native';
import { API_URL as ENV_API_URL, SOCKET_URL as ENV_SOCKET_URL } from '@env';

const PORT = 3000;

// Fallback when .env has no URL: use the PC that serves the Metro bundle (dev only).
const detectHost = () => {
  const m = /^https?:\/\/([^/:]+)/.exec(NativeModules.SourceCode?.scriptURL || '');
  return m ? m[1] : '10.0.2.2';
};

export const API_URL = ENV_API_URL || `http://${detectHost()}:${PORT}/api`;
export const SOCKET_URL = ENV_SOCKET_URL || `http://${detectHost()}:${PORT}`;
