import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://bujyoowtdiyhzxhtwhwv.supabase.co';
const supabaseKey = 'sb_publishable_vaRqLDj6H3XXZFXdIFjpsA_mST1XOVP';

export const supabase = createClient(
  supabaseUrl,
  supabaseKey,
  {
    auth: {
      storage: AsyncStorage,
      // Keep the signed-in user available after the app restarts. AsyncStorage
      // is the supported secure session store for this React Native setup.
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
