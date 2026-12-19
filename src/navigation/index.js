import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Users, MoreHorizontal, ListChecks, Phone } from 'lucide-react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../contexts/AuthContext';
import { Loading } from '../components/ui';
import { BrandHeader, TitleHeader } from '../components/Headers';
import Login from '../screens/Login';
import Dashboard from '../screens/Dashboard';
import Contacts from '../screens/Contacts';
import ContactDetails from '../screens/ContactDetails';
import Call from '../screens/Call';
import Disposition from '../screens/Disposition';
import History from '../screens/History';
import Profile from '../screens/Profile';
import Settings from '../screens/Settings';
import CoordDashboard from '../screens/coordinator/CoordDashboard';
import TeamList from '../screens/coordinator/TeamList';
import TeamMember from '../screens/coordinator/TeamMember';
import TeamCalls from '../screens/coordinator/TeamCalls';
import Allocate from '../screens/coordinator/Allocate';
import Assignments from '../screens/coordinator/Assignments';
import Stats from '../screens/Stats';
import FollowUps from '../screens/FollowUps';
import { C } from '../utils/theme';
import { CallAlertsProvider } from '../contexts/CallAlertsContext';
import CallAlertModal from '../components/CallAlertModal';
import { WorkPulseProvider } from '../workpulse/WorkPulseContext';
const navRef = createNavigationContainerRef();
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
// Active tab icon sits in a soft lavender pill and is drawn bolder.
const icon =
  (Icon) =>
  ({ color, focused }) => (
    <View style={{ width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? C.purpleBg : 'transparent' }}>
      <Icon color={color} size={22} strokeWidth={focused ? 2.3 : 1.8} />
    </View>
  );
// Pushed (non-tab) screens: keep their bottom buttons clear of the phone's navigation bar / gesture area.
const withInset = (Comp) =>
  function WithInset(props) {
    const { bottom } = useSafeAreaInsets();
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingBottom: bottom }}>
        <Comp {...props} />
      </View>
    );
  };
const ContactDetailsS = withInset(ContactDetails);
const CallS = withInset(Call);
const DispositionS = withInset(Disposition);
const SettingsS = withInset(Settings);
const TeamMemberS = withInset(TeamMember);
const AllocateS = withInset(Allocate);
const TeamCallsS = withInset(TeamCalls);
const StatsS = withInset(Stats);
const FollowUpsS = withInset(FollowUps);
const AssignmentsS = withInset(Assignments);
const head = { headerStyle: { backgroundColor: C.brand }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '800' }, headerShadowVisible: false };
const tabBar = {
  tabBarActiveTintColor: C.tab,
  tabBarInactiveTintColor: '#8b86a0',
  tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
};
// Tab bar needs an explicit height (labels were being clipped) plus the bottom safe-area inset.
function useTabBar() {
  const { bottom } = useSafeAreaInsets();
  return {
    ...tabBar,
    tabBarStyle: { backgroundColor: '#fff', borderTopWidth: 0, elevation: 16, shadowColor: '#6e2aa8', shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: -4 }, height: 68 + bottom, paddingTop: 8, paddingBottom: 8 + bottom },
  };
}
// Dashboard gets the logo header; every other tab gets the purple title header with the rounded sheet edge.
const tabHeader = ({ navigation, route, options }) =>
  route.name === 'Home' ? (
    <BrandHeader navigation={navigation} />
  ) : (
    <TitleHeader navigation={navigation} title={options.title ?? route.name} right={options.headerRight?.({})} sheetColor={options.headerSheetColor} />
  );
