import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Switch,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function Setting({ navigation }) {
  // ---------------- STATES ----------------

  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState("English");
  const [notifications, setNotifications] = useState(true);
  const [muteMessages, setMuteMessages] = useState(false);

  const [languageModal, setLanguageModal] = useState(false);
  const [termsModal, setTermsModal] = useState(false);

  // ---------------- THEME ----------------

  const theme = darkMode
    ? {
        background: "#121212",
        card: "#333333",
        text: "#FFFFFF",
        subText: "#AAAAAA",
        border: "#333333",
        iconBg: "#e0ba87",
      }
    : {
        background: "#F7F8FA",
        card: "#FFFFFF",
        text: "#222222",
        subText: "#777777",
        border: "#E5E5E5",
        iconBg: "#e0ba87",
      };

  // ---------------- LANGUAGE ----------------

  const selectLanguage = (lang) => {
    setLanguage(lang);
    setLanguageModal(false);
  };

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: theme.background },
      ]} >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* ================= HEADER ================= */}

        <View style={styles.header}>
          <TouchableOpacity
            style={[
              styles.backButton,
              { backgroundColor: theme.card },
            ]}
            onPress={() => navigation?.goBack()} >
            <Ionicons
              name="arrow-back"
              size={22}
              color={theme.text} />
          </TouchableOpacity>

          <Text
            style={[
              styles.headerTitle,
              { color: theme.text },
            ]} >
            Settings
          </Text>

          <View style={{ width: 42 }} />
        </View>

        {/* ================= APPEARANCE ================= */}

        <Text
          style={[
            styles.sectionTitle,
            { color: theme.text },
          ]} >
          Appearance
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.card },
          ]}>
          {/* Dark Mode */}

          <View style={styles.settingRow}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: theme.iconBg },
              ]} >
              <Ionicons
                name={darkMode ? "moon" : "sunny-outline"}
                size={22}
                color="#6D4D35"/>
            </View>

            <View style={styles.settingInfo}>
              <Text
                style={[
                  styles.settingTitle,
                  { color: theme.text },
                ]} >
                Dark Mode
              </Text>

              <Text
                style={[
                  styles.settingSubtitle,
                  { color: theme.subText },
                ]} >
                Switch between light and dark mode
              </Text>
            </View>

            <Switch
              value={darkMode}
              onValueChange={setDarkMode}
              trackColor={{
                false: "#D5D5D5",
                true: "#e0ba87",
              }}
              thumbColor={
                darkMode ? "#e0ba87" : "#FFFFFF"
              }/>
          </View>

          {/* Language */}

          <View
            style={[
              styles.divider,
              { backgroundColor: theme.border },
            ]} />

          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => setLanguageModal(true)}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: theme.iconBg },
              ]} >
              <Ionicons
                name="language-outline"
                size={22}
                color="#6D4D35"/>
            </View>

            <View style={styles.settingInfo}>
              <Text
                style={[
                  styles.settingTitle,
                  { color: theme.text },
                ]} >
                Language
              </Text>

              <Text
                style={[
                  styles.settingSubtitle,
                  { color: theme.subText },
                ]} >
                {language}
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={21}
              color={theme.subText} />
          </TouchableOpacity>
        </View>

        {/* ================= NOTIFICATIONS ================= */}

        <Text
          style={[
            styles.sectionTitle,
            { color: theme.text },
          ]} >
          Notifications
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.card },
          ]} >
          {/* Notifications */}

          <View style={styles.settingRow}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: theme.iconBg },
              ]} >
              <Ionicons
                name="notifications-outline"
                size={22}
                color="#6D4D35" />
            </View>

            <View style={styles.settingInfo}>
              <Text
                style={[
                  styles.settingTitle,
                  { color: theme.text },
                ]} >
                Notifications
              </Text>

              <Text
                style={[
                  styles.settingSubtitle,
                  { color: theme.subText },
                ]} >
                Turn app notifications on or off
              </Text>
            </View>

            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{
                false: "#D5D5D5",
                true: "#e0ba87",
              }}
              thumbColor={
                notifications ? "#e0ba87" : "#FFFFFF"
              }  />
          </View>

          {/* Mute Messages */}

          <View
            style={[
              styles.divider,
              { backgroundColor: theme.border },
            ]} />

          <View style={styles.settingRow}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: theme.iconBg },
              ]}  >
              <Ionicons
                name="volume-mute-outline"
                size={22}
                color="#6D4D35"/>
            </View>

            <View style={styles.settingInfo}>
              <Text
                style={[
                  styles.settingTitle,
                  { color: theme.text },
                ]} >
                Mute Messages
              </Text>

              <Text
                style={[
                  styles.settingSubtitle,
                  { color: theme.subText },
                ]} >
                Mute message notifications
              </Text>
            </View>

            <Switch
              value={muteMessages}
              onValueChange={setMuteMessages}
              disabled={!notifications}
              trackColor={{
                false: "#e0ba87",
                true: "#e0ba87",
              }}
              thumbColor={
                muteMessages ? "#e0ba87" : "#FFFFFF"
              } />
          </View>
        </View>

        {/* ================= TERMS ================= */}

        <Text
          style={[
            styles.sectionTitle,
            { color: theme.text },
          ]} >
          Legal
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: theme.card },
          ]} >
          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => setTermsModal(true)} >
            <View
              style={[
                styles.iconBox,
                { backgroundColor: theme.iconBg },
              ]} >
              <Ionicons
                name="document-text-outline"
                size={22}
                color="#6D4D35"/>
            </View>

            <View style={styles.settingInfo}>
              <Text
                style={[
                  styles.settingTitle,
                  { color: theme.text },
                ]} >
                Terms & Conditions
              </Text>

              <Text
                style={[
                  styles.settingSubtitle,
                  { color: theme.subText },
                ]} >
                Read ZameenArt terms and conditions
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={21}
              color={theme.subText} />
          </TouchableOpacity>
        </View>

        {/* Version */}

        <Text
          style={[
            styles.version,
            { color: theme.subText },
          ]} >
          ZameenArt v1.0.0
        </Text>
      </ScrollView>

      {/* ================================================= */}
      {/* LANGUAGE MODAL */}
      {/* ================================================= */}

      <Modal
        visible={languageModal}
        transparent
        animationType="fade"
        onRequestClose={() => setLanguageModal(false)}  >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalBox,
              { backgroundColor: theme.card },
            ]} >
            <View style={styles.modalHeader}>
              <Text
                style={[
                  styles.modalTitle,
                  { color: theme.text },
                ]}>
                Select Language
              </Text>

              <TouchableOpacity
                onPress={() => setLanguageModal(false)} >
                <Ionicons
                  name="close"
                  size={24}
                  color={theme.text} />
              </TouchableOpacity>
            </View>

            {/* English */}

            <TouchableOpacity
              style={styles.languageOption}
              onPress={() => selectLanguage("English")}>
              <View style={styles.languageLeft}>
                <Ionicons
                  name="language-outline"
                  size={21}
                  color="#6D4D35"  />

                <Text
                  style={[
                    styles.languageText,
                    { color: theme.text },
                  ]}>
                  English
                </Text>
              </View>

              {language === "English" && (
                <Ionicons
                  name="checkmark-circle"
                  size={22}
                  color="#6D4D35"  />
              )}
            </TouchableOpacity>

            {/* Urdu */}

            <TouchableOpacity
              style={styles.languageOption}
              onPress={() => selectLanguage("Urdu")} >
              <View style={styles.languageLeft}>
                <Ionicons
                  name="language-outline"
                  size={21}
                  color="#6D4D35" />

                <Text
                  style={[
                    styles.languageText,
                    { color: theme.text },
                  ]} >
                  اردو
                </Text>
              </View>

              {language === "Urdu" && (
                <Ionicons
                  name="checkmark-circle"
                  size={22}
                  color="#6D4D35"/>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ================================================= */}
      {/* TERMS & CONDITIONS MODAL */}
      {/* ================================================= */}

      <Modal
        visible={termsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setTermsModal(false)} >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.termsBox,
              { backgroundColor: theme.card },
            ]}>
            {/* Terms Header */}

            <View style={styles.modalHeader}>
              <Text
                style={[
                  styles.modalTitle,
                  { color: theme.text },
                ]} >
                Terms & Conditions
              </Text>

              <TouchableOpacity
                onPress={() => setTermsModal(false)}>
                <Ionicons
                  name="close"
                  size={25}
                  color={theme.text}/>
              </TouchableOpacity>
            </View>

            {/* Terms Content */}

            <ScrollView
              showsVerticalScrollIndicator={false}  >
              <Text
                style={[
                  styles.termsHeading,
                  { color: theme.text },
                ]} >
                1. Use of ZameenArt
              </Text>

              <Text
                style={[
                  styles.termsText,
                  { color: theme.subText },
                ]} >
                ZameenArt provides architectural design,
                property and project management related
                services. Users should provide accurate
                information when using the application.
              </Text>

              <Text
                style={[
                  styles.termsHeading,
                  { color: theme.text },
                ]} >
                2. Design & AI Services
              </Text>

              <Text
                style={[
                  styles.termsText,
                  { color: theme.subText },
                ]} >
                AI-generated designs are provided for
                planning and visualization purposes.
                Final construction decisions should be
                reviewed by a qualified architect or
                professional.
              </Text>

              <Text
                style={[
                  styles.termsHeading,
                  { color: theme.text },
                ]} >
                3. User Account
              </Text>

              <Text
                style={[
                  styles.termsText,
                  { color: theme.subText },
                ]} >
                Users are responsible for keeping their
                account information secure and for all
                activities performed through their account.
              </Text>

              <Text
                style={[
                  styles.termsHeading,
                  { color: theme.text },
                ]} >
                4. Privacy
              </Text>

              <Text
                style={[
                  styles.termsText,
                  { color: theme.subText },
                ]} >
                ZameenArt respects user privacy and aims to
                protect personal information provided through
                the application.
              </Text>

              <Text
                style={[
                  styles.termsHeading,
                  { color: theme.text },
                ]} >
                5. Changes to Terms
              </Text>

              <Text
                style={[
                  styles.termsText,
                  { color: theme.subText },
                ]}>
                ZameenArt may update these terms and
                conditions when necessary. Users will be
                informed of important changes through the
                application.
              </Text>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeTermsButton}
              onPress={() => setTermsModal(false)} >
              <Text style={styles.closeTermsText}>
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}


