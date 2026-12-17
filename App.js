import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { NavigationContainer } from '@react-navigation/native';
import * as ExpoLinking from 'expo-linking';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { supabase } from './Supabase';
import AIChat from './app/Screens/AIChat';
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
import GeneratedDesign from './app/Screens/GeneratedDesign';
import NOtification from './app/Screens/NOtification';
import Login from './app/Screens/Login';
import Signup from './app/Screens/Signup';
import SelectID from './app/Screens/SelectID';
import Password from './app/Screens/Password';
import Started from './app/Screens/Started';
import ViewProject from './app/Screens/ViewProject';
import SplashScreen from './app/Screens/SplashScreen';
import AboutScreen from './app/Screens/AboutScreen';
import CNICVerification from './app/Screens/CNICVerification';
import CompleteProfile from './app/Screens/CompleteProfile';
import ServiceCharges from './app/Screens/ServiceCharges';
import ArchitectPaymentAccounts from './app/Screens/ArchitectPaymentAccounts';
import Notifications from './app/Screens/Notifications';
import Earning from './app/Screens/Earning';
import Freelancerprofile from './app/Screens/FreelancerProfile';
import CNICimage from './app/Screens/CNICImage';
import Portfolio from './app/Screens/Portfolio';
import MyProfile from './app/Screens/MyProfile';
import AdminAccounts from './app/Screens/AdminAccounts';
import PaymentReceipt from './app/Screens/PaymentReceipt';
import AdminFinance from './app/Screens/AdminFinance';
import AdminAIChatImages from './app/Screens/AdminAIChatImages';
import { configurePushNotifications, registerForPushNotificationsAsync } from './app/notifications/pushNotifications';
import getNotificationCopy from './app/utils/notificationCopy';
import Text from './app/Screens/ThemedText';

configurePushNotifications();

const appLinking = {
  prefixes: [ExpoLinking.createURL('/'), 'practice://'],
  config: {
    screens: {
      Simple: 'templates/simple/:templateId',
      Modern: 'templates/modern/:templateId',
      Luxeruy: 'templates/luxury/:templateId',
      FreelancerProfile: 'architect/:architectId',
    },
  },
};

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

    // Admin permissions must come only from trusted app_metadata, which users
    // cannot edit themselves. User metadata is limited to the self-selected
    // client/architect onboarding roles.
    const appRole = session.user.app_metadata?.role;
    const selectedRole = session.user.user_metadata?.role;
    const userRole = appRole === 'admin'
      ? 'admin'
      : ['client', 'architect'].includes(selectedRole)
        ? selectedRole
        : '';

    dispatch(setUser(session.user));
    dispatch(setRole(userRole));
  };

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (active) syncSession(session);
      } catch (error) {
        console.warn('Could not restore the saved session:', error.message);
        if (active) syncSession(null);
      } finally {
        if (active) setIsBootstrapping(false);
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
  if (role === 'admin') return <AdminStack key="admin-app" />;
  if (role === 'architect') return <ArchitectStack key="architect-app" />;
  return <UserStack key="client-app" />;
}

const Stack = createNativeStackNavigator();

const AdminStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="AdminFinance" component={AdminFinance} />
    <Stack.Screen name="AdminAIChatImages" component={AdminAIChatImages} />
    <Stack.Screen name="AdminNotifications" component={NOtification} />
  </Stack.Navigator>
);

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
      <Stack.Screen name="ServiceCharges" component={ServiceCharges} />
      <Stack.Screen name="ArchitectPaymentAccounts" component={ArchitectPaymentAccounts} />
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
      <Stack.Screen name="GeneratedDesign" component={GeneratedDesign} />
      <Stack.Screen name="AIChat" component={AIChat} />
      <Stack.Screen name="Projects" component={Projects} />
      <Stack.Screen name="FreelancerProfile" component={Freelancerprofile} />
      <Stack.Screen name="Request" component={Request} />
      <Stack.Screen name="AdminAccounts" component={AdminAccounts} />
      <Stack.Screen name="PaymentReceipt" component={PaymentReceipt} />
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
      <Stack.Screen name="AboutScreen" component={AboutScreen} />
      <Stack.Screen name="Started" component={Started} />
      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="Signup" component={Signup} />
      <Stack.Screen name="SelectID" component={SelectID} />
      <Stack.Screen name="Password" component={Password} />
      <Stack.Screen name="Verification" component={verification} />
      <Stack.Screen name="Simple" component={Simple} />
      <Stack.Screen name="Modern" component={Modern} />
      <Stack.Screen name="Luxeruy" component={Luxeruy} />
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
      <NavigationContainer theme={navigationTheme} linking={appLinking}>
        <RootNavigator />
      </NavigationContainer>
      <NotificationBanner />
    </View>
  );
}

