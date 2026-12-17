import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { supabase } from '../../Supabase';

// Android Expo Go does not include the native module required for remote push
// notifications. Keep expo-notifications lazy so the rest of the app can run.
const isAndroidExpoGo = () =>
  Platform.OS === 'android' &&
  (Constants.executionEnvironment === 'storeClient' || Constants.appOwnership === 'expo');

const getProjectId = () =>
  process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
  Constants.expoConfig?.extra?.eas?.projectId ||
  Constants.easConfig?.projectId;

export function configurePushNotifications() {
  if (isAndroidExpoGo()) return;

  import('expo-notifications')
    .then(({ setNotificationHandler }) => {
      setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          // The in-app popup plays the custom beat; avoid playing it twice in foreground.
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });
    })
    .catch((error) => console.warn('Could not configure push notifications:', error.message));
}

export async function registerForPushNotificationsAsync(userId) {
  if (isAndroidExpoGo() || !Device.isDevice || !userId) return null;

  const Notifications = await import('expo-notifications');

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('custom-sound-channel', {
      name: 'Important Notifications',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6D4D35',
      sound: 'custom_sound.wav',
    });
  }

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  if (status !== 'granted') return null;

  const projectId = getProjectId();
  if (!projectId) {
    throw new Error('EAS project ID is missing. Set EXPO_PUBLIC_EAS_PROJECT_ID before building.');
  }

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  const { error } = await supabase.from('expo_push_tokens').upsert(
    {
      user_id: userId,
      expo_push_token: token,
      device_type: Platform.OS,
      is_active: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'expo_push_token' }
  );

  if (error) throw error;
  return token;
}
