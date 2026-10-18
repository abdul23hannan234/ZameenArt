import React, { useState } from "react";
import { View, StyleSheet, FlatList, Image, TouchableOpacity, Modal, Dimensions, SafeAreaView, StatusBar } from 'react-native';
import Text from './ThemedText';
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../Theme/ThemeProvider";

const { width, height } = Dimensions.get("window");

// ======================================================
// ARCHITECTURE CARDS
// ======================================================

const projects = [
  {
    id: "1",
    title: "Modern Villa",
    location: "Contemporary House",
    images: [
      {
        type: "Exterior",
        image: require("../../assets/images/ex 1.jpg"),
      },
      {
        type: "Interior",
        image: require("../../assets/images/int (8).jpg"),
      },
      {
        type: "2D Architecture",
        image: require("../../assets/images/2D 1.jpg"),
      },
    ],
  },

  {
    id: "2",
    title: "Modern House",
    location: "Modern Architecture",
    images: [
      {
        type: "Exterior",
        image: require("../../assets/images/ex 1 (2).jpg"),
      },
      {
        type: "Interior",
        image: require("../../assets/images/int 6.jpg"),
      },
      {
        type: "2D Architecture",
        image: require("../../assets/images/2D 2.jpg"),
      },
    ],
  },

  {
    id: "3",
    title: "Modern Home",
    location: "Minimal Design",
    images: [
      {
        type: "Exterior",
        image: require("../../assets/images/ex 3.jpg"),
      },
      {
        type: "Interior",
        image: require("../../assets/images/3D interior (2).jpg"),
      },
      {
        type: "2D Architecture",
        image: require("../../assets/images/2D 3.jpg"),
      },
    ],
  },

  {
    id: "4",
    title: "Modern Villa Floor",
    location: "Modern Exterior",
    images: [
      {
        type: "Exterior",
        image: require("../../assets/images/ex (7).jpg"),
      },
      {
        type: "Interior",
        image: require("../../assets/images/int 5.jpg"),
      },
      {
        type: "2D Architecture",
        image: require("../../assets/images/2D.png"),
      },
    ],
  },
];

// ======================================================
// MAIN SCREEN
// ======================================================

