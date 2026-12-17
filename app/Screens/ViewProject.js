import React, { useState, useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  Platform,
  ActivityIndicator,
} from "react-native";
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from "./ThemedText";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useSelector } from "react-redux";
import { supabase } from "@/Supabase";
import { readPickedImageBytes } from '../utils/readLocalFileBytes';
import ProjectComplaint from "../components/ProjectComplaint";

const COLORS = {
  primary: "#6D4D35",
  secondary: "#A26E4F",
  background: "#F1F4F7",
  card: "#FFFFFF",
  text: "#292521",
  muted: "#858585",
  border: "#E7E2DE",
  lightBrown: "#F5EEE8",
  green: "#27845B",
  lightGreen: "#E7F5ED",
};

const EMPTY_PROJECT = {};

const SAMPLE_TASK_TITLES = [
  "2D Architectural Plan",
  "3D Exterior Design",
  "3D Interior Design",
];

const normalizeProjectTasks = (incomingTasks) => {
  if (!Array.isArray(incomingTasks) || incomingTasks.length === 0) return [];

  // Remove the old shared demo tasks saved by earlier versions of this screen.
  const isOldSampleTasks = incomingTasks.length === SAMPLE_TASK_TITLES.length &&
    incomingTasks.every((task, index) => task.title === SAMPLE_TASK_TITLES[index]);
  if (isOldSampleTasks) return [];

  return incomingTasks.map((task, index) => {
    const progress = Math.min(100, Math.max(0, Number(task.progress) || 0));
    return {
      id: String(task.id ?? index + 1),
      title: task.title || task.name || `Task ${index + 1}`,
      description: task.description || "Complete the assigned task.",
      dueDate: task.dueDate || task.deadline || "Not set",
      dueTime: task.dueTime || "Not set",
      progress,
      done: Boolean(task.done) || progress >= 100,
    };
  });
};

