import React, { useState } from "react";
import { View, StyleSheet, TouchableOpacity, Dimensions, ImageBackground, StatusBar } from 'react-native';
import Text from './ThemedText';

const { width, height } = Dimensions.get("window");

const SelectID = ({ navigation }) => {
  const [selectedRole, setSelectedRole] = useState("");

  // Client select
  const handleClientPress = () => {
    setSelectedRole("client");

    setTimeout(() => {
      navigation.navigate("Signup", {
        role: "client",
      });
    }, 200);
  };

  // Architect select
  const handleArchitectPress = () => {
    setSelectedRole("architect");

    setTimeout(() => {
      navigation.navigate("Signup", {
        role: "architect",
      });
    }, 200);
  };

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <ImageBackground
        source={require("../../assets/images/bgid.jpg")}
        resizeMode="cover"
        style={styles.background}
      >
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

              {/* Architect Button */}
              <TouchableOpacity
                style={[
                  styles.button,
                  selectedRole === "architect" &&
                    styles.activeButton,
                ]}
                onPress={handleArchitectPress}
              >
                <Text
                  style={[
                    styles.buttonText,
                    selectedRole === "architect" &&
                      styles.activeText,
                  ]}
                >
                  I’m an Architect
                </Text>
              </TouchableOpacity>

            </View>

            {/* Login */}
            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>
                Already have an account?{" "}
              </Text>

              <TouchableOpacity
                onPress={() => navigation.navigate("Login")}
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
    backgroundColor: "rgba(0,0,0,0.45)",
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
    textDecorationLine: "underline",
  },
});
