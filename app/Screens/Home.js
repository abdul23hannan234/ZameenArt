import React, { useState } from "react";
import { View, StyleSheet, SafeAreaView, TextInput, ScrollView, ImageBackground, Image, TouchableOpacity, Dimensions, useWindowDimensions } from 'react-native';
import Text from './ThemedText';

import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../Theme/ThemeProvider";

const { width } = Dimensions.get("window");

const DESIGN_ITEMS = [
  {
    type: "2D",
    category: "Architecture",
    keywords: "floor plan house drawing layout",
    image: require("../../assets/images/Archi.jpg"),
  },
  {
    type: "3D",
    category: "Interior",
    keywords: "room living bedroom decor",
    image: require("../../assets/images/interior.png"),
  },
  {
    type: "3D",
    category: "Exterior",
    keywords: "outside facade elevation building",
    image: require("../../assets/images/exterior.jpg"),
  },
];

const STYLE_ITEMS = [
  { name: "Simple", icon: "home-outline", route: "Simple", keywords: "minimal basic" },
  { name: "Modern", icon: "business-outline", route: "Modern", keywords: "contemporary" },
  { name: "Luxury", icon: "diamond-outline", route: "Luxeruy", keywords: "premium elegant" },
];

export default function Home({ navigation }) {
  const { width: viewportWidth } = useWindowDimensions();
  const isTabletLayout = viewportWidth >= 600;
  const tabletCardWidth = Math.min((viewportWidth - 100) / 3, 250);
  const { theme, darkMode } = useTheme();
  const [searchText, setSearchText] = useState("");
  const searchQuery = searchText.trim().toLowerCase();
  const matchesSearch = (...terms) =>
    !searchQuery || terms.filter(Boolean).join(" ").toLowerCase().includes(searchQuery);
  const visibleDesigns = DESIGN_ITEMS.filter((item) =>
    matchesSearch(item.type, item.category, item.keywords)
  );
  const visibleStyles = STYLE_ITEMS.filter((item) =>
    matchesSearch(item.name, item.keywords)
  );
  const showAiCard = matchesSearch("AI Generated", "AI design", "artificial intelligence");
  const hasSearchResults = visibleDesigns.length > 0 || visibleStyles.length > 0 || showAiCard;

  return (
    <SafeAreaView style={[styles.container, darkMode && { backgroundColor: theme.background }]}>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >

        {/* ================= HEADER ================= */}

        <View style={styles.header}>

          <View style={styles.brand}>
            <Image
              source={require("../../assets/images/logo.png")}
              style={styles.brandLogo}
              resizeMode="contain"
            />

            <View>
              <Text style={styles.logoText}>
                ameenArt
              </Text>

              <Text style={styles.logoSubtitle}>
                PLAN  •  DESIGN  •  BUILD
              </Text>
            </View>
          </View>

          {/* NOTIFICATION BUTTON */}

          <TouchableOpacity
            style={styles.notificationButton}
            onPress={() =>
              navigation.navigate("NOtification")
            }
            activeOpacity={0.7}
          >
            <Ionicons
              name="notifications-outline"
              size={28}
              color="#6B4A35"
            />

            <View style={styles.notificationDot} />
          </TouchableOpacity>

        </View>

        {/* ================= HERO CARD ================= */}

        <ImageBackground
          source={require("../../assets/images/Construction.jpg")}
          resizeMode="cover"
          style={styles.heroSection}
          imageStyle={styles.heroImage}
        >

          <View style={styles.overlay}>

            <Text style={styles.heroSmallText}>
              YOUR DREAM SPACE
            </Text>

            <Text style={styles.heroTitle}>
              Design Your
            </Text>

            <Text style={styles.heroTitleGold}>
              Perfect Home
            </Text>

            <Text style={styles.heroText}>
              Find creative designs, plan your budget
              and grow your property business easily.
            </Text>

          </View>

        </ImageBackground>

        {/* ================= SEARCH BAR ================= */}

        <View style={[styles.searchContainer, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>

            <Ionicons
              name="search-outline"
              size={25}
              color="#6B4A35"
            />

            <TextInput
              placeholder="Search designs, styles or keywords..."
              placeholderTextColor={darkMode ? theme.subText : "#777"}
              style={[styles.searchInput, darkMode && { color: theme.text }]}
              value={searchText}
              onChangeText={setSearchText}
              returnKeyType="search"
              autoCorrect={false}
            />

            {!!searchText && (
              <TouchableOpacity onPress={() => setSearchText("")} accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={22} color="#6B4A35" />
              </TouchableOpacity>
            )}

        </View>

        {/* ================= DESIGN CARDS ================= */}

        {visibleDesigns.length > 0 && <View style={styles.section}>

          <Text style={styles.sectionTitle}>
            Explore Designs
          </Text>

          {/* 2D - NON CLICKABLE */}

          <View style={styles.cardsRow}>
            {visibleDesigns.map((item) => (
              <View key={item.category} style={[styles.card, isTabletLayout && { width: tabletCardWidth }, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Image source={item.image} style={[styles.cardImage, isTabletLayout && { height: 170 }]} resizeMode="cover" />
                <View style={styles.cardBottom}>
                  <Text style={styles.cardTitle}>{item.type}</Text>
                  <Text style={styles.cardSubTitle}>{item.category}</Text>
                </View>
              </View>
            ))}
          </View>

        </View>}

        {/* ================= STYLE BUTTONS ================= */}

        {visibleStyles.length > 0 && <View style={styles.section}>

          <Text style={styles.sectionTitle}>
            Choose Your Style
          </Text>

          <View style={styles.stylesRow}>
            {visibleStyles.map((item) => (
              <TouchableOpacity
                key={item.name}
                style={[styles.styleButton, isTabletLayout && { width: tabletCardWidth, minHeight: 100 }, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}
                onPress={() => navigation.navigate(item.route)}
                activeOpacity={0.7}
              >
                <Ionicons name={item.icon} size={23} color="#6B4A35" />
                <Text style={styles.styleButtonText}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </View>

        </View>}

        {/* ================= AI GENERATED ================= */}

        {showAiCard && <TouchableOpacity
          style={styles.aiCard}
          onPress={() =>
            navigation.navigate("AISearch")
          }
          activeOpacity={0.8}
        >

          <View style={styles.aiLeft}>

            <Image
              source={require("../../assets/images/AI logo.jpg")}
              style={styles.aiIcon}
              resizeMode="cover"
            />

            <View style={styles.aiTextContainer}>

              <Text style={styles.aiTitle}>
                AI Generated
              </Text>

              <Text style={styles.aiSubtitle}>
                Turn your ideas into stunning designs
              </Text>

              <Text style={styles.aiSubtitle}>
                with the power of AI
              </Text>

            </View>

          </View>

          <View style={styles.aiArrow}>

            <Ionicons
              name="arrow-forward"
              size={25}
              color="#6B4A35"
            />

          </View>

        </TouchableOpacity>}

        {!!searchQuery && !hasSearchResults && (
          <Text style={[styles.noResults, darkMode && { color: theme.subText }]}>
            No designs or styles found for “{searchText.trim()}”.
          </Text>
        )}

        <View style={{ height: 30 }} />

      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#F8F3EC",
  },

  scrollContent: {
    paddingBottom: 30,
  },

  /* HEADER */

  brand: {
    flexDirection: "row",
    alignItems: "center",
  },

  brandLogo: {
    width: 44,
    height: 44,
    marginRight: -7,
    transform: [{ translateY: -5 }],
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 20,
  },

  logoText: {
    fontSize: 25,
    fontWeight: "700",
    color: "#6B4A35",
    letterSpacing: -1,
  },

  logoSubtitle: {
    fontSize: 10,
    color: "#493628",
    letterSpacing: 2,
    marginTop: 3,
  },

  notificationButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#EFE3D6",
    justifyContent: "center",
    alignItems: "center",
  },

  notificationDot: {
    position: "absolute",
    right: 7,
    top: 6,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#E9534F",
  },

  /* HERO */

  heroSection: {
    height: 265,
    marginHorizontal: 15,
    borderRadius: 20,
    overflow: "hidden",
    justifyContent: "center",
  },

  heroImage: {
    borderRadius: 20,
  },

  overlay: {
    backgroundColor: "rgba(67,39,22,0.62)",
    padding: 20,
    height: "100%",
    justifyContent: "center",
  },

  heroSmallText: {
    color: "#E8D5BF",
    fontSize: 10,
    letterSpacing: 2,
    marginBottom: 10,
  },

  heroTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "600",
  },

  heroTitleGold: {
    color: "#E8B988",
    fontSize: 29,
    fontWeight: "700",
    marginBottom: 12,
  },

  heroText: {
    color: "#FFFFFF",
    fontSize: 13,
    lineHeight: 19,
    width: "78%",
  },

  /* SEARCH */

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 15,
    marginTop: 20,
    borderRadius: 28,
    paddingHorizontal: 17,
    height: 55,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#D9C8B7",
  },

  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#333",
    marginHorizontal: 12,
    outlineStyle: "none",
    outlineWidth: 0,
    borderWidth: 0,
  },

  noResults: {
    marginTop: 24,
    marginHorizontal: 20,
    color: "#6B4A35",
    fontSize: 14,
    textAlign: "center",
  },

  /* SECTION */

  section: {
    marginTop: 25,
    paddingHorizontal: 15,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#493628",
    marginBottom: 15,
  },

  /* DESIGN CARDS */

  cardsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  card: {
    width: (width - 55) / 3,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    overflow: "hidden",
    elevation: 3,
    borderWidth: 1,
    borderColor: "#D9C8B7",
  },

  cardImage: {
    width: "100%",
    height: 110,
  },

  cardBottom: {
    minHeight: 58,
    backgroundColor: "#6B4A35",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },

  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  cardSubTitle: {
    fontSize: 10,
    fontWeight: "500",
    color: "#FFFFFF",
    textAlign: "center",
    marginTop: 3,
  },

  /* STYLE BUTTONS */

  stylesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  styleButton: {
    width: (width - 55) / 3,
    minHeight: 80,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: "#CBB6A2",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },

  styleButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6B4A35",
    marginTop: 7,
  },

  /* AI */

  aiCard: {
    backgroundColor: "#6B4A35",
    marginHorizontal: 15,
    marginTop: 30,
    borderRadius: 22,
    padding: 18,
    minHeight: 125,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    elevation: 3,
  },

  aiLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  aiIcon: {
    width: 65,
    height: 65,
    borderRadius: 12,
  },

  aiTextContainer: {
    flex: 1,
    marginLeft: 13,
  },

  aiTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 7,
  },

  aiSubtitle: {
    color: "#F0E0D1",
    fontSize: 11,
    lineHeight: 17,
  },

  aiArrow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#E9D3BD",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },

});
