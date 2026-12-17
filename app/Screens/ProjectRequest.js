
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Image,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from "./ThemedText";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import { useSelector } from "react-redux";
import { supabase } from "@/Supabase";
import ProjectComplaint from "../components/ProjectComplaint";

const COLORS = {
  brown: "#704329",
  brownDark: "#59331F",
  green: "#198743",
  blue: "#3686D9",
  background: "#FAF7F2",
  text: "#171717",
  gray: "#777777",
  border: "#E8E1D9",
  white: "#FFFFFF",
};

const EMPTY_PROJECT = {};

const normalizeProgressRecord = (record) => {
  if (!record) return null;
  const legacy = record.state && typeof record.state === "object" ? record.state : {};
  const rawProgress = record.progress_percent ?? legacy.progress_percent ?? legacy.progress;
  const savedProgress = Number(rawProgress);
  const value = (column, ...legacyKeys) => {
    const current = record[column];
    if (Array.isArray(current) && current.length === 0) {
      for (const key of legacyKeys) if (Array.isArray(legacy[key]) && legacy[key].length) return legacy[key];
    }
    if (current !== undefined && current !== null && current !== "") return current;
    for (const key of legacyKeys) if (legacy[key] !== undefined && legacy[key] !== null) return legacy[key];
    return current;
  };
  return {
    ...record,
    project_name: value("project_name", "project_name", "projectName"),
    // Treat the database column as the source of truth even when it is 0.
    // Falling back on a stale JSON value here can make the client's graph
    // disagree with the architect's latest saved percentage.
    progress_percent: Number.isFinite(savedProgress) ? savedProgress : 0,
    status: record.status === "completed" || legacy.status === "completed" || legacy.projectDone === true || legacy.projectDone === "true" ? "completed" : record.status,
    started_at: value("started_at", "started_at", "startedAt"),
    last_updated_at: value("last_updated_at", "last_updated_at", "lastUpdated"),
    tasks: value("tasks", "tasks"),
    updates: value("updates", "updates"),
    photos: value("photos", "photos"),
    notes: value("notes", "notes"),
    task_images: value("task_images", "task_images", "taskImages"),
  };
};