function NotificationBanner() {
  const user = useSelector((state) => state.home.user);
  const { theme, notifications, muteMessages } = useTheme();
  const [notification, setNotification] = useState(null);
  const notificationBeat = useAudioPlayer(require('./assets/sounds/custom_sound.wav'));

  const showPopup = (nextNotification) => {
    setNotification(nextNotification);
    notificationBeat.seekTo(0).then(() => notificationBeat.play()).catch((error) => {
      console.warn('Could not play notification sound:', error.message);
    });
  };

  useEffect(() => {
    if (!user?.id || !notifications || Platform.OS === 'web') {
      setNotification(null);
      return undefined;
    }

    let notificationFallback;
    let messageFallback;
    let active = true;
    const fallbackStartedAt = new Date().toISOString();
    const seenNotificationIds = new Set();
    const seenMessageIds = new Set();

    const pollNotifications = async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .gte('created_at', fallbackStartedAt)
        .order('created_at', { ascending: true })
        .limit(25);

      if (!active || error) return;
      (data || []).forEach((row) => {
        if (seenNotificationIds.has(row.id)) return;
        seenNotificationIds.add(row.id);
        const copy = getNotificationCopy(row);
        showPopup({
          id: row.id || String(Date.now()),
          kind: 'notification',
          ...copy,
        });
      });
    };

    const pollMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('id, sender_id, content, image_url, created_at')
        .neq('sender_id', user.id)
        .gte('created_at', fallbackStartedAt)
        .order('created_at', { ascending: true })
        .limit(25);

      if (!active || error) return;
      (data || []).forEach((message) => {
        if (seenMessageIds.has(message.id)) return;
        seenMessageIds.add(message.id);
        if (muteMessages) return;
        showPopup({
          id: `message-${message.id || Date.now()}`,
          kind: 'chat',
          title: 'New chat message',
          body: message.content || (message.image_url ? 'Sent you a photo' : 'You received a new message.'),
        });
      });
    };

    const startNotificationFallback = () => {
      if (!notificationFallback) {
        notificationFallback = setInterval(pollNotifications, 30000);
        pollNotifications();
      }
    };

    const startMessageFallback = () => {
      if (!messageFallback) {
        messageFallback = setInterval(pollMessages, 30000);
        pollMessages();
      }
    };

    const notificationChannel = supabase
      .channel(`app-notification-banner-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        ({ new: row }) => {
          if (row.id) seenNotificationIds.add(row.id);
          const copy = getNotificationCopy(row);
          showPopup({
            id: row.id || String(Date.now()),
            kind: 'notification',
            ...copy,
          });
        }
      )
      .subscribe((status, error) => {
        if (status === 'SUBSCRIBED') {
          clearInterval(notificationFallback);
          notificationFallback = undefined;
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (!/transport failure/i.test(error?.message || '')) {
            console.warn('Notification banner realtime error:', error?.message || status);
          }
          startNotificationFallback();
        }
      });

    const messageChannel = supabase
      .channel(`app-message-banner-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        ({ new: message }) => {
          if (message.id) seenMessageIds.add(message.id);
          if (message.sender_id === user.id || muteMessages) return;
          showPopup({
            id: `message-${message.id || Date.now()}`,
            kind: 'chat',
            title: 'New chat message',
            body: message.content || (message.image_url ? 'Sent you a photo' : 'You received a new message.'),
          });
        }
      )
      .subscribe((status, error) => {
        if (status === 'SUBSCRIBED') {
          clearInterval(messageFallback);
          messageFallback = undefined;
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (!/transport failure/i.test(error?.message || '')) {
            console.warn('Chat banner realtime error:', error?.message || status);
          }
          startMessageFallback();
        }
      });

    return () => {
      active = false;
      clearInterval(notificationFallback);
      clearInterval(messageFallback);
      supabase.removeChannel(notificationChannel);
      supabase.removeChannel(messageChannel);
    };
  }, [user?.id, notifications, muteMessages]);

  useEffect(() => {
    if (!notification) return undefined;
    const timeout = setTimeout(() => setNotification(null), 60000);
    return () => clearTimeout(timeout);
  }, [notification]);

  if (!notification) return null;

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${notification.title}. ${notification.body}`}
      activeOpacity={0.9}
      onPress={() => setNotification(null)}
      style={[
        styles.notificationBanner,
        {
          top: (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 48) + 8,
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
      ]}
    >
      <View style={styles.notificationBannerIcon}>
        <Ionicons
          name={notification.kind === 'chat' ? 'chatbubble' : 'notifications'}
          size={19}
          color="#FFFFFF"
        />
      </View>
      <View style={styles.notificationBannerContent}>
        <Text numberOfLines={1} style={[styles.notificationBannerTitle, { color: theme.text }]}>
          {notification.title}
        </Text>
        {!!notification.body && (
          <Text numberOfLines={2} style={[styles.notificationBannerBody, { color: theme.subText || theme.text }]}>
            {notification.body}
          </Text>
        )}
      </View>
      <Ionicons name="close" size={18} color={theme.subText || theme.text} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  appFrame: {
    flex: 1,
    width: '100%',
    // Mobile keeps the full viewport; tablets can use their wider layout instead
    // of being constrained to the old phone-sized web frame.
    maxWidth: Platform.OS === 'web' ? 1200 : undefined,
    alignSelf: 'center',
    // dvh = asli visible height (mobile browser ki address bar ke saath bhi sahi)
    ...(Platform.OS === 'web' ? { height: '100dvh' } : null),
  },
  notificationBanner: {
    position: 'absolute',
    left: 12,
    right: 12,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 12,
    zIndex: 1000,
  },
  notificationBannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6D4D35',
    marginRight: 11,
  },
  notificationBannerContent: {
    flex: 1,
    marginRight: 8,
  },
  notificationBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 3,
  },
  notificationBannerBody: {
    fontSize: 12,
    lineHeight: 17,
  },
});
