

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { View, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Switch, Modal, StatusBar } from 'react-native';
import Text from './ThemedText';
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../../Supabase";
import { useTheme } from "../Theme/ThemeProvider";

/* =================================================================
   PART 1: BACKEND CONNECTION (SUPABASE)
   ================================================================= */

// The previous screen-specific Supabase client was removed because it could
// have a different (or empty) auth session from the client used for login.
// Settings now uses the shared authenticated client imported above.

// Database se settings lana
async function loadSettingsFromServer() {
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) return null;

    const { data, error } = await supabase
      .from("user_settings")
      .select("dark_mode, language, notifications, mute_messages")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.warn("Could not load user settings:", error.message);
      return null;
    }

    // A new account has no row yet. Create one that exactly matches the SQL
    // defaults so subsequent updates target public.user_settings by user_id.
    if (!data) {
      const { error: insertError } = await supabase.from("user_settings").upsert(
        {
          user_id: user.id,
          dark_mode: defaultSettings.darkMode,
          language: defaultSettings.language,
          notifications: defaultSettings.notifications,
          mute_messages: defaultSettings.muteMessages,
        },
        { onConflict: "user_id" }
      );
      if (insertError) {
        console.warn("Could not create user settings:", insertError.message);
        return null;
      }
      return defaultSettings;
    }

    return {
      darkMode: data.dark_mode,
      language: data.language,
      notifications: data.notifications,
      muteMessages: data.mute_messages,
    };
  } catch (e) {
    return null; // internet na ho to local settings chalti rahengi
  }
}

// Database ma settings save karna
async function saveSettingsToServer(s) {
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) return;

    const { error } = await supabase.from("user_settings").upsert(
      {
        user_id: user.id,
        dark_mode: s.darkMode,
        language: s.language,
        notifications: s.notifications,
        mute_messages: s.muteMessages,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (error) console.warn("Could not save user settings:", error.message);
  } catch (e) {
    console.warn("Could not save user settings:", e.message);
  }
}

/* =================================================================
   PART 2: GLOBAL THEME + SETTINGS (poori app k liye)
   ================================================================= */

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
  iconBg: "#E7E7E7",
};

const darkTheme = {
  background: "#121212",
  card: "#1E1E1E",
  text: "#FFFFFF",
  subText: "#AAAAAA",
  border: "#333333",
  iconBg: "#CDBDB7",
};

const ThemeContext = createContext(null);

// Preserved for reference only. The active global provider lives in
// app/Theme/ThemeProvider.js so every screen can use the same settings.
export function LegacyThemeProvider({ children }) {
  const [settings, setSettings] = useState(defaultSettings);

  // App start: pehle phone se, phir database se settings load
  useEffect(() => {
    (async () => {
      try {
        const local = await AsyncStorage.getItem(STORAGE_KEY);
        if (local) setSettings({ ...defaultSettings, ...JSON.parse(local) });
      } catch (e) {}

      const remote = await loadSettingsFromServer();
      if (remote) {
        setSettings(remote);
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(remote)).catch(() => {});
      }
    })();
  }, []);

  // Koi bhi setting badlo: state + phone + database sab update
  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      saveSettingsToServer(next);
      return next;
    });
  }, []);

  const theme = settings.darkMode ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ ...settings, theme, updateSetting }}>
      {children}
    </ThemeContext.Provider>
  );
}

const useLegacyTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
};

/* =================================================================
   PART 3: SETTING PAGE (FRONTEND)
   ================================================================= */

const ICON_COLOR = "#6D4D35";
const ACCENT = "#6D4D35";
const LIGHT_COLORS = {
  background: "#F8F5F3",
  card: "#FFFFFF",
  text: "#3E2723",
  subText: "#867772",
  border: "#EEE7E4",
  iconBg: "#EFE3D6",
};
const DARK_COLORS = {
  background: "#1B1B1B",
  card: "#303030",
  text: "#FFFFFF",
  subText: "#AAAAAA",
  border: "#3A3330",
  iconBg: "#4B3A31",
};

