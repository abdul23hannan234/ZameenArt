import React, { useState } from "react";
import { View, TouchableOpacity, StyleSheet, SafeAreaView, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { supabase } from '../../Supabase';

export default function CNICVerification({ navigation }) {
  const [cnic, setCnic] = useState("");
  const [saving, setSaving] = useState(false);

  // CNIC format: XXXXX-XXXXXXX-X
  const formatCNIC = (text) => {
    // Remove everything except numbers
    let numbers = text.replace(/\D/g, "");

    // Maximum 13 digits
    numbers = numbers.substring(0, 13);

    let formatted = numbers;

    if (numbers.length > 5) {
      formatted =
        numbers.substring(0, 5) +
        "-" +
        numbers.substring(5);
    }

    if (numbers.length > 12) {
      formatted =
        numbers.substring(0, 5) +
        "-" +
        numbers.substring(5, 12) +
        "-" +
        numbers.substring(12, 13);
    }

    setCnic(formatted);
  };

  const handleContinue = async () => {
    if (cnic.length !== 15) {
      alert("Please enter a valid CNIC number.");
      return;
    }

    try {
      setSaving(true);

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        alert("Unable to find logged in user.");
        setSaving(false);
        return;
      }

      // Ye pehli screen hai jahan architect_profile ka row
      // create hota hai, isliye update ki jagah upsert use kiya hai
      const { error } = await supabase
        .from('architect_profile')
        .upsert(
          { id: user.id, cnic_no: cnic },
          { onConflict: 'id' }
        );

      setSaving(false);

      if (error) {
        alert(`Unable to save CNIC: ${error.message}`);
        return;
      }

      navigation.navigate('CNICImage');
    } catch (error) {
      setSaving(false);
      console.log("CNIC Save Error:", error);
      alert("Unable to save CNIC. Please try again.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.8}
            onPress={() => {
              if (navigation) {
                navigation.goBack();
              }
            }}
          >
            <Ionicons
              name="chevron-back"
              size={28}
              color='#6D4D35'
            />
          </TouchableOpacity>

          {/* Illustration */}
          <View style={styles.illustrationContainer}>

            {/* Background Circle */}
            <View style={styles.backgroundCircle} />

            {/* CNIC Card */}
            <View style={styles.cnicCard}>

              {/* Profile Picture */}
              <View style={styles.profileBox}>
                <Ionicons
                  name="person"
                  size={42}
                  color='#e0ba87'
                />
              </View>

              {/* CNIC Lines */}
              <View style={styles.cnicLines}>
                <View style={styles.lineLong} />
                <View style={styles.lineMedium} />
                <View style={styles.lineShort} />
                <View style={styles.lineMedium} />
              </View>

              {/* Pakistan Flag */}
              <View style={styles.flagContainer}>
                <View style={styles.greenFlag}>
                  <View style={styles.flagCircle}>
                    <View style={styles.flagStar} />
                  </View>
                </View>
              </View>

              {/* Shield */}
              <View style={styles.shield}>
                <Ionicons
                  name="checkmark"
                  size={32}
                  color="#FFFFFF"/>
              </View>
            </View>

            {/* Decorative dots */}
            <View style={styles.dotOne} />
            <View style={styles.dotTwo} />
            <View style={styles.dotThree} />

            {/* Sparkles */}
            <Text style={styles.sparkleOne}>✦</Text>
            <Text style={styles.sparkleTwo}>✦</Text>
          </View>

          {/* Heading */}
          <Text style={styles.title}>
            Verify Your Identity
          </Text>

          <Text style={styles.subtitle}>
            Please enter your CNIC number to{"\n"}
            verify your identity.
          </Text>

          {/* CNIC Label */}
          <Text style={styles.inputLabel}>
            CNIC Number
          </Text>

          {/* CNIC Input */}
          <View style={styles.inputContainer}>

            <View style={styles.inputIconContainer}>
              <MaterialCommunityIcons
                name="card-account-details-outline"
                size={28}
                color='#6D4D35'/>
            </View>

            <LocalizedTextInput
              style={styles.input}
              value={cnic}
              onChangeText={formatCNIC}
              placeholder="XXXXX-XXXXXXX-X"
              placeholderTextColor="#e0ba87"
              keyboardType="numeric"
              maxLength={15}
              returnKeyType="done" />
          </View>

          {/* Security Card */}
          <View style={styles.securityCard}>

            <View style={styles.securityIcon}>
              <Ionicons
                name="lock-closed"
                size={25}
                color='#6D4D35' />
            </View>

            <View style={styles.securityTextContainer}>
              <Text style={styles.securityTitle}>
                Your Information is Safe
              </Text>

              <Text style={styles.securityDescription}>
                Your CNIC information is securely
                {"\n"}
                protected and will not be shared.
              </Text>
            </View>
          </View>

          {/* Continue Button */}
          <TouchableOpacity
            style={[
              styles.continueButton,
              cnic.length === 15
                ? styles.buttonActive
                : styles.buttonInactive,
            ]}
            activeOpacity={0.85}
            disabled={saving}
            onPress={handleContinue}>

            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.continueText}>
                  Continue
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={28}
                  color="#FFFFFF"/>
              </>
            )}
          </TouchableOpacity>

          {/* Support */}
          <View style={styles.supportContainer}>
            <Text style={styles.supportText}>
              Need help?{" "}
            </Text>

            <TouchableOpacity>
              <Text style={styles.supportLink}>
                Contact Support
              </Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Decorative Area */}
          <View style={styles.bottomDecoration}>

            <View style={styles.houseOne}>
              <View style={styles.roofOne} />
              <View style={styles.houseBody}>
                <View style={styles.window} />
                <View style={styles.door} />
              </View>
            </View>

            <View style={styles.houseTwo}>
              <View style={styles.roofTwo} />
              <View style={styles.houseBodyTwo}>
                <View style={styles.window} />
              </View>
            </View>

            <View style={styles.treeOne}>
              <View style={styles.treeTop} />
              <View style={styles.treeTrunk} />
            </View>

            <View style={styles.treeTwo}>
              <View style={styles.treeTop} />
              <View style={styles.treeTrunk} />
            </View>

          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* =====================================================
   STYLES