const ArchitectureGallery = ({ navigation }) => {
  const { theme, darkMode } = useTheme();
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // ======================================================
  // OPEN FULL SCREEN IMAGE
  // ======================================================

  const openImage = (project, index) => {
    setSelectedProject(project);
    setSelectedIndex(index);
  };

  // ======================================================
  // CLOSE FULL SCREEN
  // ======================================================

  const closeImage = () => {
    setSelectedProject(null);
    setSelectedIndex(0);
  };

  // ======================================================
  // PREVIOUS IMAGE
  // ======================================================

  const previousImage = () => {
    if (!selectedProject) return;

    setSelectedIndex((prev) => {
      if (prev === 0) {
        return selectedProject.images.length - 1;
      }

      return prev - 1;
    });
  };

  // ======================================================
  // NEXT IMAGE
  // ======================================================

  const nextImage = () => {
    if (!selectedProject) return;

    setSelectedIndex((prev) => {
      if (prev === selectedProject.images.length - 1) {
        return 0;
      }

      return prev + 1;
    });
  };

  // ======================================================
  // CARD
  // ======================================================

  const renderCard = ({ item }) => {
    return (
      <View style={[styles.card, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>

        {/* CARD HEADER */}

        <View style={styles.cardHeader}>

          <View style={styles.titleArea}>
            <Text style={styles.cardTitle}>
              {item.title}
            </Text>

            <Text style={styles.cardLocation}>
              {item.location}
            </Text>
          </View>

          <View style={styles.homeIcon}>
            <Ionicons
              name="home-outline"
              size={22}
              color="#FFFFFF"
            />
          </View>

        </View>

        {/* THREE IMAGES */}

        <View style={styles.imageRow}>

          {item.images.map((image, index) => (

            <TouchableOpacity
              key={index}
              activeOpacity={0.85}
              style={styles.imageContainer}
              onPress={() => openImage(item, index)}
            >

              <Image
                source={image.image}
                style={styles.cardImage}
                resizeMode="cover"
              />

              {/* NUMBER */}

              <View style={styles.numberCircle}>
                <Text style={styles.numberText}>
                  {index + 1}
                </Text>
              </View>

              {/* IMAGE NAME */}

              <View style={styles.imageLabel}>
                <Text style={styles.imageLabelText}>
                  {image.type}
                </Text>
              </View>

            </TouchableOpacity>

          ))}

        </View>

        {/* VIEW BUTTON */}

        <TouchableOpacity
          style={styles.viewButton}
          onPress={() => openImage(item, 0)}
        >

          <Ionicons
            name="images-outline"
            size={19}
            color="#FFFFFF"
          />

          <Text style={styles.viewButtonText}>
            View All Designs
          </Text>

        </TouchableOpacity>

      </View>
    );
  };

  // ======================================================
  // MAIN UI
  // ======================================================

  return (
    <SafeAreaView style={[styles.container, darkMode && { backgroundColor: theme.background }]}>

      <StatusBar
        barStyle="light-content"
        backgroundColor={darkMode ? theme.background : "#4A2C1D"}
      />

      {/* ==================================================
          HEADER
      ================================================== */}

      <View style={[styles.header, darkMode && { backgroundColor: theme.background }]}>

        {/* BACK BUTTON */}

        <TouchableOpacity
          style={[styles.backButton, darkMode && { backgroundColor: theme.card }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Ionicons
            name="arrow-back"
            size={25}
            color={theme.text}
          />
        </TouchableOpacity>

        {/* TITLE */}

        <View style={styles.titleAreaHeader}>

          <Text style={styles.headerTitle}>
            Modern House Design
          </Text>

          <Text style={styles.headerSubtitle}>
            Explore House Designs
          </Text>

        </View>

        {/* HEADER ICON */}

        <View style={[styles.headerIcon, darkMode && { backgroundColor: theme.card }]}>
          <Ionicons
            name="business-outline"
            size={25}
            color="#FFFFFF"
          />
        </View>

      </View>

      {/* ==================================================
          CARD LIST
      ================================================== */}

      <FlatList
        data={projects}
        keyExtractor={(item) => item.id}
        renderItem={renderCard}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      />

      {/* ==================================================
          FULL SCREEN IMAGE VIEWER
      ================================================== */}

      <Modal
        visible={selectedProject !== null}
        animationType="fade"
        transparent={false}
        onRequestClose={closeImage}
      >

        <View style={[styles.modal, darkMode && { backgroundColor: theme.background }]}>

          {/* CLOSE BUTTON */}

          <TouchableOpacity
            style={[styles.closeButton, darkMode && { backgroundColor: theme.card }]}
            onPress={closeImage}
          >

            <Ionicons
              name="close"
              size={29}
              color="#FFFFFF"
            />

          </TouchableOpacity>

          {/* PROJECT NAME */}

          {selectedProject && (
            <>

              <Text style={styles.modalTitle}>
                {selectedProject.title}
              </Text>

              <Text style={styles.modalSubtitle}>
                {selectedProject.images[selectedIndex].type}
              </Text>

            </>
          )}

          {/* ==================================================
              MAIN IMAGE + PREVIOUS / NEXT
          ================================================== */}

          {selectedProject && (

            <View style={styles.fullImageArea}>

              {/* PREVIOUS */}

              <TouchableOpacity
                style={styles.arrowButton}
                onPress={previousImage}
              >

                <Ionicons
                  name="chevron-back"
                  size={32}
                  color="#FFFFFF"
                />

              </TouchableOpacity>

              {/* MAIN IMAGE */}

              <Image
                source={
                  selectedProject.images[selectedIndex].image
                }
                style={styles.fullImage}
                resizeMode="contain"
              />

              {/* NEXT */}

              <TouchableOpacity
                style={styles.arrowButton}
                onPress={nextImage}
              >

                <Ionicons
                  name="chevron-forward"
                  size={32}
                  color="#FFFFFF"
                />

              </TouchableOpacity>

            </View>

          )}

          {/* ==================================================
              THUMBNAILS
          ================================================== */}

          {selectedProject && (

            <View style={styles.thumbnailRow}>

              {selectedProject.images.map((image, index) => (

                  <TouchableOpacity
                    key={index}
                    onPress={() => setSelectedIndex(index)}
                    style={[
                    styles.thumbnail,
                    darkMode && { backgroundColor: theme.card, borderColor: theme.border },
                    selectedIndex === index &&
                      styles.selectedThumbnail,
                  ]}
                >

                  <Image
                    source={image.image}
                    style={styles.thumbnailImage}
                    resizeMode="cover"
                  />

                  <Text
                    style={[
                      styles.thumbnailText,
                      selectedIndex === index &&
                        styles.selectedThumbnailText,
                    ]}
                  >
                    {image.type}
                  </Text>

                </TouchableOpacity>

              ))}

            </View>

          )}

          {/* IMAGE COUNTER */}

          {selectedProject && (

            <Text style={styles.counter}>
              {selectedIndex + 1} /{" "}
              {selectedProject.images.length}
            </Text>

          )}

        </View>

      </Modal>

    </SafeAreaView>
  );
};

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#F6F1ED",
  },

  // ======================================================
  // HEADER
  // ======================================================

  header: {
    backgroundColor: "#4A2C1D",
    paddingHorizontal: 15,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  // BACK BUTTON

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#8B5E3C",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  // HEADER TITLE AREA

  titleAreaHeader: {
    flex: 1,
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "800",
  },

  headerSubtitle: {
    color: "#D9C9BD",
    fontSize: 13,
    marginTop: 3,
  },

  // HEADER ICON

  headerIcon: {
    width: 47,
    height: 47,
    borderRadius: 24,
    backgroundColor: "#8B5E3C",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },

  // ======================================================
  // LIST
  // ======================================================

  list: {
    padding: 15,
    paddingBottom: 30,
  },

  // ======================================================
  // CARD
  // ======================================================

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 18,

    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 3,
    },

    shadowOpacity: 0.1,
    shadowRadius: 7,

    elevation: 4,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 13,
  },

  titleArea: {
    flex: 1,
  },

  cardTitle: {
    color: "#4A2C1D",
    fontSize: 18,
    fontWeight: "800",
  },

  cardLocation: {
    color: "#8B817A",
    fontSize: 12,
    marginTop: 3,
  },

  homeIcon: {
    width: 41,
    height: 41,
    borderRadius: 21,
    backgroundColor: "#8B5E3C",
    alignItems: "center",
    justifyContent: "center",
  },

  // ======================================================
  // IMAGES
  // ======================================================

  imageRow: {
    flexDirection: "row",
    gap: 8,
  },

  imageContainer: {
    flex: 1,
    height: 140,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#E8E0D9",
  },

  cardImage: {
    width: "100%",
    height: "100%",
  },

  numberCircle: {
    position: "absolute",
    top: 7,
    left: 7,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: "#4A2C1D",
    alignItems: "center",
    justifyContent: "center",
  },

  numberText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },

  imageLabel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(50, 30, 20, 0.78)",
    paddingVertical: 6,
    paddingHorizontal: 3,
  },

  imageLabelText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
    textAlign: "center",
  },

  // ======================================================
  // VIEW BUTTON
  // ======================================================

  viewButton: {
    marginTop: 13,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#8B5E3C",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },

  viewButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  // ======================================================
  // MODAL
  // ======================================================

  modal: {
    flex: 1,
    backgroundColor: "#24150E",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },

  closeButton: {
    position: "absolute",
    right: 18,
    top: 48,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#4A2C1D",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },

  modalTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    marginTop: 20,
  },

  modalSubtitle: {
    color: "#CBB9AB",
    fontSize: 13,
    marginTop: 4,
    marginBottom: 20,
  },

  // ======================================================
  // FULL IMAGE
  // ======================================================

  fullImageArea: {
    width: "100%",
    height: height * 0.55,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  fullImage: {
    width: width - 105,
    height: height * 0.53,
  },

  arrowButton: {
    width: 40,
    height: 58,
    borderRadius: 12,
    backgroundColor: "#4A2C1D",
    alignItems: "center",
    justifyContent: "center",
  },

  // ======================================================
  // THUMBNAILS
  // ======================================================

  thumbnailRow: {
    flexDirection: "row",
    gap: 9,
    marginTop: 18,
  },

  thumbnail: {
    width: 100,
    height: 65,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "transparent",
  },

  selectedThumbnail: {
    borderColor: "#C08A62",
  },

  thumbnailImage: {
    width: "100%",
    height: 40,
  },

  thumbnailText: {
    color: "#4A2C1D",
    fontSize: 8,
    fontWeight: "700",
    textAlign: "center",
    paddingTop: 3,
  },

  selectedThumbnailText: {
    color: "#8B5E3C",
  },

  // ======================================================
  // COUNTER
  // ======================================================

  counter: {
    color: "#CBB9AB",
    fontSize: 12,
    marginTop: 12,
  },

});

export default ArchitectureGallery;
