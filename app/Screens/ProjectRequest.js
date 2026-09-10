import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const ProjectRequest = ({ navigation }) => {
  const [requests, setRequests] = useState([
    {
      id: "1",
      userName: "Ahmed Khan",
      projectTitle: "Modern Family House",
      projectType: "Residential",
      budget: "PKR 8 - 10 Million",
      location: "Lahore, Pakistan",
      area: "10 Marla",
      colorScheme: "White, Beige & Brown",
      requirements:
        "I need a modern 2-story family house with 4 bedrooms, attached bathrooms, a spacious living room, modern kitchen, car parking and a small lawn.",
      additionalRequirements:
        "The house should have large windows, good natural lighting and a modern exterior elevation.",
      date: "01 September 2026",
      status: "Pending",
    },

    {
      id: "2",
      userName: "Sara Ahmed",
      projectTitle: "Luxury Interior Design",
      projectType: "Interior Design",
      budget: "PKR 2 - 3 Million",
      location: "Islamabad, Pakistan",
      area: "2,000 Sq. Ft.",
      colorScheme: "Cream, Gold & Dark Brown",
      requirements:
        "I want a luxury interior design for my living room, dining area and master bedroom with elegant furniture and modern lighting.",
      additionalRequirements:
        "Please keep the design minimal but luxurious with enough storage space.",
      date: "31 August 2026",
      status: "Pending",
    },

    {
      id: "3",
      userName: "Usman Ali",
      projectTitle: "Contemporary Villa",
      projectType: "Villa",
      budget: "PKR 12 - 15 Million",
      location: "Karachi, Pakistan",
      area: "1 Kanal",
      colorScheme: "Grey, White & Wood",
      requirements:
        "I need a contemporary villa design with 5 bedrooms, double height living area, modern kitchen, swimming pool and landscaped garden.",
      additionalRequirements:
        "The exterior should look premium and modern with proper outdoor lighting.",
      date: "29 August 2026",
      status: "Pending",
    },
  ]);

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Open request details
  const openRequest = (request) => {
    setSelectedRequest(request);
    setModalVisible(true);
  };

  // Accept Request
  const acceptRequest = () => {
    setRequests((previousRequests) =>
      previousRequests.map((item) =>
        item.id === selectedRequest.id
          ? { ...item, status: "Accepted" }
          : item
      )
    );

    setSelectedRequest({
      ...selectedRequest,
      status: "Accepted",
    });
  };

  // Reject Request
  const rejectRequest = () => {
    setRequests((previousRequests) =>
      previousRequests.map((item) =>
        item.id === selectedRequest.id
          ? { ...item, status: "Rejected" }
          : item
      )
    );

    setSelectedRequest({
      ...selectedRequest,
      status: "Rejected",
    });
  };

  // Request Card
  const renderRequest = ({ item }) => {
    return (
      <TouchableOpacity
        style={styles.requestCard}
        activeOpacity={0.85}
        onPress={() => openRequest(item)}
      >
        {/* Top Row */}
        <View style={styles.cardTopRow}>
          <View style={styles.userIcon}>
            <Ionicons
              name="person"
              size={22}
              color="#FFFFFF"
            />
          </View>

          <View style={styles.userInfo}>
            <Text style={styles.userName}>
              {item.userName}
            </Text>

            <Text style={styles.requestDate}>
              {item.date}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              item.status === "Accepted" &&
                styles.acceptedBadge,
              item.status === "Rejected" &&
                styles.rejectedBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                item.status === "Accepted" &&
                  styles.acceptedText,
                item.status === "Rejected" &&
                  styles.rejectedText,
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        {/* Project Information */}
        <View style={styles.cardBody}>
          <Text style={styles.projectTitle}>
            {item.projectTitle}
          </Text>

          <View style={styles.infoRow}>
            <Ionicons
              name="business-outline"
              size={17}
              color="#6D4D35"
            />

            <Text style={styles.infoText}>
              {item.projectType}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons
              name="cash-outline"
              size={17}
              color="#6D4D35"
            />

            <Text style={styles.infoText}>
              {item.budget}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons
              name="location-outline"
              size={17}
              color="#6D4D35"
            />

            <Text style={styles.infoText}>
              {item.location}
            </Text>
          </View>
        </View>

        {/* View Details */}
        <View style={styles.viewDetails}>
          <Text style={styles.viewDetailsText}>
            View Request Details
          </Text>

          <Ionicons
            name="chevron-forward"
            size={20}
            color="#6D4D35"
          />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>

      {/* ================= HEADER ================= */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons
            name="arrow-back"
            size={25}
            color="#6D4D35"
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Project Requests
        </Text>

        <View style={styles.headerSpace} />
      </View>

      {/* ================= INTRO ================= */}

      <View style={styles.intro}>
        <Text style={styles.mainTitle}>
          Received Requests
        </Text>

        <Text style={styles.subTitle}>
          Review project requests received from users
        </Text>
      </View>

      {/* ================= REQUEST LIST ================= */}

      <FlatList
        data={requests}
        renderItem={renderRequest}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />

      {/* ================= REQUEST DETAIL MODAL ================= */}

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>

          <View style={styles.modalContainer}>

            {/* Modal Header */}

            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  Project Request
                </Text>

                <Text style={styles.modalSubTitle}>
                  Request Details
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons
                  name="close"
                  size={24}
                  color="#333333"
                />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalContent}
            >
              {selectedRequest && (
                <>

                  {/* User */}

                  <View style={styles.userSection}>
                    <View style={styles.largeUserIcon}>
                      <Ionicons
                        name="person"
                        size={25}
                        color="#FFFFFF"
                      />
                    </View>

                    <View>
                      <Text style={styles.modalUserName}>
                        {selectedRequest.userName}
                      </Text>

                      <Text style={styles.modalDate}>
                        Request received on{" "}
                        {selectedRequest.date}
                      </Text>
                    </View>
                  </View>

                  {/* Project Name */}

                  <Text style={styles.projectDetailTitle}>
                    {selectedRequest.projectTitle}
                  </Text>

                  {/* Project Type */}

                  <View style={styles.detailBox}>
                    <View style={styles.detailIcon}>
                      <Ionicons
                        name="business-outline"
                        size={22}
                        color="#6D4D35"
                      />
                    </View>

                    <View style={styles.detailInfo}>
                      <Text style={styles.detailLabel}>
                        Project Type
                      </Text>

                      <Text style={styles.detailValue}>
                        {selectedRequest.projectType}
                      </Text>
                    </View>
                  </View>

                  {/* Budget */}

                  <View style={styles.detailBox}>
                    <View style={styles.detailIcon}>
                      <Ionicons
                        name="cash-outline"
                        size={22}
                        color="#6D4D35"
                      />
                    </View>

                    <View style={styles.detailInfo}>
                      <Text style={styles.detailLabel}>
                        Estimated Budget
                      </Text>

                      <Text style={styles.detailValue}>
                        {selectedRequest.budget}
                      </Text>
                    </View>
                  </View>

                  {/* Location */}

                  <View style={styles.detailBox}>
                    <View style={styles.detailIcon}>
                      <Ionicons
                        name="location-outline"
                        size={22}
                        color="#6D4D35"
                      />
                    </View>

                    <View style={styles.detailInfo}>
                      <Text style={styles.detailLabel}>
                        Location
                      </Text>

                      <Text style={styles.detailValue}>
                        {selectedRequest.location}
                      </Text>
                    </View>
                  </View>

                  {/* Area */}

                  <View style={styles.detailBox}>
                    <View style={styles.detailIcon}>
                      <Ionicons
                        name="resize-outline"
                        size={22}
                        color="#6D4D35"
                      />
                    </View>

                    <View style={styles.detailInfo}>
                      <Text style={styles.detailLabel}>
                        Plot / Area Size
                      </Text>

                      <Text style={styles.detailValue}>
                        {selectedRequest.area}
                      </Text>
                    </View>
                  </View>

                  {/* Color Scheme */}

                  <View style={styles.sectionBox}>
                    <Text style={styles.sectionTitle}>
                      Preferred Color Scheme
                    </Text>

                    <View style={styles.colorSchemeBox}>
                      <View style={styles.colorCircle} />

                      <Text style={styles.colorText}>
                        {selectedRequest.colorScheme}
                      </Text>
                    </View>
                  </View>

                  {/* Requirements */}

                  <View style={styles.sectionBox}>
                    <Text style={styles.sectionTitle}>
                      User Requirements
                    </Text>

                    <Text style={styles.requirementText}>
                      {selectedRequest.requirements}
                    </Text>
                  </View>

                  {/* Additional Requirements */}

                  <View style={styles.sectionBox}>
                    <Text style={styles.sectionTitle}>
                      Additional Requirements
                    </Text>

                    <Text style={styles.requirementText}>
                      {selectedRequest.additionalRequirements}
                    </Text>
                  </View>

                  {/* Status */}

                  <View style={styles.currentStatusBox}>
                    <Text style={styles.statusLabel}>
                      Request Status
                    </Text>

                    <Text
                      style={[
                        styles.currentStatus,
                        selectedRequest.status ===
                          "Accepted" &&
                          styles.currentAccepted,
                        selectedRequest.status ===
                          "Rejected" &&
                          styles.currentRejected,
                      ]}
                    >
                      {selectedRequest.status}
                    </Text>
                  </View>

                  {/* Buttons */}

                  {selectedRequest.status ===
                    "Pending" && (
                    <View style={styles.buttonsRow}>

                      <TouchableOpacity
                        style={styles.rejectButton}
                        onPress={rejectRequest}
                      >
                        <Ionicons
                          name="close-circle-outline"
                          size={20}
                          color="#6D4D35"
                        />

                        <Text style={styles.rejectText}>
                          Reject
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.acceptButton}
                        onPress={acceptRequest}
                      >
                        <Ionicons
                          name="checkmark-circle-outline"
                          size={20}
                          color="#FFFFFF"
                        />

                        <Text style={styles.acceptText}>
                          Accept Request
                        </Text>
                      </TouchableOpacity>

                    </View>
                  )}

                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
};

export default ProjectRequest;


/* =====================================================
                        STYLES
===================================================== */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F7F5",
  },

  /* HEADER */

  header: {
    height: 60,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#E6E0DC",
  },

  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#6D4D35",
  },

  headerSpace: {
    width: 40,
  },

  /* INTRO */

  intro: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 12,
  },

  mainTitle: {
    fontSize: 25,
    fontWeight: "700",
    color: "#6D4D35",
  },

  subTitle: {
    fontSize: 14,
    color: "#777777",
    marginTop: 5,
  },

  /* LIST */

  list: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  /* REQUEST CARD */

  requestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E8E1DC",

    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.07,
    shadowRadius: 5,

    elevation: 3,
  },

  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },

  userIcon: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "#6D4D35",
    alignItems: "center",
    justifyContent: "center",
  },

  userInfo: {
    flex: 1,
    marginLeft: 12,
  },

  userName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333333",
  },

  requestDate: {
    fontSize: 12,
    color: "#888888",
    marginTop: 3,
  },

  statusBadge: {
    backgroundColor: "#FFF4E5",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 15,
  },

  statusText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#B26A00",
  },

  acceptedBadge: {
    backgroundColor: "#E8F5E9",
  },

  acceptedText: {
    color: "#2E7D32",
  },

  rejectedBadge: {
    backgroundColor: "#FDECEC",
  },

  rejectedText: {
    color: "#C0392B",
  },

  cardBody: {
    padding: 15,
  },

  projectTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#6D4D35",
    marginBottom: 10,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },

  infoText: {
    fontSize: 13,
    color: "#666666",
    marginLeft: 8,
  },

  viewDetails: {
    height: 45,
    borderTopWidth: 1,
    borderTopColor: "#EEEEEE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
  },

  viewDetailsText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6D4D35",
  },

  /* ================= MODAL ================= */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },

  modalContainer: {
    width: "100%",
    maxHeight: "85%",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    overflow: "hidden",
  },

  modalHeader: {
    minHeight: 70,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#6D4D35",
  },

  modalSubTitle: {
    fontSize: 12,
    color: "#888888",
    marginTop: 2,
  },

  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F5F5F5",
    alignItems: "center",
    justifyContent: "center",
  },

  modalContent: {
    padding: 20,
    paddingBottom: 30,
  },

  /* USER */

  userSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },

  largeUserIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#6D4D35",
    alignItems: "center",
    justifyContent: "center",
  },

  modalUserName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333333",
    marginLeft: 12,
  },

  modalDate: {
    fontSize: 11,
    color: "#888888",
    marginLeft: 12,
    marginTop: 3,
  },

  projectDetailTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#6D4D35",
    marginBottom: 15,
  },

  /* DETAIL BOX */

  detailBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAF8F6",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },

  detailIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#EFE6DF",
    alignItems: "center",
    justifyContent: "center",
  },

  detailInfo: {
    marginLeft: 12,
    flex: 1,
  },

  detailLabel: {
    fontSize: 11,
    color: "#888888",
  },

  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333333",
    marginTop: 3,
  },

  /* SECTION */

  sectionBox: {
    marginTop: 15,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6D4D35",
    marginBottom: 8,
  },

  requirementText: {
    fontSize: 14,
    lineHeight: 21,
    color: "#666666",
    backgroundColor: "#FAF8F6",
    padding: 13,
    borderRadius: 10,
  },

  /* COLOR SCHEME */

  colorSchemeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAF8F6",
    padding: 13,
    borderRadius: 10,
  },

  colorCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#6D4D35",
    marginRight: 10,
    borderWidth: 3,
    borderColor: "#E6D9D0",
  },

  colorText: {
    fontSize: 14,
    color: "#555555",
    fontWeight: "600",
  },

  /* STATUS */

  currentStatusBox: {
    marginTop: 20,
    padding: 13,
    backgroundColor: "#FAF8F6",
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  statusLabel: {
    fontSize: 14,
    color: "#777777",
  },

  currentStatus: {
    fontSize: 14,
    fontWeight: "700",
    color: "#B26A00",
  },

  currentAccepted: {
    color: "#2E7D32",
  },

  currentRejected: {
    color: "#C0392B",
  },

  /* BUTTONS */

  buttonsRow: {
    flexDirection: "row",
    marginTop: 20,
    gap: 10,
  },

  rejectButton: {
    flex: 1,
    height: 48,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#6D4D35",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  rejectText: {
    color: "#6D4D35",
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 6,
  },

  acceptButton: {
    flex: 1.4,
    height: 48,
    borderRadius: 11,
    backgroundColor: "#6D4D35",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  acceptText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 6,
  },
});