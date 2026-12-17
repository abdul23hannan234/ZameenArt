import React, { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  ActivityIndicator,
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
import Alert from "../utils/LocalizedAlert";
import { Ionicons } from "@expo/vector-icons";
import Text from "./ThemedText";
import { useTheme } from "../Theme/ThemeProvider";
import { supabase } from "@/Supabase";
import { downloadTemplateImages, shareTemplateLink } from "../utils/templateDesignActions";
import { getLocalSavedTemplateDesigns, getLocalTemplateActionStatuses, recordLocalTemplateActionStatus, saveTemplateDesignLocally } from "../utils/savedTemplateDesigns";
import { recordTemplateAction } from "../utils/recordTemplateAction";

const DESIGN_TYPES = {
  "2d_architecture": "2D Architecture",
  "3d_interior": "3D Interior",
  "3d_exterior": "3D Exterior",
};

const formatBudget = (amount) => {
  const value = Number(amount);
  return Number.isFinite(value) && value > 0 ? `Rs. ${value.toLocaleString("en-PK")}` : null;
};

export default function TemplateGallery({ navigation, route, styleName }) {
  const { theme, darkMode } = useTheme();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [busyAction, setBusyAction] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [metricsError, setMetricsError] = useState("");
  const [completedActions, setCompletedActions] = useState({});
  const title = `${styleName[0].toUpperCase()}${styleName.slice(1)}`;
  const sharedTemplateId = route?.params?.templateId;

  const loadTemplates = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    setMetricsError("");

    const { data: authData } = await supabase.auth.getUser();
    const adminView = authData?.user?.app_metadata?.role === "admin";
    setIsAdmin(adminView);
    const actionStatuses = await getLocalTemplateActionStatuses(authData?.user?.id);
    const savedDesigns = await getLocalSavedTemplateDesigns(authData?.user?.id);
    for (const design of savedDesigns) {
      if (design.template_id) actionStatuses[design.template_id] = { ...(actionStatuses[design.template_id] || {}), save: true };
    }
    setCompletedActions(actionStatuses);

    let query = supabase
      .from("templates")
      .select("id, title, style, area_size, area_unit, estimated_budget, description, template_images(id, design_type, image_url)")
      .eq("style", styleName)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (sharedTemplateId) query = query.eq("id", sharedTemplateId);

    const { data, error: queryError } = await query;

    if (queryError) {
      setError(queryError.message || "Templates could not be loaded.");
      setTemplates([]);
    } else {
      let metricsByTemplate = new Map();
      if (adminView && data?.length) {
        const { data: metricRows, error: metricError } = await supabase
          .from("template_action_counts")
          .select("template_id, download_count, save_count, share_count")
          .in("template_id", data.map((template) => template.id));
        if (metricError) setMetricsError("Run the template action counts SQL to show download, save, and share totals here.");
        else metricsByTemplate = new Map((metricRows || []).map((row) => [row.template_id, row]));
      }

      setTemplates((data || []).map((template) => ({
        ...template,
        metrics: metricsByTemplate.get(template.id) || { download_count: 0, save_count: 0, share_count: 0 },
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
  }, [sharedTemplateId, styleName]);

  useFocusEffect(useCallback(() => { loadTemplates(); }, [loadTemplates]));

  const downloadDesign = async (images, designTitle, templateId) => {
    if (!images?.length) return;
    try {
      setBusyAction(`download-${designTitle}`);
      const activityRecorded = await downloadTemplateImages(images, designTitle, templateId);
      const { data: { user } } = await supabase.auth.getUser();
      const nextStatuses = await recordLocalTemplateActionStatus(user?.id, templateId, "download");
      setCompletedActions(nextStatuses);
      if (!activityRecorded) Alert.alert("Activity not recorded", "The download completed, but its admin record could not be saved to Supabase. Check that the template activity SQL has been run.");
      if (isAdmin) await loadTemplates(true);
    } catch (downloadError) {
      Alert.alert("Download failed", downloadError?.message || "Unable to download this design.");
    } finally {
      setBusyAction("");
    }
  };

  const saveDesign = async (image, designTitle, templateId, templateImages = [image]) => {
    const imagesToSave = (templateImages || [image]).filter((entry) => entry?.image);
    if (!imagesToSave.length) return;
    try {
      setBusyAction(`save-${image.id}`);
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Please sign in to save this design.");
      const savedAt = new Date().toISOString();
      const localRows = imagesToSave.map((entry) => ({
        id: `local-${entry.id}`, user_id: user.id, template_id: templateId,
        template_image_id: entry.id, title: designTitle, style: styleName,
        design_type: entry.type, image_url: entry.image, created_at: savedAt,
      }));
      for (const row of localRows) await saveTemplateDesignLocally(user.id, row);
      const { error: saveError } = await supabase
        .from("user_saved_template_designs")
        .upsert(imagesToSave.map((entry) => ({ user_id: user.id, template_id: templateId, template_image_id: entry.id })), { onConflict: "user_id,template_image_id" });
      if (saveError && !/user_saved_template_designs|schema cache|does not exist/i.test(saveError.message || "")) throw saveError;
      const nextStatuses = await recordLocalTemplateActionStatus(user.id, templateId, "save");
      setCompletedActions(nextStatuses);
      const activityRecorded = await recordTemplateAction(templateId, "save");
      if (!activityRecorded) Alert.alert("Activity not recorded", "The design was saved, but its admin record could not be saved to Supabase. Check that the template activity SQL has been run.");
      if (isAdmin) await loadTemplates(true);
    } catch (saveError) {
      Alert.alert("Save failed", saveError?.message || "Unable to save this design.");
    } finally {
      setBusyAction("");
    }
  };

  const shareDesignLink = async (templateId, designTitle) => {
    if (!templateId) return;
    try {
      setBusyAction(`share-${templateId}`);
      const activityRecorded = await shareTemplateLink(templateId, designTitle);
      if (!activityRecorded) Alert.alert("Activity not recorded", "The share action completed, but its admin record could not be saved to Supabase. Check that the template activity SQL has been run.");
      if (isAdmin) await loadTemplates(true);
    } catch (shareError) {
      if (shareError?.name !== "AbortError") {
        Alert.alert("Share failed", shareError?.message || "Unable to share this design link.");
      }
    } finally {
      setBusyAction("");
    }
  };

  const renderActions = (image, designTitle, templateId, templateImages = [image]) => (
    <View style={styles.actionRow}>
      <TouchableOpacity style={styles.actionButton} onPress={() => downloadDesign(templateImages, designTitle, templateId)} disabled={!!busyAction} accessibilityRole="button" accessibilityLabel={completedActions[templateId]?.download ? `${designTitle} already downloaded` : `Download all ${templateImages.length} ${designTitle} images`}>
        {busyAction === `download-${designTitle}` ? <ActivityIndicator size="small" color="#704329" /> : <Ionicons name={completedActions[templateId]?.download ? "checkmark-circle" : "download-outline"} size={20} color={completedActions[templateId]?.download ? "#3D8B5A" : "#704329"} />}
      </TouchableOpacity>
      <TouchableOpacity style={styles.actionButton} onPress={() => saveDesign(image, designTitle, templateId, templateImages)} disabled={!!busyAction} accessibilityRole="button" accessibilityLabel={completedActions[templateId]?.save ? `${designTitle} already saved` : `Save ${designTitle}`}>
        {busyAction === `save-${image.id}` ? <ActivityIndicator size="small" color="#704329" /> : <Ionicons name={completedActions[templateId]?.save ? "checkmark-circle" : "bookmark-outline"} size={20} color={completedActions[templateId]?.save ? "#3D8B5A" : "#704329"} />}
      </TouchableOpacity>
      <TouchableOpacity style={styles.actionButton} onPress={() => shareDesignLink(templateId, designTitle)} disabled={!!busyAction} accessibilityRole="button" accessibilityLabel={`Share ${designTitle} template link`}>
        {busyAction === `share-${templateId}` ? <ActivityIndicator size="small" color="#704329" /> : <Ionicons name="share-social-outline" size={20} color="#704329" />}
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

        {isAdmin && <View style={styles.metricsBlock}>
          <Text style={styles.metricsHeading}>Template activity</Text>
          {!!metricsError && <Text style={styles.metricsError}>{metricsError}</Text>}
          <View style={styles.metricsRow}>
            <Text style={styles.metric}>↓ {Number(item.metrics?.download_count || 0)} downloads</Text>
            <Text style={styles.metric}>♡ {Number(item.metrics?.save_count || 0)} saves</Text>
            <Text style={styles.metric}>↗ {Number(item.metrics?.share_count || 0)} shares</Text>
          </View>
        </View>}

        {item.images.length ? (
          <View style={styles.imageRow}>
            {item.images.map((image) => (
              <TouchableOpacity key={image.id} style={styles.imageContainer} onPress={() => setSelectedImage({ ...image, title: item.title, templateId: item.id, templateImages: item.images })} activeOpacity={0.85}>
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
          {renderActions(item.images[0], item.title, item.id, item.images)}
          <TouchableOpacity style={styles.viewButton} onPress={() => setSelectedImage({ ...item.images[0], title: item.title, templateId: item.id, templateImages: item.images })} activeOpacity={0.8}>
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
            <View style={styles.previewActions}>{renderActions(selectedImage, selectedImage.title, selectedImage.templateId, selectedImage.templateImages || [selectedImage])}</View>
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
  metricsBlock: { marginTop: 12, padding: 11, borderRadius: 11, backgroundColor: "#F8F3EC", borderWidth: 1, borderColor: "#E8DDD4" },
  metricsHeading: { color: "#704329", fontSize: 12, fontWeight: "800", marginBottom: 7 },
  metricsError: { color: "#9A5C45", fontSize: 11, lineHeight: 16, marginBottom: 6 },
  metricsRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metric: { color: "#64574E", fontSize: 11, fontWeight: "600" },
  viewButton: { height: 42, borderRadius: 11, backgroundColor: "#704329", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 12 },
  viewButtonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  actionRow: { flexDirection: "row", justifyContent: "flex-start", alignItems: "center", paddingTop: 12, gap: 8 },
  actionButton: { width: 42, height: 40, borderRadius: 9, borderWidth: 1, borderColor: "#E8DDD4", backgroundColor: "#FCFAF8", alignItems: "center", justifyContent: "center" },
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
