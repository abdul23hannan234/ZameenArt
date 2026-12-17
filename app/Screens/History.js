import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, Modal, RefreshControl, SafeAreaView, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View } from "react-native";
import Alert from "../utils/LocalizedAlert";
import { Ionicons } from "@expo/vector-icons";
import Text from "./ThemedText";
import { useTheme } from "../Theme/ThemeProvider";
import { supabase } from "@/Supabase";
import { getLocalSavedTemplateDesigns, removeLocalSavedTemplateDesigns } from "../utils/savedTemplateDesigns";

const formatDate = (value) => value ? new Date(value).toLocaleDateString() : "";
const groupSavedRows = (rows) => {
  const groups = new Map();
  rows.forEach((row) => {
    const templateId = row.template_id || row.templates?.id || row.template_image_id;
    if (!groups.has(templateId)) groups.set(templateId, {
      id: templateId,
      title: row.title || row.templates?.title || "Saved Template",
      style: row.style || row.templates?.style || "Template design",
      created_at: row.created_at,
      images: [],
    });
    const group = groups.get(templateId);
    const image = row.image_url || row.template_images?.image_url;
    if (image && !group.images.some((entry) => entry.id === row.template_image_id)) {
      group.images.push({ id: row.template_image_id, image, type: row.design_type || row.template_images?.design_type || "Design" });
    }
  });
  return Array.from(groups.values());
};

