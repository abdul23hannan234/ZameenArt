import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, StyleSheet, ScrollView, Image, TouchableOpacity, StatusBar, Dimensions, Modal, ActivityIndicator } from 'react-native';
import Text from './ThemedText';
import { useTheme } from "../Theme/ThemeProvider";
import { supabase } from "../../Supabase";

import { Ionicons } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");

const SERVICE_ICONS = ["grid-outline", "cube-outline", "home-outline"];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "";
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

const FreelancerProfile = ({ navigation, route }) => {
  const { theme, darkMode } = useTheme();

  const architectId = route?.params?.architectId;

  // Search screen se aaya hua data foran dikhao, phir fresh data load karo
  const [item, setItem] = useState(route?.params?.architect || null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(!route?.params?.architect);
  const [unavailable, setUnavailable] = useState(false);

  // ================= PROJECT POPUP =================

  const [showProjects, setShowProjects] = useState(false);
  const [selectedPortfolioProject, setSelectedPortfolioProject] = useState(null);
  const [portfolioImageIndex, setPortfolioImageIndex] = useState(0);
  const portfolioGalleryRef = useRef(null);

  const loadProfile = useCallback(async () => {
    if (!architectId) {
      setLoading(false);
      return;
    }

    const [profileResult, reviewsResult] = await Promise.all([
      supabase
        .from("available_architects")
        .select("*")
        .eq("id", architectId)
        .maybeSingle(),
      supabase
        .from("architect_reviews")
        .select("*")
        .eq("architect_id", architectId)
        .order("completed_at", { ascending: false }),
    ]);

    if (profileResult.data) {
      const [publicResult, accountResult] = await Promise.all([
        supabase
          .from("public_profile")
          .select("id, display_name, headline, bio, city, specialization, experience_years, profile_image_url, portfolio, tools")
          .eq("id", architectId)
          .maybeSingle(),
        supabase
          .from("users")
          .select("full_name, surname")
          .eq("id", architectId)
          .maybeSingle(),
      ]);
      const publicProfile = publicResult.data || {};
      const accountProfile = accountResult.data || {};
      const accountName = [accountProfile.full_name, accountProfile.surname].filter(Boolean).join(" ");
      setItem({
        ...profileResult.data,
        ...publicProfile,
        display_name: publicProfile.display_name || profileResult.data.display_name || accountName || "Freelancer",
        city: publicProfile.city || profileResult.data.city || "",
        profile_image_url: publicProfile.profile_image_url || profileResult.data.profile_image_url || "",
        portfolio: publicProfile.portfolio || profileResult.data.portfolio || [],
      });
      setUnavailable(false);
    } else if (!profileResult.error) {
      // Ab available nahi (hide ya approval hata di gayi)
      setUnavailable(true);
    }

    if (!reviewsResult.error) {
      setReviews(reviewsResult.data || []);
    }
    setLoading(false);
  }, [architectId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (loading) {
    return (
      <View style={[styles.mainContainer, styles.center, darkMode && { backgroundColor: theme.background }]}>
        <ActivityIndicator color={darkMode ? theme.text : "#6D4D35"} />
      </View>
    );
  }

  if (!item || unavailable) {
    return (
      <View style={[styles.mainContainer, styles.center, darkMode && { backgroundColor: theme.background }]}>
        <Ionicons name="person-outline" size={46} color="#888" />
        <Text style={styles.unavailableText}>
          This freelancer is not available right now.
        </Text>
        <TouchableOpacity style={styles.bottomCloseButton} onPress={() => navigation.goBack()}>
          <Text style={styles.bottomCloseText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ================= DYNAMIC DATA =================

  const rawName = item.display_name || "Freelancer";
  const name = /^ar\.?\s/i.test(rawName) ? rawName : `Ar. ${rawName}`;

  const specialties = Array.isArray(item.specialization) ? item.specialization : [];
  const tools = Array.isArray(item.tools) ? item.tools : [];
  const portfolio = Array.isArray(item.portfolio)
    ? item.portfolio.map((entry) =>
        typeof entry === "string"
          ? { title: entry, description: "", location: "", area_size: "", images: [], image_url: "" }
          : {
              ...entry,
              location: entry?.location || "",
              area_size: entry?.area_size || entry?.areaSize || "",
              images: Array.isArray(entry?.images) && entry.images.length
                ? entry.images
                : entry?.image_url
                  ? [entry.image_url]
                  : [],
              image_url: entry?.image_url || (Array.isArray(entry?.images) ? entry.images[0] : "") || "",
            }
      )
    : [];

  const openPortfolioProject = (project) => {
    setSelectedPortfolioProject(project);
    setPortfolioImageIndex(0);
  };

  const portfolioImages = selectedPortfolioProject?.images || [];
  const showNextPortfolioImage = () => {
    if (portfolioImageIndex >= portfolioImages.length - 1) return;
    const nextIndex = portfolioImageIndex + 1;
    setPortfolioImageIndex(nextIndex);
    portfolioGalleryRef.current?.scrollTo({ x: (width - 40) * nextIndex, animated: true });
  };

  const reviewCount = reviews.length;
  const avgRating = reviewCount
    ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviewCount).toFixed(1)
    : null;
  const projectCount = Math.max(reviewCount, portfolio.length);
  const years = item.experience_years;

  return (
    <View style={[styles.mainContainer, darkMode && { backgroundColor: theme.background }]}>

      <ScrollView
        style={[styles.container, darkMode && { backgroundColor: theme.background }]}
        showsVerticalScrollIndicator={false}
      >

        <StatusBar
          backgroundColor={darkMode ? theme.background : "#6D4D35"}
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
            source={
              item.profile_image_url
                ? { uri: item.profile_image_url }
                : require("../../assets/images/pm 3.png")
            }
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
                {name}
              </Text>
            </Text>

            {!!item.headline && (
              <Text style={styles.heading}>
                {item.headline}
              </Text>
            )}

            {!!item.city && (
              <Text style={styles.heading}>
                Based in {item.city}
              </Text>
            )}

            {!!item.bio && (
              <Text style={styles.description} numberOfLines={4}>
                {item.bio}
              </Text>
            )}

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
                  navigation.navigate("Request", {
                    architectId: item.id,
                    architectName: rawName,
                  })
                }
              >
                <Text style={styles.secondaryText}>
                  Request
                </Text>
              </TouchableOpacity>

            </View>

          </View>
        </View>

        {/* ================= SERVICES (specializations) ================= */}

        {specialties.length > 0 && (
          <View style={styles.section}>

            <Text style={styles.sectionTitle}>
              Architect Services
            </Text>

            {specialties.map((title, index) => (

              <View
                key={`${title}-${index}`}
                style={[styles.card, darkMode && { backgroundColor: theme.card }]}
              >

                <Ionicons
                  name={SERVICE_ICONS[index % SERVICE_ICONS.length]}
                  size={28}
                  color="#6D4D35"
                />

                <Text style={styles.cardTitle}>
                  {title}
                </Text>

              </View>

            ))}

          </View>
        )}

        {/* ================= ABOUT ================= */}

        <View style={[styles.aboutSection, darkMode && { backgroundColor: theme.card }]}>

          <Image
            source={
              item.profile_image_url
                ? { uri: item.profile_image_url }
                : require("../../assets/images/pm 2.jpg")
            }
            style={styles.aboutImage}
          />

          <Text style={styles.aboutTitle}>
            About Architect
          </Text>

          <Text style={styles.aboutDesc}>
            {item.bio || "This architect has not added a description yet."}
          </Text>

          {/* STATS */}

          <View style={styles.statsContainer}>

            <View style={[styles.statBox, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Text style={styles.statNumber}>
                {years != null ? years : "-"}
              </Text>

              <Text style={styles.statText}>
                Years
              </Text>
            </View>

            <View style={[styles.statBox, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Text style={styles.statNumber}>
                {projectCount}
              </Text>

              <Text style={styles.statText}>
                Projects
              </Text>
            </View>

            <View style={[styles.statBox, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Text style={styles.statNumber}>
                {avgRating || "New"}
              </Text>

              <Text style={styles.statText}>
                Rating
              </Text>
            </View>

          </View>

        </View>

        {/* ================= PORTFOLIO ================= */}

        {portfolio.length > 0 && (
          <View style={styles.section}>

            <Text style={styles.sectionTitle}>
              Portfolio
            </Text>

            {portfolio.map((project, index) => (
              <TouchableOpacity
                key={`portfolio-${index}`}
                style={[styles.card, darkMode && { backgroundColor: theme.card }]}
                activeOpacity={0.9}
                onPress={() => openPortfolioProject(project)}
              >
                {!!project.image_url && (
                  <Image
                    source={{ uri: project.image_url }}
                    style={styles.portfolioImage}
                  />
                )}

                <Text style={styles.cardTitle}>
                  {project.title}
                </Text>

                {!!project.description && (
                  <Text style={styles.cardDesc}>
                    {project.description}
                  </Text>
                )}
              </TouchableOpacity>
            ))}

          </View>
        )}

        {/* ================= TOOLS ================= */}

        {tools.length > 0 && (
          <View style={styles.toolsSection}>

            <Text style={styles.sectionTitle}>
              Architect Tools
            </Text>

            <View style={styles.toolsRow}>

              {tools.map((tool, index) => (
                <View
                  key={`${tool}-${index}`}
                  style={[styles.toolCircle, darkMode && { backgroundColor: theme.card }]}
                >
                  <Text style={styles.toolText} numberOfLines={1}>
                    {tool}
                  </Text>
                </View>
              ))}

            </View>

          </View>
        )}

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

          <View style={[styles.projectModal, darkMode && { backgroundColor: theme.background }]}>

            {/* ================= MODAL HEADER ================= */}

            <View style={styles.modalHeader}>

              <View style={{ flex: 1 }}>

                <Text style={styles.modalTitle}>
                  Completed Projects
                </Text>

                <Text style={styles.modalSubtitle}>
                  Projects completed by {name}
                </Text>

              </View>

              <TouchableOpacity
                style={[styles.closeButton, darkMode && { backgroundColor: theme.cardMuted }]}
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

              <View style={[styles.summaryBox, darkMode && { backgroundColor: theme.card }]}>

                <Ionicons
                  name="briefcase-outline"
                  size={22}
                  color="#6D4D35"
                />

                <Text style={styles.summaryNumber}>
                  {projectCount}
                </Text>

                <Text style={styles.summaryText}>
                  Projects
                </Text>

              </View>

              <View style={[styles.summaryBox, darkMode && { backgroundColor: theme.card }]}>

                <Ionicons
                  name="star"
                  size={22}
                  color="#E5A11A"
                />

                <Text style={styles.summaryNumber}>
                  {avgRating || "New"}
                </Text>

                <Text style={styles.summaryText}>
                  Average Rating
                </Text>

              </View>

              <View style={[styles.summaryBox, darkMode && { backgroundColor: theme.card }]}>

                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={22}
                  color="#6D4D35"
                />

                <Text style={styles.summaryNumber}>
                  {reviewCount}
                </Text>

                <Text style={styles.summaryText}>
                  Reviews
                </Text>

              </View>

            </View>

            {/* ================= PROJECT LIST ================= */}

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.projectList}
            >

              {reviews.length === 0 && (
                <Text style={styles.emptyProjects}>
                  No completed projects yet.
                </Text>
              )}

              {reviews.map((project) => (

                <View
                  key={project.id}
                  style={[styles.projectCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}
                >

                  {/* PROJECT ICON */}

                  <View style={[styles.projectIcon, darkMode && { backgroundColor: theme.cardMuted }]}>

                    <Ionicons
                      name="home-outline"
                      size={25}
                      color="#6D4D35"
                    />

                  </View>

                  {/* PROJECT INFORMATION */}

                  <View style={styles.projectInfo}>

                    <Text style={styles.projectName}>
                      {project.project_name}
                    </Text>

                    {!!project.project_type && (
                      <Text style={styles.projectType}>
                        {project.project_type}
                      </Text>
                    )}

                    {!!project.location && (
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
                    )}

                    {!!formatDate(project.completed_at) && (
                      <Text style={styles.projectDate}>
                        Completed: {formatDate(project.completed_at)}
                      </Text>
                    )}

                    {/* RATING */}

                    <View style={styles.ratingRow}>

                      <Ionicons
                        name="star"
                        size={16}
                        color="#E5A11A"
                      />

                      <Text style={styles.ratingNumber}>
                        {Number(project.rating).toFixed(1)}
                      </Text>

                      <Text style={styles.ratingText}>
                        Client Rating
                      </Text>

                    </View>

                    {/* REVIEW */}

                    {!!project.review && (
                      <View style={[styles.reviewBox, darkMode && { backgroundColor: theme.cardMuted }]}>

                        <Ionicons
                          name="chatbubble-outline"
                          size={14}
                          color="#777"
                        />

                        <Text style={styles.reviewText}>
                          {project.review}
                        </Text>

                      </View>
                    )}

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

      <Modal
        visible={!!selectedPortfolioProject}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedPortfolioProject(null)}
      >
        <View style={styles.portfolioDetailOverlay}>
          <View style={[styles.portfolioDetailSheet, darkMode && { backgroundColor: theme.background }]}>
            <View style={styles.portfolioDetailHeader}>
              <Text style={styles.portfolioDetailHeading}>Project Details</Text>
              <TouchableOpacity onPress={() => setSelectedPortfolioProject(null)} accessibilityLabel="Close project details">
                <Ionicons name="close" size={25} color={darkMode ? theme.subText : "#555555"} />
              </TouchableOpacity>
            </View>

            {portfolioImages.length > 0 ? (
              <>
                <ScrollView
                  ref={portfolioGalleryRef}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(event) => {
                    setPortfolioImageIndex(Math.round(event.nativeEvent.contentOffset.x / (width - 40)));
                  }}
                >
                  {portfolioImages.map((imageUrl, index) => (
                    <Image
                      key={`${imageUrl}-${index}`}
                      source={{ uri: imageUrl }}
                      style={styles.portfolioDetailImage}
                    />
                  ))}
                </ScrollView>
                {portfolioImages.length > 1 && (
                  <View style={styles.portfolioGalleryControls}>
                    <Text style={styles.portfolioGalleryCount}>{portfolioImageIndex + 1} / {portfolioImages.length}</Text>
                    <TouchableOpacity
                      style={[styles.portfolioNextButton, portfolioImageIndex === portfolioImages.length - 1 && styles.portfolioNextButtonDisabled]}
                      onPress={showNextPortfolioImage}
                      disabled={portfolioImageIndex === portfolioImages.length - 1}
                    >
                      <Text style={styles.portfolioNextText}>Next</Text>
                      <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                )}
              </>
            ) : (
              <View style={styles.portfolioImagePlaceholder}>
                <Ionicons name="images-outline" size={38} color="#8A5A3B" />
              </View>
            )}

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.portfolioDetailTitle}>{selectedPortfolioProject?.title || "Project"}</Text>
              {!!selectedPortfolioProject?.description && (
                <Text style={styles.portfolioDetailDescription}>{selectedPortfolioProject.description}</Text>
              )}
              {!!selectedPortfolioProject?.location && (
                <View style={styles.portfolioDetailInfoRow}>
                  <Ionicons name="location-outline" size={19} color="#7A5134" />
                  <View style={styles.portfolioDetailInfoText}>
                    <Text style={styles.portfolioDetailLabel}>Project area / location</Text>
                    <Text style={styles.portfolioDetailValue}>{selectedPortfolioProject.location}</Text>
                  </View>
                </View>
              )}
              {!!selectedPortfolioProject?.area_size && (
                <View style={styles.portfolioDetailInfoRow}>
                  <Ionicons name="resize-outline" size={19} color="#7A5134" />
                  <View style={styles.portfolioDetailInfoText}>
                    <Text style={styles.portfolioDetailLabel}>Area size</Text>
                    <Text style={styles.portfolioDetailValue}>{selectedPortfolioProject.area_size}</Text>
                  </View>
                </View>
              )}
            </ScrollView>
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

  center: {
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
  },

  unavailableText: {
    color: "#888",
    textAlign: "center",
    marginTop: 12,
    marginBottom: 20,
    fontSize: 14,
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
    color: "#FFFFFF",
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

  portfolioImage: {
    width: "100%",
    height: 170,
    borderRadius: 14,
    backgroundColor: "#E7E5E5",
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
    flexWrap: "wrap",
    gap: 12,
  },

  toolCircle: {
    width: 65,
    height: 65,
    borderRadius: 35,
    backgroundColor: "#e0ba87",
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    paddingHorizontal: 4,
  },

  toolText: {
    fontWeight: "bold",
    color: "#6D4D35",
    fontSize: 12,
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

  portfolioDetailOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },

  portfolioDetailSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    maxHeight: "82%",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 30,
  },

  portfolioDetailHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },

  portfolioDetailHeading: {
    color: "#6D4D35",
    fontSize: 20,
    fontWeight: "700",
  },

  portfolioDetailImage: {
    width: width - 40,
    height: 205,
    borderRadius: 14,
    resizeMode: "cover",
  },

  portfolioImagePlaceholder: {
    width: width - 40,
    height: 205,
    borderRadius: 14,
    backgroundColor: "#F0E8E2",
    alignItems: "center",
    justifyContent: "center",
  },

  portfolioGalleryControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    marginBottom: 4,
  },

  portfolioGalleryCount: {
    color: "#777777",
    fontSize: 13,
  },

  portfolioNextButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#7A5134",
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },

  portfolioNextButtonDisabled: {
    opacity: 0.45,
  },

  portfolioNextText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  portfolioDetailTitle: {
    color: "#3B2E27",
    fontSize: 22,
    fontWeight: "700",
    marginTop: 16,
  },

  portfolioDetailDescription: {
    color: "#666666",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
  },

  portfolioDetailInfoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 15,
  },

  portfolioDetailInfoText: {
    flex: 1,
    marginLeft: 10,
  },

  portfolioDetailLabel: {
    color: "#888888",
    fontSize: 12,
  },

  portfolioDetailValue: {
    color: "#333333",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 3,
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

  emptyProjects: {
    textAlign: "center",
    color: "#888",
    marginTop: 30,
    fontSize: 14,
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
    paddingHorizontal: 30,
  },

  bottomCloseText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

});
