import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DefaultTheme, DarkTheme } from "@react-navigation/native";
import { supabase } from "../../Supabase";
import { setCurrentLanguage, translate } from "../i18n/translations";

const STORAGE_KEY = "zameenart_settings";

const defaultSettings = {
  darkMode: false,
  language: "English",
  notifications: true,
  muteMessages: false,
};

const lightTheme = {
  background: "#F7F8FA",
  card: "#FFFFFF",
  text: "#222222",
  subText: "#777777",
  border: "#E5E5E5",
  iconBg: "#e0ba87",
};

const darkTheme = {
  background: "#1B1B1B",
  card: "#303030",
  cardMuted: "#272727",
  text: "#FFFFFF",
  subText: "#AAAAAA",
  border: "#333333",
  iconBg: "#e0ba87",
};

const ThemeContext = createContext(null);

async function getAuthenticatedUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user;
}

async function loadRemoteSettings() {
  const user = await getAuthenticatedUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("user_settings")
    .select("dark_mode, language, notifications, mute_messages")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;

  if (!data) {
    await saveRemoteSettings(defaultSettings, user.id);
    return defaultSettings;
  }

  return {
    darkMode: data.dark_mode,
    language: data.language,
    notifications: data.notifications,
    muteMessages: data.mute_messages,
  };
}

async function saveRemoteSettings(settings, suppliedUserId) {
  const userId = suppliedUserId ?? (await getAuthenticatedUser())?.id;
  if (!userId) return;

  const { error } = await supabase.from("user_settings").upsert(
    {
      user_id: userId,
      dark_mode: settings.darkMode,
      language: settings.language,
      notifications: settings.notifications,
      mute_messages: settings.muteMessages,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (error) throw error;
}

export function ThemeProvider({ children }) {
  const [settings, setSettings] = useState(defaultSettings);

  useEffect(() => {
    setCurrentLanguage(settings.language);
  }, [settings.language]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const local = await AsyncStorage.getItem(STORAGE_KEY);
        if (local && isMounted) setSettings({ ...defaultSettings, ...JSON.parse(local) });

        const remote = await loadRemoteSettings();
        if (remote && isMounted) {
          setSettings(remote);
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(remote));
        }
      } catch (error) {
        // Local settings remain usable if the user is signed out or offline.
        console.warn("Could not load settings from Supabase:", error.message);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const updateSetting = useCallback((key, value) => {
    setSettings((previous) => {
      const next = { ...previous, [key]: value };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      saveRemoteSettings(next).catch((error) => {
        console.warn("Could not save settings to Supabase:", error.message);
      });
      return next;
    });
  }, []);

  const value = useMemo(() => {
    const theme = settings.darkMode ? darkTheme : lightTheme;
    const navigationTheme = settings.darkMode ? DarkTheme : DefaultTheme;
    return {
      ...settings,
      theme,
      navigationTheme: {
        ...navigationTheme,
        colors: {
          ...navigationTheme.colors,
          background: theme.background,
          card: theme.card,
          text: theme.text,
          border: theme.border,
        },
      },
      t: (key) => translate(settings.language, key),
      updateSetting,
    };
  }, [settings, updateSetting]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside <ThemeProvider>");
  return context;
}
