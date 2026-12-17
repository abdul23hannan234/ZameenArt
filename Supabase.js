// import 'react-native-url-polyfill/auto';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import { createClient } from '@supabase/supabase-js';

// const supabaseUrl = 'https://bujyoowtdiyhzxhtwhwv.supabase.co';
// const supabaseKey = 'sb_publishable_vaRqLDj6H3XXZFXdIFjpsA_mST1XOVP';

// export const supabase = createClient(
//   supabaseUrl,
//   supabaseKey,
//   {
//     auth: {
//       storage: AsyncStorage,
//       // Keep the signed-in user available after the app restarts. AsyncStorage
//       // is the supported secure session store for this React Native setup.
//       autoRefreshToken: true,
//       persistSession: true,
//       detectSessionInUrl: false,
//     },
//   }
// );


import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { createClient } from "@supabase/supabase-js";

export const supabaseUrl = "https://bujyoowtdiyhzxhtwhwv.supabase.co";

export const supabaseKey =
  "sb_publishable_vaRqLDj6H3XXZFXdIFjpsA_mST1XOVP";

// AsyncStorage on web maps to shared browser storage, which makes all tabs
// inherit the same login. sessionStorage is scoped to one browser tab, so a
// Client tab and an Architect tab can be tested independently.
const webTabStorage = {
  getItem: (key) => Promise.resolve(sessionStorage.getItem(key)),
  setItem: (key, value) => {
    sessionStorage.setItem(key, value);
    return Promise.resolve();
  },
  removeItem: (key) => {
    sessionStorage.removeItem(key);
    return Promise.resolve();
  },
};

export const supabase = createClient(
  supabaseUrl,
  supabaseKey,
  {
    auth: {
      // Native keeps the normal persistent session. Web intentionally keeps
      // a tab-only session so one tab cannot change another tab's role.
      storage: Platform.OS === "web" ? webTabStorage : AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      multiTab: Platform.OS !== "web",
    },
  }
);