export default function History({ navigation }) {
  const { theme, darkMode } = useTheme();
  const [tab, setTab] = useState("generated");
  const [generated, setGenerated] = useState([]);
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedSaved, setSelectedSaved] = useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [unsavingId, setUnsavingId] = useState("");

  const loadDesigns = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Please sign in to view your designs.");
      const adminView = user.app_metadata?.role === "admin";
      setIsAdmin(adminView);
      let designQuery = supabase.from("ai_generated_designs")
        .select("id, user_id, description, area_size, area_sq, area_ft, bedroom, washroom, estimated_budget, generated_design_url, generated_design_urls, status, created_at")
        .order("created_at", { ascending: false });
      if (!adminView) designQuery = designQuery.eq("user_id", user.id);
      const [{ data: rows, error: rowsError }, savedResult] = await Promise.all([
        designQuery,
        supabase.from("user_saved_template_designs").select("id, created_at, template_image_id, templates(id, title, style), template_images(id, design_type, image_url)").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      if (rowsError) throw rowsError;
      const localSaved = await getLocalSavedTemplateDesigns(user.id);
      const cloudSaved = savedResult.error ? [] : (savedResult.data || []);
      const cloudIds = new Set(cloudSaved.map((item) => item.template_image_id));
      const localOnly = localSaved.filter((item) => !cloudIds.has(item.template_image_id));
      const completed = await Promise.all((rows || []).filter((item) => item.generated_design_url || item.generated_design_urls?.length).map(async (item) => {
        const paths = item.generated_design_urls?.length ? item.generated_design_urls : [{ type: "floor_plan", path: item.generated_design_url }];
        const images = await Promise.all(paths.map(async (entry) => {
          const { data } = await supabase.storage.from("ai-designs").createSignedUrl(entry.path, 3600);
          return { type: entry.type, uri: data?.signedUrl || "" };
        }));
        return { ...item, images, image: images[0]?.uri || "" };
      }));
      setGenerated(completed);
      setSaved(groupSavedRows([...cloudSaved, ...localOnly]));
    } catch (loadError) {
      setError(loadError.message || "Designs could not be loaded.");
      setGenerated([]);
      setSaved([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDesigns();
    const unsubscribe = navigation.addListener("focus", () => loadDesigns(true));
    return unsubscribe;
  }, [loadDesigns, navigation]);

  const items = tab === "generated" ? generated : saved;
  const cardStyle = [styles.card, darkMode && { backgroundColor: theme.card, borderColor: theme.border }];
  const muted = darkMode ? theme.subText : "#77716D";

  const unsaveTemplate = async (item) => {
    try {
      setUnsavingId(item.id);
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Please sign in again.");
      await removeLocalSavedTemplateDesigns(user.id, item.id);
      const { error: deleteError } = await supabase.from("user_saved_template_designs").delete().eq("user_id", user.id).eq("template_id", item.id);
      if (deleteError && !/user_saved_template_designs|schema cache|does not exist/i.test(deleteError.message || "")) throw deleteError;
      setSaved((current) => current.filter((savedItem) => savedItem.id !== item.id));
      if (selectedSaved?.id === item.id) setSelectedSaved(null);
    } catch (unsaveError) {
      Alert.alert("Could not unsave design", unsaveError?.message || "Please try again.");
    } finally {
      setUnsavingId("");
    }
  };

  return (
    <SafeAreaView style={[styles.safe, darkMode && { backgroundColor: theme.background }]}>
      <StatusBar barStyle={darkMode ? "light-content" : "dark-content"} backgroundColor={darkMode ? theme.background : "#FFFCFA"} />
      <ScrollView contentContainerStyle={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadDesigns(true)} />}>
        <Text style={[styles.title, darkMode && { color: theme.text }]}>AI Generated Designs</Text>
        <Text style={[styles.subtitle, { color: muted }]}>{isAdmin ? "Admin view: AI designs from all users." : "View your AI generated designs and saved templates."}</Text>

        <View style={styles.totalCard}>
          <View style={styles.totalIcon}><Ionicons name="sparkles-outline" size={28} color="#FFF" /></View>
          <View style={{ flex: 1 }}><Text style={styles.totalLabel}>{isAdmin ? "All AI Designs" : "Total AI Designs"}</Text><Text style={styles.totalCount}>{generated.length}</Text></View>
          <Text style={styles.totalCaption}>{isAdmin ? "Across all users" : `${generated.length} generated · ${saved.length} saved`}</Text>
        </View>

        <Text style={[styles.sectionTitle, darkMode && { color: theme.text }]}>Your Design Library</Text>
        <View style={[styles.tabs, darkMode && { backgroundColor: theme.card }]}>
          {[{ id: "generated", label: "Generated Designs", icon: "sparkles-outline" }, { id: "saved", label: "Saved Designs", icon: "bookmark-outline" }].map((item) => (
            <TouchableOpacity key={item.id} onPress={() => setTab(item.id)} style={[styles.tab, tab === item.id && styles.activeTab]} accessibilityRole="tab" accessibilityState={{ selected: tab === item.id }}>
              <Ionicons name={item.icon} size={17} color={tab === item.id ? "#FFF" : "#6D4D35"} />
              <Text style={[styles.tabText, tab === item.id && { color: "#FFF" }]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? <ActivityIndicator size="large" color="#795548" style={{ marginTop: 36 }} /> : error ? (
          <View style={cardStyle}><Text style={[styles.emptyTitle, darkMode && { color: theme.text }]}>Unable to load designs</Text><Text style={{ color: muted, textAlign: "center" }}>{error}</Text><TouchableOpacity onPress={() => loadDesigns()} style={styles.retry}><Text style={styles.retryText}>Try again</Text></TouchableOpacity></View>
        ) : items.length === 0 ? (
          <View style={cardStyle}><Ionicons name={tab === "generated" ? "images-outline" : "bookmark-outline"} size={42} color="#A26E4F" /><Text style={[styles.emptyTitle, darkMode && { color: theme.text }]}>{tab === "generated" ? "No generated designs yet" : "No saved designs yet"}</Text><Text style={{ color: muted, textAlign: "center" }}>{tab === "generated" ? "Designs you generate with AI will appear here." : "Save a design template to find it here later."}</Text></View>
        ) : items.map((item) => {
          const image = tab === "generated" ? item.image : item.images?.[0]?.image;
          const title = tab === "generated" ? "AI Design" : item.title;
          const detail = tab === "generated" ? (item.description || "AI generated design") : item.style;
          return <View key={item.id} style={cardStyle}>
            {tab === "saved" ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.savedImageRow}>{item.images.map((entry) => <Image key={entry.id} source={{ uri: entry.image }} style={styles.savedImage} resizeMode="cover" />)}</ScrollView> : image ? <Image source={{ uri: image }} style={styles.image} resizeMode="cover" /> : <View style={[styles.image, styles.noImage]}><Ionicons name="image-outline" size={36} color="#98745F" /></View>}
            <Text style={[styles.cardTitle, darkMode && { color: theme.text }]}>{title}</Text>
            <Text numberOfLines={2} style={[styles.cardDescription, { color: muted }]}>{detail}</Text>
            {isAdmin && tab === "generated" ? <Text style={[styles.date, { color: muted }]}>User ID: {item.user_id}</Text> : null}
            <Text style={[styles.date, { color: muted }]}>{formatDate(item.created_at)}</Text>
            {tab === "saved" && <View style={styles.savedActions}>
              <TouchableOpacity style={[styles.viewButton, { flex: 1 }]} onPress={() => { setSelectedSaved(item); setSelectedImageIndex(0); }}>
                <Ionicons name="images-outline" size={18} color="#FFF" /><Text style={styles.viewButtonText}>View Design</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.unsaveButton} onPress={() => unsaveTemplate(item)} disabled={unsavingId === item.id} accessibilityRole="button" accessibilityLabel={`Unsave ${item.title}`}>
                {unsavingId === item.id ? <ActivityIndicator size="small" color="#704329" /> : <><Ionicons name="bookmark" size={17} color="#704329" /><Text style={styles.unsaveText}>Unsave</Text></>}
              </TouchableOpacity>
            </View>}
            {tab === "generated" && <TouchableOpacity style={styles.viewButton} onPress={() => navigation.navigate("GeneratedDesign", { designId: item.id })}>
              <Ionicons name="images-outline" size={18} color="#FFF" /><Text style={styles.viewButtonText}>View All Designs</Text>
            </TouchableOpacity>}
          </View>;
        })}
      </ScrollView>
      <Modal visible={!!selectedSaved} transparent animationType="slide" onRequestClose={() => setSelectedSaved(null)}>
        <View style={styles.overlay}>
          <View style={[styles.preview, darkMode && { backgroundColor: theme.background }]}>
            <View style={styles.previewHeader}><Text style={[styles.previewTitle, darkMode && { color: theme.text }]}>{selectedSaved?.title}</Text><TouchableOpacity onPress={() => setSelectedSaved(null)}><Ionicons name="close-circle" size={30} color="#6D4D35" /></TouchableOpacity></View>
            {!!selectedSaved?.images?.length && <>
              <Image source={{ uri: selectedSaved.images[selectedImageIndex]?.image }} style={styles.previewImage} resizeMode="contain" />
              <View style={styles.previewControls}>
                <TouchableOpacity onPress={() => setSelectedImageIndex((selectedImageIndex + selectedSaved.images.length - 1) % selectedSaved.images.length)} style={styles.arrow}><Ionicons name="chevron-back" size={22} color="#FFF" /></TouchableOpacity>
                <Text style={[styles.previewCount, darkMode && { color: theme.text }]}>{selectedSaved.images[selectedImageIndex]?.type}  ·  {selectedImageIndex + 1}/{selectedSaved.images.length}</Text>
                <TouchableOpacity onPress={() => setSelectedImageIndex((selectedImageIndex + 1) % selectedSaved.images.length)} style={styles.arrow}><Ionicons name="chevron-forward" size={22} color="#FFF" /></TouchableOpacity>
              </View>
            </>}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFCFA" }, container: { padding: 20, paddingBottom: 36 },
  title: { color: "#3E3029", fontSize: 28, fontWeight: "800", marginTop: 8 }, subtitle: { fontSize: 16, lineHeight: 23, marginTop: 8, marginBottom: 24 },
  totalCard: { minHeight: 130, backgroundColor: "#6D4D35", borderRadius: 24, padding: 22, flexDirection: "row", alignItems: "center", gap: 16 }, totalIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: "#A26E4F", alignItems: "center", justifyContent: "center" }, totalLabel: { color: "#F4E8DE", fontSize: 16 }, totalCount: { color: "#FFF", fontSize: 34, fontWeight: "800" }, totalCaption: { color: "#F4E8DE", fontSize: 12, maxWidth: 96, textAlign: "right" },
  sectionTitle: { marginTop: 30, marginBottom: 14, color: "#3E3029", fontSize: 21, fontWeight: "700" }, tabs: { backgroundColor: "#F1EBE6", borderRadius: 15, padding: 5, flexDirection: "row", gap: 6, marginBottom: 16 }, tab: { flex: 1, minHeight: 46, borderRadius: 11, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6, paddingHorizontal: 5 }, activeTab: { backgroundColor: "#6D4D35" }, tabText: { color: "#6D4D35", fontSize: 13, fontWeight: "700" },
  card: { backgroundColor: "#FFF", borderWidth: 1, borderColor: "#E9E1DB", borderRadius: 16, padding: 14, marginBottom: 14, overflow: "hidden" }, image: { width: "100%", aspectRatio: 1.25, borderRadius: 12, backgroundColor: "#F2ECE7", marginBottom: 12 }, savedImageRow: { gap: 8, marginBottom: 12 }, savedImage: { width: 150, height: 150, borderRadius: 12, backgroundColor: "#F2ECE7" }, noImage: { alignItems: "center", justifyContent: "center" }, cardTitle: { color: "#3E3029", fontSize: 17, fontWeight: "700" }, cardDescription: { fontSize: 14, lineHeight: 20, marginTop: 5 }, date: { fontSize: 12, marginTop: 10 }, emptyTitle: { color: "#3E3029", fontSize: 17, fontWeight: "700", marginVertical: 10 }, retry: { marginTop: 12, backgroundColor: "#6D4D35", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 }, retryText: { color: "#FFF", fontWeight: "700" }, savedActions: { flexDirection: "row", gap: 8, alignItems: "center" }, viewButton: { height: 44, borderRadius: 11, backgroundColor: "#704329", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, marginTop: 14 }, viewButtonText: { color: "#FFF", fontSize: 14, fontWeight: "700" }, unsaveButton: { minWidth: 94, height: 44, borderRadius: 11, borderWidth: 1, borderColor: "#D9C8BA", backgroundColor: "#FCFAF8", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6, marginTop: 14, paddingHorizontal: 12 }, unsaveText: { color: "#704329", fontSize: 13, fontWeight: "700" }, overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 18 }, preview: { backgroundColor: "#FFF", borderRadius: 18, padding: 16 }, previewHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }, previewTitle: { color: "#3E3029", fontSize: 19, fontWeight: "700", flex: 1 }, previewImage: { width: "100%", height: 360, backgroundColor: "#F2ECE7", borderRadius: 12 }, previewControls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 }, previewCount: { color: "#3E3029", fontSize: 14, fontWeight: "600" }, arrow: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#704329", alignItems: "center", justifyContent: "center" },
});