function Tabs() {
  const bar = useTabBar();
  return (
    <Tab.Navigator screenOptions={{ header: tabHeader, ...bar }}>
      <Tab.Screen name="Home" component={Dashboard} options={{ title: 'Dashboard', tabBarIcon: icon(Home) }} />
      <Tab.Screen
        name="Contacts"
        component={Contacts}
        options={{ title: 'Contacts', headerSheetColor: '#fff', tabBarIcon: icon(Users) }}
      />
      <Tab.Screen name="History" component={History} options={{ title: 'Call Logs', tabBarIcon: icon(Phone) }} />
      <Tab.Screen name="Profile" component={Profile} options={{ title: 'My Profile', tabBarLabel: 'More', tabBarIcon: icon(MoreHorizontal) }} />
    </Tab.Navigator>
  );
}
function CoordTabs() {
  const bar = useTabBar();
  return (
    <Tab.Navigator screenOptions={{ header: tabHeader, ...bar }}>
      <Tab.Screen name="Home" component={CoordDashboard} options={{ title: 'Dashboard', tabBarIcon: icon(Home) }} />
      <Tab.Screen name="Team" component={TeamList} options={{ title: 'My Team', tabBarIcon: icon(Users) }} />
      <Tab.Screen name="Allocate" component={Allocate} options={{ title: 'Contacts', tabBarLabel: 'Contacts', tabBarIcon: icon(ListChecks) }} />
      <Tab.Screen name="TeamCalls" component={TeamCalls} options={{ title: 'Team Calls', tabBarLabel: 'Calls', tabBarIcon: icon(Phone) }} />
      <Tab.Screen name="Profile" component={Profile} options={{ title: 'My Profile', tabBarLabel: 'More', tabBarIcon: icon(MoreHorizontal) }} />
    </Tab.Navigator>
  );
}
export default function Navigation() {
  const { user, booting } = useAuth();
  if (booting) return <Loading />;
  return (
    <CallAlertsProvider>
    <WorkPulseProvider currentScreen={() => (navRef.isReady() && navRef.getCurrentRoute()?.name) || 'App'}>
    <NavigationContainer ref={navRef}>
      <Stack.Navigator screenOptions={head}>
        {!user ? (
          <Stack.Screen name={'Login'} component={Login} options={{ headerShown: false }} />
        ) : (
          <>
            {user.role === 'COORDINATOR' ? (
              <>
                <Stack.Screen name="CoordTabs" component={CoordTabs} options={{ headerShown: false }} />
                <Stack.Screen name="TeamMember" component={TeamMemberS} options={{ title: 'Team member' }} />
                <Stack.Screen name="AllocateFor" component={AllocateS} options={{ title: 'Allocate Contacts' }} />
                <Stack.Screen name="MemberCalls" component={TeamCallsS} options={{ title: 'Team Calls' }} />
                <Stack.Screen name="Assignments" component={AssignmentsS} options={{ title: 'Assignments' }} />
                <Stack.Screen name="Settings" component={SettingsS} />
              </>
            ) : (
              <>
            <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
            <Stack.Screen name="ContactDetails" component={ContactDetailsS} options={{ title: 'Contact Details' }} />
            <Stack.Screen name="Call" component={CallS} options={{ title: 'Call' }} />
            <Stack.Screen name="Disposition" component={DispositionS} options={{ title: 'Call Disposition', headerBackVisible: false }} />
            <Stack.Screen name="Settings" component={SettingsS} />
            <Stack.Screen name="Stats" component={StatsS} options={{ title: 'My Stats' }} />
            <Stack.Screen name="FollowUps" component={FollowUpsS} options={{ title: 'Follow-ups' }} />
              </>
            )}
          </>
        )}
      </Stack.Navigator>
      {user?.role === 'EMPLOYEE' && <CallAlertModal onGo={() => navRef.isReady() && navRef.navigate('Tabs', { screen: 'Home' })} />}
    </NavigationContainer>
    </WorkPulseProvider>
    </CallAlertsProvider>
  );
}

