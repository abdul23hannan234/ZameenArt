import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, SafeAreaView, StatusBar } from 'react-native';
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';

const ChangePassword= () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [retypePassword, setRetypePassword] = useState('');
  const [logoutDevices, setLogoutDevices] = useState(false);

  const handleChangePassword = () => {
    if (
      currentPassword === '' ||
      newPassword === '' ||
      retypePassword === ''
    ) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert(
        'Weak Password',
        'Password must be at least 6 characters'
      );
      return;
    }

    if (newPassword !== retypePassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    Alert.alert('Success', 'Password Changed Successfully');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#F5F5F5" barStyle="dark-content" />

      <View style={styles.mainBox}>
        
        {/* Back Button */}
        <TouchableOpacity style={styles.backButton}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>

        {/* Username */}
        <Text style={styles.username}>
          amna_zulfiqar____ • Instagram
        </Text>

        {/* Title */}
        <Text style={styles.title}>Change password</Text>

        {/* Description */}
        <Text style={styles.description}>
          Your password must be at least 6 characters and should include a
          combination of numbers, letters and special characters (!$@%).
        </Text>

        {/* Current Password */}
        <LocalizedTextInput
          placeholder="Current password (Updated 5/21/2025)"
          placeholderTextColor="#8E8E93"
          secureTextEntry
          style={styles.input}
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />

        {/* New Password */}
        <LocalizedTextInput
          placeholder="New password"
          placeholderTextColor="#8E8E93"
          secureTextEntry
          style={styles.input}
          value={newPassword}
          onChangeText={setNewPassword}
        />

        {/* Retype Password */}
        <LocalizedTextInput
          placeholder="Re-type new password"
          placeholderTextColor="#8E8E93"
          secureTextEntry
          style={styles.input}
          value={retypePassword}
          onChangeText={setRetypePassword}
        />

        {/* Forgot Password */}
        <TouchableOpacity>
          <Text style={styles.forgotText}>Forgot your password?</Text>
        </TouchableOpacity>

        {/* Checkbox */}
        <TouchableOpacity
          style={styles.checkboxContainer}
          onPress={() => setLogoutDevices(!logoutDevices)}
        >
          <View
            style={[
              styles.checkbox,
              logoutDevices && styles.checkboxActive,
            ]}
          >
            {logoutDevices && <Text style={styles.tick}>✓</Text>}
          </View>

          <Text style={styles.checkboxText}>
            Log out of other devices. Choose this if someone else used your
            account.
          </Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Button */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.button}
          onPress={handleChangePassword}
        >
          <Text style={styles.buttonText}>Change password</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default ChangePassword;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EDEDED',
  },

  mainBox: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderTopLeftRadius: 35,
    borderTopRightRadius: 35,
    paddingHorizontal: 25,
    paddingTop: 25,
  },

  backButton: {
    marginBottom: 30,
  },

  backArrow: {
    fontSize: 35,
    color: '#000',
  },

  username: {
    fontSize: 17,
    color: '#111',
    fontWeight: '500',
    marginBottom: 15,
  },

  title: {
    fontSize: 42,
    fontWeight: '700',
    color: '#111',
    marginBottom: 20,
  },

  description: {
    fontSize: 18,
    color: '#222',
    lineHeight: 30,
    marginBottom: 35,
  },

  input: {
    width: '100%',
    height: 78,
    borderWidth: 1.5,
    borderColor: '#D4D4D4',
    borderRadius: 25,
    paddingHorizontal: 25,
    fontSize: 18,
    color: '#000',
    backgroundColor: '#FAFAFA',
    marginBottom: 25,
  },

  forgotText: {
    color: '#0066E5',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 30,
  },

  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },

  checkbox: {
    width: 35,
    height: 35,
    borderWidth: 2,
    borderColor: '#8A8F98',
    borderRadius: 6,
    marginTop: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },

  checkboxActive: {
    backgroundColor: '#4A90FF',
    borderColor: '#4A90FF',
  },

  tick: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },

  checkboxText: {
    flex: 1,
    marginLeft: 15,
    fontSize: 17,
    color: '#111',
    lineHeight: 30,
  },

  bottomContainer: {
    paddingHorizontal: 25,
    paddingBottom: 30,
    backgroundColor: '#F5F5F5',
  },

  button: {
    width: '100%',
    height: 75,
    backgroundColor: '#9CC0F5',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },

  buttonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
  },
});