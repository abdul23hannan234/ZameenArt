import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ScrollView,
} from "react-native";

import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

const CNICImage = ({ navigation }) => {
  const [frontImage, setFrontImage] = useState(null);
  const [backImage, setBackImage] = useState(null);

  // ========================================
  // PICK IMAGE FROM GALLERY
  // ========================================
  const pickImage = async (side) => {
    try {
      // Ask for gallery permission
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow gallery permission to upload your CNIC image."
        );
        return;
      }

      // Open gallery
      // IMPORTANT:
      // allowsEditing is FALSE so mobile does NOT open Crop screen
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.8,
      });

      // If user selects an image
      if (!result.canceled) {
        const selectedImage = result.assets[0];

        // Maximum 5MB
        if (
          selectedImage.fileSize &&
          selectedImage.fileSize > 5 * 1024 * 1024
        ) {
          Alert.alert(
            "File Too Large",
            "Please select an image smaller than 5MB."
          );
          return;
        }

        // Save image according to front/back
        if (side === "front") {
          setFrontImage(selectedImage.uri);
        } else {
          setBackImage(selectedImage.uri);
        }
      }
    } catch (error) {
      console.log("Image Picker Error:", error);

      Alert.alert(
        "Error",
        "Something went wrong while selecting the image."
      );
    }
  };

  // ========================================
  // REMOVE IMAGE
  // ========================================
  const removeImage = (side) => {
    if (side === "front") {
      setFrontImage(null);
    } else {
      setBackImage(null);
    }
  };

  // ========================================
  // CONTINUE BUTTON
  // ========================================
  const handleContinue = () => {
    if (!frontImage || !backImage) {
      Alert.alert(
        "CNIC Required",
        "Please upload both front and back sides of your CNIC."
      );
      return;
    }

    // Next screen
    navigation.navigate("CompleteProfile");
  };

  // ========================================
  // UPLOAD BOX
  // ========================================
  const UploadBox = ({ side, image }) => {
    const isFront = side === "front";

    return (
      <View style={styles.uploadBox}>
        {/* TITLE */}
        <Text style={styles.uploadTitle}>
          {isFront ? "CNIC Front Side" : "CNIC Back Side"}
        </Text>

        {image ? (
          <>
            {/* IMAGE PREVIEW */}
            <View style={styles.imageContainer}>
              <Image
                source={{ uri: image }}
                style={styles.cnicImage}
                resizeMode="cover"
              />

              {/* REMOVE BUTTON */}
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeImage(side)}
              >
                <Ionicons
                  name="close"
                  size={22}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            </View>

            {/* CHANGE IMAGE BUTTON */}
            <TouchableOpacity
              style={styles.changeButton}
              onPress={() => pickImage(side)}
            >
              <Ionicons
                name="image-outline"
                size={20}
                color="#603019"
              />

              <Text style={styles.changeText}>
                Change Image
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            {/* CNIC ICON */}
            <TouchableOpacity
              style={styles.iconContainer}
              onPress={() => pickImage(side)}
            >
              <FontAwesome5
                name="id-card"
                size={60}
                color="#815B43"
              />

              {/* PLUS BUTTON */}
              <View style={styles.plusCircle}>
                <Ionicons
                  name="add"
                  size={25}
                  color="#FFFFFF"
                />
              </View>
            </TouchableOpacity>

            {/* UPLOAD TEXT */}
            <TouchableOpacity
              onPress={() => pickImage(side)}
            >
              <Text style={styles.tapText}>
                Tap to upload {isFront ? "front" : "back"} side
              </Text>
            </TouchableOpacity>

            {/* FILE FORMAT */}
            <Text style={styles.fileText}>
              JPG, PNG (Max 5MB)
            </Text>
          </>
        )}
      </View>
    );
  };

  // ========================================
  // MAIN SCREEN
  // ========================================
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ========================================
            HEADER
        ======================================== */}

        <View style={styles.header}>
          {/* BACK BUTTON */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons
              name="arrow-back"
              size={32}
              color="#603019"
            />
          </TouchableOpacity>

          {/* HEADER TITLE */}
          <Text style={styles.headerTitle}>
            Upload CNIC
          </Text>

          {/* RIGHT SPACE */}
          <View style={styles.headerRight} />
        </View>

        {/* ========================================
            DESCRIPTION
        ======================================== */}

        <Text style={styles.description}>
          Please upload clear images of your CNIC{"\n"}
          front and back.
        </Text>

        {/* ========================================
            FRONT CNIC
        ======================================== */}

        <UploadBox
          side="front"
          image={frontImage}
        />

        {/* ========================================
            BACK CNIC
        ======================================== */}

        <UploadBox
          side="back"
          image={backImage}
        />

        {/* ========================================
            SECURITY BOX
        ======================================== */}

        <View style={styles.securityBox}>
          {/* SECURITY ICON */}
          <View style={styles.securityIcon}>
            <Ionicons
              name="shield-checkmark-outline"
              size={34}
              color="#603019"
            />
          </View>

          {/* SECURITY TEXT */}
          <View style={styles.securityTextContainer}>
            <Text style={styles.securityTitle}>
              Your information is safe with us.
            </Text>

            <Text style={styles.securityDescription}>
              We use bank-level security to protect your data.
            </Text>
          </View>
        </View>

        {/* ========================================
            CONTINUE BUTTON
        ======================================== */}

        <TouchableOpacity
          style={[
            styles.continueButton,
            (!frontImage || !backImage) &&
              styles.disabledButton,
          ]}
          onPress={handleContinue}
        >
          <Text style={styles.continueText}>
            Continue
          </Text>
        </TouchableOpacity>

        <View style={{ height: 25 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

// ========================================
// STYLES
// ========================================

const styles = StyleSheet.create({
  // ========================================
  // MAIN CONTAINER
  // ========================================

  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },

  // ========================================
  // HEADER
  // ========================================

  header: {
    height: 75,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  backButton: {
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "flex-start",
  },

  headerTitle: {
    fontSize: 27,
    fontWeight: "700",
    color: "#4D2413",
    textAlign: "center",
  },

  headerRight: {
    width: 50,
  },

  // ========================================
  // DESCRIPTION
  // ========================================

  description: {
    textAlign: "center",
    fontSize: 20,
    lineHeight: 30,
    color: "#333333",
    marginTop: 15,
    marginBottom: 48,
  },

  // ========================================
  // UPLOAD BOX
  // ========================================

  uploadBox: {
    width: "100%",
    minHeight: 360,
    borderWidth: 1.5,
    borderColor: "#8B674F",
    borderStyle: "dashed",
    borderRadius: 24,
    backgroundColor: "#FFFCF9",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 30,
    paddingHorizontal: 20,
    marginBottom: 34,
  },

  uploadTitle: {
    fontSize: 25,
    fontWeight: "700",
    color: "#4D2413",
    marginBottom: 32,
  },

  // ========================================
  // CNIC ICON
  // ========================================

  iconContainer: {
    width: 145,
    height: 100,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    marginBottom: 25,
  },

  plusCircle: {
    position: "absolute",
    right: 5,
    bottom: 2,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#4D2413",
    justifyContent: "center",
    alignItems: "center",
  },

  // ========================================
  // UPLOAD TEXT
  // ========================================

  tapText: {
    fontSize: 21,
    color: "#3B3B3B",
    textAlign: "center",
    marginTop: 5,
  },

  fileText: {
    fontSize: 17,
    color: "#777777",
    marginTop: 15,
  },

  // ========================================
  // IMAGE PREVIEW
  // ========================================

  imageContainer: {
    width: "90%",
    height: 150,
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
    marginBottom: 18,
  },

  cnicImage: {
    width: "100%",
    height: "100%",
  },

  // ========================================
  // REMOVE BUTTON
  // ========================================

  removeButton: {
    position: "absolute",
    right: 8,
    top: 8,
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: "#4D2413",
    justifyContent: "center",
    alignItems: "center",
  },

  // ========================================
  // CHANGE IMAGE
  // ========================================

  changeButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 15,
  },

  changeText: {
    color: "#603019",
    fontSize: 17,
    fontWeight: "600",
    marginLeft: 7,
  },

  // ========================================
  // SECURITY BOX
  // ========================================

  securityBox: {
    width: "100%",
    minHeight: 105,
    borderRadius: 18,
    backgroundColor: "#FFF8F3",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginTop: 3,
    marginBottom: 38,
  },

  securityIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#F8EBDD",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },

  securityTextContainer: {
    flex: 1,
  },

  securityTitle: {
    fontSize: 17,
    color: "#222222",
    lineHeight: 24,
    marginBottom: 2,
  },

  securityDescription: {
    fontSize: 16,
    color: "#222222",
    lineHeight: 23,
  },

  // ========================================
  // CONTINUE BUTTON
  // ========================================

  continueButton: {
    width: "100%",
    height: 65,
    borderRadius: 13,
    backgroundColor: "#55230F",
    justifyContent: "center",
    alignItems: "center",
  },

  disabledButton: {
    opacity: 0.65,
  },

  continueText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
  },
});

export default CNICImage;