const TERMS = [
  ["1. Use of ZameenArt", "ZameenArt provides architectural design, property and project management related services. Users should provide accurate information when using the application."],
  ["2. Design & AI Services", "AI-generated designs are provided for planning and visualization purposes. Final construction decisions should be reviewed by a qualified architect or professional."],
  ["3. User Account", "Users are responsible for keeping their account information secure and for all activities performed through their account."],
  ["4. Privacy", "ZameenArt respects user privacy and aims to protect personal information provided through the application."],
  ["5. Changes to Terms", "ZameenArt may update these terms and conditions when necessary. Users will be informed of important changes through the application."],
];

export default function Setting({ navigation }) {
  const { darkMode, language, notifications, muteMessages, t, updateSetting } = useTheme();
  const colors = darkMode ? DARK_COLORS : LIGHT_COLORS;

  const [languageModal, setLanguageModal] = useState(false);
  const [termsModal, setTermsModal] = useState(false);

  const selectLanguage = (lang) => {
    updateSetting("language", lang);
    setLanguageModal(false);
  };

  const IconBox = ({ name }) => (
    <View style={[styles.iconBox, { backgroundColor: colors.iconBg }]}>
      <Ionicons name={name} size={22} color={ICON_COLOR} />
    </View>
  );

  const Info = ({ title, subtitle }) => (
    <View style={styles.settingInfo}>
      <Text style={[styles.settingTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.settingSubtitle, { color: colors.subText }]}>{subtitle}</Text>
    </View>
  );

  const Divider = () => <View style={[styles.divider, { backgroundColor: colors.border }]} />;

  const SwitchRow = ({ icon, title, subtitle, value, onChange, disabled }) => (
    <View style={[styles.settingRow, disabled && { opacity: 0.5 }]}>
      <IconBox name={icon} />
      <Info title={title} subtitle={subtitle} />
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: "#D5D5D5", true: ACCENT }}
        thumbColor={value ? ACCENT : "#FFFFFF"}
      />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} backgroundColor={colors.background} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.card }]}
            onPress={() => navigation?.goBack()}
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t("settings")}</Text>
          <View style={{ width: 42 }} />
        </View>

        {/* APPEARANCE */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t("appearance")}</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <SwitchRow
            icon={darkMode ? "moon" : "sunny-outline"}
            title={t("darkMode")}
            subtitle={t("darkModeDescription")}
            value={darkMode}
            onChange={(v) => updateSetting("darkMode", v)}
          />
          <Divider />
          <TouchableOpacity style={styles.settingRow} onPress={() => setLanguageModal(true)}>
            <IconBox name="language-outline" />
            <Info title={t("language")} subtitle={language === "Urdu" ? "اردو" : "English"} />
            <Ionicons name="chevron-forward" size={21} color={colors.subText} />
          </TouchableOpacity>
        </View>

        {/* NOTIFICATIONS */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t("notifications")}</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <SwitchRow
            icon="notifications-outline"
            title={t("notifications")}
            subtitle={t("notificationsDescription")}
            value={notifications}
            onChange={(v) => {
              updateSetting("notifications", v);
              if (!v) updateSetting("muteMessages", false);
            }}
          />
          <Divider />
          <SwitchRow
            icon="volume-mute-outline"
            title={t("muteMessages")}
            subtitle={t("muteMessagesDescription")}
            value={muteMessages}
            onChange={(v) => updateSetting("muteMessages", v)}
            disabled={!notifications}
          />
        </View>

        {/* LEGAL */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t("legal")}</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <TouchableOpacity style={styles.settingRow} onPress={() => setTermsModal(true)}>
            <IconBox name="document-text-outline" />
            <Info title={t("termsAndConditions")} subtitle={t("termsDescription")} />
            <Ionicons name="chevron-forward" size={21} color={colors.subText} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.version, { color: colors.subText }]}>ZameenArt v1.0.0</Text>
      </ScrollView>

      {/* LANGUAGE MODAL */}
      <Modal visible={languageModal} transparent animationType="fade" onRequestClose={() => setLanguageModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{t("selectLanguage")}</Text>
              <TouchableOpacity onPress={() => setLanguageModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {[
              ["English", "English"],
              ["Urdu", "اردو"],
            ].map(([value, label]) => (
              <TouchableOpacity
                key={value}
              style={[styles.languageOption, { borderBottomColor: colors.border }]}
                onPress={() => selectLanguage(value)}
              >
                <View style={styles.languageLeft}>
                  <Ionicons name="language-outline" size={21} color={ICON_COLOR} />
                  <Text style={[styles.languageText, { color: colors.text }]}>{label}</Text>
                </View>
                {language === value && <Ionicons name="checkmark-circle" size={22} color={ICON_COLOR} />}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* TERMS MODAL */}
      <Modal visible={termsModal} transparent animationType="slide" onRequestClose={() => setTermsModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.termsBox, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{t("termsAndConditions")}</Text>
              <TouchableOpacity onPress={() => setTermsModal(false)}>
                <Ionicons name="close" size={25} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {TERMS.map(([heading, body]) => (
                <View key={heading}>
                  <Text style={[styles.termsHeading, { color: colors.text }]}>{heading}</Text>
                  <Text style={[styles.termsText, { color: colors.subText }]}>{body}</Text>
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity style={styles.closeTermsButton} onPress={() => setTermsModal(false)}>
              <Text style={styles.closeTermsText}>{t("close")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* =================================================================
   STYLES
   ================================================================= */

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: 
  { 
    paddingHorizontal: 18,
    paddingBottom: 35 },
  header: {
     height: 65, 
     flexDirection: "row", 
     alignItems: "center", 
     justifyContent: "space-between", 
     marginBottom: 10 },
  backButton: { 
    width: 42, 
    height: 42, 
    borderRadius: 21, 
    justifyContent: "center", 
    alignItems: "center", 
    elevation: 2 },
  headerTitle: { 
    fontSize: 24, 
    fontWeight: "700" },
  sectionTitle: { 
    fontSize: 17, 
    fontWeight: "700", 
    marginTop: 18, 
    marginBottom: 10 },
  card: { 
    borderRadius: 15, 
    paddingHorizontal: 15, 
    elevation: 2 },
  settingRow: { 
    minHeight: 72, 
    flexDirection: "row", 
    alignItems: "center" },
  iconBox: { 
    width: 44, 
    height: 44, 
    borderRadius: 11, 
    justifyContent: "center", 
    alignItems: "center" },
  settingInfo: { 
    flex: 1, 
    marginLeft: 13, 
    marginRight: 8 },
  settingTitle: { 
    fontSize: 15, 
    fontWeight: "600" },
  settingSubtitle: { 
    fontSize: 12, 
    marginTop: 4 },
  divider: { 
    height: 1, 
    marginLeft: 57 },
  version: { 
    textAlign: "center", 
    fontSize: 12, 
    marginTop: 25 },
  modalOverlay: { 
    flex: 1, 
    backgroundColor: "rgba(0,0,0,0.55)", 
    justifyContent: "center", 
    alignItems: "center", 
    paddingHorizontal: 22 },
  modalBox: { 
    width: "100%", 
    borderRadius: 18, 
    padding: 20 },
  termsBox: { 
    width: "100%", 
    maxHeight: "82%", 
    borderRadius: 18, 
    padding: 20 },
  modalHeader: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center", 
    marginBottom: 12 },
  modalTitle: { 
    fontSize: 19, 
    fontWeight: "700" },
  languageOption: { 
    minHeight: 58, 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "space-between", 
    borderBottomWidth: 1 },
  languageLeft: { 
    flexDirection: "row", 
    alignItems: "center" },
  languageText: { 
    fontSize: 16, 
    marginLeft: 12 },
  termsHeading: { 
    fontSize: 15, 
    fontWeight: "700", 
    marginTop: 13, 
    marginBottom: 6 },
  termsText: { 
    fontSize: 13, 
    lineHeight: 20 },
  closeTermsButton: { 
    height: 45, 
    backgroundColor: "#6D4D35", 
    borderRadius: 10, 
    justifyContent: "center",
     alignItems: "center", 
     marginTop: 15 },
  closeTermsText: { 
    color: "#FFFFFF", 
    fontSize: 15, 
    fontWeight: "700" },
});
