import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { NavigationContainer } from '@react-navigation/native';
import AuthStack from './app/navigation/AuthStack';
import UserStack from './app/navigation/UserStack';
import ArchitectStack from './app/navigation/ArchitectStack';
import { supabase } from './Supabase';

import { clearSession, setProfileCompleted, setRole, setUser } from './app/redux/Slices/HomeDataSlice';
import { persistor, store } from './app/redux/store';

function RootNavigator() {
  const dispatch = useDispatch();
  const { user, role, profileCompleted } = useSelector((state) => state.home);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const syncSession = async (session) => {
    if (!session?.user) {
      dispatch(clearSession());
      return;
    }

    dispatch(setUser(session.user));
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('role, profile_completed')
      .eq('id', session.user.id)
      .maybeSingle();

    if (error || !profile) {
      // The user can still choose a role after a fresh signup. The SQL trigger
      // creates this profile record; existing test accounts need the SQL backfill.
      dispatch(setRole(''));
      dispatch(setProfileCompleted(false));
      return;
    }

    dispatch(setRole(profile.role));
    dispatch(setProfileCompleted(Boolean(profile.profile_completed)));
  };

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (active) {
        await syncSession(session);
        if (active) setIsBootstrapping(false);
      }
    };

    bootstrap();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (active) await syncSession(session);
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (isBootstrapping) {
    return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator size="large" /></View>;
  }

  // A signed-in user without a role must be sent to the role-selection page,
  // not back to the splash/login flow.
  if (!user?.id) return <AuthStack />;
  if (!role) return <AuthStack key="select-role" initialRouteName="SelectID" />;
  if (role === 'architect') {
    return <ArchitectStack key={profileCompleted ? 'architect-app' : 'architect-profile'} initialRouteName={profileCompleted ? 'Amaintab' : 'CompleteProfile'} />;
  }
  return <UserStack />;
}

export default function App() {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <NavigationContainer><RootNavigator /></NavigationContainer>
      </PersistGate>
    </Provider>
  );
}
