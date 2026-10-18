import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StatusBar, StyleSheet, View } from 'react-native';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { supabase } from './Supabase';
import Projects from './app/Screens/Projects';
import Request from './app/Screens/Request';
import { clearSession, setRole, setUser } from './redux/Slices/HomeDataSlice';
import { persistor, store } from './redux/store';
import Modern from './app/Screens/Modern';
import Simple from './app/Screens/Simple';
import Profile from './app/Screens/Profile';
import FProfile from './app/Screens/FProfile';
import Setting from './app/Screens/Setting';
import { ThemeProvider, useTheme } from './app/Theme/ThemeProvider';
import ProcessingScreen from './app/Screens/ProcessingScreen';
import MessageScreen from './app/Screens/MessageScreen';
import AMainTab from './app/Screens/Amaintab';
import MainTab from './app/Screens/MainTab';
import ProjectRequest from './app/Screens/ProjectRequest';
import verification from './app/Screens/Verification';
import Chat from './app/Screens/Chat';
import Luxeruy from './app/Screens/Luxeruy';
import History from './app/Screens/History';
import AISearch from './app/Screens/AISearch';
import NOtification from './app/Screens/NOtification';
import Login from './app/Screens/Login';
import Signup from './app/Screens/Signup';
import SelectID from './app/Screens/SelectID';
import Password from './app/Screens/Password';
import Started from './app/Screens/Started';
import ViewProject from './app/Screens/ViewProject';
import SplashScreen from './app/Screens/SplashScreen';
import CNICVerification from './app/Screens/CNICVerification';
import CompleteProfile from './app/Screens/CompleteProfile';
import Notifications from './app/Screens/Notifications';
import Earning from './app/Screens/Earning';
import Freelancerprofile from './app/Screens/FreelancerProfile';
import CNICimage from './app/Screens/CNICImage';
import Portfolio from './app/Screens/Portfolio';
import MyProfile from './app/Screens/MyProfile';
import { configurePushNotifications, registerForPushNotificationsAsync } from './app/notifications/pushNotifications';

configurePushNotifications();

// ---- WEB FIX: html/body/#root ko poori visible height do ----
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const id = 'web-viewport-fix';
  if (!document.getElementById(id)) {
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
      html, body { height: 100%; margin: 0; padding: 0; overflow: hidden; background: #000; }
      #root { display: flex; height: 100%; width: 100%; }
    `;
    document.head.appendChild(style);
  }
}

function RootNavigator() {
  const dispatch = useDispatch();
  const { user, role } = useSelector((state) => state.home);
  const { notifications } = useTheme();
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const syncSession = (session) => {
    if (!session?.user) {
      dispatch(clearSession());
      return;
    }

    // Role seedha auth user_metadata se aa raha hai — koi profiles table nahi
    const userRole = session.user.user_metadata?.role || '';

    dispatch(setUser(session.user));
    dispatch(setRole(userRole));
  };

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (active) {
        syncSession(session);
        setIsBootstrapping(false);
      }
    };

    bootstrap();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (active) syncSession(session);
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user?.id || !notifications || Platform.OS === 'web') return undefined;

    let active = true;
    registerForPushNotificationsAsync(user.id)
      .catch((error) => console.warn('Push notification setup failed:', error.message));

    return () => {
      active = false;
    };
  }, [user?.id, notifications]);

  if (isBootstrapping) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // Role ke hisaab se sahi stack dikhao — yahi asal switching mechanism hai
  if (!user?.id) return <AuthStack />;
  if (!role) return <AuthStack key="select-role" initialRouteName="SelectID" />;
  if (role === 'architect') return <ArchitectStack key="architect-app" />;
  return <UserStack key="client-app" />;
}

const Stack = createNativeStackNavigator();

const ArchitectStack = () => {
  const { theme } = useTheme();
  return (
    <Stack.Navigator
      initialRouteName="Amaintab"
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }} >
      <Stack.Screen name="Amaintab" component={AMainTab} />
      <Stack.Screen name="FProfile" component={FProfile} />
      <Stack.Screen name="MyProfile" component={MyProfile} />
      <Stack.Screen name="Projects" component={Projects} />
      <Stack.Screen name="Chat" component={Chat} />
      <Stack.Screen name="Setting" component={Setting} />
      <Stack.Screen name="MessageScreen" component={MessageScreen} />
      <Stack.Screen name="CompleteProfile" component={CompleteProfile} />
      <Stack.Screen name="Notifications" component={Notifications} />
      <Stack.Screen name="Earning" component={Earning} />
      <Stack.Screen name="Portfolio" component={Portfolio} />
      <Stack.Screen name='ViewProject' component={ViewProject} />
      <Stack.Screen name="CNICVerification" component={CNICVerification} />
      <Stack.Screen name="CNICImage" component={CNICimage} />
    </Stack.Navigator>
  );
};

const UserStack = () => {
  const { theme } = useTheme();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
      <Stack.Screen name="MainTab" component={MainTab} />
      <Stack.Screen name="AISearch" component={AISearch} />
      <Stack.Screen name="Projects" component={Projects} />
      <Stack.Screen name="FreelancerProfile" component={Freelancerprofile} />
      <Stack.Screen name="Request" component={Request} />
      <Stack.Screen name="Profile" component={Profile} />
      <Stack.Screen name="Chat" component={Chat} />
      <Stack.Screen name="NOtification" component={NOtification} />
      <Stack.Screen name="Modern" component={Modern} />
      <Stack.Screen name="Simple" component={Simple} />
      <Stack.Screen name="Luxeruy" component={Luxeruy} />
      <Stack.Screen name="Setting" component={Setting} />
      <Stack.Screen name="MessageScreen" component={MessageScreen} />
      <Stack.Screen name="ProcessingScreen" component={ProcessingScreen} />
      <Stack.Screen name="History" component={History} />
      <Stack.Screen name="ProjectRequest" component={ProjectRequest} />
    </Stack.Navigator>
  );
};

const AuthStack = ({ initialRouteName = 'SplashScreen' }) => {
  const { theme } = useTheme();
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }} >
      <Stack.Screen name="SplashScreen" component={SplashScreen} />
      <Stack.Screen name="Started" component={Started} />
      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="Signup" component={Signup} />
      <Stack.Screen name="SelectID" component={SelectID} />
      <Stack.Screen name="Password" component={Password} />
      <Stack.Screen name="Verification" component={verification} />
    </Stack.Navigator>
  );
};

export default function App() {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <ThemeProvider>
          <AppNavigation />
        </ThemeProvider>
      </PersistGate>
    </Provider>
  );
}

function AppNavigation() {
  const { navigationTheme, theme, darkMode } = useTheme();

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = theme.background;
      document.body.style.backgroundColor = theme.background;
    }
  }, [theme.background]);

  return (
    <View style={styles.appFrame}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      <NavigationContainer theme={navigationTheme}>
        <RootNavigator />
      </NavigationContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  appFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    alignSelf: 'center',
    // dvh = asli visible height (mobile browser ki address bar ke saath bhi sahi)
    ...(Platform.OS === 'web' ? { height: '100dvh' } : null),
  },
});
