import React, { useState } from "react";
import { SafeAreaView, View, StyleSheet, FlatList, Image, TouchableOpacity, Modal, TextInput, ScrollView, Alert } from 'react-native';
import Text from './ThemedText';
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../Theme/ThemeProvider";

const Portfolio = ({ navigation }) => {
  const { theme, darkMode } = useTheme();
  const [portfolioData, setPortfolioData] = useState([
    {
      id: "1",
      title: "Modern Family House",
      category: "Residential",
      location: "Lahore, Pakistan",
      projectType: "House",
      completionDate: "March 2026",
      budget: "PKR 8.5 Million",
      status: "Completed",
      image:
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80",
      description:
        "A modern two-story family house designed with a spacious layout, elegant exterior and comfortable interior spaces.",
      services:
        "2D Floor Plan, 3D Exterior, Interior Design, Budget Estimation",
    },

    {
      id: "2",
      title: "Luxury Living Room",
      category: "Interior Design",
      location: "Islamabad, Pakistan",
      projectType: "Interior",
      completionDate: "January 2026",
      budget: "PKR 2.2 Million",
      status: "Completed",
      image:
        "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80",
      description:
        "Luxury living room designed with modern furniture, elegant lighting and a warm color combination.",
      services:
        "Interior Design, Furniture Planning, Lighting Design",
    },

    {
      id: "3",
      title: "Contemporary Villa",
      category: "Residential",
      location: "Karachi, Pakistan",
      projectType: "Villa",
      completionDate: "December 2025",
      budget: "PKR 15 Million",
      status: "Completed",
      image:
        "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1000&q=80",
      description:
        "A contemporary villa featuring a stylish exterior, open spaces and modern architectural elements.",
      services:
        "Architectural Design, 2D Planning, 3D Exterior, Interior Design",
    },

    {
      id: "4",
      title: "Modern Office Building",
      category: "Commercial",
      location: "Faisalabad, Pakistan",
      projectType: "Office",
      completionDate: "October 2025",
      budget: "PKR 12 Million",
      status: "Completed",
      image:
        "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1000&q=80",
      description:
        "A professional office building designed to provide a productive and comfortable working environment.",
      services:
        "Commercial Planning, Exterior Design, Interior Design",
    },
  ]);

  const [selectedProject, setSelectedProject] = useState(null);

  const [detailModalVisible, setDetailModalVisible] = useState(false);

  const [editMode, setEditMode] = useState(false);

  const [editData, setEditData] = useState({});

  // Open project details
  const openProject = (project) => {
    setSelectedProject(project);
    setEditData(project);
    setEditMode(false);
    setDetailModalVisible(true);
  };

  // Start editing
  const startEditing = () => {
    setEditData(selectedProject);
    setEditMode(true);
  };

  // Save edited project
  const saveChanges = () => {
    setPortfolioData((previousData) =>
      previousData.map((item) =>
        item.id === editData.id ? editData : item
      )
    );

    setSelectedProject(editData);
    setEditMode(false);

    Alert.alert(
      "Success",
      "Portfolio project updated successfully."
    );
  };

  // Delete project
  const deleteProject = () => {
    Alert.alert(
      "Delete Project",
      "Are you sure you want to delete this project?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            setPortfolioData((previousData) =>
              previousData.filter(
                (item) => item.id !== selectedProject.id
              )
            );

            setDetailModalVisible(false);
            setSelectedProject(null);
          },
        },] );};

  // Input component
  const EditField = ({
    label,
    value,
    field,
    multiline = false,
  }) => {
    return (
      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>{label}</Text>

        <TextInput
          value={value}
          onChangeText={(text) =>
            setEditData({
              ...editData,
              [field]: text,
            })
          }
          style={[
            styles.input,
            darkMode && { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text },
            multiline && styles.multilineInput,
          ]}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          placeholder={`Enter ${label}`}
          placeholderTextColor="#999" />
      </View>
    );
  };

  // Portfolio Card
  const renderPortfolio = ({ item }) => {
    return (
      <TouchableOpacity
        style={[styles.card, darkMode && { backgroundColor: theme.card }]}
        activeOpacity={0.9}
        onPress={() => openProject(item)} >
        <Image
          source={{ uri: item.image }}
          style={styles.projectImage} />

        <View style={styles.cardContent}>
          <View style={styles.titleRow}>
            <Text
              style={styles.projectTitle}
              numberOfLines={1}>
              {item.title}
            </Text>

            <Ionicons
              name="chevron-forward"
              size={22}
              color="#6D4D35"/>
          </View>

          <Text style={styles.category}>
            {item.category}
          </Text>

          <View style={styles.locationRow}>
            <Ionicons
              name="location-outline"
              size={15}
              color="#777" />

            <Text style={styles.location}>
              {item.location}
            </Text>
          </View>

          <Text
            style={styles.description}
            numberOfLines={2} >
            {item.description}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, darkMode && { backgroundColor: theme.background }]}>

      {/* HEADER */}
      <View style={[styles.header, darkMode && { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.backButton, darkMode && { backgroundColor: theme.card }]}
          onPress={() => navigation.goBack()}>
          <Ionicons
            name="arrow-back"
            size={25}
            color="#6D4D35" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Portfolio
        </Text>

        <View style={styles.headerSpace} />
      </View>

      {/* INTRO */}
      <View style={styles.intro}>
        <Text style={styles.mainTitle}>
          My Projects
        </Text>

        <Text style={styles.subTitle}>
          Explore my completed architectural and design projects
        </Text>
      </View>

      {/* PROJECT LIST */}
      <FlatList
        data={portfolioData}
        renderItem={renderPortfolio}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}/>
      {/* ================= PROJECT DETAIL MODAL ================= */}

      <Modal
        visible={detailModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() =>
          setDetailModalVisible(false)}>
        <View style={styles.modalBackground}>

          <View style={[styles.modalContainer, darkMode && { backgroundColor: theme.background }]}>

            {/* MODAL HEADER */}
            <View style={[styles.modalHeader, darkMode && { borderBottomColor: theme.border }]}>

              <Text style={styles.modalTitle}>
                {editMode
                  ? "Edit Project"
                  : "Project Details"}
              </Text>

              <TouchableOpacity
                onPress={() => {
                  setDetailModalVisible(false);
                  setEditMode(false);}} >
                <Ionicons
                  name="close"
                  size={28}
                  color="#333" />
              </TouchableOpacity>

            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScroll} >

              {/* IMAGE */}

              {!editMode && selectedProject && (
                <Image
                  source={{
                    uri: selectedProject.image,}}
                  style={styles.detailImage} /> )}

              {/* ================= VIEW MODE ================= */}

              {!editMode && selectedProject && (
                <View>

                  <Text style={styles.detailTitle}>
                    {selectedProject.title}
                  </Text>

                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>
                      {selectedProject.status}
                    </Text>
                  </View>

                  {/* Category */}

                  <View style={styles.detailRow}>
                    <Ionicons
                      name="grid-outline"
                      size={20}
                      color="#6D4D35" />

                    <View>
                      <Text style={styles.detailLabel}>
                        Category
                      </Text>

                      <Text style={styles.detailValue}>
                        {selectedProject.category}
                      </Text>
                    </View>
                  </View>

                  {/* Location */}

                  <View style={styles.detailRow}>
                    <Ionicons
                      name="location-outline"
                      size={20}
                      color="#6D4D35"  />

                    <View>
                      <Text style={styles.detailLabel}>
                        Location
                      </Text>

                      <Text style={styles.detailValue}>
                        {selectedProject.location}
                      </Text>
                    </View>
                  </View>

                  {/* Project Type */}

                  <View style={styles.detailRow}>
                    <Ionicons
                      name="business-outline"
                      size={20}
                      color="#6D4D35"  />

                    <View>
                      <Text style={styles.detailLabel}>
                        Project Type
                      </Text>

                      <Text style={styles.detailValue}>
                        {selectedProject.projectType}
                      </Text>
                    </View>
                  </View>

                  {/* Completion */}

                  <View style={styles.detailRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={20}
                      color="#6D4D35" />

                    <View>
                      <Text style={styles.detailLabel}>
                        Completion Date
                      </Text>

                      <Text style={styles.detailValue}>
                        {selectedProject.completionDate}
                      </Text>
                    </View>
                  </View>

                  {/* Budget */}

                  <View style={styles.detailRow}>
                    <Ionicons
                      name="cash-outline"
                      size={20}
                      color="#6D4D35" />

                    <View>
                      <Text style={styles.detailLabel}>
                        Project Budget
                      </Text>

                      <Text style={styles.detailValue}>
                        {selectedProject.budget}
                      </Text>
                    </View>
                  </View>

                  {/* Services */}

                  <View style={styles.descriptionBox}>

                    <Text style={styles.sectionTitle}>
                      Services Provided
                    </Text>

                    <Text style={styles.detailDescription}>
                      {selectedProject.services}
                    </Text>

                  </View>

                  {/* Description */}

                  <View style={styles.descriptionBox}>

                    <Text style={styles.sectionTitle}>
                      Project Description
                    </Text>

                    <Text style={styles.detailDescription}>
                      {selectedProject.description}
                    </Text>

                  </View>

                  {/* EDIT BUTTON */}

                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={startEditing}  >
                    <Ionicons
                      name="create-outline"
                      size={20}
                      color="#6D4D35" />

                    <Text style={styles.buttonText}>
                      Edit Project
                    </Text>
                  </TouchableOpacity>

                  {/* DELETE */}

                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={deleteProject} >
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color="#C0392B"/>

                    <Text style={styles.deleteText}>
                      Delete Project
                    </Text>
                  </TouchableOpacity>

                </View>
              )}

              {/* ================= EDIT MODE ================= */}

              {editMode && (
                <View>

                  <EditField
                    label="Project Name"
                    field="title"
                    value={editData.title} />

                  <EditField
                    label="Category"
                    field="category"
                    value={editData.category}/>

                  <EditField
                    label="Location"
                    field="location"
                    value={editData.location} />

                  <EditField
                    label="Project Type"
                    field="projectType"
                    value={editData.projectType} />
                  <EditField
                    label="Completion Date"
                    field="completionDate"
                    value={editData.completionDate}/>
                  <EditField
                    label="Budget"
                    field="budget"
                    value={editData.budget} />
                  <EditField
                    label="Status"
                    field="status"
                    value={editData.status}/>
                  <EditField
                    label="Image URL"
                    field="image"
                    value={editData.image} />
                  <EditField
                    label="Services"
                    field="services"
                    value={editData.services}
                    multiline={true} />
                  <EditField
                    label="Description"
                    field="description"
                    value={editData.description}
                    multiline={true} />
                  {/* SAVE */}

                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={saveChanges} >
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={21}
                      color="#FFFFFF" />

                    <Text style={styles.buttonText}>
                      Save Changes
                    </Text>
                  </TouchableOpacity>

                  {/* CANCEL */}

                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => {
                      setEditMode(false);
                      setEditData(selectedProject);
                    }} >
                    <Text style={styles.cancelText}>
                      Cancel
                    </Text>
                  </TouchableOpacity>

                </View>
              )}

            </ScrollView>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
};

