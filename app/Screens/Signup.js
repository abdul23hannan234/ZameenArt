import React, { useState } from 'react';
import {View,Text,TextInput,TouchableOpacity,StyleSheet,Dimensions,ImageBackground,Alert, ActivityIndicator,ScrollView} from 'react-native';
// import { supabase } from '../Supabase';
import { useDispatch } from 'react-redux';
import { setUser } from '../redux/Slices/HomeDataSlice';
import { supabase } from '@/Supabase';
const { width, height } = Dimensions.get('window');

const Signup = ({ navigation }) => {
  const dispatch = useDispatch();
  const [fullName, setFullName] = useState('');
  const [surname, setSurname] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSignup = async () => {
    if (
      !fullName.trim() ||
      !surname.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !password) {
      Alert.alert('Missing details', 'Please fill in every field.');
      return;}
    if (password.length < 6) {
      Alert.alert(
        'Invalid password',
        'Password must be at least 6 characters.' );
      return;}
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
          },},
      });
      if (error) {
        Alert.alert('Signup failed', error.message);
        return;}

      if (!data.user) {
        Alert.alert('Signup failed', 'Account could not be created.');
        return;
      }

      if (data.session) {
        // auth.users and public.profiles are separate tables. This fallback
        // works if the SQL trigger was not added, while the trigger handles
        // signups that require email confirmation (where there is no session).
        const { error: profileError } = await supabase
          .from('profiles')
          .upsert({
            id: data.user.id,
            full_name: fullName.trim(),
            surname: surname.trim(),
            phone: phone.trim(),
          }, { onConflict: 'id' });

        if (profileError) {
          Alert.alert(
            'Account created, profile setup failed',
            `Run the Supabase SQL setup first, then sign in.\n\n${profileError.message}`
          );
          return;
        }

        dispatch(setUser(data.user));
        navigation.replace('SelectID');
      } else {
        Alert.alert(
          'Email confirmation is enabled',
          'Your account was created. Confirm the email, then log in. For immediate navigation after signup, turn off Confirm email in Supabase Authentication > Providers > Email.'
        );
      }
    } catch (error) {
      console.log('Signup Error:', error);
      Alert.alert(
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
            onChangeText={setPhone}
            keyboardType="phone-pad" />

          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor="#555"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false} />

          <TextInput
            style={styles.input}
            placeholder="Create password"
            placeholderTextColor="#555"
            value={password}
            onChangeText={setPassword}
            secureTextEntry />

          <TouchableOpacity
            style={[
              styles.signupBtn,
              isSubmitting && styles.buttonDisabled ]}
            onPress={handleSignup}
            // onPress={signUp}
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
