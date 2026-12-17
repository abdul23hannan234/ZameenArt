import React, { useState } from 'react';
import { View, TouchableOpacity, ImageBackground, StyleSheet, Dimensions } from 'react-native';
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';

const { width, height } = Dimensions.get('window');

const Verification = ({ navigation }) => {

  const [code, setCode] = useState('');

  // Verify Function
  const handleVerify = () => {
    if (code.trim() === '') {
      alert('Please enter verification code');
      return;
    }

    navigation.navigate('CreatePassword');
  };

  return (
    <View style={{ flex: 1 }}>
      <ImageBackground
        source={require('../../assets/images/bg image.png')}
        resizeMode="cover"
        style={{ width, height }}
      >
        <View style={styles.overlay}>

          <Text style={styles.title}>
            Verification Code
          </Text>

          <Text style={styles.subText}>
            Enter the 4-digit code sent to your email
          </Text>

          <View style={styles.form}>

            {/* Verification Input */}
            <LocalizedTextInput
              style={styles.input}
              placeholder="Enter Code"
              placeholderTextColor="#555"
              keyboardType="numeric"
              maxLength={4}
              value={code}
              onChangeText={setCode}
            />

            {/* Verify Button */}
            <TouchableOpacity
              onPress={handleVerify}
              style={styles.button}
            >
              <Text style={styles.buttonText}>
                Verify
              </Text>
            </TouchableOpacity>

            {/* Resend Code */}
            <TouchableOpacity>
              <Text style={styles.resend}>
                Didn&apos;t receive code? Resend
              </Text>
            </TouchableOpacity>

          </View>
        </View>
      </ImageBackground>
    </View>
  );
};

export default Verification;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },

  title: {
    textAlign: 'center',
    fontSize: 28,
    fontWeight: 'bold',
    color: '#6D4D35',
    marginBottom: 10,
  },

  subText: {
    textAlign: 'center',
    color: '#fff',
    fontSize: 16,
    marginBottom: 25,
  },

  form: {
    backgroundColor: 'rgba(149, 162, 189, 0.15)',
    borderRadius: 15,
    padding: 20,
  },

  input: {
    width: '100%',
    height: 55,
    borderWidth: 2,
    borderColor: '#6D4D35',
    borderRadius: 10,
    backgroundColor: '#fff',
    textAlign: 'center',
    fontSize: 16,
    marginTop: 10,
  },

  button: {
    backgroundColor: '#6D4D35',
    padding: 14,
    borderRadius: 10,
    marginTop: 25,
    alignItems: 'center',
  },

  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },

  resend: {
    textAlign: 'center',
    marginTop: 20,
    color: '#fff',
    fontSize: 15,
  },
});