//----- 14.11.2026 -----------
// import React from 'react';
// import { Home, Users, History as HistoryIcon, User } from 'lucide-react-native';
// import { NavigationContainer } from '@react-navigation/native';
// import { createNativeStackNavigator } from '@react-navigation/native-stack';
// import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
// import { useAuth } from '../contexts/AuthContext';
// import { Loading } from '../components/ui';
// import Login from '../screens/Login';
// import Dashboard from '../screens/Dashboard';
// import Contacts from '../screens/Contacts';
// import ContactDetails from '../screens/ContactDetails';
// import Call from '../screens/Call';
// import Disposition from '../screens/Disposition';
// import History from '../screens/History';
// import Profile from '../screens/Profile';
// import Settings from '../screens/Settings';
// import { C } from '../utils/theme';
// const Stack = createNativeStackNavigator();
// const Tab = createBottomTabNavigator();
// const icon =
//   (Icon) =>
//   ({ color, size, focused }) => <Icon color={color} size={size ?? 22} strokeWidth={focused ? 2.5 : 2} />;
// const head = { headerStyle: { backgroundColor: C.brand }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '800' } };
// function Tabs() {
//   return (
//     <Tab.Navigator screenOptions={{ ...head, tabBarActiveTintColor: C.brand }}>
//       <Tab.Screen name="Home" component={Dashboard} options={{ title: 'Dashboard', tabBarIcon: icon(Home) }} />
//       <Tab.Screen
//         name="Contacts"
//         component={Contacts}
//         options={{ title: 'Assigned Contacts', tabBarLabel: 'Contacts', tabBarIcon: icon(Users) }}
//       />
//       <Tab.Screen name="History" component={History} options={{ title: 'Call History', tabBarIcon: icon(HistoryIcon) }} />
//       <Tab.Screen name="Profile" component={Profile} options={{ tabBarIcon: icon(User) }} />
//     </Tab.Navigator>
//   );
// }
// export default function Navigation() {
//   const { user, booting } = useAuth();
//   if (booting) return <Loading />;
//   return (
//     <NavigationContainer>
//       <Stack.Navigator screenOptions={head}>
//         {!user ? (
//           <Stack.Screen name={'Login'} component={Login} options={{ headerShown: false }} />
//         ) : (
//           <>
//             <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
//             <Stack.Screen name="ContactDetails" component={ContactDetails} options={{ title: 'Contact Details' }} />
//             <Stack.Screen name="Call" component={Call} options={{ title: 'Call' }} />
//             <Stack.Screen name="Disposition" component={Disposition} options={{ title: 'Call Disposition', headerBackVisible: false }} />
//             <Stack.Screen name="Settings" component={Settings} />
//           </>
//         )}
//       </Stack.Navigator>
//     </NavigationContainer>
//   );
// }


// import React from 'react';
// import { Text } from 'react-native';
// import { NavigationContainer } from '@react-navigation/native';
// import { createNativeStackNavigator } from '@react-navigation/native-stack';
// import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
// import { useAuth } from '../contexts/AuthContext';
// import { Loading } from '../components/ui';
// import Login from '../screens/Login';
// import Dashboard from '../screens/Dashboard';
// import Contacts from '../screens/Contacts';
// import ContactDetails from '../screens/ContactDetails';
// import Call from '../screens/Call';
// import Disposition from '../screens/Disposition';
// import History from '../screens/History';
// import Profile from '../screens/Profile';
// import Settings from '../screens/Settings';
// import { C } from '../utils/theme';
// const Stack = createNativeStackNavigator();
// const Tab = createBottomTabNavigator();
// const icon =
//   (g) =>
//   ({ focused }) => <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.55 }}>{g}</Text>;
// const head = { headerStyle: { backgroundColor: C.brand }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '800' } };
// function Tabs() {
//   return (
//     <Tab.Navigator screenOptions={{ ...head, tabBarActiveTintColor: C.brand }}>
//       <Tab.Screen name="Home" component={Dashboard} options={{ title: 'Dashboard', tabBarIcon: icon('🏠') }} />
//       <Tab.Screen
//         name="Contacts"
//         component={Contacts}
//         options={{ title: 'Assigned Contacts', tabBarLabel: 'Contacts', tabBarIcon: icon('👥') }}
//       />
//       <Tab.Screen name="History" component={History} options={{ title: 'Call History', tabBarIcon: icon('🕘') }} />
//       <Tab.Screen name="Profile" component={Profile} options={{ tabBarIcon: icon('👤') }} />
//     </Tab.Navigator>
//   );
// }
// export default function Navigation() {
//   const { user, booting } = useAuth();
//   if (booting) return <Loading />;
//   return (
//     <NavigationContainer>
//       <Stack.Navigator screenOptions={head}>
//         {!user ? (
//           <Stack.Screen name={'Login'} component={Login} options={{ headerShown: false }} />
//         ) : (
//           <>
//             <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
//             <Stack.Screen name="ContactDetails" component={ContactDetails} options={{ title: 'Contact Details' }} />
//             <Stack.Screen name="Call" component={Call} options={{ title: 'Call' }} />
//             <Stack.Screen name="Disposition" component={Disposition} options={{ title: 'Call Disposition', headerBackVisible: false }} />
//             <Stack.Screen name="Settings" component={Settings} />
//           </>
//         )}
//       </Stack.Navigator>
//     </NavigationContainer>
//   );
// }
