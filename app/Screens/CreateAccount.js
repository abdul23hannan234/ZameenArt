import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

const CreateAccount= () => {
  const [role, setRole] = useState('User');

  return (
    <View style={styles.container}>
  {/* Heading */}
    
      <Text style={styles.subtitle}>
        Join ZameenArt to start building your dream
      </Text>

      {/* Role Buttons */}
      <View style={styles.roleContainer}>
        {['User', 'Architect', 'Contractor'].map((item) => (
          <TouchableOpacity
            key={item}
            style={[
              styles.roleBtn,
              role === item && styles.activeRole,
            ]}
            onPress={() => setRole(item)}
          >
            <Text
              style={[
                styles.roleText,
                role === item && styles.activeRoleText,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Form */}
      <View style={styles.form}>

        <TextInput
          placeholder="Full name"
          placeholderTextColor="#ccc"
          style={styles.input}
        />

        <TextInput
          placeholder="Email address"
          placeholderTextColor="#ccc"
          style={styles.input}
        />

        <TextInput
          placeholder="Create password"
          placeholderTextColor="#ccc"
          secureTextEntry
          style={styles.input}
        />

        {/* Checkbox */}
        <View style={styles.checkboxContainer}>
          <View style={styles.checkbox} />
          <Text style={styles.checkboxText}>
            I agree to the Terms of Service and Privacy Policy
          </Text>
        </View>

        {/* Button */}
        <TouchableOpacity style={styles.button}>
          <Text style={styles.buttonText}>Create Account</Text>
        </TouchableOpacity>

        {/* Login */}
        <Text style={styles.loginText}>
          Already have an account?{'Signup '}
        </Text>
<br></br>
      </View>
    </View>
  );
};

export default CreateAccount;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2f5b89',
    padding: 20,
  },
  back: {
    color: '#fff',
    fontSize: 20,
    marginBottom: 20,
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#ddd',
    marginBottom: 20,
  },
  roleContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  roleBtn: {
    borderWidth: 1,
    borderColor: '#fff',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginRight: 10,
  },
  activeRole: {
    backgroundColor: '#ff7a00',
    borderColor: '#ff7a00',
  },
  roleText: {
    color: '#fff',
  },
  activeRoleText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  form: {
    backgroundColor: '#3d6c9c',
    borderRadius: 15,
    padding: 15,
  },
  input: {
    backgroundColor: '#f7f2ee',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    color: '#ec9441',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  checkbox: {
    width: 15,
    height: 15,
    backgroundColor: '#e0ddda',
    marginRight: 8,
  },
  checkboxText: {
    color: '#fff',
    fontSize: 12,
    flex: 1,
  },
  button: {
    backgroundColor: '#ff7a00',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  loginText: {
    textAlign: 'center',
    color: '#fff',
    marginTop: 15,
  },
});