// import React from 'react';
// import { StatusBar } from 'react-native';
// import { SafeAreaProvider } from 'react-native-safe-area-context';
// import { AuthProvider } from './src/contexts/AuthContext';
// import Navigation from './src/navigation/index';
// export default function App() {
//   return (
//     <SafeAreaProvider>
//       <StatusBar barStyle="light-content" backgroundColor="#b71c1c" />
//       <AuthProvider>
//         <Navigation />
//       </AuthProvider>
//     </SafeAreaProvider>
//   );
// }

import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from './src/contexts/AuthContext';
import Navigation from './src/navigation';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#b71c1c"
      />

      <AuthProvider>
        <Navigation />
      </AuthProvider>
    </SafeAreaProvider>
  );
}