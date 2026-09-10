import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ImageBackground,
  StyleSheet,
  Dimensions,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { supabase } from '../../Supabase';
import { useDispatch } from 'react-redux';
import { setLoading, setProfileCompleted, setRole, setUser } from '../redux/Slices/HomeDataSlice';

const { width, height } = Dimensions.get('window');

const Login = ({ navigation }) => {
  const dispatch = useDispatch();

  // States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login Validation
  const handleLogin = async () => {
    if (email.trim() === '' || password.trim() === '') {
      Alert.alert('Missing details', 'Please enter your email and password.');
      return;
    }

    setIsSubmitting(true);
    dispatch(setLoading(true));
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(), password,
      });
      if (error) {
        Alert.alert('Login failed', error.message);
        return;
      }
      const { data: profile, error: profileError } = await supabase
        .from('profiles').select('role, profile_completed').eq('id', data.user.id).single();
      if (profileError || !profile) {
        await supabase.auth.signOut();
        Alert.alert('Account setup required', 'This account has no saved profile. Run the Supabase SQL setup, then create the account again.');
        return;
      }
      dispatch(setUser(data.user));
      dispatch(setRole(profile.role));
      dispatch(setProfileCompleted(Boolean(profile.profile_completed)));
      if (!profile.role) {
        navigation.replace('SelectID');
      }
    } catch {
      Alert.alert('Login failed', 'Please check your internet connection and try again.');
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

            {/* Email Input */}
            <TextInput
              style={styles.input}
              placeholder="Enter your Email"
              placeholderTextColor="#555"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}/>

            {/* Password Input */}
            <TextInput
              style={styles.input}
              placeholder="Enter your Password"
              placeholderTextColor="#555"
              secureTextEntry
              value={password}
              onChangeText={setPassword}/>

            {/* Forgot Password */}
            <TouchableOpacity
              onPress={() => navigation.navigate('Password')}>
              <Text style={styles.forgot}>
                Forgot Password?
              </Text>
            </TouchableOpacity>

            {/* Login Button */}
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

            {/* Signup */}
            <TouchableOpacity
              onPress={() => navigation.navigate('Signup')} >
              <Text style={styles.signup}>
                I have an account ? Signup
              </Text>
            </TouchableOpacity>

            {/* Create Account */}
            <TouchableOpacity
              onPress={() => navigation.navigate('Signup')}>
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