===================================================== */

const styles = StyleSheet.create({

  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  container: {
    flexGrow: 1,
    paddingHorizontal: 30,
    paddingTop: 15,
    paddingBottom: 35,
    backgroundColor: "#FFFFFF",
  },

  /* ================= BACK BUTTON ================= */

  backButton: {
    width: 58,
    height: 58,
    borderRadius: 30,
    backgroundColor: "#FFFFFF",

    justifyContent: "center",
    alignItems: "center",

    shadowColor: "#6D4D35",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.12,
    shadowRadius: 12,

    elevation: 5,

    marginBottom: 15,
  },

  /* ================= ILLUSTRATION ================= */

  illustrationContainer: {
    height: 280,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",

    position: "relative",

    marginTop: 5,
    marginBottom: 10,
  },

  backgroundCircle: {
    position: "absolute",

    width: 210,
    height: 210,

    borderRadius: 105,

    backgroundColor: '#e0ba87',
  },

  /* CNIC CARD */

  cnicCard: {
    width: 270,
    height: 155,

    backgroundColor: "#FFFFFF",

    borderRadius: 16,

    borderWidth: 3,
    borderColor:'#6D4D35',

    position: "relative",

    shadowColor: '#6D4D35',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.18,
    shadowRadius: 12,

    elevation: 8,
  },

  profileBox: {
    position: "absolute",

    left: 18,
    top: 37,

    width: 68,
    height: 72,

    borderRadius: 8,

    backgroundColor: '#6D4D35',

    justifyContent: "center",
    alignItems: "center",
  },

  cnicLines: {
    position: "absolute",

    left: 105,
    top: 38,
  },

  lineLong: {
    width: 90,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#138A51",
    marginBottom: 11,
  },

  lineMedium: {
    width: 70,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#138A51",
    marginBottom: 11,
  },

  lineShort: {
    width: 48,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#138A51",
    marginBottom: 11,
  },

  /* PAKISTAN FLAG */

  flagContainer: {
    position: "absolute",
    right: 18,
    top: 18,
  },

  greenFlag: {
    width: 38,
    height: 27,
    backgroundColor: "#138A51",

    justifyContent: "center",
    alignItems: "center",

    borderRadius: 2,
  },

  flagCircle: {
    width: 13,
    height: 13,
    borderRadius: 7,

    borderWidth: 2,
    borderColor: "#FFFFFF",

    marginLeft: 3,
  },

  flagStar: {
    position: "absolute",
    width: 3,
    height: 3,

    backgroundColor: "#FFFFFF",

    right: -4,
    top: 1,
  },

  /* SHIELD */

  shield: {
    position: "absolute",

    right: -25,
    bottom: -28,

    width: 70,
    height: 80,

    backgroundColor: '#6D4D35',

    borderRadius: 18,

    justifyContent: "center",
    alignItems: "center",

    shadowColor: '#6D4D35',
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,

    elevation: 7,
  },

  dotOne: {
    position: "absolute",

    width: 8,
    height: 8,

    borderRadius: 4,

    backgroundColor: '#6D4D35',

    left: 42,
    top: 55,
  },

  dotTwo: {
    position: "absolute",

    width: 7,
    height: 7,

    borderRadius: 4,

    backgroundColor: '#6D4D35',

    right: 30,
    bottom: 40,
  },

  dotThree: {
    position: "absolute",

    width: 6,
    height: 6,

    borderRadius: 3,

    backgroundColor: '#6D4D35',

    left: 70,
    bottom: 55,
  },

  sparkleOne: {
    position: "absolute",

    left: 25,
    bottom: 80,

    color: '#6D4D35',

    fontSize: 27,
  },

  sparkleTwo: {
    position: "absolute",

    right: 40,
    top: 35,

    color: '#6D4D35',

    fontSize: 24,
  },

  /* ================= TITLE ================= */

  title: {
    fontSize: 32,
    fontWeight: "700",

    color: '#6D4D35',

    textAlign: "center",

    marginTop: 10,
  },

  subtitle: {
    fontSize: 17,

    lineHeight: 28,

    color: "#4b3a1b",

    textAlign: "center",

    marginTop: 10,
    marginBottom: 35,
  },

  /* ================= INPUT ================= */

  inputLabel: {
    fontSize: 17,

    fontWeight: "700",

    color: '#6D4D35',

    marginBottom: 10,
  },

  inputContainer: {
    height: 68,

    width: "100%",

    borderWidth: 1.7,
    borderColor:'#6D4D35',

    borderRadius: 17,

    flexDirection: "row",

    alignItems: "center",

    backgroundColor: "#FFFFFF",

    marginBottom: 22,
  },

  inputIconContainer: {
    width: 62,
    height: "65%",

    borderRightWidth: 1,

    borderRightColor: "#e0ba87",

    justifyContent: "center",
    alignItems: "center",
  },

  input: {
    flex: 1,

    height: "100%",

    paddingHorizontal: 18,

    fontSize: 19,

    color: '#6D4D35',

    letterSpacing: 1,
  },

  /* ================= SECURITY CARD ================= */

  securityCard: {
    width: "100%",

    minHeight: 115,

    borderRadius: 22,

    backgroundColor: "#e0ba87",

    flexDirection: "row",

    alignItems: "center",

    paddingHorizontal: 16,
    paddingVertical: 18,

    marginBottom: 30,
  },

  securityIcon: {
    width: 58,
    height: 58,

    borderRadius: 30,

    backgroundColor: "#c7a55d",

    justifyContent: "center",
    alignItems: "center",

    marginRight: 15,
  },

  securityTextContainer: {
    flex: 1,
  },

  securityTitle: {
    fontSize: 17,

    fontWeight: "700",

    color: '#6D4D35',

    marginBottom: 6,
  },

  securityDescription: {
    fontSize: 14.5,

    lineHeight: 22,

    color: "#443409",
  },

  /* ================= CONTINUE BUTTON ================= */

  continueButton: {
    width: "100%",
    height: 67,

    borderRadius: 17,

    flexDirection: "row",

    alignItems: "center",
    justifyContent: "center",

    marginBottom: 28,

    paddingHorizontal: 25,
  },

  buttonActive: {
    backgroundColor: '#6D4D35',

    shadowColor: '#6D4D35',

    shadowOffset: {
      width: 0,
      height: 7,
    },

    shadowOpacity: 0.25,

    shadowRadius: 10,

    elevation: 7,
  },

  buttonInactive: {
    backgroundColor: '#6D4D35',
  },

  continueText: {
    color: "#FFFFFF",

    fontSize: 20,

    fontWeight: "700",

    marginRight: 30,
  },

  /* ================= SUPPORT ================= */

  supportContainer: {
    flexDirection: "row",

    justifyContent: "center",
    alignItems: "center",

    marginBottom: 25,
  },

  supportText: {
    fontSize: 16,

    color: '#6D4D35',
  },

  supportLink: {
    fontSize: 16,

    color:'#6D4D35',

    fontWeight: "600",
  },

  /* ================= BOTTOM DECORATION ================= */

  bottomDecoration: {
    height: 95,

    width: "100%",

    position: "relative",

    opacity: 0.45,

    marginTop: 10,
  },

  houseOne: {
    position: "absolute",

    left: 25,
    bottom: 8,
  },

  roofOne: {
    width: 0,
    height: 0,

    borderLeftWidth: 32,
    borderRightWidth: 32,
    borderBottomWidth: 32,

    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: '#6D4D35',
  },

  houseBody: {
    width: 64,
    height: 45,

    backgroundColor: '#6D4D35',

    justifyContent: "center",
    alignItems: "center",
  },

  window: {
    width: 13,
    height: 13,

    backgroundColor: "#FFFFFF",

    borderWidth: 1,
    borderColor: '#6D4D35',
  },

  door: {
    position: "absolute",

    bottom: 0,

    width: 14,
    height: 25,

    backgroundColor: '#6D4D35',
  },

  houseTwo: {
    position: "absolute",

    right: 15,
    bottom: 5,
  },

  roofTwo: {
    width: 0,
    height: 0,

    borderLeftWidth: 38,
    borderRightWidth: 38,
    borderBottomWidth: 38,

    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor:'#6D4D35',
  },

  houseBodyTwo: {
    width: 76,
    height: 48,

    backgroundColor: "#6D4D35",

    justifyContent: "center",
    alignItems: "center",
  },

  treeOne: {
    position: "absolute",

    left: 110,
    bottom: 8,

    alignItems: "center",
  },

  treeTwo: {
    position: "absolute",

    right: 100,
    bottom: 8,

    alignItems: "center",
  },

  treeTop: {
    width: 34,
    height: 34,

    borderRadius: 20,

    backgroundColor:'#6D4D35',
  },

  treeTrunk: {
    width: 6,
    height: 25,

    backgroundColor: '#6D4D35',
  },
});