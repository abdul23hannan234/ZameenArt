import React, { useState } from 'react';
import {
  View,
  ImageBackground,
  Dimensions,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';
import { supabase } from '../../Supabase';

const { width, height } = Dimensions.get('window');

const Password = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState('email');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const normalizedEmail = email.trim().toLowerCase();

  const handleSendOtp = async () => {
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      Alert.alert('Enter a valid email', 'Use the email address registered to your account.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail);
      if (error) throw error;
      setStep('otp');
      Alert.alert('OTP sent', 'Check your email inbox and spam folder for the password reset code.');
    } catch (error) {
      Alert.alert('Could not send OTP', error.message || 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const continueFromOtp = () => {
    if (!/^\d{6}$/.test(otp.trim())) {
      Alert.alert('Enter 6-digit OTP', 'Type the 6 digit code sent to your email.');
      return;
    }
    setStep('password');
  };

  const handleUpdatePassword = async () => {
    const token = otp.trim();
    if (newPassword.length < 8) {
      Alert.alert('Password too short', 'Choose a password with at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Enter the same new password in both fields.');
      return;
    }

    setIsSubmitting(true);
    let recoverySessionCreated = false;
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: normalizedEmail,
        token,
        type: 'recovery',
      });
      if (error) throw error;
      recoverySessionCreated = true;

      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;

      // A recovery OTP signs the user in. Sign out after updating so the app's
      // root navigator returns to its normal login flow.
      await supabase.auth.signOut();
      Alert.alert('Password updated', 'You can now sign in using your new password.');
    } catch (error) {
      if (recoverySessionCreated) {
        await supabase.auth.signOut();
        Alert.alert('Could not update password', error.message || 'Request a new OTP and try again.');
      } else {
        Alert.alert('OTP could not be verified', error.message || 'Check the code and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const titles = {
    email: ['Forgot password?', 'Enter your account email and we’ll send a one-time code.'],
    otp: ['Verify your email', `Enter the 6 digit OTP sent to ${normalizedEmail}.`],
    password: ['Set a new password', 'Choose and confirm your new password.'],
  };
  const [title, subtitle] = titles[step];

  return (
    <View style={styles.root}>
      <ImageBackground
        source={require('../../assets/images/bg image.png')}
        resizeMode="cover"
        style={styles.background}
      >
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.subtitle}>{subtitle}</Text>

              {step === 'email' && (
                <LocalizedTextInput
                  style={styles.input}
                  placeholder="Enter email"
                  placeholderTextColor="#666"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  value={email}
                  onChangeText={setEmail}
                />
              )}

              {step === 'otp' && (
                <>
                  <LocalizedTextInput
                    style={styles.input}
                    placeholder="6-digit OTP"
                    placeholderTextColor="#666"
                    keyboardType="number-pad"
                    autoCapitalize="none"
                    maxLength={6}
                    autoComplete="one-time-code"
                    value={otp}
                    onChangeText={(value) => setOtp(value.replace(/\D/g, '').slice(0, 6))}
                  />
                  <TouchableOpacity onPress={handleSendOtp} disabled={isSubmitting}>
                    <Text style={styles.secondaryAction}>Resend OTP</Text>
                  </TouchableOpacity>
                </>
              )}

              {step === 'password' && (
                <>
                  <LocalizedTextInput
                    style={styles.input}
                    placeholder="New password (8+ characters)"
                    placeholderTextColor="#666"
                    secureTextEntry
                    autoCapitalize="none"
                    value={newPassword}
                    onChangeText={setNewPassword}
                  />
                  <LocalizedTextInput
                    style={[styles.input, styles.secondInput]}
                    placeholder="Confirm new password"
                    placeholderTextColor="#666"
                    secureTextEntry
                    autoCapitalize="none"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                  />
                </>
              )}

              <TouchableOpacity
                onPress={step === 'email' ? handleSendOtp : step === 'otp' ? continueFromOtp : handleUpdatePassword}
                disabled={isSubmitting}
                style={[styles.button, isSubmitting && styles.buttonDisabled]}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.buttonText}>
                    {step === 'email' ? 'Send OTP' : step === 'otp' ? 'Continue' : 'Save new password'}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => step === 'password' ? setStep('otp') : step === 'otp' ? setStep('email') : navigation.navigate('Login')}>
                <Text style={styles.backAction}>{step === 'email' ? 'Back to login' : 'Back'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </ImageBackground>
    </View>
  );
};

export default Password;

const styles = StyleSheet.create({
  root: { flex: 1 },
  background: { width, height, flex: 1 },
  container: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    borderColor: 'rgba(255, 255, 255, 0.62)',
    borderWidth: 1,
    borderRadius: 15,
    padding: 22,
    width: '100%',
    shadowColor: '#1d2630',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 22,
    elevation: 10,
  },
  title: { color: '#6D4D35', fontSize: 24, fontWeight: 'bold', textAlign: 'center' },
  subtitle: { color: '#444', fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 8, marginBottom: 14 },
  input: {
    width: '100%',
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: '#6D4D35',
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#222',
    marginTop: 10,
  },
  secondInput: { marginTop: 12 },
  button: { backgroundColor: '#6D4D35', padding: 15, borderRadius: 10, marginTop: 18, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  buttonDisabled: { opacity: 0.7 },
  secondaryAction: { color: '#6D4D35', textAlign: 'right', fontWeight: '600', marginTop: 12 },
  backAction: { color: '#6D4D35', textAlign: 'center', fontWeight: '600', marginTop: 18 },
});
