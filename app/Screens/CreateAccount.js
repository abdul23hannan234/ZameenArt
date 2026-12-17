import React, { useState } from 'react';
import { View, ImageBackground, Dimensions, TouchableOpacity, StyleSheet } from 'react-native';
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';
  import { supabase } from '../../Supabase';

const { width, height } = Dimensions.get('window');

const CreateAccount = ({ navigation }) => {
  const [isChecked, setIsChecked] =
    useState(false);

  // Input States
 const [fullName, setFullName] = useState("");
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");

  // Create Account Validation
  const handleCreateAccount = () => {
    // Empty fields check
    if (
      !fullName ||
      !email ||
      !password ) {
      Alert.alert(
        'Error',
        'Please fill all fields' );
      return; }

    // Checkbox check
    if (!isChecked) {
      Alert.alert(
        'Error',
        'Please agree to Terms and Privacy Policy'
      );
      return; }

    // Navigate to Freelancer page
    navigation.navigate('CNICVerification');
  };

  return (
    <View style={{ flex: 1 }}>
      <ImageBackground
        source={require('../../assets/images/bg image.png')}
        resizeMode="cover"
        style={{ width, height }}>
        <View style={styles.container}>
          {/* Form */}
          <View style={styles.form}>
            <LocalizedTextInput
              placeholder="Full name"
              placeholderTextColor="#3f3f3f"
              keyboardType="Asma "
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}/>

            <LocalizedTextInput
              placeholder="Email address"
              placeholderTextColor="#3f3f3f"
              keyboardType="email-address"
              style={styles.input}
              value={email}
              onChangeText={setEmail} />

            <LocalizedTextInput
              placeholder="Create password"
              placeholderTextColor="#3f3f3f"
              secureTextEntry
              style={styles.input}
              value={password}
              onChangeText={setPassword}/>

            {/* Checkbox */}
            <TouchableOpacity
              style={styles.checkboxContainer }
              onPress={() =>
                setIsChecked(!isChecked )} >
              <View style={[styles.checkbox,
                  {backgroundColor: isChecked
                        ? '#6D4D35'    : '#fff', },]}>
                {isChecked && (
                  <Text style={styles.tick} >
                    ✓
                  </Text> )}
              </View>

              <Text style={ styles.checkboxText}>
                I agree to the Terms
                of Service and Privacy
                Policy
              </Text>
            </TouchableOpacity>

            {/* Create Account Button */}
            <TouchableOpacity
              style={styles.button}
              onPress={handleCreateAccount}>
              <Text style={ styles.buttonText } >
                Create Account
              </Text>
            </TouchableOpacity>

            {/* Login */}
            <TouchableOpacity
              onPress={() =>
                navigation.navigate(
                  'Signup' ) }>
              <Text style={ styles.loginText}>
                Already have an
                account?
                <Text style={ styles.signupBold} >
                  {' '} Signup
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>
    </View>
  );
};

export default CreateAccount;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },

  form: {
    backgroundColor:
      'rgba(149, 162, 189, 0.15)',
    borderRadius: 15,
    padding: 20,
  },

  input: {
    marginTop: 8,
    borderWidth: 2,
    borderColor: '#6D4D35',
    backgroundColor: '#f7f2ee',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    color: '#6D4D35',
  },

  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderColor: '#6D4D35',
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },

  tick: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },

  checkboxText: {
    color: '#fff',
    fontSize: 12,
    flex: 1,
  },

  button: {
    backgroundColor: '#6D4D35',
    padding: 15,
    borderRadius: 10,
    marginTop: 15,
    alignItems: 'center',
  },

  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },

  loginText: {
    textAlign: 'center',
    color: '#fdfcfc',
    marginTop: 15,
    marginBottom: 15,
  },

  signupBold: {
    fontWeight: 'bold',
  },
});