export default Portfolio;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
  },

  /* HEADER */

  header: {
    height: 60,
    backgroundColor: "#ebdfd7",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },

  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    color: "#f1f1ee",
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#fffefe",
  },

  headerSpace: {
    width: 40,
  },

  /* INTRO */

  intro: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 10,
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
    lineHeight: 20,
  },

  /* LIST */

  list: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
  },

  /* CARD */

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    marginBottom: 18,
    overflow: "hidden",

    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 5,

    elevation: 3,
  },

  projectImage: {
    width: "100%",
    height: 190,
    resizeMode: "cover",
  },

  cardContent: {
    padding: 15,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  projectTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333333",
    flex: 1,
  },

  category: {
    fontSize: 13,
    color: "#A26E4F",
    fontWeight: "600",
    marginTop: 5,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
  },

  location: {
    fontSize: 13,
    color: "#777777",
    marginLeft: 4,
  },

  description: {
    fontSize: 13,
    color: "#777777",
    lineHeight: 19,
    marginTop: 8,
  },

  /* MODAL */

  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },

  modalContainer: {
    backgroundColor: "#FFFFFF",
    height: "90%",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    overflow: "hidden",
  },

  modalHeader: {
    height: 65,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#6D4D35",
  },

  modalScroll: {
    padding: 20,
    paddingBottom: 40,
  },

  detailImage: {
    width: "100%",
    height: 220,
    borderRadius: 15,
    resizeMode: "cover",
    marginBottom: 18,
  },

  detailTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#333333",
    marginBottom: 8,
  },

  statusBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 18,
  },

  statusText: {
    color: "#2E7D32",
    fontSize: 12,
    fontWeight: "700",
  },

  /* DETAIL ROW */

  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },

  detailLabel: {
    fontSize: 12,
    color: "#888888",
    marginLeft: 12,
  },

  detailValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333333",
    marginLeft: 12,
    marginTop: 2,
  },

  descriptionBox: {
    marginTop: 20,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6D4D35",
    marginBottom: 8,
  },

  detailDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: "#666666",
  },

  /* BUTTONS */

  editButton: {
    height: 50,
    backgroundColor: "#6D4D35",
    borderRadius: 12,
    marginTop: 25,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  saveButton: {
    height: 50,
    backgroundColor: "#6D4D35",
    borderRadius: 12,
    marginTop: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    marginLeft: 8,
  },

  deleteButton: {
    height: 48,
    borderWidth: 1,
    borderColor: "#E0B4AF",
    borderRadius: 12,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  deleteText: {
    color: "#C0392B",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 8,
  },

  /* EDIT INPUTS */

  inputContainer: {
    marginBottom: 15,
  },

  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#444444",
    marginBottom: 7,
  },

  input: {
    height: 48,
    borderWidth: 1,
    borderColor: "#DDDDDD",
    borderRadius: 10,
    paddingHorizontal: 13,
    fontSize: 14,
    color: "#333333",
    backgroundColor: "#FAFAFA",
  },

  multilineInput: {
    height: 90,
    paddingTop: 12,
  },

  cancelButton: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#6D4D35",
    marginTop: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelText: {
    color: "#6D4D35",
    fontSize: 15,
    fontWeight: "700",
  },
});
