import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ImageBackground,
  StatusBar,
} from "react-native";
import { supabase } from '../../Supabase';
import { useDispatch } from 'react-redux';
import { setProfileCompleted, setRole } from '../redux/Slices/HomeDataSlice';

const { width, height } = Dimensions.get("window");

const SelectID = ({ navigation }) => {
  const dispatch = useDispatch();
  const [selectedRole, setSelectedRole] =
    useState("");

  const saveRoleAndNavigate = async (role, destination) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('Your login session has expired. Please log in again.');
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        { id: user.id, role, profile_completed: role === 'client' },
        { onConflict: 'id' }
      )
      .select('id')
      .single();

    if (error || !data) {
      alert(`Unable to save account type: ${error?.message || 'No profile row was saved.'}`);
      return;
    }
    dispatch(setRole(role));
    dispatch(setProfileCompleted(role === 'client'));
  };

  const handleClientPress = () => {
    setSelectedRole("client");
    setTimeout(() => {
      saveRoleAndNavigate('client', 'MainTab');
    }, 200);
  };

  const handleFreelancerPress = () => {
    setSelectedRole("freelancer");
    setTimeout(() => {
      saveRoleAndNavigate('architect', 'CompleteProfile');
    }, 200);
  };

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"/>

      <ImageBackground
        source={require("../../assets/images/bgid.jpg")}
        resizeMode="cover"
        style={styles.background}>
        {/* Overlay */}
        <View style={styles.overlay}>
          <View style={styles.textContainer}>
            <Text style={styles.subText}>
              Choose an option to get started.
              {"\n"}
              You can add another account at
              any time.
            </Text>

            {/* Buttons */}
            <View style={styles.buttonContainer}>
              {/* Client Button */}
              <TouchableOpacity
                style={[
                  styles.button,
                  styles.leftButton,
                  selectedRole === "client" &&
                    styles.activeButton,
                ]}
                onPress={handleClientPress}
              >
                <Text
                  style={[
                    styles.buttonText,
                    selectedRole === "client" &&
                      styles.activeText,
                  ]}
                >
                  I’m a client
                </Text>
              </TouchableOpacity>

              {/* Freelancer Button */}
              <TouchableOpacity
                style={[
                  styles.button,
                  selectedRole ===
                    "freelancer" &&
                    styles.activeButton,
                ]}
                onPress={
                  handleFreelancerPress
                }
              >
                <Text
                  style={[
                    styles.buttonText,
                    selectedRole ===
                      "freelancer" &&
                      styles.activeText,
                  ]}
                >
                  I’m a Architect
                </Text>
              </TouchableOpacity>
            </View>

            {/* Login */}
            <View
              style={styles.loginContainer}
            >
              <Text style={styles.loginText}>
                Already have an account?{" "}
              </Text>

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate(
                    "Login"
                  )
                }
              >
                <Text style={styles.loginBtn}>
                  Log in
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ImageBackground>
    </View>
  );
};

export default SelectID;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },

  background: {
    width: width,
    height: height,
    justifyContent: "flex-end",
  },

  overlay: {
    flex: 1,
    backgroundColor:
      "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
    paddingBottom: 70,
  },

  textContainer: {
    alignItems: "center",
    paddingHorizontal: 25,
  },

  subText: {
    fontSize: 18,
    color: "#fff",
    textAlign: "center",
    lineHeight: 28,
    marginBottom: 30,
  },

  buttonContainer: {
    flexDirection: "row",
    width: "100%",
    height: 60,
    borderRadius: 35,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#fff",
    backgroundColor: "#fff",
  },

  button: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  leftButton: {
    borderRightWidth: 1,
    borderRightColor: "#ddd",
  },

  activeButton: {
    backgroundColor: "#6D4D35",
  },

  buttonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000",
  },

  activeText: {
    color: "#fff",
  },

  loginContainer: {
    flexDirection: "row",
    marginTop: 35,
    alignItems: "center",
  },

  loginText: {
    color: "#fff",
    fontSize: 18,
  },

  loginBtn: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    textDecorationLine:
      "underline",
  },
});
