import React, { useState } from "react";

import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  Alert,
  Modal,
  ActivityIndicator,
} from "react-native";

import {
  Ionicons,
  MaterialIcons,
} from "@expo/vector-icons";

import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { supabase } from '../../Supabase';

const CompleteProfile = ({ navigation }) => {

  // =========================================================
  // STATES
  // =========================================================

  const [profileImage, setProfileImage] = useState(null);

  const [tempProfileImage, setTempProfileImage] = useState(null);

  const [showImageDone, setShowImageDone] = useState(false);

  const [degreeDocuments, setDegreeDocuments] = useState([]);

  const [experience, setExperience] = useState("");

  const [documentLoading, setDocumentLoading] = useState(false);


  // =========================================================
  // PROFILE IMAGE
  // =========================================================

  const uploadProfileImage = async () => {
    try {

      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {

        Alert.alert(
          "Permission Required",
          "Please allow gallery permission to upload your profile picture."
        );

        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({

          mediaTypes: ["images"],

          allowsEditing: true,

          aspect: [1, 1],

          quality: 0.8,
        });

      if (result.canceled) {
        return;
      }

      const image = result.assets[0];

      if (
        image.fileSize &&
        image.fileSize > 5 * 1024 * 1024
      ) {

        Alert.alert(
          "File Too Large",
          "Profile picture must be less than 5MB."
        );

        return;
      }

      setTempProfileImage(image.uri);

      setShowImageDone(true);

    } catch (error) {

      console.log(
        "Profile Image Error:",
        error
      );

      Alert.alert(
        "Error",
        "Unable to select profile picture."
      );
    }
  };


  // =========================================================
  // DEGREE DOCUMENTS
  // =========================================================

  const uploadDocuments = async () => {

    try {

      setDocumentLoading(true);

      const result =
        await DocumentPicker.getDocumentAsync({

          type: [
            "application/pdf",
            "image/*",
          ],

          multiple: true,

          copyToCacheDirectory: true,
        });

      if (result.canceled) {

        setDocumentLoading(false);

        return;
      }

      const selectedFiles =
        result.assets || [];

      if (selectedFiles.length === 0) {

        setDocumentLoading(false);

        Alert.alert(
          "No Document Selected",
          "Please select a PDF, JPG or PNG document."
        );

        return;
      }

      const validFiles = [];

      for (const file of selectedFiles) {

        const fileSize =
          file.size || 0;

        if (
          fileSize > 10 * 1024 * 1024
        ) {

          Alert.alert(
            "File Too Large",
            `${file.name} is larger than 10MB.`
          );

        } else {

          validFiles.push(file);
        }
      }

      if (validFiles.length > 0) {

        setDegreeDocuments(
          (oldFiles) => [
            ...oldFiles,
            ...validFiles,
          ]
        );
      }

    } catch (error) {

      console.log(
        "Document Picker Error:",
        error
      );

      Alert.alert(
        "Error",
        "Unable to select documents. Please try again."
      );

    } finally {

      setDocumentLoading(false);
    }
  };


  // =========================================================
  // DONE BUTTON AFTER CROPPING
  // =========================================================

  const confirmProfileImage = async () => {

    if (!tempProfileImage) {
      return;
    }

    setProfileImage(tempProfileImage);

    setShowImageDone(false);

    setTempProfileImage(null);

    setTimeout(() => {

      uploadDocuments();

    }, 400);
  };


  // =========================================================
  // CANCEL PHOTO
  // =========================================================

  const cancelProfileImage = () => {

    setTempProfileImage(null);

    setShowImageDone(false);
  };


  // =========================================================
  // REMOVE DOCUMENT
  // =========================================================

  const removeDocument = (index) => {

    Alert.alert(
      "Remove Document",
      "Are you sure you want to remove this document?",

      [
        {
          text: "Cancel",
          style: "cancel",
        },

        {
          text: "Remove",
          style: "destructive",

          onPress: () => {

            setDegreeDocuments(
              (oldFiles) =>
                oldFiles.filter(
                  (_, i) => i !== index
                )
            );
          },
        },
      ]
    );
  };


  // =========================================================
  // CONTINUE BUTTON
  // =========================================================

  const handleContinue = async () => {

    if (!profileImage) {

      Alert.alert(
        "Profile Picture Required",
        "Please upload your profile picture."
      );

      return;
    }

    if (degreeDocuments.length === 0) {

      Alert.alert(
        "Degree Documents Required",
        "Please upload at least one degree or certificate document."
      );

      return;
    }

    if (!experience.trim()) {

      Alert.alert(
        "Experience Required",
        "Please enter your work experience."
      );

      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from('profiles')
      .update({ experience: experience.trim() })
      .eq('id', user?.id);

    if (error) {
      Alert.alert('Unable to save profile', error.message);
      return;
    }

    navigation.navigate('BankVerification');
  };


  // =========================================================
  // MAIN SCREEN
  // =========================================================

  return (

    <SafeAreaView
      style={styles.safeArea}
    >

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >

        {/* =====================================================
            HEADER
        ===================================================== */}

        <View style={styles.header}>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() =>
              navigation.goBack()
            }
          >

            <Ionicons
              name="arrow-back"
              size={30}
              color="#6D4D35"
            />

          </TouchableOpacity>


          <View style={styles.headerCenter}>

            <Text
              style={styles.headerTitle}
            >
              Complete Your Profile
            </Text>

            <Text
              style={styles.headerSubtitle}
            >
              Please fill in the details below
            </Text>

          </View>


          <View
            style={styles.headerRight}
          />

        </View>


        {/* =====================================================
            1. PROFILE PICTURE
        ===================================================== */}

        <View style={styles.card}>

          <View style={styles.sectionHeader}>

            <View style={styles.sectionIcon}>

              <Ionicons
                name="person-outline"
                size={27}
                color="#6D4D35"
              />

            </View>


            <View>

              <Text
                style={styles.sectionTitle}
              >
                1. Profile Picture
              </Text>

              <Text
                style={styles.sectionSubtitle}
              >
                Upload your current photo
              </Text>

            </View>

          </View>


          <View style={styles.profileRow}>

            {/* UPLOAD BOX */}

            <TouchableOpacity
              style={styles.profileUploadBox}
              onPress={uploadProfileImage}
              activeOpacity={0.8}
            >

              {profileImage ? (

                <>

                  <Image
                    source={{
                      uri: profileImage,
                    }}
                    style={
                      styles.uploadedProfileImage
                    }
                  />

                  <View
                    style={styles.imageOverlay}
                  >

                    <Ionicons
                      name="camera-outline"
                      size={22}
                      color="#FFFFFF"
                    />

                    <Text
                      style={styles.overlayText}
                    >
                      Change
                    </Text>

                  </View>

                </>

              ) : (

                <>

                  <Ionicons
                    name="cloud-upload-outline"
                    size={48}
                    color="#6D4D35"
                  />

                  <Text
                    style={styles.uploadText}
                  >
                    Upload Photo
                  </Text>

                  <Text
                    style={styles.fileText}
                  >
                    JPG, PNG (Max. 5MB)
                  </Text>

                </>

              )}

            </TouchableOpacity>


            {/* PREVIEW */}

            <View
              style={styles.previewBox}
            >

              <Text
                style={styles.previewTitle}
              >
                Preview
              </Text>


              <View
                style={styles.previewCircle}
              >

                {profileImage ? (

                  <Image
                    source={{
                      uri: profileImage,
                    }}
                    style={
                      styles.previewImage
                    }
                  />

                ) : (

                  <Ionicons
                    name="person"
                    size={65}
                    color="#A26E4F"
                  />

                )}

              </View>


              <TouchableOpacity
                style={styles.changeButton}
                onPress={uploadProfileImage}
              >

                <Ionicons
                  name="camera-outline"
                  size={17}
                  color="#6D4D35"
                />

                <Text
                  style={
                    styles.changeButtonText
                  }
                >

                  {profileImage
                    ? "Change Photo"
                    : "Upload Photo"}

                </Text>

              </TouchableOpacity>

            </View>

          </View>

        </View>


        {/* =====================================================
            2. DEGREE DOCUMENTS
        ===================================================== */}

        <View style={styles.card}>

          <View style={styles.sectionHeader}>

            <View style={styles.sectionIcon}>

              <MaterialIcons
                name="description"
                size={28}
                color="#6D4D35"
              />

            </View>


            <View>

              <Text
                style={styles.sectionTitle}
              >
                2. Degree Documents
              </Text>

              <Text
                style={styles.sectionSubtitle}
              >
                Upload your degree/certificate documents
              </Text>

            </View>

          </View>


          {/* DOCUMENT UPLOAD BOX */}

          <TouchableOpacity
            style={styles.documentBox}
            onPress={uploadDocuments}
            activeOpacity={0.8}
            disabled={documentLoading}
          >

            {documentLoading ? (

              <>

                <ActivityIndicator
                  size="large"
                  color="#6D4D35"
                />

                <Text
                  style={styles.documentText}
                >
                  Opening Documents...
                </Text>

              </>

            ) : (

              <>

                <Ionicons
                  name="cloud-upload-outline"
                  size={48}
                  color="#6D4D35"
                />

                <Text
                  style={styles.documentText}
                >
                  Upload Documents
                </Text>

                <Text
                  style={styles.documentSubText}
                >
                  PDF, JPG, PNG (Max. 10MB)
                </Text>

              </>

            )}

          </TouchableOpacity>


          {/* INFO */}

          <View style={styles.infoRow}>

            <Ionicons
              name="information-circle-outline"
              size={20}
              color="#6D4D35"
            />

            <Text
              style={styles.infoText}
            >
              You can upload multiple files
            </Text>

          </View>


          {/* DOCUMENT LIST */}

          {degreeDocuments.length > 0 && (

            <View
              style={styles.documentList}
            >

              {degreeDocuments.map(
                (file, index) => (

                  <View
                    key={`${file.name}-${index}`}
                    style={styles.documentItem}
                  >

                    <View
                      style={styles.documentLeft}
                    >

                      <View
                        style={styles.fileIcon}
                      >

                        <Ionicons
                          name={
                            file.mimeType ===
                            "application/pdf"
                              ? "document-text"
                              : "image"
                          }
                          size={22}
                          color="#6D4D35"
                        />

                      </View>


                      <View
                        style={styles.fileInfo}
                      >

                        <Text
                          style={styles.fileName}
                          numberOfLines={1}
                        >
                          {file.name}
                        </Text>

                        <Text
                          style={styles.fileType}
                        >

                          {file.mimeType ===
                          "application/pdf"
                            ? "PDF Document"
                            : "Image Document"}

                        </Text>

                      </View>

                    </View>


                    <TouchableOpacity
                      onPress={() =>
                        removeDocument(index)
                      }
                    >

                      <Ionicons
                        name="trash-outline"
                        size={21}
                        color="#A26E4F"
                      />

                    </TouchableOpacity>

                  </View>

                )
              )}

            </View>

          )}

        </View>


        {/* =====================================================
            3. EXPERIENCE CARD
        ===================================================== */}

        <View style={styles.card}>

          <View style={styles.sectionHeader}>

            <View
              style={styles.sectionIcon}
            >

              <Ionicons
                name="briefcase-outline"
                size={27}
                color="#6D4D35"
              />

            </View>


            <View>

              <Text
                style={styles.sectionTitle}
              >
                3. Experience
              </Text>

              <Text
                style={styles.sectionSubtitle}
              >
                Add your work experience
              </Text>

            </View>

          </View>


          {/* LABEL */}

          <Text
            style={styles.inputLabel}
          >
            Experience Details
          </Text>


          {/* INPUT */}

          <TextInput
            style={styles.experienceInput}
            placeholder={
              "e.g. 2 years in Graphic Design at ABC Company..."
            }
            placeholderTextColor="#999999"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            value={experience}
            onChangeText={setExperience}
          />

        </View>


        {/* =====================================================
            CONTINUE BUTTON - OUTSIDE EXPERIENCE CARD
        ===================================================== */}

        <TouchableOpacity
          style={styles.continueButton}
          onPress={handleContinue}
          activeOpacity={0.8}
        >

          <Text
            style={styles.continueText}
          >
            Continue
          </Text>

          <Ionicons
            name="arrow-forward"
            size={27}
            color="#FFFFFF"
          />

        </TouchableOpacity>


        <View
          style={{ height: 30 }}
        />

      </ScrollView>


      {/* =====================================================
          PHOTO PREVIEW + DONE MODAL
      ===================================================== */}

      <Modal
        visible={showImageDone}
        transparent={true}
        animationType="fade"
        onRequestClose={
          cancelProfileImage
        }
      >

        <View
          style={styles.modalBackground}
        >

          <View
            style={styles.doneModal}
          >

            <Text
              style={styles.doneTitle}
            >
              Photo Preview
            </Text>


            <Text
              style={styles.doneSubtitle}
            >
              Your photo has been cropped successfully.
            </Text>


            <View
              style={styles.doneImageContainer}
            >

              {tempProfileImage && (

                <Image
                  source={{
                    uri: tempProfileImage,
                  }}
                  style={styles.doneImage}
                />

              )}

            </View>


            {/* DONE BUTTON */}

            <TouchableOpacity
              style={styles.doneButton}
              onPress={
                confirmProfileImage
              }
              activeOpacity={0.8}
            >

              <Ionicons
                name="checkmark-circle-outline"
                size={24}
                color="#FFFFFF"
              />

              <Text
                style={styles.doneButtonText}
              >
                Done
              </Text>

            </TouchableOpacity>


            {/* CANCEL */}

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={
                cancelProfileImage
              }
              activeOpacity={0.8}
            >

              <Text
                style={styles.cancelButtonText}
              >
                Cancel
              </Text>

            </TouchableOpacity>

          </View>

        </View>

      </Modal>

    </SafeAreaView>
  );
};


// =========================================================
// STYLES
// =========================================================

const styles = StyleSheet.create({

  // ========================================================
  // MAIN
  // ========================================================

  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  container: {
    paddingHorizontal: 18,
    paddingBottom: 30,
  },


  // ========================================================
  // HEADER
  // ========================================================

  header: {
    marginTop: 50,
    height: 105,
    flexDirection: "row",
    alignItems: "center",
  },

  backButton: {
    width: 45,
    height: 45,
    justifyContent: "center",
    alignItems: "center",
  },

  headerCenter: {
    flex: 1,
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 25,
    fontWeight: "700",
    color: "#6D4D35",
  },

  headerSubtitle: {
    fontSize: 16,
    color: "#6D4D35",
    marginTop: 5,
  },

  headerRight: {
    width: 45,
  },


  // ========================================================
  // CARD
  // ========================================================

  card: {
    backgroundColor: "#FFFFFF",

    borderRadius: 22,

    borderWidth: 1,

    borderColor: "#DFE1E4",

    padding: 20,

    marginBottom: 20,

    shadowColor: "#000",

    shadowOffset: {
      width: 0,
      height: 3,
    },

    shadowOpacity: 0.08,

    shadowRadius: 7,

    elevation: 3,
  },


  // ========================================================
  // SECTION HEADER
  // ========================================================

  sectionHeader: {
    flexDirection: "row",

    alignItems: "center",

    marginBottom: 22,
  },

  sectionIcon: {
    width: 55,

    height: 55,

    borderRadius: 28,

    backgroundColor: "#F1F4F7",

    justifyContent: "center",

    alignItems: "center",

    marginRight: 14,
  },

  sectionTitle: {
    fontSize: 21,

    fontWeight: "700",

    color: "#6D4D35",
  },

  sectionSubtitle: {
    fontSize: 15,

    color: "#6D4D35",

    marginTop: 5,
  },


  // ========================================================
  // PROFILE
  // ========================================================

  profileRow: {
    flexDirection: "row",

    justifyContent: "space-between",

    alignItems: "center",
  },

  profileUploadBox: {
    width: "57%",

    height: 225,

    borderWidth: 1.5,

    borderStyle: "dashed",

    borderColor: "#A26E4F",

    borderRadius: 18,

    backgroundColor: "#FFFCFA",

    justifyContent: "center",

    alignItems: "center",

    overflow: "hidden",
  },

  uploadedProfileImage: {
    width: "100%",

    height: "100%",
  },

  imageOverlay: {
    position: "absolute",

    bottom: 0,

    left: 0,

    right: 0,

    height: 50,

    backgroundColor: "#6D4D35",

    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",
  },

  overlayText: {
    color: "#FFFFFF",

    fontSize: 15,

    fontWeight: "600",

    marginLeft: 6,
  },

  uploadText: {
    color: "#6D4D35",

    fontSize: 19,

    fontWeight: "600",

    marginTop: 10,
  },

  fileText: {
    color: "#777777",

    fontSize: 14,

    marginTop: 7,
  },


  // ========================================================
  // PREVIEW
  // ========================================================

  previewBox: {
    width: "39%",

    alignItems: "center",
  },

  previewTitle: {
    fontSize: 15,

    color: "#6D4D35",

    marginBottom: 10,
  },

  previewCircle: {
    width: 120,

    height: 120,

    borderRadius: 60,

    backgroundColor: "#F1F4F7",

    borderWidth: 1,

    borderColor: "#DFE1E4",

    justifyContent: "center",

    alignItems: "center",

    overflow: "hidden",
  },

  previewImage: {
    width: "100%",

    height: "100%",
  },

  changeButton: {
    height: 40,

    borderRadius: 11,

    backgroundColor: "#F1F4F7",

    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    paddingHorizontal: 10,

    marginTop: 14,
  },

  changeButtonText: {
    color: "#6D4D35",

    fontSize: 13,

    fontWeight: "600",

    marginLeft: 5,
  },


  // ========================================================
  // DOCUMENT
  // ========================================================

  documentBox: {
    height: 180,

    borderWidth: 1.5,

    borderStyle: "dashed",

    borderColor: "#A26E4F",

    borderRadius: 18,

    backgroundColor: "#FFFCFA",

    justifyContent: "center",

    alignItems: "center",
  },

  documentText: {
    color: "#6D4D35",

    fontSize: 19,

    fontWeight: "600",

    marginTop: 9,
  },

  documentSubText: {
    color: "#777777",

    fontSize: 14,

    marginTop: 7,
  },


  // ========================================================
  // INFO
  // ========================================================

  infoRow: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    marginTop: 15,
  },

  infoText: {
    color: "#6D4D35",

    fontSize: 14,

    marginLeft: 5,
  },


  // ========================================================
  // DOCUMENT LIST
  // ========================================================

  documentList: {
    marginTop: 15,
  },

  documentItem: {
    minHeight: 65,

    backgroundColor: "#F8F8F8",

    borderWidth: 1,

    borderColor: "#DFE1E4",

    borderRadius: 12,

    flexDirection: "row",

    alignItems: "center",

    justifyContent: "space-between",

    paddingHorizontal: 12,

    marginBottom: 8,
  },

  documentLeft: {
    flexDirection: "row",

    alignItems: "center",

    flex: 1,
  },

  fileIcon: {
    width: 42,

    height: 42,

    borderRadius: 10,

    backgroundColor: "#F1F4F7",

    justifyContent: "center",

    alignItems: "center",

    marginRight: 10,
  },

  fileInfo: {
    flex: 1,
  },

  fileName: {
    fontSize: 14,

    fontWeight: "600",

    color: "#6D4D35",
  },

  fileType: {
    fontSize: 12,

    color: "#777777",

    marginTop: 3,
  },


  // ========================================================
  // EXPERIENCE
  // ========================================================

  inputLabel: {
    fontSize: 16,

    fontWeight: "600",

    color: "#6D4D35",

    marginBottom: 9,
  },

  experienceInput: {
    minHeight: 120,

    borderWidth: 1.5,

    borderColor: "#DFE1E4",

    borderRadius: 15,

    paddingHorizontal: 15,

    paddingVertical: 14,

    fontSize: 16,

    color: "#333333",

    backgroundColor: "#FFFFFF",

    marginBottom: 0,
  },


  // ========================================================
  // CONTINUE BUTTON - NOW OUTSIDE CARD
  // ========================================================

  continueButton: {
    height: 62,
    margin:"15%",
    borderRadius: 14,

    backgroundColor: "#6D4D35",

    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    marginBottom: 20,
  },

  continueText: {
    color: "#FFFFFF",

    fontSize: 20,

    fontWeight: "700",

    marginRight: 12,
  },


  // ========================================================
  // PHOTO PREVIEW MODAL
  // ========================================================

  modalBackground: {
    flex: 1,

    backgroundColor: "rgba(0,0,0,0.55)",

    justifyContent: "center",

    alignItems: "center",

    paddingHorizontal: 25,
  },

  doneModal: {
    width: "100%",

    backgroundColor: "#FFFFFF",

    borderRadius: 25,

    padding: 25,

    alignItems: "center",
  },

  doneTitle: {
    fontSize: 23,

    fontWeight: "700",

    color: "#6D4D35",

    textAlign: "center",
  },

  doneSubtitle: {
    fontSize: 14,

    color: "#777777",

    marginTop: 7,

    marginBottom: 20,

    textAlign: "center",
  },

  doneImageContainer: {
    width: 190,

    height: 190,

    borderRadius: 95,

    overflow: "hidden",

    backgroundColor: "#F1F4F7",

    borderWidth: 2,

    borderColor: "#A26E4F",

    justifyContent: "center",

    alignItems: "center",
  },

  doneImage: {
    width: "100%",

    height: "100%",
  },


  // ========================================================
  // DONE BUTTON
  // ========================================================

  doneButton: {
    width: "100%",

    height: 55,

    borderRadius: 13,

    backgroundColor: "#6D4D35",

    flexDirection: "row",

    justifyContent: "center",

    alignItems: "center",

    marginTop: 25,
  },

  doneButtonText: {
    color: "#FFFFFF",

    fontSize: 18,

    fontWeight: "700",

    marginLeft: 8,
  },


  // ========================================================
  // CANCEL BUTTON
  // ========================================================

  cancelButton: {
    width: "100%",

    height: 50,

    borderRadius: 13,

    justifyContent: "center",

    alignItems: "center",

    marginTop: 8,
  },

  cancelButtonText: {
    color: "#6D4D35",

    fontSize: 16,

    fontWeight: "600",
  },

});

export default CompleteProfile;
