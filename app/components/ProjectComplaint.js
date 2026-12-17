import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import LocalizedTextInput from "./LocalizedTextInput";
import Text from "../Screens/ThemedText";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/Supabase";

const REASONS = [
  { value: "missed_deadline", label: "Missed deadline" },
  { value: "work_quality", label: "Work quality" },
  { value: "scope_disagreement", label: "Scope disagreement" },
  { value: "payment_issue", label: "Payment issue" },
  { value: "communication", label: "Communication" },
  { value: "unprofessional_behavior", label: "Unprofessional behavior" },
  { value: "other", label: "Other" },
];

export default function ProjectComplaint({
  projectId,
  currentUserId,
  clientId,
  architectId,
  autoOpen = false,
  onClose,
}) {
  const isClient = String(currentUserId) === String(clientId);
  const isArchitect = String(currentUserId) === String(architectId);
  const respondentId = isClient ? architectId : isArchitect ? clientId : null;
  const [visible, setVisible] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (autoOpen) setVisible(true);
  }, [autoOpen]);

  if (!currentUserId || !respondentId) return null;

  const closeForm = () => {
    setVisible(false);
    setReason("");
    setDetails("");
    setError("");
    setSubmitted(false);
    onClose?.();
  };

  const submitComplaint = async () => {
    const trimmedDetails = details.trim();
    if (!reason) {
      setError("Please choose a reason.");
      return;
    }
    if (trimmedDetails.length < 10) {
      setError("Please describe the issue in at least 10 characters.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const complaintTable = projectId ? "project_complaints" : "profile_complaints";
      const complaintRecord = {
          complainant_id: currentUserId,
          respondent_id: respondentId,
          reason,
          details: trimmedDetails,
          ...(projectId ? { project_id: projectId } : {}),
      };
      const { error: submitError } = await supabase
        .from(complaintTable)
        .insert(complaintRecord);

      if (submitError) throw submitError;
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError.message || "Your concern could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {!autoOpen && <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Raise a concern about this project"
        style={styles.openButton}
        onPress={() => setVisible(true)}
      >
        <Ionicons name="flag-outline" size={18} color="#704329" />
        <Text style={styles.openButtonText}>Raise a concern</Text>
      </TouchableOpacity>}

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={closeForm}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            {submitted ? (
              <>
                <View style={styles.successIcon}>
                  <Ionicons name="checkmark" size={25} color="#FFFFFF" />
                </View>
                  <Text style={styles.title}>Complaint submitted</Text>
                <Text style={styles.description}>
                  Your complaint has been sent to the admin team for review.
                </Text>
                <TouchableOpacity style={styles.submitButton} onPress={closeForm}>
                  <Text style={styles.submitButtonText}>Done</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.headingRow}>
                  <View style={styles.headingCopy}>
                    <Text style={styles.title}>Submit a complaint</Text>
                    <Text style={styles.description}>
                      Tell us what happened. Our admin team will review your complaint.
                    </Text>
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Close concern form"
                    onPress={closeForm}
                    style={styles.closeButton}
                  >
                    <Ionicons name="close" size={22} color="#6B625B" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.label}>What is the issue?</Text>
                <ScrollView
                  style={styles.reasonList}
                  contentContainerStyle={styles.reasonOptions}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  {REASONS.map((item) => {
                    const selected = reason === item.value;
                    return (
                      <TouchableOpacity
                        key={item.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setReason(item.value)}
                        style={[styles.reasonOption, selected && styles.reasonOptionSelected]}
                      >
                        <Text style={[styles.reasonText, selected && styles.reasonTextSelected]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <Text style={styles.label}>Details</Text>
                <LocalizedTextInput
                  accessibilityLabel="Concern details"
                  style={styles.detailsInput}
                  value={details}
                  onChangeText={setDetails}
                  placeholder="Explain what happened and when..."
                  placeholderTextColor="#92877E"
                  multiline
                  maxLength={2000}
                  textAlignVertical="top"
                />
                <Text style={styles.characterCount}>{details.length}/2000</Text>

                {!!error && <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>}

                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.submitButton, submitting && styles.disabledButton]}
                  onPress={submitComplaint}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitButtonText}>Submit concern</Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  openButton: {
    minHeight: 44,
    marginHorizontal: 18,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#D8C6B7",
    borderRadius: 10,
    backgroundColor: "#FFF9F4",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  openButtonText: {
    color: "#704329",
    fontSize: 13,
    fontWeight: "700",
  },
  backdrop: {
    flex: 1,
    padding: 18,
    justifyContent: "center",
    backgroundColor: "rgba(25, 20, 17, 0.55)",
  },
  modalCard: {
    maxHeight: "90%",
    padding: 20,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  headingCopy: {
    flex: 1,
  },
  closeButton: {
    padding: 4,
    marginLeft: 8,
  },
  title: {
    color: "#292521",
    fontSize: 18,
    fontWeight: "800",
  },
  description: {
    color: "#70675F",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  label: {
    color: "#38312C",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  reasonList: {
    maxHeight: 132,
    marginBottom: 14,
  },
  reasonOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  reasonOption: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#E5DDD6",
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
  },
  reasonOptionSelected: {
    borderColor: "#704329",
    backgroundColor: "#F5EEE8",
  },
  reasonText: {
    color: "#6B625B",
    fontSize: 12,
  },
  reasonTextSelected: {
    color: "#704329",
    fontWeight: "700",
  },
  detailsInput: {
    minHeight: 104,
    padding: 11,
    borderWidth: 1,
    borderColor: "#E5DDD6",
    borderRadius: 9,
    color: "#292521",
    fontSize: 13,
  },
  characterCount: {
    alignSelf: "flex-end",
    color: "#92877E",
    fontSize: 11,
    marginTop: 4,
  },
  errorText: {
    color: "#B42318",
    fontSize: 12,
    marginTop: 8,
  },
  submitButton: {
    minHeight: 44,
    marginTop: 14,
    paddingHorizontal: 16,
    borderRadius: 9,
    backgroundColor: "#704329",
    alignItems: "center",
    justifyContent: "center",
  },
  disabledButton: {
    opacity: 0.65,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  successIcon: {
    width: 46,
    height: 46,
    marginBottom: 12,
    borderRadius: 23,
    backgroundColor: "#27845B",
    alignItems: "center",
    justifyContent: "center",
  },
});
