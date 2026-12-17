// BankVerification.js

import React, { useState } from 'react';

import { SafeAreaView, View, TouchableOpacity, StyleSheet, StatusBar, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';
// import { supabase } from '../../Supabase';
import { supabase } from '../../Supabase';
import { useDispatch } from 'react-redux';
import { setProfileCompleted } from '../../redux/Slices/HomeDataSlice';


export default function BankVerification({ navigation }) {
  const dispatch = useDispatch();

  const [bankId, setBankId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);


  // =========================
  // CONTINUE / LOGIN
  // =========================

  const handleLogin = async () => {

    if (bankId.trim() === '' || password.trim() === '') {

      Alert.alert(
        'Missing Information',
        'Please enter your Bank ID and Password.'
      );

      return;
    }

    // The bank password is never saved in the app or database.
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from('profiles')
      .update({ bank_id: bankId.trim(), profile_completed: true })
      .eq('id', user?.id);

    if (error) {
      Alert.alert('Unable to save profile', error.message);
      return;
    }

    dispatch(setProfileCompleted(true));
  };
  return (
    <SafeAreaView style={styles.safeArea}>

      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F5EFE6" />


      <KeyboardAvoidingView
        style={styles.container}
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined} >

        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >


          {/* =========================
              BACKGROUND DECORATION
          ========================= */}

          <View style={styles.topCircle} />


          {/* =========================
              MAIN LOGIN CARD
          ========================= */}

          <View style={styles.card}>


            {/* Bank Icon */}

            <View style={styles.bankIcon}>

              <Text style={styles.bankIconText}>
                ⌂
              </Text>

            </View>


            {/* Title */}

            <Text style={styles.title}>
              Enter Bank ID
            </Text>


            {/* Subtitle */}

            <Text style={styles.subtitle}>
              Please enter your Bank ID and Password
            </Text>

            <Text style={styles.subtitle}>
              to continue securely.
            </Text>


            {/* Security Divider */}

            <View style={styles.securityRow}>

              <View style={styles.line} />

              <View style={styles.securityIcon}>

                <Text style={styles.lockSmall}>
                  🔒
                </Text>

              </View>

              <View style={styles.line} />

            </View>


            {/* =========================
                BANK ID
            ========================= */}

            <Text style={styles.label}>
              Bank ID
            </Text>


            <View style={styles.inputContainer}>

              <Text style={styles.inputIcon}>
                👤
              </Text>


              <LocalizedTextInput
                style={styles.input}
                placeholder="Enter your Bank ID"
                placeholderTextColor="#9AA1A0"
                value={bankId}
                onChangeText={setBankId}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="default"
              />

            </View>


            {/* =========================
                PASSWORD
            ========================= */}

            <Text style={styles.label}>
              Password
            </Text>


            <View style={styles.inputContainer}>

              <Text style={styles.inputIcon}>
                🔒
              </Text>


              <LocalizedTextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor="#9AA1A0"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />


              {/* Show / Hide Password */}

              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() =>
                  setShowPassword(!showPassword)
                }
              >

                <Text style={styles.eyeIcon}>
                  {showPassword
                    ? '👁️'
                    : '👁️‍🗨️'}
                </Text>

              </TouchableOpacity>

            </View>


            {/* =========================
                CONTINUE BUTTON
            ========================= */}

            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLogin}
              activeOpacity={0.8}
            >

              <Text style={styles.loginIcon}>
                🔒
              </Text>

              <Text style={styles.loginText}>
                Continue
              </Text>

            </TouchableOpacity>


            {/* OR Divider */}

            <View style={styles.orContainer}>

              <View style={styles.orLine} />

              <Text style={styles.orText}>
                or
              </Text>

              <View style={styles.orLine} />

            </View>


            {/* Security Message */}

            <View style={styles.safeMessage}>

              <Text style={styles.safeIcon}>
                🛡️
              </Text>

              <Text style={styles.safeText}>
                Your information is safe with us.
              </Text>

            </View>

          </View>


          {/* =========================
              HELP SECTION
          ========================= */}

          <View style={styles.helpContainer}>

            <View style={styles.helpIconContainer}>

              <Text style={styles.helpIcon}>
                🎧
              </Text>

            </View>


            <View style={styles.helpTextContainer}>

              <Text style={styles.helpTitle}>
                Need Help?
              </Text>

              <Text style={styles.helpDescription}>
                Contact our support team for assistance.
              </Text>

            </View>

          </View>


        </ScrollView>

      </KeyboardAvoidingView>

    </SafeAreaView>
  );
}


// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({

  safeArea: {
    flex: 1,
    backgroundColor: '#F5EFE6',
  },


  container: {
    flex: 1,
  },


  scrollContainer: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 30,
  },


  /* Background Decoration */

  topCircle: {
    position: 'absolute',

    top: -100,

    width: 600,
    height: 300,

    backgroundColor: '#c5ab95',

    borderBottomLeftRadius: 250,
    borderBottomRightRadius: 250,
  },


  /* Main Card */

  card: {
    marginTop:30,
    width: '90%',
    maxWidth: 500,

    backgroundColor: '#ffffff',

    borderRadius: 28,

    paddingHorizontal: 28,
    paddingVertical: 35,

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 8,
    },

    shadowOpacity: 0.08,
    shadowRadius: 15,

    elevation: 8,
  },


  /* Bank Icon */

  bankIcon: {
    width: 80,
    height: 80,

    alignSelf: 'center',

    justifyContent: 'center',
    alignItems: 'center',

    marginBottom: 8,
  },


  bankIconText: {
    fontSize: 60,
    color: '#6D4D35',
    fontWeight: 'bold',
  },


  /* Heading */

  title: {
    textAlign: 'center',

    fontSize: 32,

    fontWeight: '800',

    color: '#6D4D35',

    marginBottom: 6,
  },


  /* Subtitle */

  subtitle: {
    textAlign: 'center',

    fontSize: 15,

    color: '#666D6B',

    lineHeight: 23,
  },


  /* Security Divider */

  securityRow: {
    flexDirection: 'row',

    alignItems: 'center',

    marginVertical: 25,
  },


  line: {
    flex: 1,

    height: 1,

    backgroundColor: '#E1E6E4',
  },


  securityIcon: {
    width: 45,
    height: 45,

    borderRadius: 23,

    backgroundColor: '#F1F8F4',

    justifyContent: 'center',
    alignItems: 'center',

    marginHorizontal: 12,
  },


  lockSmall: {
    fontSize: 20,
  },


  /* Labels */

  label: {
    fontSize: 16,

    fontWeight: '700',

    color: '#252B29',

    marginBottom: 8,

    marginTop: 2,
  },


  /* Input */

  inputContainer: {
    width: '100%',

    height: 62,

    borderWidth: 1.5,

    borderColor: '#6D4D35',

    borderRadius: 12,

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 15,

    backgroundColor: '#ffffff',

    marginBottom: 20,
  },


  inputIcon: {
    fontSize: 21,

    marginRight: 12,
  },


  input: {
    flex: 1,

    height: '100%',

    fontSize: 16,

    color: '#222222',
  },


  /* Password Eye */

  eyeButton: {
    padding: 2,
  },


  eyeIcon: {
    fontSize: 12,
  },


  /* Continue Button */

  loginButton: {
    marginTop: 5,

    width: '100%',

    height: 62,

    borderRadius: 12,

    backgroundColor: '#6D4D35',

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    shadowColor: '#6D4D35',

    shadowOffset: {
      width: 0,
      height: 5,
    },

    shadowOpacity: 0.2,

    shadowRadius: 8,

    elevation: 5,
  },


  loginIcon: {
    fontSize: 20,

    marginRight: 10,
  },


  loginText: {
    color: '#FFFFFF',

    fontSize: 18,

    fontWeight: '800',
  },


  /* OR Divider */

  orContainer: {
    flexDirection: 'row',

    alignItems: 'center',

    marginVertical: 25,
  },


  orLine: {
    flex: 1,

    height: 1,

    backgroundColor: '#E1E6E4',
  },


  orText: {
    color: '#666D6B',

    fontSize: 15,

    marginHorizontal: 15,
  },


  /* Security Message */

  safeMessage: {
    flexDirection: 'row',

    justifyContent: 'center',

    alignItems: 'center',
  },


  safeIcon: {
    fontSize: 20,

    marginRight: 8,

    marginTop: 0,
  },


  safeText: {
    color: '#4E5955',

    fontSize: 14,
  },


  /* Help Section */

  helpContainer: {
    width: '100%',

    maxWidth: 500,

    flexDirection: 'row',

    alignItems: 'center',

    marginTop: 35,

    paddingHorizontal: 20,
  },


  helpIconContainer: {
    width: 55,
    height: 55,

    borderRadius: 28,

    backgroundColor: '#D8EBDD',

    justifyContent: 'center',
    alignItems: 'center',

    marginRight: 25,
  },


  helpIcon: {
    fontSize: 24,
  },


  helpTextContainer: {
    flex: 1,
  },


  helpTitle: {
    fontSize: 16,

    fontWeight: '800',

    color: '#6D4D35',

    marginBottom: 3,
  },


  helpDescription: {
    fontSize: 13,

    color: '#666D6B',
  },

});
