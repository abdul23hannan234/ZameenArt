import React, { useState } from "react";
import { View, StyleSheet, TextInput, TouchableOpacity, ScrollView, Modal, Alert, ActivityIndicator } from 'react-native';
import Text from './ThemedText';
import { supabase } from '@/Supabase';

// NOTE: this screen must be opened with the architect's id, e.g.
//   navigation.navigate('Request', { architectId: architect.id })
// (project_requests.architect_id is NOT NULL, so we need to know who
// the request is being sent to.)

// Simple v4-style uuid so we know the request's id up-front (it is stored in
// the architect's notification so the detail screen can load/update it).
const makeUuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });

const Request = ({ navigation, route }) => {
  const architectId = route?.params?.architectId ?? route?.params?.architect_id;

  const [projectType, setProjectType] = useState("");
  const [location, setLocation] = useState("");
  const [area, setArea] = useState("");
  const [requirements, setRequirements] = useState("");
  const [budget, setBudget] = useState("");

  // optional detail fields (shown on the architect's request detail screen)
  const [floors, setFloors] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [deadline, setDeadline] = useState("");
  const [description, setDescription] = useState("");

  const [bankId, setBankId] = useState("");

  const [showBankModal, setShowBankModal] = useState(false);
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const parseBudget = () => Number(budget.replace(/,/g, "").trim());

  const handleNext = () => {
    if (
      projectType.trim() === "" ||
      location.trim() === "" ||
      area.trim() === "" ||
      requirements.trim() === "" ||
      budget.trim() === ""
    ) {
      Alert.alert(
        "Required Fields",
        "Please fill all the fields before continuing."
      );
      return;
    }

    const budgetNumber = parseBudget();

    if (Number.isNaN(budgetNumber) || budgetNumber < 0) {
      Alert.alert(
        "Invalid Budget",
        "Please enter a valid budget amount."
      );
      return;
    }

    if (!architectId) {
      Alert.alert(
        "Architect Not Selected",
        "Please open this form from an architect's profile so the request knows who to go to."
      );
      return;
    }

    setShowBankModal(true);
  };

  const handleBankNext = () => {
    if (bankId.trim() === "") {
      Alert.alert(
        "Bank ID Required",
        "Please enter your Bank ID before continuing."
      );
      return;
    }

    setShowBankModal(false);

    setTimeout(() => {
      setShowFeeModal(true);
    }, 300);
  };

  const handleFeeNext = async () => {
    if (submitting) {
      return;
    }

    try {
      setSubmitting(true);

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        Alert.alert("Error", "Unable to verify your session. Please log in again.");
        return;
      }

      const { data: clientAccount } = await supabase
        .from('users')
        .select('full_name, surname')
        .eq('id', user.id)
        .maybeSingle();
      const clientName = [
        clientAccount?.full_name || user.user_metadata?.full_name,
        clientAccount?.surname || user.user_metadata?.surname,
      ].filter(Boolean).join(' ') || user.email?.split('@')[0] || '';

      const requestId = makeUuid();

      const { error } = await supabase
        .from('project_requests')
        .insert({
          id: requestId,
          client_id: user.id,
          client_name: clientName,
          architect_id: architectId,
          project_type: projectType.trim(),
          location: location.trim(),
          plot_area: area.trim(),
          requirements: requirements.trim(),
          budget: parseBudget(),
          floors: floors.trim() || null,
          bedrooms: bedrooms.trim() || null,
          bathrooms: bathrooms.trim() || null,
          deadline: deadline.trim() || null,
          description: description.trim() || null,
        });

      if (error) {
        console.log('Project request error:', error);
        Alert.alert("Unable to send request", error.message);
        return;
      }

      const { error: notificationError } = await supabase.functions.invoke(
        'send-project-request-push',
        { body: { request_id: requestId } }
      );
      if (notificationError) {
        // The project request is already saved. Keep that success intact and
        // log delivery setup problems for diagnosis.
        console.warn('Project request saved, but notification delivery failed:', notificationError.message);
      }

      setShowFeeModal(false);

      setTimeout(() => {
        setShowSuccessModal(true);
      }, 300);
    } catch (err) {
      console.log('Project request error:', err);
      Alert.alert("Error", "Something went wrong while sending your request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDone = () => {
    setShowSuccessModal(false);

    // clear the form so it can't be submitted twice by accident
    setProjectType("");
    setLocation("");
    setArea("");
    setRequirements("");
    setBudget("");
    setFloors("");
    setBedrooms("");
    setBathrooms("");
    setDeadline("");
    setDescription("");
    setBankId("");

    navigation?.goBack();
  };

  return (
    <View style={styles.container}>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >

        {/* GO BACK */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.9}  >
          <Text style={styles.backArrow}>‹</Text>
          
        </TouchableOpacity>

        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.title}>
            Project Request
          </Text>

          <Text style={styles.subtitle}>
            Fill in your project requirements
          </Text>
        </View>

        {/* PROJECT TYPE */}
        <Text style={styles.label}>
          Project Type
        </Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. House, Villa, Office"
          placeholderTextColor="#999"
          value={projectType}
          onChangeText={setProjectType}
        />

        {/* LOCATION */}
        <Text style={styles.label}>
          Location
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Enter project location"
          placeholderTextColor="#999"
          value={location}
          onChangeText={setLocation}
        />

        {/* PLOT AREA */}
        <Text style={styles.label}>
          Plot Area
        </Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. 5 Marla, 10 Marla, 1 Kanal"
          placeholderTextColor="#999"
          value={area}
          onChangeText={setArea}
        />

        {/* FLOORS (optional) */}
        <Text style={styles.label}>
          Floors (optional)
        </Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. 2"
          placeholderTextColor="#999"
          value={floors}
          onChangeText={setFloors}
        />

        {/* BEDROOMS (optional) */}
        <Text style={styles.label}>
          Bedrooms (optional)
        </Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. 4"
          placeholderTextColor="#999"
          value={bedrooms}
          onChangeText={setBedrooms}
        />

        {/* BATHROOMS (optional) */}
        <Text style={styles.label}>
          Bathrooms (optional)
        </Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. 5"
          placeholderTextColor="#999"
          value={bathrooms}
          onChangeText={setBathrooms}
        />

        {/* DEADLINE (optional) */}
        <Text style={styles.label}>
          Deadline in Days (optional)
        </Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. 25"
          placeholderTextColor="#999"
          keyboardType="numeric"
          value={deadline}
          onChangeText={setDeadline}
        />

        {/* DESCRIPTION (optional) */}
        <Text style={styles.label}>
          Project Description (optional)
        </Text>

        <TextInput
          style={styles.textArea}
          placeholder="Briefly describe the project..."
          placeholderTextColor="#999"
          multiline={true}
          textAlignVertical="top"
          value={description}
          onChangeText={setDescription}
        />

        {/* REQUIREMENTS */}
        <Text style={styles.label}>
          Project Requirements
        </Text>

        <TextInput
          style={styles.textArea}
          placeholder="Describe your project requirements..."
          placeholderTextColor="#999"
          multiline={true}
          textAlignVertical="top"
          value={requirements}
          onChangeText={setRequirements}
        />

        {/* BUDGET */}
        <Text style={styles.label}>
          Estimated Budget
        </Text>

        <View style={styles.budgetBox}>
          <Text style={styles.pkr}>
            PKR
          </Text>

          <TextInput
            style={styles.budgetInput}
            placeholder="Enter your budget"
            placeholderTextColor="#999"
            keyboardType="numeric"
            value={budget}
            onChangeText={setBudget}
          />
        </View>

        {/* NEXT BUTTON */}
        <TouchableOpacity
          style={styles.nextButton}
          activeOpacity={0.8}
          onPress={handleNext}
        >
          <Text style={styles.nextText}>
            Next
          </Text>
        </TouchableOpacity>

      </ScrollView>

      {/* ================= BANK VERIFICATION ================= */}

      <Modal
        visible={showBankModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowBankModal(false)}
      >
        <View style={styles.modalBackground}>

          <View style={styles.modalBox}>

            <Text style={styles.modalTitle}>
              Bank Verification
            </Text>

            <Text style={styles.modalDescription}>
              Enter your Bank ID to continue with
              your project request.
            </Text>

            <Text style={styles.modalLabel}>
              Bank ID
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Enter your Bank ID"
              placeholderTextColor="#999"
              value={bankId}
              onChangeText={setBankId}
            />

            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleBankNext}
              activeOpacity={0.8}
            >
              <Text style={styles.modalButtonText}>
                Next
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowBankModal(false)}
            >
              <Text style={styles.cancelText}>
                Cancel
              </Text>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

      {/* ================= FEE CHARGES ================= */}

      <Modal
        visible={showFeeModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowFeeModal(false)}
      >
        <View style={styles.modalBackground}>

          <View style={styles.modalBox}>

            <Text style={styles.modalTitle}>
              Specific Fee Charges
            </Text>

            <Text style={styles.modalDescription}>
              A service fee is required to send your
              project request to the architect.
            </Text>

            <View style={styles.feeBox}>

              <Text style={styles.feeLabel}>
                Architect Request Fee
              </Text>

              <Text style={styles.feeAmount}>
                PKR 2,000
              </Text>

            </View>

            <Text style={styles.feeNote}>
              This fee is charged for processing and
              sending your project request.
            </Text>

            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleFeeNext}
              activeOpacity={0.8}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.modalButtonText}>
                  Next
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowFeeModal(false)}
              disabled={submitting}
            >
              <Text style={styles.cancelText}>
                Cancel
              </Text>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

      {/* ================= SUCCESS ================= */}

      <Modal
        visible={showSuccessModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={styles.modalBackground}>

          <View style={styles.modalBox}>

            <View style={styles.successCircle}>
              <Text style={styles.successTick}>
                ✓
              </Text>
            </View>

            <Text style={styles.successTitle}>
              Request Successful
            </Text>

            <Text style={styles.modalDescription}>
              Your project request has been successfully
              submitted to the architect.
            </Text>

            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleDone}
              activeOpacity={0.8}
            >
              <Text style={styles.modalButtonText}>
                Done
              </Text>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

    </View>
  );
};

