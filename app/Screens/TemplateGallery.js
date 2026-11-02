import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Text from "./ThemedText";
import { useTheme } from "../Theme/ThemeProvider";
import { supabase } from "@/Supabase";
import { downloadDesignImage, saveDesignImage, shareDesignLink } from "../utils/templateDesignActions";

const DESIGN_TYPES = {
  "2d_architecture": "2D Architecture",
  "3d_interior": "3D Interior",
  "3d_exterior": "3D Exterior",
};

const formatBudget = (amount) => {
  const value = Number(amount);
  return Number.isFinite(value) && value > 0 ? `Rs. ${value.toLocaleString("en-PK")}` : null;
};

export default function TemplateGallery({ navigation, styleName }) {
  const { theme, darkMode } = useTheme();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [busyAction, setBusyAction] = useState("");
  const title = `${styleName[0].toUpperCase()}${styleName.slice(1)}`;

  const loadTemplates = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    const { data, error: queryError } = await supabase
      .from("templates")
      .select("id, title, style, area_size, area_unit, estimated_budget, description, template_images(id, design_type, image_url)")
      .eq("style", styleName)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message || "Templates could not be loaded.");
      setTemplates([]);
    } else {
      setTemplates((data || []).map((template) => ({
        ...template,
        images: (template.template_images || [])
          .filter((image) => image.image_url)
          .map((image) => ({
            id: image.id,
            type: DESIGN_TYPES[image.design_type] || image.design_type,
            image: image.image_url,
          })),
      })));
    }

    setLoading(false);
    setRefreshing(false);
  }, [styleName]);

  useEffect(() => { loadTemplates(); }, [loadTemplates]);

  const downloadDesign = async (image, designTitle) => {
    if (!image?.image) return;
    try {
      setBusyAction(`download-${image.id}`);
      await downloadDesignImage(image.image, designTitle);
    } catch (downloadError) {
      Alert.alert("Download failed", downloadError?.message || "Unable to download this design.");
    } finally {
      setBusyAction("");
    }
  };

  const saveDesign = async (image, designTitle) => {
    if (!image?.image) return;
    try {
      setBusyAction(`save-${image.id}`);
      await saveDesignImage(image.image, designTitle);
    } catch (saveError) {
      Alert.alert("Save failed", saveError?.message || "Unable to save this design.");
    } finally {
      setBusyAction("");
    }
  };

  const shareDesignLink = async (image, designTitle) => {
    if (!image?.image) return;
    try {
      setBusyAction(`share-${image.id}`);
      await shareDesignLink(image.image, designTitle, image.type);
    } catch (shareError) {
      if (shareError?.name !== "AbortError") {
        Alert.alert("Share failed", shareError?.message || "Unable to share this design link.");
      }
    } finally {
      setBusyAction("");
    }
  };

  const renderActions = (image, designTitle) => (
    <View style={styles.actionRow}>
      <TouchableOpacity style={styles.actionButton} onPress={() => downloadDesign(image, designTitle)} disabled={!!busyAction} accessibilityRole="button" accessibilityLabel={`Download ${designTitle}`}>
        {busyAction === `download-${image.id}` ? <ActivityIndicator size="small" color="#704329" /> : <Ionicons name="download-outline" size={17} color="#704329" />}
        <Text style={styles.actionText}>Download</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.actionButton} onPress={() => saveDesign(image, designTitle)} disabled={!!busyAction} accessibilityRole="button" accessibilityLabel={`Save ${designTitle}`}>
        {busyAction === `save-${image.id}` ? <ActivityIndicator size="small" color="#704329" /> : <Ionicons name="bookmark-outline" size={17} color="#704329" />}
        <Text style={styles.actionText}>Save</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.actionButton} onPress={() => shareDesignLink(image, designTitle)} disabled={!!busyAction} accessibilityRole="button" accessibilityLabel={`Share ${designTitle} link`}>
        {busyAction === `share-${image.id}` ? <ActivityIndicator size="small" color="#704329" /> : <Ionicons name="share-social-outline" size={17} color="#704329" />}
        <Text style={styles.actionText}>Share link</Text>
      </TouchableOpacity>
    </View>
  );

  const renderTemplate = ({ item }) => {
    const area = [item.area_size, item.area_unit].filter((value) => value !== null && value !== undefined && value !== "").join(" ");
    const budget = formatBudget(item.estimated_budget);
    return (
      <View style={[styles.card, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.cardHeader}>
          <View style={styles.titleArea}>
            <Text style={[styles.cardTitle, darkMode && { color: theme.text }]}>{item.title}</Text>
            <Text style={[styles.cardLocation, darkMode && { color: theme.subText }]}>
              {[area, budget].filter(Boolean).join("  •  ") || `${title} Design`}
            </Text>
          </View>
          <View style={styles.homeIcon}><Ionicons name="home-outline" size={21} color="#FFFFFF" /></View>
        </View>

        {item.images.length ? (
          <View style={styles.imageRow}>
            {item.images.map((image) => (
              <TouchableOpacity key={image.id} style={styles.imageContainer} onPress={() => setSelectedImage({ ...image, title: item.title })} activeOpacity={0.85}>
                <Image source={{ uri: image.image }} style={styles.cardImage} resizeMode="cover" />
                <View style={styles.imageLabel}><Text numberOfLines={1} style={styles.imageLabelText}>{image.type}</Text></View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={[styles.noImages, darkMode && { backgroundColor: theme.background }]}>
            <Ionicons name="images-outline" size={24} color="#98745F" />
            <Text style={[styles.noImagesText, darkMode && { color: theme.subText }]}>No design images added yet</Text>
          </View>
        )}

        {!!item.description && <Text style={[styles.description, darkMode && { color: theme.subText }]}>{item.description}</Text>}
        {!!item.images.length && <>
          {renderActions(item.images[0], item.title)}
          <TouchableOpacity style={styles.viewButton} onPress={() => setSelectedImage({ ...item.images[0], title: item.title })} activeOpacity={0.8}>
            <Ionicons name="images-outline" size={18} color="#FFFFFF" />
            <Text style={styles.viewButtonText}>View Design</Text>
          </TouchableOpacity>
        </>}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, darkMode && { backgroundColor: theme.background }]}>
      <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} backgroundColor={darkMode ? theme.background : "#F8F3EC"} />
      <View style={[styles.header, darkMode && { backgroundColor: theme.background }]}>
        <TouchableOpacity style={[styles.backButton, darkMode && { backgroundColor: theme.card }]} onPress={() => navigation?.goBack?.()} accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={23} color={theme.text} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={[styles.headerTitle, darkMode && { color: theme.text }]}>{title} House Design</Text>
          <Text style={[styles.headerSubtitle, darkMode && { color: theme.subText }]}>Templates selected for you</Text>
        </View>
        <View style={styles.headerIcon}><Ionicons name="business-outline" size={22} color="#FFFFFF" /></View>
      </View>

      {loading ? (
        <View style={styles.state}><ActivityIndicator size="large" color="#704329" /><Text style={styles.stateText}>Loading {title.toLowerCase()} designs…</Text></View>
      ) : error ? (
        <View style={styles.state}>
          <Ionicons name="cloud-offline-outline" size={38} color="#704329" />
          <Text style={styles.stateTitle}>Templates could not be loaded</Text>
          <Text style={styles.stateText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => loadTemplates()}><Text style={styles.retryText}>Try Again</Text></TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={templates}
          keyExtractor={(item) => item.id}
          renderItem={renderTemplate}
          contentContainerStyle={[styles.list, !templates.length && styles.emptyList]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadTemplates(true)} tintColor="#704329" />}
          ListEmptyComponent={(
            <View style={styles.state}>
              <Ionicons name="albums-outline" size={42} color="#98745F" />
              <Text style={styles.stateTitle}>No {title.toLowerCase()} templates yet</Text>
              <Text style={styles.stateText}>Active {title.toLowerCase()} templates added by the admin will appear here.</Text>
            </View>
          )}
        />
      )}

      <Modal visible={!!selectedImage} animationType="fade" transparent onRequestClose={() => setSelectedImage(null)}>
        <View style={styles.modalBackdrop}>
          <TouchableOpacity style={styles.closeButton} onPress={() => setSelectedImage(null)} accessibilityLabel="Close design preview">
            <Ionicons name="close" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          {selectedImage && <>
            <Image source={{ uri: selectedImage.image }} style={styles.previewImage} resizeMode="contain" />
            <Text style={styles.previewTitle}>{selectedImage.title}</Text>
            <Text style={styles.previewType}>{selectedImage.type}</Text>
            <View style={styles.previewActions}>{renderActions(selectedImage, selectedImage.title)}</View>
          </>}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F3EC" },
  header: { minHeight: 84, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: "#F8F3EC", gap: 12 },
  backButton: { width: 42, height: 42, borderRadius: 13, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  headerTitle: { color: "#38291F", fontSize: 18, fontWeight: "800" },
  headerSubtitle: { color: "#827469", fontSize: 12, marginTop: 3 },
  headerIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#704329" },
  list: { paddingHorizontal: 14, paddingTop: 8, paddingBottom: 28 },
  emptyList: { flexGrow: 1, justifyContent: "center" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 13, marginBottom: 16, borderWidth: 1, borderColor: "#E8DDD4", elevation: 2 },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  titleArea: { flex: 1 },
  cardTitle: { color: "#38291F", fontSize: 16, fontWeight: "800" },
  cardLocation: { color: "#83766D", fontSize: 12, marginTop: 4 },
  homeIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#704329", alignItems: "center", justifyContent: "center" },
  imageRow: { flexDirection: "row", gap: 8 },
  imageContainer: { flex: 1, height: 122, borderRadius: 11, overflow: "hidden", backgroundColor: "#F0E9E3" },
  cardImage: { width: "100%", height: "100%" },
  imageLabel: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 5, paddingVertical: 6, backgroundColor: "rgba(43,31,23,0.75)" },
  imageLabelText: { color: "#FFFFFF", textAlign: "center", fontSize: 9, fontWeight: "700" },
  noImages: { minHeight: 90, alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 11, backgroundColor: "#F8F3EC" },
  noImagesText: { color: "#827469", fontSize: 12 },
  description: { color: "#64574E", fontSize: 12, lineHeight: 18, marginTop: 10 },
  viewButton: { height: 42, borderRadius: 11, backgroundColor: "#704329", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 12 },
  viewButtonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  actionRow: { flexDirection: "row", justifyContent: "space-around", alignItems: "center", paddingTop: 12, gap: 6 },
  actionButton: { minHeight: 39, flex: 1, borderRadius: 9, borderWidth: 1, borderColor: "#E8DDD4", backgroundColor: "#FCFAF8", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingHorizontal: 4 },
  actionText: { color: "#704329", fontSize: 10, fontWeight: "700" },
  state: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28, gap: 10 },
  stateTitle: { color: "#38291F", fontSize: 17, fontWeight: "800", textAlign: "center" },
  stateText: { color: "#827469", fontSize: 13, textAlign: "center", lineHeight: 19 },
  retryButton: { backgroundColor: "#704329", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10, marginTop: 4 },
  retryText: { color: "#FFFFFF", fontWeight: "700" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(20,14,10,0.96)", alignItems: "center", justifyContent: "center", padding: 20 },
  closeButton: { position: "absolute", top: 48, right: 20, width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center", zIndex: 1 },
  previewImage: { width: "100%", height: "72%" },
  previewTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "800", marginTop: 14 },
  previewType: { color: "#D8C8BA", fontSize: 13, marginTop: 5 },
  previewActions: { width: "100%", marginTop: 10 },
});