const getCurrentDateTime = () => {
  return new Date().toLocaleString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const persistProjectProgress = async (snapshot) => {
  if (!snapshot || snapshot.loadedProjectKey !== snapshot.projectKey || !snapshot.architectId || !snapshot.project?.clientId) return;

  const taskProgress = snapshot.tasks.length
    ? Math.round(snapshot.tasks.reduce((sum, task) => sum + (task.done ? 100 : task.progress), 0) / snapshot.tasks.length)
    : 0;
  const progressPercent = Math.min(100, Math.max(0, Number(snapshot.progressPercent ?? taskProgress) || 0));

  try {
    const { data: existingProgress } = await supabase
      .from("project_progress")
      .select("state")
      .eq("project_id", snapshot.projectKey)
      .maybeSingle();
    const existingState = existingProgress?.state && typeof existingProgress.state === "object"
      ? existingProgress.state
      : {};

    const { error } = await supabase.from("project_progress").upsert({
      project_key: snapshot.projectKey,
      state: {
        project_name: snapshot.projectName,
        progress_percent: progressPercent,
        status: snapshot.projectDone ? "completed" : "in_progress",
        started_at: snapshot.startedAt,
        last_updated_at: snapshot.lastUpdated,
        tasks: snapshot.tasks,
        updates: snapshot.updates,
        photos: snapshot.photos,
        notes: snapshot.notes,
        task_images: snapshot.taskImages,
        ...(existingState.client_review ? { client_review: existingState.client_review } : {}),
      },
      project_id: snapshot.projectKey,
      client_id: snapshot.project.clientId,
      architect_id: snapshot.architectId,
      project_name: snapshot.projectName,
      progress_percent: progressPercent,
      status: snapshot.projectDone ? "completed" : "in_progress",
      started_at: snapshot.startedAt,
      last_updated_at: snapshot.lastUpdated,
      tasks: snapshot.tasks,
      updates: snapshot.updates,
      photos: snapshot.photos,
      notes: snapshot.notes,
      task_images: snapshot.taskImages,
    }, { onConflict: "project_id" });

    if (error) {
      console.warn("Could not save project progress:", error.message);
      return { error };
    }
    if (snapshot.projectDone) {
      const { error: completionError } = await supabase.rpc("complete_architect_project", {
        p_project_id: snapshot.projectKey,
      });
      if (completionError) {
        console.warn("Could not save completed project status:", completionError.message);
        return { error: completionError };
      }
    }
    return { error: null };
  } catch (error) {
    console.warn("Could not save project progress:", error.message);
    return { error };
  }
};

const readProgressValue = (saved, column, ...legacyKeys) => {
  const state = saved?.state && typeof saved.state === "object" ? saved.state : {};
  const current = saved?.[column];
  if (Array.isArray(current) && current.length === 0) {
    for (const key of legacyKeys) {
      if (Array.isArray(state[key]) && state[key].length > 0) return state[key];
    }
  }
  if (current !== undefined && current !== null) return current;
  for (const key of legacyKeys) {
    if (state[key] !== undefined && state[key] !== null) return state[key];
  }
  return undefined;
};

const getProgressImageUri = (value) => {
  if (typeof value === 'string') return value;
  return value?.uri || value?.image || value?.image_url || value?.url || null;
};

const normalizeProgressPhotos = (value) => (Array.isArray(value) ? value : [])
  .map((photo, index) => {
    const uri = getProgressImageUri(photo);
    if (!uri) return null;
    return {
      ...(typeof photo === 'object' && photo ? photo : {}),
      id: photo?.id ?? `saved-photo-${index}-${uri}`,
      uri,
      date: photo?.date || photo?.created_at || '',
    };
  })
  .filter(Boolean);

const normalizeTaskImageMap = (value) => Object.fromEntries(
  Object.entries(value && typeof value === 'object' ? value : {})
    .map(([taskId, image]) => [taskId, getProgressImageUri(image)])
    .filter(([, uri]) => Boolean(uri))
);

export default function ViewProject({ navigation, route }) {
  const project = route?.params?.project || EMPTY_PROJECT;
  const architectId = useSelector((state) => state.home?.user?.id);
  const projectKey = String(
    route?.params?.projectId || project.id || project.name || "default-project"
  );

  const [projectName, setProjectName] = useState(
    project.projectName || project.name || "House Design Project"
  );

  const [clientName] = useState(
    project.clientName || project.client || "Client"
  );

  const [tasks, setTasks] = useState(() =>
    normalizeProjectTasks(route?.params?.tasks || project.tasks)
  );
  const [progressPercent, setProgressPercent] = useState(() => Math.min(100, Math.max(0, Number(project.progress) || 0)));
  const [progressDraft, setProgressDraft] = useState(() => String(Math.min(100, Math.max(0, Number(project.progress) || 0))));
  const [draftTaskProgress, setDraftTaskProgress] = useState({});
  const [updates, setUpdates] = useState([]);

  const [photos, setPhotos] = useState([]);
  const [deletingPhotoId, setDeletingPhotoId] = useState(null);
  const [startedAt, setStartedAt] = useState(
    project.startedAt || null
  );
  const [lastUpdated, setLastUpdated] = useState(null);
  const [projectDone, setProjectDone] = useState(false);
  const [expandedTask, setExpandedTask] = useState(null);
  const [notes, setNotes] = useState({});
  const [taskImages, setTaskImages] = useState({});
  const [editingProjectName, setEditingProjectName] = useState(false);
  const [loadedProjectKey, setLoadedProjectKey] = useState(null);
  const saveTimerRef = useRef(null);
  const latestProgressRef = useRef(null);
  latestProgressRef.current = {
    projectKey,
    loadedProjectKey,
    architectId,
    project,
    projectName,
    projectDone,
    progressPercent,
    startedAt,
    lastUpdated,
    tasks,
    updates,
    photos,
    notes,
    taskImages,
  };

  useEffect(() => {
    let isActive = true;
    setLoadedProjectKey(null);
    if (!architectId || !project.clientId) {
      setLoadedProjectKey(projectKey);
      return () => { isActive = false; };
    }

    const loadProjectProgress = async () => {
      const { data, error } = await supabase
        .from("project_progress")
        .select("*")
        .eq("project_id", projectKey)
        .maybeSingle();

      if (!isActive) return;
      if (error) {
        console.warn("Could not load project progress from Supabase:", error.message);
      }

      const saved = data || {};
      setProjectName(readProgressValue(saved, "project_name", "project_name", "projectName") || project.projectName || project.name || "Project");
      const loadedTasks = normalizeProjectTasks(readProgressValue(saved, "tasks", "tasks") ?? route?.params?.tasks ?? project.tasks);
      const allTasksDone = loadedTasks.length > 0 && loadedTasks.every((task) => task.done);
      const taskProgress = loadedTasks.length
        ? Math.round(loadedTasks.reduce((sum, task) => sum + (task.done ? 100 : task.progress), 0) / loadedTasks.length)
        : 0;
      const loadedProgress = readProgressValue(saved, "progress_percent", "progress_percent", "progress");
      const resolvedProgress = Math.min(100, Math.max(0, Number(loadedProgress ?? project.progress ?? taskProgress) || 0));
      setTasks(loadedTasks);
      setProgressPercent(resolvedProgress);
      setProgressDraft(String(resolvedProgress));
      setDraftTaskProgress({});
      const savedPhotos = readProgressValue(saved, "photos", "photos");
      setPhotos(normalizeProgressPhotos(savedPhotos));
      setStartedAt(readProgressValue(saved, "started_at", "started_at", "startedAt") || null);
      setLastUpdated(readProgressValue(saved, "last_updated_at", "last_updated_at", "lastUpdated") || null);
      setProjectDone(readProgressValue(saved, "status", "status") === "completed" || saved.state?.projectDone === true || saved.state?.projectDone === "true" || project.status === "Completed" || allTasksDone);
      setNotes(readProgressValue(saved, "notes", "notes") || {});
      setTaskImages(normalizeTaskImageMap(readProgressValue(saved, "task_images", "task_images", "taskImages")));
      const savedUpdates = readProgressValue(saved, "updates", "updates");
      setUpdates(Array.isArray(savedUpdates) ? savedUpdates : []);
      setLoadedProjectKey(projectKey);
    };

    loadProjectProgress().catch((error) => {
      console.warn("Could not load project progress:", error.message);
      if (isActive) setLoadedProjectKey(projectKey);
    });

    return () => {
      isActive = false;
    };
  }, [projectKey, architectId]);

  useEffect(() => {
    if (loadedProjectKey !== projectKey || !architectId || !project.clientId) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      persistProjectProgress(latestProgressRef.current);
    }, 350);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [projectKey, loadedProjectKey, architectId, project, projectName, tasks, progressPercent, updates, photos, startedAt, lastUpdated, projectDone, notes, taskImages]);

  useEffect(() => {
    const subscription = navigation?.addListener?.("blur", () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      persistProjectProgress(latestProgressRef.current);
    });
    return subscription;
  }, [navigation]);

  const overallProgress = progressPercent;

  const showMessage = (title, message) => {
    Alert.alert(title, message);
  };

  const saveOverallProgress = () => {
    if (!progressDraft.trim()) {
      showMessage("Invalid progress", "Enter a whole number from 0 to 100.");
      return;
    }
    const value = Number(progressDraft.trim());
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      showMessage("Invalid progress", "Enter a whole number from 0 to 100.");
      return;
    }
    setProgressPercent(value);
    setProgressDraft(String(value));
    addProjectUpdate("Overall progress updated", `${value}% complete`);
    updateLastModified();
  };

  const updateLastModified = () => {
    setLastUpdated(getCurrentDateTime());
  };

  const addProjectUpdate = (title, description, image = null) => {
    const createdAt = new Date().toISOString();
    setUpdates((current) => [{
      id: `${Date.now()}-${Math.random()}`,
      title,
      description,
      image,
      created_at: createdAt,
    }, ...current]);
    updateLastModified();
  };

  const uploadProgressImage = async (asset) => {
    const { fileName, mimeType } = asset;
    const data = await readPickedImageBytes(asset);
    const sourceType = (mimeType || '').toLowerCase();
    const name = (fileName || '').toLowerCase();
    const extension = sourceType.includes('png') || name.endsWith('.png')
      ? 'png'
      : sourceType.includes('webp') || name.endsWith('.webp')
        ? 'webp'
        : sourceType.includes('heic') || sourceType.includes('heif') || name.endsWith('.heic') || name.endsWith('.heif')
          ? (sourceType.includes('heif') || name.endsWith('.heif') ? 'heif' : 'heic')
          : 'jpg';
    const contentType = extension === 'png' ? 'image/png'
      : extension === 'webp' ? 'image/webp'
        : extension === 'heif' ? 'image/heif'
          : extension === 'heic' ? 'image/heic' : 'image/jpeg';
    const path = `${projectKey}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
    const { error } = await supabase.storage
      .from("project-progress")
      .upload(path, data, { contentType, upsert: false });

    if (error) throw error;
    return supabase.storage.from("project-progress").getPublicUrl(path).data.publicUrl;
  };

  const handleStartProject = () => {
    if (startedAt) {
      showMessage("Project Started", `Started at: ${startedAt}`);
      return;
    }

    const startNow = () => {
      setStartedAt(getCurrentDateTime());
      addProjectUpdate("Project started", "The architect started work on this project.");
      updateLastModified();
      supabase.from("project_requests")
        .update({ work_status: "in_progress", work_started_at: new Date().toISOString() })
        .eq("id", projectKey)
        .eq("architect_id", architectId)
        .then(({ error }) => {
          if (error) console.warn("Could not mark project work as started:", error.message);
        });
    };

    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm("Start Project\n\nDo you want to record the project start time?")) startNow();
      return;
    }

    Alert.alert(
      "Start Project",
      "Do you want to record the project start time?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Start Now",
          onPress: startNow,
        },
      ]
    );
  };

  const updateTaskProgress = (taskId, progress) => {
    setDraftTaskProgress((current) => ({ ...current, [taskId]: progress }));
  };

  const saveTaskProgress = (taskId) => {
    const progress = draftTaskProgress[taskId];
    if (progress === undefined) return;
    const task = tasks.find((item) => item.id === taskId);
    const updatedTasks = tasks.map((item) =>
      item.id === taskId
        ? { ...item, progress, done: progress >= 100 }
        : item
    );
    setTasks(updatedTasks);
    const updatedProgress = updatedTasks.length
      ? Math.round(updatedTasks.reduce((sum, item) => sum + (item.done ? 100 : item.progress), 0) / updatedTasks.length)
      : 0;
    setProgressPercent(updatedProgress);
    setProgressDraft(String(updatedProgress));
    setDraftTaskProgress((current) => {
      const next = { ...current };
      delete next[taskId];
      return next;
    });
    if (task && progress >= 100) {
      addProjectUpdate("Milestone completed", task.title);
      const allTasksDone = updatedTasks.length > 0 && updatedTasks.every((item) => item.done);
      if (allTasksDone) {
        setProjectDone(true);
        setProgressPercent(100);
        setProgressDraft("100");
        addProjectUpdate("Project completed", "All project milestones have been completed.");
      }
    } else if (task) {
      addProjectUpdate(`${task.title} progress updated`, `${progress}% complete`);
    }
    updateLastModified();
  };

  const pickPhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow gallery access to upload project photos."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets?.length > 0) {
        const asset = result.assets[0];
        const newPhoto = {
          id: `${Date.now()}-${Math.random()}`,
          uri: asset.uri,
          date: getCurrentDateTime(),
        };

        const publicUrl = await uploadProgressImage(asset);
        newPhoto.uri = publicUrl;

        setPhotos((previousPhotos) => [
          newPhoto,
          ...previousPhotos,
        ]);
        addProjectUpdate("Project photo added", "The architect shared a new project photo.", publicUrl);
        updateLastModified();
      }
    } catch (error) {
      console.warn("Project photo upload failed:", error);
      showMessage("Project photo upload failed", error?.message || "Unable to select or upload the project photo.");
    }
  };

  const getProgressImagePath = (uri) => {
    if (!uri || typeof uri !== "string") return null;
    const marker = "/storage/v1/object/public/project-progress/";
    const markerIndex = uri.indexOf(marker);
    if (markerIndex < 0) return null;
    return decodeURIComponent(uri.slice(markerIndex + marker.length).split(/[?#]/)[0]);
  };

  const deletePhotoNow = async (photoId) => {
    const photo = photos.find((item) => String(item.id) === String(photoId));
    if (!photo) return;

    setDeletingPhotoId(photoId);
    try {
      const imagePath = getProgressImagePath(photo.uri);
      if (imagePath) {
        const { error } = await supabase.storage
          .from("project-progress")
          .remove([imagePath]);
        if (error) throw error;
      }

      setPhotos((current) => current.filter((item) => String(item.id) !== String(photoId)));
      setUpdates((current) => current.filter((item) => (item.image || item.image_url) !== photo.uri));
      setTaskImages((current) => Object.fromEntries(
        Object.entries(current).filter(([, uri]) => uri !== photo.uri)
      ));
      updateLastModified();
      showMessage("Photo deleted", "The image was removed from the project and the client's view.");
    } catch (error) {
      showMessage("Delete failed", error?.message || "Unable to delete this project image.");
    } finally {
      setDeletingPhotoId(null);
    }
  };

  const deletePhoto = (photoId) => {
    const confirmDelete = () => deletePhotoNow(photoId);
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm("Delete Photo\n\nRemove this image from the project and client view?")) {
        confirmDelete();
      }
      return;
    }

    Alert.alert("Delete Photo", "Remove this image from the project and client view?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: confirmDelete },
    ]);
  };

  const updateTaskNote = (taskId, value) => {
    setNotes((previousNotes) => ({
      ...previousNotes,
      [taskId]: value,
    }));

    updateLastModified();
  };

  const pickTaskImage = async (taskId) => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission Required", "Please allow gallery access to add a task image.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        const publicUrl = await uploadProgressImage(result.assets[0]);
        setTaskImages((previous) => ({ ...previous, [taskId]: publicUrl }));
        const task = tasks.find((item) => item.id === taskId);
        addProjectUpdate(`${task?.title || "Task"} photo added`, "The architect shared a work photo.", publicUrl);
        updateLastModified();
      }
    } catch (error) {
      console.warn("Task image upload failed:", error);
      showMessage("Task image upload failed", error?.message || "Unable to select or upload the task image.");
    }
  };

  const deleteTaskImage = (taskId) => {
    Alert.alert("Delete Image", "Do you want to remove this task image?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          setTaskImages((previous) => {
            const next = { ...previous };
            delete next[taskId];
            return next;
          });
          updateLastModified();
        },
      },
    ]);
  };

  const confirmProjectCompletion = () => {
    if (overallProgress < 100) {
      showMessage("Project Incomplete", "Set overall progress to 100% before completing the project.");
      return;
    }

    const finishProject = () => {
      setProjectDone(true);
      setProgressPercent(100);
      setProgressDraft("100");
      addProjectUpdate("Project completed", "The architect marked this project as complete.");
    };

    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm("Complete Project\n\nAre you sure the entire project is finished?")) finishProject();
      return;
    }

    Alert.alert(
      "Complete Project",
      "Are you sure the entire project is finished?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, Complete",
          onPress: finishProject,
        },
      ]
    );
  };

  const renderTask = (task, index) => {
    const isExpanded = expandedTask === task.id;

    return (
      <View key={task.id} style={styles.taskCard}>
        <TouchableOpacity
          style={styles.taskHeader}
          activeOpacity={0.8}
          onPress={() =>
            setExpandedTask(isExpanded ? null : task.id)
          }
        >
          <View
            style={[
              styles.taskNumber,
              task.done && styles.completedTaskNumber,
            ]}
          >
            {task.done ? (
              <Ionicons name="checkmark" size={19} color="#FFFFFF" />
            ) : (
              <Text style={styles.taskNumberText}>{index + 1}</Text>
            )}
          </View>

          <View style={styles.taskTitleArea}>
            <Text style={styles.taskTitle}>{task.title}</Text>

            <Text style={styles.taskDeadline}>
              <Ionicons
                name="calendar-outline"
                size={13}
                color={COLORS.secondary}
              />{" "}
              Due: {task.dueDate}
            </Text>

            <Text style={styles.taskDeadline}>
              <Ionicons
                name="time-outline"
                size={13}
                color={COLORS.secondary}
              />{" "}
              Deadline: {task.dueTime}
            </Text>

          </View>

          <View
            style={[
              styles.statusBadge,
              task.done ? styles.doneBadge : styles.pendingBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                task.done ? styles.doneText : styles.pendingText,
              ]}
            >
              {task.done ? "Done" : `${task.progress}%`}
            </Text>
          </View>

          <Ionicons
            name={isExpanded ? "chevron-up" : "chevron-down"}
            size={19}
            color={COLORS.muted}
          />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.taskDetails}>
            <Text style={styles.description}>
              {task.description}
            </Text>

            <Text style={styles.fieldLabel}>
              Update Task Progress
            </Text>

            <View style={styles.progressOptions}>
              {[0, 25, 50, 75, 100].map((value) => (
                <TouchableOpacity
                  key={value}
                  disabled={task.done}
                  style={[
                    styles.progressOption,
                    (draftTaskProgress[task.id] ?? task.progress) === value &&
                      styles.selectedProgressOption,
                    task.done && styles.disabledOption,
                  ]}
                  onPress={() =>
                    updateTaskProgress(task.id, value)
                  }
                >
                  <Text
                    style={[
                      styles.progressOptionText,
                      (draftTaskProgress[task.id] ?? task.progress) === value &&
                        styles.selectedProgressOptionText,
                    ]}
                  >
                    {value}%
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${
                      task.done ? 100 : (draftTaskProgress[task.id] ?? task.progress)
                    }%`,
                  },
                ]}
              />
            </View>

            <Text style={styles.progressHint}>
              Architect's update: {task.done ? 100 : (draftTaskProgress[task.id] ?? task.progress)}%
              complete
            </Text>

            <Text style={styles.fieldLabel}>
              Task Notes / Work Update
            </Text>

            <LocalizedTextInput
              style={styles.notesInput}
              placeholder="Describe completed work or remaining tasks..."
              placeholderTextColor="#999999"
              multiline
              value={notes[task.id] || ""}
              onChangeText={(value) =>
                updateTaskNote(task.id, value)
              }
              onEndEditing={() => {
                const note = notes[task.id]?.trim();
                if (note) addProjectUpdate(`${task.title} update`, note);
              }}
            />

            {taskImages[task.id] ? (
              <View style={styles.taskImagePreview}>
                <Image source={{ uri: taskImages[task.id] }} style={styles.taskImage} />
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Delete task image"
                  style={styles.deleteTaskImageButton}
                  onPress={() => deleteTaskImage(task.id)}
                >
                  <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.addTaskImageButton}
                onPress={() => pickTaskImage(task.id)}
                disabled={task.done}
              >
                <Ionicons name="image-outline" size={19} color={COLORS.primary} />
                <Text style={styles.addTaskImageText}>Add Work Image</Text>
              </TouchableOpacity>
            )}

            {!task.done && draftTaskProgress[task.id] !== undefined && draftTaskProgress[task.id] !== task.progress && (
              <TouchableOpacity
                style={styles.taskDoneButton}
                onPress={() => saveTaskProgress(task.id)}
              >
                <Ionicons name="save-outline" size={20} color="#FFFFFF" />
                <Text style={styles.taskDoneButtonText}>Save Progress</Text>
              </TouchableOpacity>
            )}

            {task.done && (
              <View style={[styles.taskDoneButton, styles.taskDoneButtonDisabled]}>
                <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.taskDoneButtonText}>Task Completed</Text>
              </View>
            )}

            {task.done && (
              <Text style={styles.completedMessage}>
                This task has been marked as completed.
              </Text>
            )}
          </View>
        )}
      </View>
    );
  };

  if (loadedProjectKey !== projectKey) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor={COLORS.primary}
        barStyle="light-content"
      />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.headerTitleArea}>
          <Text style={styles.headerTitle}>View Project</Text>
          <Text style={styles.headerSubtitle}>
            Architect Project Management
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons name="business-outline" size={25} color="#FFFFFF" />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {projectDone && (
          <View style={styles.projectCompletedBanner}>
            <Ionicons
              name="checkmark-circle"
              size={25}
              color={COLORS.green}
            />

            <View style={{ flex: 1 }}>
              <Text style={styles.projectCompletedTitle}>
                Project Successfully Completed
              </Text>

              <Text style={styles.projectCompletedSubtitle}>
                All assigned tasks have been completed.
              </Text>
            </View>
          </View>
        )}

        <View style={styles.projectCard}>
          <View style={styles.projectTopRow}>
            <View style={styles.projectIcon}>
              <Ionicons
                name="home-outline"
                size={27}
                color={COLORS.primary}
              />
            </View>

            <View style={styles.projectStatus}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: projectDone
                      ? COLORS.green
                      : COLORS.secondary,
                  },
                ]}
              />

              <Text style={styles.projectStatusText}>
                {projectDone ? "Completed" : "In Progress"}
              </Text>
            </View>
          </View>

          {editingProjectName ? (
            <View style={styles.editNameRow}>
              <LocalizedTextInput
                style={styles.projectNameInput}
                value={projectName}
                onChangeText={setProjectName}
                placeholder="Project name"
                placeholderTextColor={COLORS.muted}
              />

              <TouchableOpacity
                onPress={() => setEditingProjectName(false)}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={26}
                  color={COLORS.green}
                />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.projectNameRow}>
              <Text style={styles.projectName}>{projectName}</Text>

              <TouchableOpacity
                onPress={() => setEditingProjectName(true)}
              >
                <Ionicons
                  name="create-outline"
                  size={20}
                  color={COLORS.secondary}
                />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.clientRow}>
            <Ionicons
              name="person-circle-outline"
              size={20}
              color={COLORS.secondary}
            />

            <Text style={styles.clientText}>
              Client: {clientName}
            </Text>
          </View>

          <View style={styles.projectDivider} />

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{overallProgress}%</Text>
              <Text style={styles.statLabel}>Overall Progress</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {updates.length}
              </Text>
              <Text style={styles.statLabel}>Updates Shared</Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${overallProgress}%` },
              ]}
            />
          </View>

          <Text style={styles.overallProgressCaption}>
            {overallProgress === 100
              ? "All work is marked 100% complete."
              : `${100 - overallProgress}% work remaining`}
          </Text>

          <View style={styles.progressEditor}>
            <Text style={styles.progressEditorLabel}>Update overall progress</Text>
            <View style={styles.progressEditorControls}>
              <LocalizedTextInput
                style={styles.progressInput}
                value={progressDraft}
                onChangeText={(value) => setProgressDraft(value.replace(/[^0-9]/g, "").slice(0, 3))}
                keyboardType="number-pad"
                maxLength={3}
                selectTextOnFocus
                accessibilityLabel="Overall project progress percentage"
              />
              <Text style={styles.progressInputSuffix}>%</Text>
              <TouchableOpacity style={styles.saveOverallProgressButton} onPress={saveOverallProgress}>
                <Ionicons name="save-outline" size={17} color="#FFFFFF" />
                <Text style={styles.saveOverallProgressText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.startButton,
              startedAt && styles.startedButton,
            ]}
            onPress={handleStartProject}
            disabled={projectDone}
          >
            <Ionicons
              name={startedAt ? "checkmark-circle" : "play-circle-outline"}
              size={21}
              color="#FFFFFF"
            />

            <Text style={styles.startButtonText}>
              {startedAt ? "Project Started" : "Start Project"}
            </Text>
          </TouchableOpacity>

          <View style={styles.timeInfo}>
            <Ionicons
              name="time-outline"
              size={18}
              color={COLORS.secondary}
            />

            <View style={{ flex: 1 }}>
              <Text style={styles.timeLabel}>Project Start Time</Text>
              <Text style={styles.timeValue}>
                {startedAt || "Not started yet"}
              </Text>
            </View>
          </View>

          <View style={styles.timeInfo}>
            <Ionicons
              name="refresh-outline"
              size={18}
              color={COLORS.secondary}
            />

            <View style={{ flex: 1 }}>
              <Text style={styles.timeLabel}>Last Progress Update</Text>
              <Text style={styles.timeValue}>
                {lastUpdated || "No updates yet"}
              </Text>
            </View>
          </View>
        </View>

        <ProjectComplaint
          projectId={project.id || route?.params?.projectId}
          currentUserId={architectId}
          clientId={project.clientId}
          architectId={project.architectId || architectId}
        />

        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Project Photos</Text>
            <Text style={styles.sectionSubtitle}>
              Add photos as work progresses.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addPhotoButton}
            onPress={pickPhoto}
          >
            <Ionicons name="camera-outline" size={19} color="#FFFFFF" />
            <Text style={styles.addPhotoText}>Add Photo</Text>
          </TouchableOpacity>
        </View>

        {photos.length === 0 ? (
          <TouchableOpacity
            style={styles.emptyPhotos}
            onPress={pickPhoto}
          >
            <View style={styles.cameraCircle}>
              <Ionicons
                name="images-outline"
                size={30}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.emptyTitle}>No Photos Added</Text>

            <Text style={styles.emptySubtitle}>
              Upload project photos to keep a visual record of your work.
            </Text>

            <Text style={styles.uploadText}>+ Upload from Gallery</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.photosGrid}>
            {photos.map((photo) => (
              <View key={photo.id} style={styles.photoCard}>
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.photoImage}
                  resizeMode="cover"
                />

                <View style={styles.photoInfo}>
                  <Ionicons
                    name="time-outline"
                    size={13}
                    color={COLORS.secondary}
                  />

                  <Text style={styles.photoDate} numberOfLines={2}>
                    {photo.date}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.deletePhotoButton}
                  onPress={() => deletePhoto(photo.id)}
                  disabled={deletingPhotoId === photo.id}
                  accessibilityRole="button"
                  accessibilityLabel="Delete project photo"
                >
                  {deletingPhotoId === photo.id ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="trash-outline" size={17} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <View style={styles.completionCard}>
          <View style={styles.completionIcon}>
            <Ionicons
              name="flag-outline"
              size={27}
              color={COLORS.primary}
            />
          </View>

          <Text style={styles.completionTitle}>
            Complete Entire Project
          </Text>

          <Text style={styles.completionDescription}>
            Set overall progress to 100% before marking the entire project as done.
          </Text>

          <TouchableOpacity
            style={[
              styles.completeProjectButton,
              (projectDone || overallProgress < 100) &&
                styles.completeProjectButtonDisabled,
            ]}
            disabled={projectDone || overallProgress < 100}
            onPress={confirmProjectCompletion}
          >
            <Ionicons
              name="checkmark-done-circle-outline"
              size={21}
              color="#FFFFFF"
            />

            <Text style={styles.completeProjectButtonText}>
              {projectDone
                ? "Project Completed"
                : "Mark Project as Done"}
            </Text>
          </TouchableOpacity>

          {!projectDone && overallProgress < 100 && (
            <Text style={styles.completionHint}>Save overall progress at 100% first.</Text>
          )}
        </View>

        <View style={styles.bottomNote}>
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={COLORS.secondary}
          />

          <Text style={styles.bottomNoteText}>
            Project progress and photos are shared live with the client.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },

  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === "android" ? 36 : 52,
    paddingBottom: 19,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.14)",
    justifyContent: "center",
    alignItems: "center",
  },

  headerTitleArea: {
    flex: 1,
    marginLeft: 13,
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  headerSubtitle: {
    fontSize: 11,
    color: "#E9DCD2",
    marginTop: 3,
  },

  headerIcon: {
    width: 42,
    height: 42,
    justifyContent: "center",
    alignItems: "center",
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 35,
  },

  projectCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  projectTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  projectIcon: {
    height: 52,
    width: 52,
    borderRadius: 16,
    backgroundColor: COLORS.lightBrown,
    alignItems: "center",
    justifyContent: "center",
  },

  projectStatus: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 20,
    backgroundColor: COLORS.background,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    marginRight: 6,
  },

  projectStatusText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: "600",
  },

  projectNameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 15,
  },

  projectName: {
    flex: 1,
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.text,
  },

  editNameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 10,
  },

  projectNameInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: COLORS.text,
  },

  clientRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 7,
  },

  clientText: {
    color: COLORS.muted,
    fontSize: 13,
  },

  projectDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 19,
  },

  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 17,
  },

  statBox: {
    flex: 1,
  },

  statValue: {
    fontSize: 25,
    fontWeight: "800",
    color: COLORS.primary,
  },

  statLabel: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },

  progressTrack: {
    width: "100%",
    height: 8,
    borderRadius: 10,
    backgroundColor: "#EAE5E0",
    overflow: "hidden",
    marginTop: 3,
  },

  progressFill: {
    height: "100%",
    backgroundColor: COLORS.secondary,
    borderRadius: 10,
  },

  overallProgressCaption: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 9,
    marginBottom: 12,
  },

  progressEditor: {
    marginBottom: 15,
  },

  progressEditorLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 7,
  },

  progressEditorControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  progressInput: {
    minWidth: 64,
    height: 38,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    backgroundColor: COLORS.card,
    color: COLORS.text,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
    paddingHorizontal: 8,
  },

  progressInputSuffix: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "700",
  },

  saveOverallProgressButton: {
    minHeight: 38,
    marginLeft: "auto",
    paddingHorizontal: 14,
    borderRadius: 9,
    backgroundColor: COLORS.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  saveOverallProgressText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },

  startButton: {
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    paddingVertical: 13,
    gap: 9,
    marginBottom: 18,
  },

  startedButton: {
    backgroundColor: COLORS.green,
  },

  startButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  timeInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 9,
    gap: 11,
  },

  timeLabel: {
    fontSize: 11,
    color: COLORS.muted,
    marginBottom: 4,
  },

  timeValue: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: "600",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 13,
    gap: 10,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: COLORS.text,
  },

  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
    lineHeight: 16,
  },

  taskCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    overflow: "hidden",
  },

  taskHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    gap: 9,
  },

  taskNumber: {
    height: 36,
    width: 36,
    borderRadius: 12,
    backgroundColor: COLORS.lightBrown,
    justifyContent: "center",
    alignItems: "center",
  },

  completedTaskNumber: {
    backgroundColor: COLORS.green,
  },

  taskNumberText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: "700",
  },

  taskTitleArea: {
    flex: 1,
  },

  taskTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 7,
  },

  taskDeadline: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 3,
  },

  statusBadge: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
  },

  doneBadge: {
    backgroundColor: COLORS.lightGreen,
  },

  pendingBadge: {
    backgroundColor: COLORS.lightBrown,
  },

  statusText: {
    fontSize: 10,
    fontWeight: "700",
  },

  doneText: {
    color: COLORS.green,
  },

  pendingText: {
    color: COLORS.primary,
  },

  taskDetails: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 15,
  },

  description: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
    marginBottom: 17,
  },

  fieldLabel: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: "700",
    marginBottom: 11,
  },

  progressOptions: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 12,
  },

  progressOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },

  selectedProgressOption: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  disabledOption: {
    opacity: 0.6,
  },

  progressOptionText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: "700",
  },

  selectedProgressOptionText: {
    color: "#FFFFFF",
  },

  progressHint: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 9,
    marginBottom: 18,
  },

  notesInput: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#FCFBFA",
    borderRadius: 12,
    padding: 12,
    color: COLORS.text,
    fontSize: 12,
    textAlignVertical: "top",
    marginBottom: 15,
  },

  addTaskImageButton: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: "dashed",
    borderRadius: 10,
    backgroundColor: COLORS.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 12,
  },

  addTaskImageText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "700",
  },

  taskImagePreview: {
    height: 150,
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 12,
  },

  taskImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  deleteTaskImageButton: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(217, 48, 37, 0.92)",
  },

  taskDoneButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    padding: 13,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
  },

  taskDoneButtonDisabled: {
    backgroundColor: COLORS.green,
  },

  taskDoneButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 12,
  },

  completedMessage: {
    fontSize: 11,
    color: COLORS.green,
    marginTop: 10,
    textAlign: "center",
  },

  addPhotoButton: {
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 6,
  },

  addPhotoText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },

  emptyPhotos: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#CFC1B6",
    borderRadius: 17,
    alignItems: "center",
    padding: 25,
    marginBottom: 25,
  },

  cameraCircle: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: COLORS.lightBrown,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },

  emptyTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
    textAlign: "center",
    marginTop: 4,
  },

  emptySubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 18,
    marginTop: 7,
    marginBottom: 9,
  },

  uploadText: {
    color: COLORS.secondary,
    fontWeight: "700",
    fontSize: 12,
    marginTop: 5,
  },

  photosGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 25,
  },

  photoCard: {
    width: "47.5%",
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },

  photoImage: {
    width: "100%",
    height: 135,
    backgroundColor: COLORS.background,
  },

  photoInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 5,
    padding: 9,
    minHeight: 45,
  },

  photoDate: {
    flex: 1,
    fontSize: 9,
    color: COLORS.muted,
    lineHeight: 14,
  },

  deletePhotoButton: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 31,
    height: 31,
    borderRadius: 10,
    backgroundColor: "rgba(80,35,28,0.85)",
    justifyContent: "center",
    alignItems: "center",
  },

  completionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 3,
  },

  completionIcon: {
    width: 53,
    height: 53,
    borderRadius: 17,
    backgroundColor: COLORS.lightBrown,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },

  completionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
    textAlign: "center",
  },

  completionDescription: {
    fontSize: 11,
    lineHeight: 18,
    color: COLORS.muted,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 17,
  },

  completeProjectButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.green,
    paddingVertical: 14,
    borderRadius: 12,
    width: "100%",
    gap: 8,
  },

  completeProjectButtonDisabled: {
    backgroundColor: "#B9B9B9",
  },

  completeProjectButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },

  completionHint: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 11,
    textAlign: "center",
  },

  projectCompletedBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.lightGreen,
    borderRadius: 14,
    padding: 13,
    gap: 11,
    marginBottom: 14,
  },

  projectCompletedTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.green,
  },

  projectCompletedSubtitle: {
    fontSize: 10,
    color: COLORS.green,
    marginTop: 4,
  },

  bottomNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 17,
    paddingHorizontal: 3,
  },

  bottomNoteText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 17,
  },

  emptyCard: {
    alignItems: "center",
    backgroundColor: COLORS.card,
    padding: 25,
    borderRadius: 16,
    marginBottom: 20,
  },
});
