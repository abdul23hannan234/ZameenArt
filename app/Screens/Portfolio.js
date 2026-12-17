import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import Text from "./ThemedText";
import { useTheme } from "../Theme/ThemeProvider";
import { supabase } from "../../Supabase";

const normalizeProject = (item, index) => {
  if (typeof item === "string") {
    return { id: `project-${index}`, title: item, description: "", images: [], image_url: "" };
  }
  const images = Array.isArray(item?.images) && item.images.length
    ? item.images
    : item?.image_url
      ? [item.image_url]
      : [];
  return {
    ...item,
    id: String(item?.id || `project-${index}`),
    title: item?.title || item?.name || "Untitled project",
    description: item?.description || "",
    location: item?.location || "",
    area_size: item?.area_size || item?.areaSize || "",
    images,
    image_url: item?.image_url || images[0] || "",
  };
};

export default function Portfolio({ navigation }) {
  const { theme, darkMode } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const galleryRef = useRef(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const loadProjects = async () => {
        setLoading(true);
        setLoadError("");
        try {
          const { data: authData, error: authError } = await supabase.auth.getUser();
          if (authError) throw authError;
          if (!authData.user) throw new Error("Please sign in to view your portfolio.");

          const { data, error } = await supabase
            .from("public_profile")
            .select("portfolio")
            .eq("id", authData.user.id)
            .maybeSingle();
          if (error) throw error;

          const savedProjects = Array.isArray(data?.portfolio) ? data.portfolio : [];
          if (active) setProjects(savedProjects.map(normalizeProject).filter((item) => item.title));
        } catch (error) {
          if (active) setLoadError(error?.message || "Unable to load your projects.");
        } finally {
          if (active) setLoading(false);
        }
      };

      loadProjects();
      return () => { active = false; };
    }, [])
  );

  const pageBackground = darkMode ? theme.background : "#F7F8FA";
  const cardBackground = darkMode ? theme.card : "#FFFFFF";
  const ink = darkMode ? theme.text : "#333333";
  const muted = darkMode ? theme.subText : "#777777";
  const galleryWidth = screenWidth - 40;
  const detailImages = selectedProject?.images?.length
    ? selectedProject.images
    : selectedProject?.image_url
      ? [selectedProject.image_url]
      : [];

  const openProject = (project) => {
    setSelectedProject(project);
    setActiveImageIndex(0);
  };

  const showNextImage = () => {
    if (activeImageIndex >= detailImages.length - 1) return;
    const nextIndex = activeImageIndex + 1;
    setActiveImageIndex(nextIndex);
    galleryRef.current?.scrollTo({ x: nextIndex * galleryWidth, animated: true });
  };

  const renderProject = ({ item }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: cardBackground }]}
      activeOpacity={0.9}
      onPress={() => openProject(item)}
    >
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.projectImage} />
      ) : (
        <View style={[styles.imagePlaceholder, { backgroundColor: darkMode ? theme.cardMuted : "#EFE3DC" }]}>
          <Ionicons name="images-outline" size={38} color="#8A5A3B" />
        </View>
      )}
      <View style={styles.cardContent}>
        <View style={styles.titleRow}>
          <Text style={[styles.projectTitle, { color: ink }]} numberOfLines={1}>{item.title}</Text>
          <Ionicons name="chevron-forward" size={22} color="#7A5134" />
        </View>
        <Text style={styles.category}>{[item.design_style, item.building_type].filter(Boolean).join(" · ") || item.category || "Architecture & Design"}</Text>
        {!!item.location && (
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={15} color={muted} />
            <Text style={[styles.location, { color: muted }]}>{item.location}</Text>
          </View>
        )}
        {!!item.description && (
          <Text style={[styles.description, { color: muted }]} numberOfLines={3}>{item.description}</Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: pageBackground }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Portfolio</Text>
        <View style={styles.headerSpace} />
      </View>

      <View style={styles.intro}>
        <Text style={[styles.mainTitle, { color: "#7A5134" }]}>My Projects</Text>
        <Text style={[styles.subTitle, { color: muted }]}>Explore my completed architectural and design projects</Text>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#7A5134" />
          <Text style={[styles.stateText, { color: muted }]}>Loading your projects...</Text>
        </View>
      ) : loadError ? (
        <View style={styles.centerState}>
          <Ionicons name="cloud-offline-outline" size={38} color="#A26E4F" />
          <Text style={[styles.stateText, { color: ink }]}>{loadError}</Text>
          <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate("MyProfile")}>
            <Text style={styles.actionButtonText}>Open My Profile</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={projects}
          renderItem={renderProject}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, projects.length === 0 && styles.emptyList]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={(
            <View style={styles.centerState}>
              <Ionicons name="folder-open-outline" size={42} color="#A26E4F" />
              <Text style={[styles.emptyTitle, { color: ink }]}>No projects yet</Text>
              <Text style={[styles.stateText, { color: muted }]}>Projects you add to your profile will appear here.</Text>
              <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate("MyProfile")}>
                <Text style={styles.actionButtonText}>Add Projects</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {!!selectedProject && (
        <View style={styles.modalOverlay}>
          <View style={[styles.detailSheet, { backgroundColor: cardBackground }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: "#7A5134" }]}>Project Details</Text>
              <TouchableOpacity onPress={() => setSelectedProject(null)} accessibilityLabel="Close project details">
                <Ionicons name="close" size={26} color={muted} />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.detailScroll}
              contentContainerStyle={styles.detailScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
            {detailImages.length > 0 ? (
              <>
                <ScrollView
                  ref={galleryRef}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  style={{ width: galleryWidth }}
                  onMomentumScrollEnd={(event) => {
                    const index = Math.round(event.nativeEvent.contentOffset.x / galleryWidth);
                    setActiveImageIndex(index);
                  }}
                >
                  {detailImages.map((imageUri, index) => (
                    <Image key={`${imageUri}-${index}`} source={{ uri: imageUri }} style={[styles.detailImage, { width: galleryWidth }]} />
                  ))}
                </ScrollView>
                {detailImages.length > 1 && (
                  <View style={styles.galleryControls}>
                    <Text style={[styles.galleryCount, { color: muted }]}>{activeImageIndex + 1} / {detailImages.length}</Text>
                    <TouchableOpacity
                      style={[styles.nextImageButton, activeImageIndex === detailImages.length - 1 && styles.nextImageButtonDisabled]}
                      onPress={showNextImage}
                      disabled={activeImageIndex === detailImages.length - 1}
                    >
                      <Text style={styles.nextImageText}>Next</Text>
                      <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                )}
              </>
            ) : (
              <View style={[styles.detailImage, styles.imagePlaceholder, { width: galleryWidth, backgroundColor: darkMode ? theme.cardMuted : "#EFE3DC" }]}>
                <Ionicons name="images-outline" size={38} color="#8A5A3B" />
              </View>
            )}
            <Text style={[styles.detailTitle, { color: ink }]}>{selectedProject.title}</Text>
            <Text style={styles.category}>{[selectedProject.design_style, selectedProject.building_type].filter(Boolean).join(" · ") || selectedProject.category || "Architecture & Design"}</Text>
            {!!selectedProject.description && <Text style={[styles.detailDescription, { color: muted }]}>{selectedProject.description}</Text>}
            {!!selectedProject.location && <View style={styles.detailInfoRow}><Ionicons name="location-outline" size={18} color="#7A5134" /><View style={styles.detailInfoText}><Text style={[styles.detailInfoLabel, { color: muted }]}>Project area / location</Text><Text style={[styles.detailMeta, { color: ink }]}>{selectedProject.location}</Text></View></View>}
            {!!selectedProject.area_size && <View style={styles.detailInfoRow}><Ionicons name="resize-outline" size={18} color="#7A5134" /><View style={styles.detailInfoText}><Text style={[styles.detailInfoLabel, { color: muted }]}>Area size</Text><Text style={[styles.detailMeta, { color: ink }]}>{selectedProject.area_size}</Text></View></View>}
            {!!selectedProject.services && <Text style={[styles.detailMeta, { color: muted }]}>Services: {selectedProject.services}</Text>}
            </ScrollView>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 60, backgroundColor: "#6D4D35", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  backButton: { width: 40, height: 40, justifyContent: "center" },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#FFFFFF" },
  headerSpace: { width: 40 },
  intro: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 10 },
  mainTitle: { fontSize: 25, fontWeight: "700" },
  subTitle: { fontSize: 14, marginTop: 5, lineHeight: 20 },
  list: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 30 },
  emptyList: { flexGrow: 1 },
  card: { borderRadius: 15, marginBottom: 18, overflow: "hidden", elevation: 3, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 5 },
  projectImage: { width: "100%", height: 190, resizeMode: "cover" },
  imagePlaceholder: { width: "100%", height: 190, alignItems: "center", justifyContent: "center" },
  cardContent: { padding: 15 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  projectTitle: { fontSize: 18, fontWeight: "700", flex: 1 },
  category: { fontSize: 13, color: "#A26E4F", fontWeight: "600", marginTop: 5 },
  locationRow: { flexDirection: "row", alignItems: "center", marginTop: 7 },
  location: { fontSize: 13, marginLeft: 4 },
  description: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  centerState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 30, paddingVertical: 36 },
  stateText: { fontSize: 14, lineHeight: 21, textAlign: "center", marginTop: 10 },
  emptyTitle: { fontSize: 18, fontWeight: "700", marginTop: 14 },
  actionButton: { backgroundColor: "#7A5134", borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12, marginTop: 18 },
  actionButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  modalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  detailSheet: { maxHeight: "82%", borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 30 },
  sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  sheetTitle: { fontSize: 20, fontWeight: "700" },
  detailImage: { height: 190, borderRadius: 14, resizeMode: "cover" },
  detailScroll: { flexShrink: 1, minHeight: 0 },
  detailScrollContent: { paddingBottom: 10 },
  galleryControls: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  galleryCount: { fontSize: 13 },
  nextImageButton: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#7A5134", borderRadius: 9, paddingHorizontal: 13, paddingVertical: 9 },
  nextImageButtonDisabled: { opacity: 0.45 },
  nextImageText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  detailTitle: { fontSize: 22, fontWeight: "700", marginTop: 16 },
  detailDescription: { fontSize: 14, lineHeight: 21, marginTop: 12 },
  detailMeta: { fontSize: 14, marginTop: 12 },
  detailInfoRow: { flexDirection: "row", alignItems: "flex-start", marginTop: 14 },
  detailInfoText: { marginLeft: 10, flex: 1 },
  detailInfoLabel: { fontSize: 12 },
});