export default Request;

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  /* GO BACK */

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 28,
    marginBottom: 5,
  },

  backArrow: {
    fontSize: 70,
    color: "#6D4D35",
    lineHeight: 32,
    marginRight: 15,
  },

  backText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#6D4D35",
  },

  /* HEADER */

  header: {
    paddingTop: 10,
    paddingBottom: 10,
  },

  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#3B2E27",
  },

  subtitle: {
    fontSize: 14,
    color: "#777777",
    marginTop: 6,
  },

  /* FORM */

  label: {
    fontSize: 15,
    fontWeight: "600",
    color: "#3B2E27",
    marginTop: 18,
    marginBottom: 8,
  },

  input: {
    height: 52,
    borderWidth: 1,
    borderColor: "#D8D0CA",
    borderRadius: 10,
    backgroundColor: "#FAFAFA",
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#222222",
  },

  textArea: {
    height: 130,
    borderWidth: 1,
    borderColor: "#D8D0CA",
    borderRadius: 10,
    backgroundColor: "#FAFAFA",
    paddingHorizontal: 14,
    paddingTop: 14,
    fontSize: 14,
    color: "#222222",
  },

  budgetBox: {
    height: 52,
    borderWidth: 1,
    borderColor: "#D8D0CA",
    borderRadius: 10,
    backgroundColor: "#FAFAFA",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },

  pkr: {
    fontSize: 13,
    fontWeight: "700",
    color: "#6D4D35",
    marginRight: 10,
  },

  budgetInput: {
    flex: 1,
    fontSize: 14,
    color: "#222222",
  },

  nextButton: {
    height: 53,
    backgroundColor: "#6D4D35",
    borderRadius: 10,
    marginTop: 30,
    alignItems: "center",
    justifyContent: "center",
  },

  nextText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  /* MODAL */

  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 25,
  },

  modalBox: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 25,
  },

  modalTitle: {
    fontSize: 23,
    fontWeight: "700",
    color: "#3B2E27",
    textAlign: "center",
  },

  modalDescription: {
    fontSize: 14,
    color: "#777777",
    textAlign: "center",
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 20,
  },

  modalLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3B2E27",
    marginBottom: 8,
  },

  modalInput: {
    height: 50,
    borderWidth: 1,
    borderColor: "#D8D0CA",
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#222222",
    backgroundColor: "#FAFAFA",
  },

  modalButton: {
    height: 50,
    backgroundColor: "#6D4D35",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },

  modalButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  cancelText: {
    textAlign: "center",
    color: "#777777",
    fontSize: 14,
    marginTop: 15,
  },

  /* FEE */

  feeBox: {
    backgroundColor: "#F5F0EC",
    borderRadius: 12,
    padding: 18,
    marginTop: 5,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  feeLabel: {
    fontSize: 14,
    color: "#555555",
    flex: 1,
  },

  feeAmount: {
    fontSize: 18,
    fontWeight: "700",
    color: "#6D4D35",
  },

  feeNote: {
    fontSize: 12,
    color: "#888888",
    lineHeight: 18,
    marginTop: 12,
  },

  /* SUCCESS */

  successCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#F0E9E4",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 15,
  },

  successTick: {
    fontSize: 40,
    fontWeight: "700",
    color: "#6D4D35",
  },

  successTitle: {
    fontSize: 23,
    fontWeight: "700",
    color: "#3B2E27",
    textAlign: "center",
  },

});