/* ================================================= */
/* STYLES */
/* ================================================= */

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 35,
  },

  header: {
    height: 65,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    marginTop: 18,
    marginBottom: 10,
  },

  card: {
    borderRadius: 15,
    paddingHorizontal: 15,
    elevation: 2,
  },

  settingRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
  },

  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },

  settingInfo: {
    flex: 1,
    marginLeft: 13,
    marginRight: 8,
  },

  settingTitle: {
    fontSize: 15,
    fontWeight: "600",
  },

  settingSubtitle: {
    fontSize: 12,
    marginTop: 4,
  },

  divider: {
    height: 1,
    marginLeft: 57,
  },

  version: {
    textAlign: "center",
    fontSize: 12,
    marginTop: 25,
  },

  /* ---------- MODAL ---------- */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 22,
  },

  modalBox: {
    width: "100%",
    borderRadius: 18,
    padding: 20,
  },

  termsBox: {
    width: "100%",
    maxHeight: "82%",
    borderRadius: 18,
    padding: 20,
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  modalTitle: {
    fontSize: 19,
    fontWeight: "700",
  },

  languageOption: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },

  languageLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  languageText: {
    fontSize: 16,
    marginLeft: 12,
  },

  termsHeading: {
    fontSize: 15,
    fontWeight: "700",
    marginTop: 13,
    marginBottom: 6,
  },

  termsText: {
    fontSize: 13,
    lineHeight: 20,
  },

  closeTermsButton: {
    height: 45,
    backgroundColor: "#6D4D35",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 15,
  },

  closeTermsText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});