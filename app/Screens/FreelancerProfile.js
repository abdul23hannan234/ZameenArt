import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Modal,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");

const services = [
  {
    title: "2D Planning",
    desc: "Professional 2D floor planning for modern and luxury homes.",
    icon: "grid-outline",
  },
  {
    title: "3D Interior",
    desc: "Creative interior designs with realistic 3D visualization.",
    icon: "cube-outline",
  },
  {
    title: "3D Exterior",
    desc: "Modern exterior architecture for beautiful dream houses.",
    icon: "home-outline",
  },
];

// ================= PROJECT DATA =================

const completedProjects = [
  {
    id: "1",
    name: "Modern Luxury Villa",
    type: "Residential Architecture",
    location: "Lahore, Pakistan",
    date: "August 2026",
    rating: "5.0",
    review:
      "Excellent design and very professional work. The final result was beautiful.",
  },
  {
    id: "2",
    name: "Contemporary House",
    type: "2D + 3D House Planning",
    location: "Islamabad, Pakistan",
    date: "July 2026",
    rating: "4.9",
    review:
      "Very creative architect. The floor plan was exactly according to our requirements.",
  },
  {
    id: "3",
    name: "Luxury Interior Design",
    type: "3D Interior Design",
    location: "Karachi, Pakistan",
    date: "June 2026",
    rating: "4.8",
    review:
      "Amazing interior concepts and great attention to detail.",
  },
  {
    id: "4",
    name: "Modern Family Home",
    type: "Complete House Design",
    location: "Lahore, Pakistan",
    date: "May 2026",
    rating: "4.9",
    review:
      "Very cooperative and delivered the project on time.",
  },
  {
    id: "5",
    name: "Minimalist Villa",
    type: "Exterior + Interior",
    location: "Dubai, UAE",
    date: "April 2026",
    rating: "5.0",
    review:
      "Professional work with a beautiful modern design.",
  },
];

