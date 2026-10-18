import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, ImageBackground, StyleSheet, Dimensions, Alert, ActivityIndicator } from 'react-native';
import Text from './ThemedText';
import { supabase } from '../../Supabase';
import { useDispatch } from 'react-redux';
import { setLoading, setRole, setUser } from '../../redux/Slices/HomeDataSlice';

const { width, height } = Dimensions.get('window');

const Login = ({ navigation }) => {
  const dispatch = useDispatch();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const showError = (title, message) => {
    setErrorMsg(`${title}: ${message}`);
    console.log(`[Login] ${title}:`, message);
    Alert.alert(title, message);
  };

  const handleLogin = async () => {
    setErrorMsg('');
    if (email.trim() === '' || password.trim() === '') {
      showError('Missing details', 'Please enter your email and password.');
      return;
    }

    setIsSubmitting(true);
    dispatch(setLoading(true));
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(), password,
      });

      console.log('[Login] raw response:', JSON.stringify({ data, error }, null, 2));

      if (error) {
        showError('Login failed', `${error.message} (status: ${error.status ?? 'n/a'}, code: ${error.code ?? 'n/a'})`);
        return;
      }

      if (!data.user) {
        showError('Login failed', 'Account could not be verified.');
        return;
      }

      // ==========================================================
      // Account names and roles are stored in public.users.
      // ==========================================================
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (profileError || !profile) {
        console.log('[Login] profile fetch error:', profileError);
        showError(
          'Profile not found',
          'Login hua lekin aapki profile record nahi mili. Support se rabta karein.'
        );
        return;
      }

      const role = profile.role;

      dispatch(setUser(data.user));
      dispatch(setRole(role));

      // Do not navigate directly to MainTab/Amaintab: these routes live in
      // separate role stacks. Redux updates RootNavigator, which mounts the
      // appropriate stack reliably for both client and architect accounts.
    } catch (error) {
      console.log('[Login] unexpected error:', error);
      showError('Login failed', 'Please check your internet connection and try again.');
    } finally {
      setIsSubmitting(false);
      dispatch(setLoading(false));
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ImageBackground
        source={require('../../assets/images/bg image.png')}
        resizeMode="cover"
        style={{ width: width, height: height }}>
        <View style={styles.overlay}>

          <Text style={styles.title}>Welcome</Text>

          <View style={styles.form}>
            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <TextInput
              style={styles.input}
              placeholder="Enter your Email"
              placeholderTextColor="#555"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}/>

            <TextInput
              style={styles.input}
              placeholder="Enter your Password"
              placeholderTextColor="#555"
              secureTextEntry
              value={password}
              onChangeText={setPassword}/>

            <TouchableOpacity
              onPress={() => navigation.navigate('Password')}>
              <Text style={styles.forgot}>
                Forgot Password?
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleLogin}
              disabled={isSubmitting}
              style={[styles.button, isSubmitting && styles.buttonDisabled]}>
              {isSubmitting ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.buttonText}>Continue</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('SelectID')} >
              <Text style={styles.signup}>
                I have an account ? Signup
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('SelectID')}>
              <Text style={styles.Account}>
                Create an Account
              </Text>
            </TouchableOpacity>

          </View>
        </View>
      </ImageBackground>
    </View>
  );
};

export default Login;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  overlay: {
    justifyContent: 'center',
    padding: 20,
    flex: 1,
  },

  title: {
    textAlign: 'center',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 30,
    color: '#6D4D35',
  },

  form: {
    backgroundColor: 'rgba(149, 162, 189, 0.15)',
    borderRadius: 15,
    padding: 15,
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
    borderColor: '#6D4D35',
    borderRadius: 10,
    paddingLeft: 10,
    marginTop: 15,
    backgroundColor: '#fff',
  },

  forgot: {
    textAlign: 'right',
    marginTop: 10,
    color: '#f1f1f1',
    fontWeight: '500',
  },

  Account: {
    textAlign: 'center',
    marginTop: 10,
    color: '#f1f1f1',
    fontWeight: '500',
  },

  button: {
    backgroundColor: '#6D4D35',
    padding: 12,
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

  signup: {
    textAlign: 'center',
    marginTop: 20,
    color: '#fdfdfd',
    fontSize: 16,
  },
});
