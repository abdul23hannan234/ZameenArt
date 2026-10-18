import { View, TextInput, ImageBackground, Dimensions, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import Text from './ThemedText';
import React, { useState } from 'react';
import { supabase } from '../../Supabase'

const { width, height } = Dimensions.get('window');

const Password = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePasswordReset = async () => {
    if (!email.trim()) {
      Alert.alert('Missing email', 'Enter the email address for your account.');
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
    setIsSubmitting(false);

    if (error) {
      Alert.alert('Could not send reset email', error.message);
      return;
    }

    Alert.alert('Check your inbox', 'If an account exists, Supabase will send a password-reset link.');
  };

  return (
    <View style={{ flex: 1 }}>
      <ImageBackground
        source={require('../../assets/images/bg image.png')}
        resizeMode="cover"
        style={{ width: width, height: height }}
      >
        <View style={styles.container}>

          <View style={styles.form}>

            <TextInput
              style={styles.input}
              placeholder="Enter Email"
              placeholderTextColor="#555"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
            />

            <TouchableOpacity
              onPress={handlePasswordReset}
              disabled={isSubmitting}
              style={[styles.button, isSubmitting && styles.buttonDisabled]}
            >
              {isSubmitting ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>Send reset email</Text>}
            </TouchableOpacity>

          </View>

        </View>
      </ImageBackground>
    </View>
  );
};

export default Password;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  form: {
    backgroundColor: 'rgba(149, 162, 189, 0.15)',
    borderRadius: 15,
    padding: 20,
    width: '90%',
  },

  input: {
    width: '100%',
    height: 55,
    borderWidth: 2,
    borderColor: '#6D4D35',
    backgroundColor: '#f4f6f8',
    borderRadius: 10,
    paddingLeft: 10,
  },

  button: {
    backgroundColor: '#6D4D35',
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
    alignItems: 'center',
  },

  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },

  buttonDisabled: {
    opacity: 0.7,
  },
});