const FreelancerProfile = ({ navigation }) => {

  // ================= PROJECT POPUP =================

  const [showProjects, setShowProjects] = useState(false);

  return (
    <View style={styles.mainContainer}>

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
      >

        <StatusBar
          backgroundColor="#6D4D35"
          barStyle="light-content"
        />

        {/* ================= HERO SECTION ================= */}

        <View style={styles.heroContainer}>

          {/* BACK BUTTON */}

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color="#fff"
            />
          </TouchableOpacity>

          <Image
            source={require("../../assets/images/pm 3.png")}
            style={styles.heroImage}
          />

          {/* TEXT OVER IMAGE */}

          <View style={styles.overlayContent}>

            <Text style={styles.smallText}>
              Professional Architect
            </Text>

            <Text style={styles.heading}>
              I’m{" "}
              <Text style={styles.brown}>
                Ar. Daniel Smith
              </Text>
            </Text>

            <Text style={styles.heading}>
              Expert House Planner
            </Text>

            <Text style={styles.heading}>
              Based in USA
            </Text>

            <Text style={styles.description}>
              Professional architect with 8+
              years experience in 2D planning,
              interior and exterior design.
            </Text>

            <View style={styles.buttonRow}>

              {/* VIEW PROJECTS */}

              <TouchableOpacity
                style={styles.primaryBtn}
                activeOpacity={0.8}
                onPress={() => setShowProjects(true)}
              >
                <Text style={styles.primaryText}>
                  View Projects
                </Text>
              </TouchableOpacity>

              {/* REQUEST */}

              <TouchableOpacity
                style={styles.secondaryBtn}
                activeOpacity={0.8}
                onPress={() =>
                  navigation.navigate("Request")
                }
              >
                <Text style={styles.secondaryText}>
                  Request
                </Text>
              </TouchableOpacity>

            </View>

          </View>
        </View>

        {/* ================= SERVICES ================= */}

        <View style={styles.section}>

          <Text style={styles.sectionTitle}>
            Architect Services
          </Text>

          {services.map((item, index) => (

            <View
              key={index}
              style={styles.card}
            >

              <Ionicons
                name={item.icon}
                size={28}
                color="#6D4D35"
              />

              <Text style={styles.cardTitle}>
                {item.title}
              </Text>

              <Text style={styles.cardDesc}>
                {item.desc}
              </Text>

            </View>

          ))}

        </View>

        {/* ================= ABOUT ================= */}

        <View style={styles.aboutSection}>

          <Image
            source={require("../../assets/images/pm 2.jpg")}
            style={styles.aboutImage}
          />

          <Text style={styles.aboutTitle}>
            About Architect
          </Text>

          <Text style={styles.aboutDesc}>
            Experienced architect specializing
            in smart house planning, luxury
            interiors, and modern home
            construction design.
          </Text>

          {/* STATS */}

          <View style={styles.statsContainer}>

            <View style={styles.statBox}>
              <Text style={styles.statNumber}>
                8+
              </Text>

              <Text style={styles.statText}>
                Years
              </Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statNumber}>
                150+
              </Text>

              <Text style={styles.statText}>
                Projects
              </Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statNumber}>
                4.9
              </Text>

              <Text style={styles.statText}>
                Rating
              </Text>
            </View>

          </View>

        </View>

        {/* ================= TOOLS ================= */}

        <View style={styles.toolsSection}>

          <Text style={styles.sectionTitle}>
            Architect Tools
          </Text>

          <View style={styles.toolsRow}>

            <View style={styles.toolCircle}>
              <Text style={styles.toolText}>
                CAD
              </Text>
            </View>

            <View style={styles.toolCircle}>
              <Text style={styles.toolText}>
                Revit
              </Text>
            </View>

            <View style={styles.toolCircle}>
              <Text style={styles.toolText}>
                3Ds
              </Text>
            </View>

            <View style={styles.toolCircle}>
              <Text style={styles.toolText}>
                SU
              </Text>
            </View>

          </View>

        </View>

      </ScrollView>

      {/* ================================================= */}
      {/* PROJECTS BOTTOM POPUP */}
      {/* ================================================= */}

      <Modal
        visible={showProjects}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowProjects(false)}
      >

        <View style={styles.modalOverlay}>

          <View style={styles.projectModal}>

            {/* ================= MODAL HEADER ================= */}

            <View style={styles.modalHeader}>

              <View>

                <Text style={styles.modalTitle}>
                  Completed Projects
                </Text>

                <Text style={styles.modalSubtitle}>
                  Projects completed by Ar. Daniel Smith
                </Text>

              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowProjects(false)}
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#555"
                />
              </TouchableOpacity>

            </View>

            {/* ================= SUMMARY ================= */}

            <View style={styles.summaryContainer}>

              <View style={styles.summaryBox}>

                <Ionicons
                  name="briefcase-outline"
                  size={22}
                  color="#6D4D35"
                />

                <Text style={styles.summaryNumber}>
                  150+
                </Text>

                <Text style={styles.summaryText}>
                  Projects
                </Text>

              </View>

              <View style={styles.summaryBox}>

                <Ionicons
                  name="star"
                  size={22}
                  color="#E5A11A"
                />

                <Text style={styles.summaryNumber}>
                  4.9
                </Text>

                <Text style={styles.summaryText}>
                  Average Rating
                </Text>

              </View>

              <View style={styles.summaryBox}>

                <Ionicons
                  name="checkmark-circle-outline"
                  size={22}
                  color="#6D4D35"
                />

                <Text style={styles.summaryNumber}>
                  98%
                </Text>

                <Text style={styles.summaryText}>
                  Success
                </Text>

              </View>

            </View>

            {/* ================= PROJECT LIST ================= */}

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.projectList}
            >

              {completedProjects.map((project) => (

                <View
                  key={project.id}
                  style={styles.projectCard}
                >

                  {/* PROJECT ICON */}

                  <View style={styles.projectIcon}>

                    <Ionicons
                      name="home-outline"
                      size={25}
                      color="#6D4D35"
                    />

                  </View>

                  {/* PROJECT INFORMATION */}

                  <View style={styles.projectInfo}>

                    <Text style={styles.projectName}>
                      {project.name}
                    </Text>

                    <Text style={styles.projectType}>
                      {project.type}
                    </Text>

                    <View style={styles.locationRow}>

                      <Ionicons
                        name="location-outline"
                        size={13}
                        color="#888"
                      />

                      <Text style={styles.locationText}>
                        {project.location}
                      </Text>

                    </View>

                    <Text style={styles.projectDate}>
                      Completed: {project.date}
                    </Text>

                    {/* RATING */}

                    <View style={styles.ratingRow}>

                      <Ionicons
                        name="star"
                        size={16}
                        color="#E5A11A"
                      />

                      <Text style={styles.ratingNumber}>
                        {project.rating}
                      </Text>

                      <Text style={styles.ratingText}>
                        Client Rating
                      </Text>

                    </View>

                    {/* REVIEW */}

                    <View style={styles.reviewBox}>

                      <Ionicons
                        name="chatbubble-outline"
                        size={14}
                        color="#777"
                      />

                      <Text style={styles.reviewText}>
                        {project.review}
                      </Text>

                    </View>

                  </View>

                </View>

              ))}

            </ScrollView>

            {/* CLOSE */}

            <TouchableOpacity
              style={styles.bottomCloseButton}
              activeOpacity={0.8}
              onPress={() => setShowProjects(false)}
            >

              <Text style={styles.bottomCloseText}>
                Close
              </Text>

            </TouchableOpacity>

          </View>

        </View>

      </Modal>

    </View>
  );
};

export default FreelancerProfile;

