import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, Dimensions, ImageBackground, Alert, ActivityIndicator, ScrollView } from 'react-native';
import Text from './ThemedText';
import { useDispatch } from 'react-redux';
import { setUser, setRole } from '../../redux/Slices/HomeDataSlice';
import { supabase } from '@/Supabase';
const { width, height } = Dimensions.get('window');

const Signup = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const role = route?.params?.role; // "client" ya "architect", SelectID se aaya hai

  const [fullName, setFullName] = useState('');
  const [surname, setSurname] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const showError = (title, message) => {
    setErrorMsg(`${title}: ${message}`);
    console.log(`[Signup] ${title}:`, message);
    Alert.alert(title, message);
  };

  const handleSignup = async () => {
    setErrorMsg('');

    if (!role) {
      showError('Role missing', 'Please go back and choose Client or Architect first.');
      return;
    }

    if (
      !fullName.trim() ||
      !surname.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !password) {
      showError('Missing details', 'Please fill in every field.');
      return;}

    if (!/^03\d{9}$/.test(phone)) {
      showError('Invalid phone number', 'Enter exactly 11 digits starting with 03.');
      return;
    }
    const hasLowercase = /[a-z]/.test(password);
    const hasUppercase = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialCharacter = /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/.test(password);

    if (
      password.length < 22 ||
      !hasLowercase ||
      !hasUppercase ||
      !hasNumber ||
      !hasSpecialCharacter
    ) {
      showError(
        'Invalid password',
        'Use at least 22 characters, including an uppercase letter, a lowercase letter, a number, and a special character.'
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password: password,
        options: {
          data: {
            full_name: fullName.trim(),
            surname: surname.trim(),
            phone: phone.trim(),
            role: role, // metadata mein bhi rakh rahe hain (backup ke tor par)
          },},
      });

      console.log('[Signup] raw response:', JSON.stringify({ data, error }, null, 2));

      if (error) {
        showError('Signup failed', `${error.message} (status: ${error.status ?? 'n/a'}, code: ${error.code ?? 'n/a'})`);
        return;}

      if (!data.user) {
        showError('Signup failed', 'Account could not be created.');
        return;
      }

      if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        showError('Account already exists', 'This email is already registered. Try logging in instead.');
        return;
      }

      if (data.session) {
        // Save account fields to users; profiles only stores the display name
        // and avatar in the current database schema.
        const { error: insertError } = await supabase
          .from('users')
          .upsert({
            id: data.user.id,
            full_name: fullName.trim(),
            surname: surname.trim(),
            phone: phone.trim(),
            email: email.trim().toLowerCase(),
            role: role,
          }, { onConflict: 'id' });

        if (insertError) {
          console.log('[Signup] users table insert error:', insertError);
          showError(
            'Profile save failed',
            `${insertError.message}. Aapka account ban gaya hai, lekin profile save nahi ho saki.`
          );
          return;
        }

        dispatch(setUser(data.user));
        dispatch(setRole(role));

        // RootNavigator observes this Redux state and mounts Client or
        // Architect stack. Direct navigation is intentionally avoided because
        // MainTab/Amaintab are not routes inside AuthStack.
      } else {
        showError(
          'Email confirmation is enabled',
          'Your account was created. Confirm the email, then log in. For immediate navigation after signup, turn off Confirm email in Supabase Authentication > Providers > Email.'
        );
      }
    } catch (error) {
      console.log('[Signup] unexpected error:', error);
      showError(
        'Signup failed',
        'Please check your internet connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    } };
  return (
    <ImageBackground
      source={require('../../assets/images/bg image.png')}
      resizeMode="cover"
      style={styles.background} >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create your account</Text>

        <View style={styles.form}>
          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          <TextInput
            style={styles.input}
            placeholder="First name"
            placeholderTextColor="#555"
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"/>
          <TextInput
            style={styles.input}
            placeholder="Surname"
            placeholderTextColor="#555"
            value={surname}
            onChangeText={setSurname}
            autoCapitalize="words" />
          <TextInput
            style={styles.input}
            placeholder="Phone number"
            placeholderTextColor="#555"
            value={phone}
            onChangeText={(value) => setPhone(value.replace(/\D/g, '').slice(0, 11))}
            keyboardType="number-pad"
            maxLength={11} />

          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor="#555"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false} />

          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Create password"
              placeholderTextColor="#555"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!isPasswordVisible} />
            <TouchableOpacity
              style={styles.passwordVisibilityButton}
              onPress={() => setIsPasswordVisible((visible) => !visible)}
              accessibilityRole="button"
              accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}>
              <Text style={styles.passwordVisibilityText}>
                {isPasswordVisible ? 'Hide' : 'Show'}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.passwordHint}>
            Password must be 22+ characters and include uppercase, lowercase, number, and special character.
          </Text>

          <TouchableOpacity
            style={[
              styles.signupBtn,
              isSubmitting && styles.buttonDisabled ]}
            onPress={handleSignup}
            disabled={isSubmitting}>
            {isSubmitting ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.signupText}>Sign up</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginBtn}
            onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginText}>
              Already have an account? Login
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ImageBackground>
  );
};

export default Signup;
const styles = StyleSheet.create({
  background: {
    width,
    height,
    flex: 1
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 36
  },
  title: {
    color: '#6D4D35',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 28,
    marginBottom: 15
  },
  form: {
    backgroundColor: 'rgba(149, 162, 189, 0.15)',
    borderRadius: 15,
    padding: 15,
    margin: 20
  },
  errorBanner: {
    backgroundColor: '#FDE8E8',
    borderColor: '#E53E3E',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  errorText: {
    color: '#C53030',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    width: '100%',
    height: 50,
    borderWidth: 2,
    marginTop: 12,
    borderColor: '#6D4D35',
    backgroundColor: '#f7f5f2',
    borderRadius: 10,
    paddingHorizontal: 10,
    color: '#000'
  },
  passwordContainer: {
    width: '100%',
    height: 50,
    borderWidth: 2,
    marginTop: 12,
    borderColor: '#6D4D35',
    backgroundColor: '#f7f5f2',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 10,
    color: '#000',
  },
  passwordVisibilityButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  passwordVisibilityText: {
    color: '#6D4D35',
    fontWeight: '700',
  },
  passwordHint: {
    color: '#fff',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 7,
  },
  signupBtn: {
    backgroundColor: '#6D4D35',
    borderRadius: 8,
    marginTop: 22,
    alignItems: 'center',
    height: 45,
    justifyContent: 'center'
  },
  signupText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold'
  },
  buttonDisabled: {
    opacity: 0.7
  },

  loginBtn: {
    padding: 10,
    marginTop: 10,
    alignItems: 'center'
  },

  loginText: {
    color: 'white',
    fontSize: 16
  }
});
