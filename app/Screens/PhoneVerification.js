// phoneverification.js

import React, { useState, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';
import { supabase } from '../../Supabase';
import { Ionicons } from '@expo/vector-icons';

const PhoneVerification = ({ navigation }) => {
  const [fullName, setFullName] = useState('');
  const [surname, setSurname] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  // ScrollView reference
  const scrollViewRef = useRef(null);

  // ==============================
  // NEXT BUTTON
  // ==============================
  const handleNext = () => {
    if (!fullName.trim()) {
      alert('Please enter your full name');
      return;
    }

    if (!surname.trim()) {
      alert('Please enter your surname');
      return;
    }

    if (!/^03\d{9}$/.test(phoneNumber)) {
      alert('Enter exactly 11 digits starting with 03.');
      return;
    }

    // CNIC Verification page open hoga
    navigation.navigate('SelectID');
  };

  // ==============================
  // BACK BUTTON
  // ==============================
  const handleBack = () => {
    if (navigation) {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>

      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
      />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >

        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={true}
        >

          {/* ==============================
              BACK BUTTON
          ============================== */}

          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBack}
            activeOpacity={0.7}
          >
            <Ionicons
              name="arrow-back"
              size={34}
              color="#4B2615"
            />
          </TouchableOpacity>


          {/* ==============================
              HEADING SECTION
          ============================== */}

          <View style={styles.headingContainer}>

            <Text style={styles.title}>
              Let’s Get Started
            </Text>

            <Text style={styles.subtitle}>
              Please enter your details to continue
            </Text>

          </View>


          {/* ==============================
              FORM CARD
          ============================== */}

          <View style={styles.formCard}>

            {/* ==============================
                FULL NAME
            ============================== */}

            <View style={styles.inputSection}>

              <Text style={styles.label}>
                Full Name
              </Text>

              <View style={styles.inputContainer}>

                <Ionicons
                  name="person-outline"
                  size={28}
                  color="#4B2615"
                  style={styles.inputIcon}
                />

                <LocalizedTextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  placeholderTextColor="#777777"
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                  returnKeyType="next"
                />

              </View>

            </View>


            {/* ==============================
                SURNAME
            ============================== */}

            <View style={styles.inputSection}>

              <Text style={styles.label}>
                Surname
              </Text>

              <View style={styles.inputContainer}>

                <Ionicons
                  name="person-outline"
                  size={28}
                  color="#4B2615"
                  style={styles.inputIcon}
                />

                <LocalizedTextInput
                  style={styles.input}
                  placeholder="Enter your surname"
                  placeholderTextColor="#777777"
                  value={surname}
                  onChangeText={setSurname}
                  autoCapitalize="words"
                  returnKeyType="next"
                />

              </View>

            </View>


            {/* ==============================
                PHONE NUMBER
            ============================== */}

            <View style={styles.inputSectionLast}>

              <Text style={styles.label}>
                Phone Number
              </Text>

              <View style={styles.inputContainer}>

                <Ionicons
                  name="call-outline"
                  size={28}
                  color="#4B2615"
                  style={styles.inputIcon}
                />

                <LocalizedTextInput
                  style={styles.input}
                  placeholder="Enter your phone number"
                  placeholderTextColor="#777777"
                  value={phoneNumber}
                  onChangeText={(value) => setPhoneNumber(value.replace(/\D/g, '').slice(0, 11))}
                  keyboardType="number-pad"
                  maxLength={11}
                  returnKeyType="done"

                  // Phone field focus hone par
                  // screen automatically neeche scroll hogi
                  onFocus={() => {
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({
                        animated: true,
                      });
                    }, 400);
                  }}
                />

              </View>

            </View>

          </View>


          {/* ==============================
              BOTTOM AREA
          ============================== */}

          <View style={styles.bottomArea}>

            {/* ==============================
                CONTINUE BUTTON
            ============================== */}

            <TouchableOpacity
              style={styles.nextButton}
              onPress={handleNext}
              activeOpacity={0.8}
            >

              <Text style={styles.nextText}>
                Continue
              </Text>

              <Ionicons
                name="arrow-forward"
                size={34}
                color="#FFFFFF"
                style={styles.nextIcon}
              />

            </TouchableOpacity>

          </View>

        </ScrollView>

      </KeyboardAvoidingView>

    </SafeAreaView>
  );
};

export default PhoneVerification;


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  // ==============================
  // MAIN SCREEN
  // ==============================

  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },


  // ==============================
  // KEYBOARD VIEW
  // ==============================

  keyboardView: {
    flex: 1,
  },


  // ==============================
  // SCROLL VIEW
  // ==============================

  scrollContainer: {
    flexGrow: 1,

    paddingHorizontal: 42,

    paddingTop: 10,

    // Extra space at bottom
    // so phone field can move above keyboard
    paddingBottom: 80,
  },


  // ==============================
  // BACK BUTTON
  // ==============================

  backButton: {
    width: 25,
    height: 25,

    justifyContent: 'center',

    alignItems: 'flex-start',

    marginTop: 5,
  },


  // ==============================
  // HEADING
  // ==============================

  headingContainer: {
    marginTop: 12,

    marginBottom: 12,
  },


  title: {
    fontSize: 45,

    fontWeight: '700',

    color: '#4B2615',

    letterSpacing: -0.8,
  },


  subtitle: {
    fontSize: 14,

    color: '#777777',

    marginTop: 10,

    fontWeight: '100',
  },


  // ==============================
  // FORM CARD
  // ==============================

  formCard: {
    backgroundColor: '#FFFFFF',

    borderRadius: 20,

    paddingHorizontal: 26,

    paddingTop: 22,

    paddingBottom: 25,

    marginBottom: 20,

    // iOS Shadow
    shadowColor: '#000000',

    shadowOffset: {
      width: 0,
      height: 7,
    },

    shadowOpacity: 0.10,

    shadowRadius: 15,

    // Android Shadow
    elevation: 6,
  },


  // ==============================
  // INPUT SECTION
  // ==============================

  inputSection: {
    marginBottom: 39,
  },


  inputSectionLast: {
    marginBottom: 0,
  },


  // ==============================
  // LABEL
  // ==============================

  label: {
    fontSize: 20,

    color: '#111111',

    fontWeight: '600',

    marginBottom: 15,
  },


  // ==============================
  // INPUT BOX
  // ==============================

  inputContainer: {
    height: 50,

    borderWidth: 1,

    borderColor: '#D5D5D5',

    borderRadius: 10,

    flexDirection: 'row',

    alignItems: 'center',

    paddingHorizontal: 10,

    backgroundColor: '#FFFFFF',
  },


  // ==============================
  // INPUT ICON
  // ==============================

  inputIcon: {
    marginRight: 15,
  },


  // ==============================
  // TEXT INPUT
  // ==============================

  input: {
    flex: 1,

    height: 50,

    fontSize: 12,

    color: '#222222',

    paddingVertical: 0,
  },


  // ==============================
  // BOTTOM AREA
  // ==============================

  bottomArea: {
    justifyContent: 'flex-end',

    paddingTop: 50,
  },


  // ==============================
  // CONTINUE BUTTON
  // ==============================

  nextButton: {
    height: 70,

    backgroundColor: '#4B2615',

    borderRadius: 15,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    position: 'relative',

    marginBottom: 20,
  },


  // ==============================
  // CONTINUE TEXT
  // ==============================

  nextText: {
    color: '#FFFFFF',

    fontSize: 30,

    fontWeight: '500',

    textAlign: 'center',
  },


  // ==============================
  // ARROW
  // ==============================

  nextIcon: {
    position: 'absolute',

    right: 30,
  },

});