const styles = StyleSheet.create({

  mainContainer: {
    flex: 1,
    backgroundColor: "#F8F5F2",
  },

  container: {
    flex: 1,
    backgroundColor: "#F8F5F2",
  },

  heroContainer: {
    height: height * 0.75,
    position: "relative",
  },

  backButton: {
    position: "absolute",
    top: 45,
    left: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },

  heroImage: {
    backgroundColor: "#6D4D35",
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  overlayContent: {
    position: "absolute",
    top: "35%",
    left: "5%",
    right: "5%",
  },

  smallText: {
    color: "#e0ba87",
    fontSize: 15,
    marginTop: 20,
    fontWeight: "600",
  },

  heading: {
    fontSize: 25,
    fontWeight: "800",
    color: "#613b3b",
    marginTop: 4,
  },

  brown: {
    color: "#441e0d",
  },

  description: {
    color: "#915a5a",
    marginTop: 15,
    fontSize: 15,
    lineHeight: 24,
    width: "85%",
  },

  buttonRow: {
    flexDirection: "row",
    marginTop: 20,
  },

  primaryBtn: {
    backgroundColor: "#e0ba87",
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 25,
    marginRight: 12,
  },

  primaryText: {
    color: "#41230c",
    fontWeight: "700",
  },

  secondaryBtn: {
    borderWidth: 1,
    borderColor: "#805431",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
  },

  secondaryText: {
    color: "#4b2121",
    fontWeight: "700",
  },

  section: {
    padding: width * 0.05,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2D2D2D",
    marginBottom: 20,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 15,
    marginBottom: 12,
    elevation: 4,
  },

  cardTitle: {
    fontSize: width * 0.05,
    fontWeight: "700",
    color: "#6D4D35",
    marginTop: 10,
  },

  cardDesc: {
    color: "#666",
    marginTop: 8,
    lineHeight: 22,
  },

  aboutSection: {
    backgroundColor: "#fff",
    margin: 12,
    borderRadius: 25,
    padding: 20,
    alignItems: "center",
  },

  aboutImage: {
    width: 130,
    height: 130,
    borderRadius: 70,
  },

  aboutTitle: {
    fontSize: width * 0.06,
    fontWeight: "bold",
    marginTop: 8,
    color: "#6D4D35",
  },

  aboutDesc: {
    textAlign: "center",
    marginTop: 5,
    color: "#666",
    lineHeight: 22,
  },

  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 20,
  },

  statBox: {
    backgroundColor: "#e0ba87",
    width: "30%",
    padding: 10,
    borderRadius: 15,
    alignItems: "center",
  },

  statNumber: {
    fontSize: width * 0.05,
    fontWeight: "bold",
    color: "#6D4D35",
  },

  statText: {
    color: "#666",
    marginTop: 2,
  },

  toolsSection: {
    padding: width * 0.05,
    marginBottom: 20,
  },

  toolsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  toolCircle: {
    width: 65,
    height: 65,
    borderRadius: 35,
    backgroundColor: "#e0ba87",
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
  },

  toolText: {
    fontWeight: "bold",
    color: "#6D4D35",
  },

  /* ================================================= */
  /* PROJECT MODAL */
  /* ================================================= */

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },

  projectModal: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    height: "82%",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },

  modalTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#3B2E27",
  },

  modalSubtitle: {
    fontSize: 12,
    color: "#888",
    marginTop: 4,
  },

  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 20,
    backgroundColor: "#F2EFED",
    justifyContent: "center",
    alignItems: "center",
  },

  /* SUMMARY */

  summaryContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  summaryBox: {
    width: "31%",
    backgroundColor: "#F7F2EE",
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: "center",
  },

  summaryNumber: {
    fontSize: 17,
    fontWeight: "700",
    color: "#6D4D35",
    marginTop: 4,
  },

  summaryText: {
    fontSize: 9,
    color: "#777",
    marginTop: 2,
    textAlign: "center",
  },

  /* PROJECT LIST */

  projectList: {
    paddingBottom: 10,
  },

  projectCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E7DED7",
    borderRadius: 17,
    padding: 13,
    marginBottom: 12,
    flexDirection: "row",
  },

  projectIcon: {
    width: 48,
    height: 48,
    borderRadius: 13,
    backgroundColor: "#F0E8E2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 11,
  },

  projectInfo: {
    flex: 1,
  },

  projectName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#3B2E27",
  },

  projectType: {
    fontSize: 12,
    color: "#6D4D35",
    marginTop: 3,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },

  locationText: {
    fontSize: 11,
    color: "#888",
    marginLeft: 3,
  },

  projectDate: {
    fontSize: 11,
    color: "#999",
    marginTop: 3,
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },

  ratingNumber: {
    fontSize: 13,
    fontWeight: "700",
    color: "#3B2E27",
    marginLeft: 4,
  },

  ratingText: {
    fontSize: 11,
    color: "#888",
    marginLeft: 6,
  },

  reviewBox: {
    backgroundColor: "#F8F5F2",
    borderRadius: 9,
    padding: 8,
    marginTop: 8,
    flexDirection: "row",
    alignItems: "flex-start",
  },

  reviewText: {
    flex: 1,
    fontSize: 11,
    color: "#666",
    lineHeight: 16,
    marginLeft: 5,
  },

  bottomCloseButton: {
    height: 48,
    backgroundColor: "#6D4D35",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },

  bottomCloseText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

});