const ProjectProgress = ({ navigation, route }) => {
  const clientId = useSelector((state) => state.home?.user?.id);
  const routeProject = route?.params?.project || EMPTY_PROJECT;
  const routeProjectId = route?.params?.projectId || routeProject.id;
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(routeProjectId ? String(routeProjectId) : null);
  const [progressRecord, setProgressRecord] = useState(null);
  const [progressProjectId, setProgressProjectId] = useState(null);
  const [architectProfile, setArchitectProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [progressError, setProgressError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [selectedWorkImage, setSelectedWorkImage] = useState(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [savedReview, setSavedReview] = useState(null);
  const [reviewLoaded, setReviewLoaded] = useState(false);
  const [reviewLoadedProjectId, setReviewLoadedProjectId] = useState(null);
  const promptedReviewProject = useRef(null);

  const fetchProjects = useCallback(async () => {
    if (!clientId) {
      setProjects([]);
      setLoading(false);
      return;
    }

    setLoadError("");
    const { data, error } = await supabase
      .from("project_requests")
      .select("*")
      .eq("client_id", clientId)
      .in("status", ["accepted", "completed"])
      .order("created_at", { ascending: false });

    if (error) {
      setLoadError(error.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const rows = data || [];
    setProjects(rows);
    setSelectedProjectId((current) => {
      if (current && rows.some((item) => String(item.id) === String(current))) return String(current);
      if (routeProjectId && rows.some((item) => String(item.id) === String(routeProjectId))) return String(routeProjectId);
      return rows[0] ? String(rows[0].id) : null;
    });
    setLoading(false);
    setRefreshing(false);
  }, [clientId, routeProjectId]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const project = useMemo(
    () => projects.find((item) => String(item.id) === String(selectedProjectId)) || routeProject,
    [projects, selectedProjectId, routeProject]
  );

  const fetchProgress = useCallback(async (projectId) => {
    if (!projectId) {
      setProgressRecord(null);
      setProgressProjectId(null);
      setArchitectProfile(null);
      setProgressError("");
      return;
    }

    setProgressError("");
    let { data, error } = await supabase
      .from("project_progress")
      .select("*")
      .eq("project_id", projectId)
      .maybeSingle();

    // Purane records ka project_id migration se pehle project_key mein ho sakta hai.
    if (error || !data) {
      const legacyResult = await supabase
        .from("project_progress")
        .select("*")
        .eq("project_key", String(projectId))
        .maybeSingle();
      if (!legacyResult.error && legacyResult.data) {
        data = legacyResult.data;
        error = null;
      } else if (legacyResult.error) {
        error = legacyResult.error;
      }
    }
    if (error) {
      console.warn("Project progress load failed:", error.message);
      setProgressError(error.message);
      return;
    }
    setProgressRecord(normalizeProgressRecord(data));
    setProgressProjectId(String(projectId));

    const architectId = project?.architect_id || data?.architect_id;
    if (!architectId) {
      setArchitectProfile(null);
      return;
    }
    const [publicProfileResult, accountResult, profileResult, architectResult] = await Promise.all([
      supabase.from("public_profile").select("display_name, profile_image_url").eq("id", architectId).maybeSingle(),
      supabase.from("users").select("full_name, surname").eq("id", architectId).maybeSingle(),
      supabase.from("profiles").select("name, avatar_url").eq("id", architectId).maybeSingle(),
      supabase.from("architect_profile").select("profile_image_url, avatar_url").eq("id", architectId).maybeSingle(),
    ]);

    const accountName = [accountResult.data?.full_name, accountResult.data?.surname]
      .filter((part) => typeof part === "string" && part.trim())
      .join(" ")
      .trim();
    const displayName = [
      publicProfileResult.data?.display_name,
      accountName,
      profileResult.data?.name,
    ].find((name) => typeof name === "string" && name.trim() && !/^(architect|unknown)$/i.test(name.trim()));

    setArchitectProfile({
      display_name: displayName || project?.architectName || "Architect",
      profile_image_url:
        publicProfileResult.data?.profile_image_url ||
        architectResult.data?.profile_image_url ||
        architectResult.data?.avatar_url ||
        profileResult.data?.avatar_url ||
        null,
    });
  }, [project]);

  useEffect(() => {
    setProgressRecord(null);
    setProgressProjectId(null);
    setSavedReview(null);
    setReviewLoaded(false);
    setReviewLoadedProjectId(null);
    setReviewRating(0);
    setReviewText("");
    setReviewOpen(false);
    setReviewError("");
    fetchProgress(selectedProjectId);
    if (!selectedProjectId) return undefined;

    const channel = supabase
      .channel(`client-project-progress-${selectedProjectId}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "project_progress",
        filter: `project_id=eq.${selectedProjectId}`,
      }, (payload) => {
        if (payload.eventType === "DELETE") setProgressRecord(null);
        else setProgressRecord(normalizeProgressRecord(payload.new));
        setProgressProjectId(String(selectedProjectId));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [selectedProjectId, fetchProgress]);

  const projectName = progressRecord?.project_name || project.project_type || project.name || "Project";
  const architectName = architectProfile?.display_name || project.architectName || "Architect";
  const architectImage = architectProfile?.profile_image_url || project.architectImage;
  const progress = Number(progressRecord?.progress_percent) || 0;
  const displayedProgress = Math.min(100, Math.max(0, progress));
  const progressRingCircumference = 2 * Math.PI * 34;
  const hasCurrentProjectProgress = progressProjectId === String(selectedProjectId);
  const isCompleted = String(project.status || "").toLowerCase() === "completed" || (
    hasCurrentProjectProgress &&
    progressRecord?.status === "completed" &&
    Number(progressRecord?.progress_percent) >= 100
  );
  useEffect(() => {
    let active = true;
    if (!selectedProjectId || !isCompleted) return () => { active = false; };
    supabase.from("architect_reviews")
      .select("rating, review, completed_at")
      .eq("project_id", selectedProjectId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        const saved = data ? {
          rating: data.rating,
          text: data.review || "",
          submitted_at: data.completed_at,
        } : null;
        if (saved) {
          setSavedReview(saved);
          setReviewRating(Number(saved.rating) || 0);
          setReviewText(saved.text || "");
          setReviewOpen(false);
        } else if (error) {
          console.warn("Could not load saved project review:", error.message);
        }
        setReviewLoaded(true);
        setReviewLoadedProjectId(String(selectedProjectId));
      });
    return () => { active = false; };
  }, [selectedProjectId, isCompleted]);
  useEffect(() => {
    if (
      isCompleted &&
      reviewLoaded &&
      reviewLoadedProjectId === String(selectedProjectId) &&
      !savedReview &&
      promptedReviewProject.current !== String(selectedProjectId)
    ) {
      promptedReviewProject.current = String(selectedProjectId);
      setReviewOpen(true);
    }
  }, [isCompleted, reviewLoaded, reviewLoadedProjectId, savedReview, selectedProjectId]);
  const tasks = Array.isArray(progressRecord?.tasks) ? progressRecord.tasks : [];
  const lastUpdatedAt = progressRecord?.last_updated_at || progressRecord?.updated_at;
  const startedAt = progressRecord?.started_at;
  const updates = Array.isArray(progressRecord?.updates) ? progressRecord.updates : [];
  const projectPhotos = useMemo(() => {
    const collected = [];
    const addPhoto = (value, title, date) => {
      const uri = typeof value === "string" ? value : value?.uri || value?.image || value?.image_url || value?.url;
      if (!uri || typeof uri !== "string") return;
      collected.push({
        uri,
        title: (typeof value === "object" && (value.title || value.name)) || title || "Project work",
        date: (typeof value === "object" && (value.date || value.created_at)) || date || "",
      });
    };

    (Array.isArray(progressRecord?.photos) ? progressRecord.photos : []).forEach((photo) => addPhoto(photo));
    updates.forEach((update) => addPhoto(update.image || update.image_url, update.title, update.created_at || update.date));
    Object.entries(progressRecord?.task_images || {}).forEach(([taskId, image]) => {
      const task = tasks.find((item) => String(item.id) === String(taskId));
      addPhoto(image, task?.title || "Task work image");
    });

    return [...new Map(collected.map((photo) => [photo.uri, photo])).values()];
  }, [progressRecord, tasks, updates]);

  const submitReview = async () => {
    if (!reviewRating) {
      setReviewError("Please select a star rating before submitting.");
      return;
    }
    if (!clientId || !selectedProjectId) return;

    const architectId = project.architect_id || progressRecord?.architect_id;
    if (!architectId) {
      setReviewError("Architect details are missing, so the review could not be linked to the public profile.");
      return;
    }

    setReviewSaving(true);
    setReviewError("");
    const review = {
      rating: reviewRating,
      text: reviewText.trim(),
      architect_name: architectName,
      submitted_at: new Date().toISOString(),
    };

    try {
      let submitResult;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          submitResult = await supabase.rpc("submit_architect_review", {
            p_project_id: selectedProjectId,
            p_rating: reviewRating,
            p_review: review.text,
          });
          break;
        } catch (requestError) {
          const isFetchFailure = requestError?.name === "TypeError" && /fetch/i.test(requestError?.message || "");
          if (!isFetchFailure || attempt === 1) throw requestError;
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }
      if (submitResult?.error) throw submitResult.error;
      setSavedReview(review);
      setReviewOpen(false);
    } catch (error) {
      const isFetchFailure = error?.name === "TypeError" && /fetch/i.test(error?.message || "");
      setReviewError(isFetchFailure
        ? "Could not reach Supabase. Check your internet connection and try again."
        : error?.message || "Review could not be saved. Please try again.");
    } finally {
      setReviewSaving(false);
    }
  };

  const openArchitectChat = () => {
    navigation?.navigate?.("Chat", {
      architectName,
      projectName,
      projectId: selectedProjectId,
      architectId: project.architect_id || progressRecord?.architect_id,
    });
  };

  if (loading) {
    return <View style={styles.loadingState}><ActivityIndicator size="large" color={COLORS.brown} /></View>;
  }

  if (loadError) {
    return (
      <View style={styles.loadingState}>
        <Text style={styles.emptyMessage}>Project records could not be loaded: {loadError}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchProjects}>
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!project?.id) {
    return (
      <View style={styles.loadingState}>
        <Ionicons name="folder-open-outline" size={42} color={COLORS.brown} />
        <Text style={styles.emptyMessage}>Accepted projects will appear here when your architect starts sharing progress.</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.brownDark} />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation?.goBack?.()}
        >
          <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Project Progress</Text>

        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchProjects(); fetchProgress(selectedProjectId); }} />}
      >
        {projects.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.projectPicker}>
            {projects.map((item) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => setSelectedProjectId(String(item.id))}
                style={[styles.projectPickerItem, String(item.id) === String(selectedProjectId) && styles.projectPickerItemSelected]}
              >
                <Text numberOfLines={1} style={[styles.projectPickerText, String(item.id) === String(selectedProjectId) && styles.projectPickerTextSelected]}>
                  {item.project_type || item.title || "Project"}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
        {/* PROJECT CARD */}
        <View style={styles.projectCard}>
          {progressRecord?.photos?.[0]?.uri || updates.find((item) => item.image || item.image_url)?.image || project.image ? (
            <Image
              source={{ uri: progressRecord?.photos?.[0]?.uri || updates.find((item) => item.image || item.image_url)?.image || project.image }}
              style={styles.projectImage}
            />
          ) : (
            <View style={[styles.projectImage, styles.projectImagePlaceholder]}>
              <Ionicons name="business-outline" size={38} color={COLORS.brown} />
            </View>
          )}

          <View style={styles.projectInfo}>
            <Text style={styles.projectName}>{projectName}</Text>

            <View style={styles.architectRow}>
              {architectImage ? (
                <Image source={{ uri: architectImage }} style={styles.architectImage} />
              ) : (
                <View style={[styles.architectImage, styles.architectImagePlaceholder]}>
                  <Ionicons name="person" size={18} color={COLORS.brown} />
                </View>
              )}

              <Text style={styles.architectName}>
                by {architectName}
              </Text>
            </View>

            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{isCompleted ? "Completed" : "In Progress"}</Text>
            </View>
          </View>
        </View>

        <ProjectComplaint
          projectId={selectedProjectId}
          currentUserId={clientId}
          clientId={project.client_id}
          architectId={project.architect_id || progressRecord?.architect_id}
        />

        {/* PROGRESS SUMMARY */}
        <View style={styles.progressSection}>
          <View style={styles.progressCircle}>
            <Svg width={76} height={76} viewBox="0 0 80 80" style={StyleSheet.absoluteFill}>
              <Circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke="#D8CFC6"
                strokeWidth="8"
              />
              <Circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke={COLORS.brown}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={progressRingCircumference}
                strokeDashoffset={progressRingCircumference * (1 - displayedProgress / 100)}
                rotation="-90"
                origin="40, 40"
              />
            </Svg>
            <Text style={styles.progressPercentage}>{displayedProgress}%</Text>
          </View>

          <View style={styles.progressDetails}>
            <Text style={styles.progressHeading}>Project Progress</Text>
            <Text style={styles.progressSubheading}>
              {displayedProgress}% Complete
            </Text>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${displayedProgress}%` },
                ]}
              />
            </View>
          </View>
        </View>

        {(startedAt || lastUpdatedAt || progressError) && (
          <View style={styles.progressMetaCard}>
            {startedAt && (
              <View style={styles.progressMetaRow}>
                <Ionicons name="play-circle-outline" size={16} color={COLORS.brown} />
                <Text style={styles.progressMetaText}>Started {startedAt}</Text>
              </View>
            )}
            {lastUpdatedAt && (
              <View style={styles.progressMetaRow}>
                <Ionicons name="time-outline" size={16} color={COLORS.brown} />
                <Text style={styles.progressMetaText}>Last update {new Date(lastUpdatedAt).toLocaleString("en-PK")}</Text>
              </View>
            )}
            {!!progressError && (
              <Text style={styles.progressErrorText}>Progress could not be loaded: {progressError}</Text>
            )}
          </View>
        )}

        <View style={styles.workPhotosSection}>
          <View style={styles.workPhotosHeader}>
            <Text style={styles.sectionTitle}>Work Photos</Text>
            <Text style={styles.photoCount}>{projectPhotos.length}</Text>
          </View>
          {projectPhotos.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.workPhotosList}>
              {projectPhotos.map((photo) => (
                <TouchableOpacity
                  key={photo.uri}
                  style={styles.workPhotoCard}
                  activeOpacity={0.85}
                  onPress={() => setSelectedWorkImage(photo)}
                >
                  <Image source={{ uri: photo.uri }} style={styles.workPhotoImage} resizeMode="cover" />
                  <Text style={styles.workPhotoTitle} numberOfLines={1}>{photo.title}</Text>
                  {!!photo.date && <Text style={styles.workPhotoDate} numberOfLines={1}>{photo.date}</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.workPhotosEmpty}>
              <Ionicons name="images-outline" size={20} color={COLORS.gray} />
              <Text style={styles.emptySectionText}>Architect-uploaded work photos will appear here.</Text>
            </View>
          )}
        </View>

      </ScrollView>

      <Modal
        visible={reviewOpen && isCompleted && !savedReview}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewOpen(false)}
      >
        <View style={styles.reviewModalBackdrop}>
          <View style={styles.reviewModalCard}>
            <View style={styles.reviewHeadingRow}>
              <View style={styles.reviewIcon}><Ionicons name="star" size={20} color="#D99B26" /></View>
              <View style={styles.reviewHeadingCopy}>
                <Text style={styles.reviewTitle}>How was your experience with {architectName}?</Text>
                <Text style={styles.reviewSubtitle}>Your feedback helps other clients choose.</Text>
              </View>
            </View>
            <View style={styles.reviewForm}>
              <View style={styles.reviewStars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity key={star} onPress={() => setReviewRating(star)} accessibilityRole="button" accessibilityLabel={`${star} star${star === 1 ? "" : "s"}`}>
                    <Ionicons name={star <= reviewRating ? "star" : "star-outline"} size={30} color="#D99B26" />
                  </TouchableOpacity>
                ))}
              </View>
              <LocalizedTextInput style={styles.reviewInput} value={reviewText} onChangeText={setReviewText} placeholder="Write a review (optional)" placeholderTextColor="#99918A" multiline maxLength={1000} textAlignVertical="top" />
              {!!reviewError && <Text style={styles.progressErrorText}>{reviewError}</Text>}
              <View style={styles.reviewActions}>
                <TouchableOpacity onPress={() => setReviewOpen(false)} style={styles.cancelReviewButton}><Text style={styles.cancelReviewText}>Later</Text></TouchableOpacity>
                <TouchableOpacity onPress={submitReview} disabled={reviewSaving} style={[styles.submitReviewButton, reviewSaving && styles.submitReviewDisabled]}>
                  {reviewSaving ? <ActivityIndicator size="small" color={COLORS.white} /> : <Text style={styles.submitReviewText}>Submit review</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!selectedWorkImage}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedWorkImage(null)}
      >
        <View style={styles.workImageViewer}>
          <TouchableOpacity style={styles.closeWorkImageButton} onPress={() => setSelectedWorkImage(null)} accessibilityLabel="Close work photo">
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          {selectedWorkImage && <>
            <Image source={{ uri: selectedWorkImage.uri }} style={styles.workImageFull} resizeMode="contain" />
            <Text style={styles.workImageCaption}>{selectedWorkImage.title}</Text>
          </>}
        </View>
      </Modal>

      <TouchableOpacity
        style={styles.chatFab}
        onPress={openArchitectChat}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Chat with architect"
      >
        <Ionicons name="chatbubble-ellipses" size={23} color="#FFFFFF" />
      </TouchableOpacity>

    </View>
  );
};

export default ProjectProgress;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  loadingState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: COLORS.background,
  },

  emptyMessage: {
    color: COLORS.gray,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 14,
  },

  retryButton: {
    backgroundColor: COLORS.brown,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9,
    marginTop: 14,
  },

  retryText: {
    color: COLORS.white,
    fontWeight: "700",
  },

  header: {
    height: 64,
    backgroundColor: COLORS.brownDark,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
  },

  backButton: {
    width: 45,
    height: 45,
    justifyContent: "center",
    alignItems: "flex-start",
  },

  headerTitle: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
    marginLeft: 8,
  },

  headerSpacer: {
    width: 25,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 86,
  },

  chatFab: {
    position: "absolute",
    right: 18,
    bottom: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.brown,
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.24,
    shadowRadius: 5,
    zIndex: 10,
  },

  projectPicker: {
    marginTop: 14,
    marginBottom: 4,
  },

  projectPickerItem: {
    maxWidth: 190,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    marginRight: 8,
  },

  projectPickerItemSelected: {
    backgroundColor: COLORS.brown,
    borderColor: COLORS.brown,
  },

  projectPickerText: {
    color: COLORS.gray,
    fontSize: 11,
    fontWeight: "600",
  },

  projectPickerTextSelected: {
    color: COLORS.white,
  },

  projectImagePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
  },

  architectImagePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#E6DED5",
  },

  emptySectionText: {
    color: COLORS.gray,
    fontSize: 12,
    lineHeight: 18,
    padding: 14,
  },

  projectCard: {
    flexDirection: "row",
    padding: 14,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.background,
  },

  projectImage: {
    width: 82,
    height: 75,
    borderRadius: 12,
    backgroundColor: "#E6DED5",
  },

  projectInfo: {
    flex: 1,
    marginLeft: 14,
  },

  projectName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 7,
  },

  architectRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 7,
  },

  architectImage: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: 8,
  },

  architectName: {
    fontSize: 10,
    color: "#555555",
  },

  statusBadge: {
    backgroundColor: COLORS.green,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
    alignSelf: "flex-start",
  },

  statusText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },

  progressSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  progressMetaCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginHorizontal: 14,
    marginTop: 10,
    gap: 6,
  },

  progressMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  progressMetaText: {
    flex: 1,
    color: COLORS.gray,
    fontSize: 11,
  },

  progressErrorText: {
    color: "#B42318",
    fontSize: 11,
    lineHeight: 16,
  },

  reviewCard: {
    marginHorizontal: 14,
    marginTop: 14,
    padding: 15,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  reviewModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(20,14,10,0.58)",
    justifyContent: "center",
    padding: 20,
  },

  reviewModalCard: {
    padding: 18,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 8,
  },

  reviewHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 13,
  },

  reviewIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFF5DF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  reviewHeadingCopy: {
    flex: 1,
  },

  reviewTitle: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "800",
  },

  reviewSubtitle: {
    color: COLORS.gray,
    fontSize: 11,
    marginTop: 3,
  },

  writeReviewButton: {
    minHeight: 43,
    borderRadius: 9,
    backgroundColor: COLORS.brown,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  writeReviewText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "700",
  },

  reviewForm: {
    gap: 12,
  },

  reviewStars: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  reviewInput: {
    minHeight: 92,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 13,
    backgroundColor: "#FFFEFC",
  },

  reviewActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 10,
  },

  cancelReviewButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  cancelReviewText: {
    color: COLORS.gray,
    fontSize: 12,
    fontWeight: "700",
  },

  submitReviewButton: {
    minWidth: 124,
    minHeight: 40,
    borderRadius: 9,
    backgroundColor: COLORS.green,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },

  submitReviewDisabled: {
    opacity: 0.65,
  },

  submitReviewText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
  },

  savedReview: {
    gap: 9,
  },

  savedReviewLabel: {
    color: COLORS.gray,
    fontSize: 11,
    marginLeft: 4,
  },

  savedReviewText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 19,
  },

  editReviewButton: {
    alignSelf: "flex-start",
    paddingTop: 2,
  },

  editReviewText: {
    color: COLORS.brown,
    fontSize: 12,
    fontWeight: "700",
  },

  progressCircle: {
    width: 76,
    height: 76,
    justifyContent: "center",
    alignItems: "center",
  },

  progressPercentage: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.text,
  },

  progressDetails: {
    flex: 1,
    marginLeft: 14,
  },

  progressHeading: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.text,
  },

  progressSubheading: {
    fontSize: 12,
    color: COLORS.text,
    marginTop: 4,
  },

  progressTrack: {
    height: 12,
    backgroundColor: "#E6E2DE",
    borderRadius: 10,
    marginTop: 10,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: COLORS.brown,
    borderRadius: 10,
  },

  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.text,
    marginBottom: 8,
  },

  workPhotosSection: {
    paddingHorizontal: 14,
    paddingTop: 14,
  },

  workPhotosHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  photoCount: {
    color: COLORS.gray,
    fontSize: 11,
    fontWeight: "700",
  },

  workPhotosList: {
    gap: 10,
    paddingBottom: 3,
  },

  workPhotoCard: {
    width: 150,
    padding: 7,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  workPhotoImage: {
    width: "100%",
    height: 100,
    borderRadius: 8,
    backgroundColor: "#E6DED5",
  },

  workPhotoTitle: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 6,
  },

  workPhotoDate: {
    color: COLORS.gray,
    fontSize: 9,
    marginTop: 3,
  },

  workPhotosEmpty: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 11,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },

  workImageViewer: {
    flex: 1,
    backgroundColor: "rgba(20,14,10,0.96)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },

  closeWorkImageButton: {
    position: "absolute",
    top: 45,
    right: 18,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },

  workImageFull: {
    width: "100%",
    height: "75%",
  },

  workImageCaption: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 12,
  },

});
