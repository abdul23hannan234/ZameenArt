import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  StatusBar,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";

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
  red: "#D93025",
  lightRed: "#FDE8E7",
  orange: "#B86E00",
  lightOrange: "#FFF1D6",
};

const DEFAULT_TASKS = [
  {
    id: "1",
    title: "2D Architectural Plan",
    description: "Prepare and finalize the architectural floor plan.",
    dueDate: "2026-10-20",
    dueTime: "05:00 PM",
    progress: 0,
    done: false,
  },
  {
    id: "2",
    title: "3D Exterior Design",
    description: "Complete the exterior design and front elevation.",
    dueDate: "2026-10-25",
    dueTime: "06:00 PM",
    progress: 0,
    done: false,
  },
  {
    id: "3",
    title: "3D Interior Design",
    description: "Prepare the interior design and room visualization.",
    dueDate: "2026-10-30",
    dueTime: "05:00 PM",
    progress: 0,
    done: false,
  },
];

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

const getDeadlineStatus = (dueDate, dueTime, done, now = Date.now()) => {
  if (done) {
    return {
      label: "COMPLETED",
      message: "This task has been completed.",
      color: COLORS.green,
      background: COLORS.lightGreen,
      icon: "checkmark-circle",
    };
  }

  if (
    !dueDate ||
    dueDate === "Not set" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)
  ) {
    return {
      label: "DEADLINE NOT SET",
      message: "Please check the deadline assigned by the client.",
      color: COLORS.muted,
      background: COLORS.background,
      icon: "calendar-outline",
    };
  }

  let hours = 23;
  let minutes = 59;

  const match =
    typeof dueTime === "string"
      ? dueTime.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
      : null;

  if (match) {
    hours = Number(match[1]) % 12;
    minutes = Number(match[2]);

    if (match[3].toUpperCase() === "PM") {
      hours += 12;
    }
  }

  const deadline = new Date(
    `${dueDate}T${String(hours).padStart(2, "0")}:${String(
      minutes
    ).padStart(2, "0")}:00`
  );

  if (
    Number.isNaN(deadline.getTime()) ||
    deadline.toISOString().slice(0, 10) !== dueDate
  ) {
    return {
      label: "INVALID DEADLINE",
      message: "Please verify this task's deadline.",
      color: COLORS.red,
      background: COLORS.lightRed,
      icon: "alert-circle",
    };
  }

  const remaining = deadline.getTime() - now;

  if (remaining < 0) {
    return {
      label: "OVERDUE",
      message: "Deadline has passed! Complete this task urgently.",
      color: COLORS.red,
      background: COLORS.lightRed,
      icon: "alert-circle",
    };
  }

  const totalMinutes = Math.ceil(remaining / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hoursLeft = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutesLeft = totalMinutes % 60;

  if (days <= 3) {
    let label;

    if (days > 0) {
      label = `URGENT • ${days} DAY${days === 1 ? "" : "S"} LEFT`;
    } else if (hoursLeft > 0) {
      label = `DUE SOON • ${hoursLeft}H ${minutesLeft}M LEFT`;
    } else {
      label = `DUE SOON • ${minutesLeft} MIN LEFT`;
    }

    return {
      label,
      message: "Attention! Your deadline is approaching.",
      color: COLORS.red,
      background: COLORS.lightRed,
      icon: "alert-circle",
    };
  }

  if (days <= 7) {
    return {
      label: `${days} DAYS LEFT`,
      message: "Keep working to meet your assigned deadline.",
      color: COLORS.orange,
      background: COLORS.lightOrange,
      icon: "time-outline",
    };
  }

  return {
    label: `${days} DAYS LEFT`,
    message: "You have time to complete this task.",
    color: COLORS.green,
    background: COLORS.lightGreen,
    icon: "calendar-outline",
  };
};

export default function ViewProject({ navigation, route }) {
  const project = route?.params?.project || {};
  const projectKey = String(
    route?.params?.projectId || project.id || project.name || "default-project"
  );

  const [projectName, setProjectName] = useState(
    project.projectName || project.name || "House Design Project"
  );

  const [clientName] = useState(
    project.clientName || "Client"
  );

  const [tasks, setTasks] = useState(() => {
    const incomingTasks = route?.params?.tasks || project.tasks;

    if (Array.isArray(incomingTasks) && incomingTasks.length > 0) {
      return incomingTasks.map((task, index) => ({
        id: String(task.id ?? index + 1),
        title: task.title || task.name || `Task ${index + 1}`,
        description: task.description || "Complete the assigned task.",
        dueDate: task.dueDate || task.deadline || "Not set",
        dueTime: task.dueTime || "Not set",
        progress: Math.min(
          100,
          Math.max(0, Number(task.progress) || 0)
        ),
        done: Boolean(task.done),
      }));
    }

    return DEFAULT_TASKS;
  });

  const [photos, setPhotos] = useState([]);
  const [startedAt, setStartedAt] = useState(
    project.startedAt || null
  );
  const [lastUpdated, setLastUpdated] = useState(null);
  const [projectDone, setProjectDone] = useState(false);
  const [expandedTask, setExpandedTask] = useState(null);
  const [notes, setNotes] = useState({});
  const [editingProjectName, setEditingProjectName] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [loadedProjectKey, setLoadedProjectKey] = useState(null);

  // Refresh countdowns automatically every minute.
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let isActive = true;
    setLoadedProjectKey(null);

    AsyncStorage.getItem(`view-project:${projectKey}`)
      .then((savedState) => {
        if (!isActive) return;

        if (savedState) {
          const saved = JSON.parse(savedState);
          if (saved.projectName) setProjectName(saved.projectName);
          setTasks(Array.isArray(saved.tasks) ? saved.tasks : DEFAULT_TASKS);
          setPhotos(Array.isArray(saved.photos) ? saved.photos : []);
          setStartedAt(saved.startedAt || null);
          setLastUpdated(saved.lastUpdated || null);
          setProjectDone(Boolean(saved.projectDone));
          setNotes(saved.notes || {});
        } else {
          setProjectName(project.projectName || project.name || "House Design Project");
          const incomingTasks = route?.params?.tasks || project.tasks;
          setTasks(
            Array.isArray(incomingTasks) && incomingTasks.length > 0
              ? incomingTasks.map((task, index) => ({
                  id: String(task.id ?? index + 1),
                  title: task.title || task.name || `Task ${index + 1}`,
                  description: task.description || "Complete the assigned task.",
                  dueDate: task.dueDate || task.deadline || "Not set",
                  dueTime: task.dueTime || "Not set",
                  progress: Math.min(100, Math.max(0, Number(task.progress) || 0)),
                  done: Boolean(task.done),
                }))
              : DEFAULT_TASKS
          );
          setPhotos([]);
          setStartedAt(project.startedAt || null);
          setLastUpdated(null);
          setProjectDone(false);
          setNotes({});
        }

        setLoadedProjectKey(projectKey);
      })
      .catch((error) => {
        console.warn("Could not load this project's progress:", error.message);
        if (isActive) setLoadedProjectKey(projectKey);
      });

    return () => {
      isActive = false;
    };
  }, [projectKey]);

  useEffect(() => {
    if (loadedProjectKey !== projectKey) return;

    AsyncStorage.setItem(
      `view-project:${projectKey}`,
      JSON.stringify({
        projectName,
        tasks,
        photos,
        startedAt,
        lastUpdated,
        projectDone,
        notes,
      })
    ).catch((error) => console.warn("Could not save this project's progress:", error.message));
  }, [projectKey, loadedProjectKey, projectName, tasks, photos, startedAt, lastUpdated, projectDone, notes]);

  const completedTasks = tasks.filter((task) => task.done).length;

  const overallProgress =
    tasks.length > 0
      ? Math.round(
          tasks.reduce(
            (total, task) =>
              total + (task.done ? 100 : task.progress),
            0
          ) / tasks.length
        )
      : 0;

  const updateLastModified = () => {
    setLastUpdated(getCurrentDateTime());
    setCurrentTime(Date.now());
  };

  const handleStartProject = () => {
    if (startedAt) {
      Alert.alert("Project Started", `Started at: ${startedAt}`);
      return;
    }

    Alert.alert(
      "Start Project",
      "Do you want to record the project start time?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Start Now",
          onPress: () => {
            setStartedAt(getCurrentDateTime());
            updateLastModified();
          },
        },
      ]
    );
  };

  const updateTaskProgress = (taskId, progress) => {
    setTasks((previousTasks) =>
      previousTasks.map((task) =>
        task.id === taskId
          ? { ...task, progress }
          : task
      )
    );

    updateLastModified();
  };

  const markTaskDone = (taskId) => {
    Alert.alert(
      "Complete Task",
      "Are you sure this task is completed?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Mark Done",
          onPress: () => {
            setTasks((previousTasks) =>
              previousTasks.map((task) =>
                task.id === taskId
                  ? { ...task, progress: 100, done: true }
                  : task
              )
            );

            updateLastModified();
          },
        },
      ]
    );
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
      });

      if (!result.canceled && result.assets?.length > 0) {
        const newPhoto = {
          id: `${Date.now()}-${Math.random()}`,
          uri: result.assets[0].uri,
          date: getCurrentDateTime(),
        };

        setPhotos((previousPhotos) => [
          newPhoto,
          ...previousPhotos,
        ]);

        updateLastModified();
      }
    } catch (error) {
      Alert.alert("Error", "Unable to select the project photo.");
    }
  };

  const deletePhoto = (photoId) => {
    Alert.alert(
      "Delete Photo",
      "Do you want to delete this project photo?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            setPhotos((previousPhotos) =>
              previousPhotos.filter((photo) => photo.id !== photoId)
            );

            updateLastModified();
          },
        },
      ]
    );
  };

  const updateTaskNote = (taskId, value) => {
    setNotes((previousNotes) => ({
      ...previousNotes,
      [taskId]: value,
    }));

    updateLastModified();
  };

  const confirmProjectCompletion = () => {
    if (tasks.length === 0 || !tasks.every((task) => task.done)) {
      Alert.alert(
        "Tasks Incomplete",
        "Please mark all assigned tasks as Done before completing the project."
      );
      return;
    }

    Alert.alert(
      "Complete Project",
      "Are you sure the entire project is finished?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes, Complete",
          onPress: () => {
            setProjectDone(true);
            updateLastModified();
          },
        },
      ]
    );
  };

  const renderTask = (task, index) => {
    const isExpanded = expandedTask === task.id;

    const deadlineStatus = getDeadlineStatus(
      task.dueDate,
      task.dueTime,
      task.done,
      currentTime
    );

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

            <View
              style={[
                styles.deadlineAlert,
                { backgroundColor: deadlineStatus.background },
              ]}
            >
              <Ionicons
                name={deadlineStatus.icon}
                size={15}
                color={deadlineStatus.color}
              />

              <Text
                style={[
                  styles.deadlineAlertText,
                  { color: deadlineStatus.color },
                ]}
              >
                {deadlineStatus.label}
              </Text>
            </View>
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

            <View
              style={[
                styles.deadlineMessage,
                { backgroundColor: deadlineStatus.background },
              ]}
            >
              <Ionicons
                name={deadlineStatus.icon}
                size={19}
                color={deadlineStatus.color}
              />

              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.deadlineMessageTitle,
                    { color: deadlineStatus.color },
                  ]}
                >
                  {deadlineStatus.label}
                </Text>

                <Text
                  style={[
                    styles.deadlineMessageText,
                    { color: deadlineStatus.color },
                  ]}
                >
                  {deadlineStatus.message}
                </Text>
              </View>
            </View>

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
                    task.progress === value &&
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
                      task.progress === value &&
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
                      task.done ? 100 : task.progress
                    }%`,
                  },
                ]}
              />
            </View>

            <Text style={styles.progressHint}>
              Architect's update: {task.done ? 100 : task.progress}%
              complete
            </Text>

            <Text style={styles.fieldLabel}>
              Task Notes / Work Update
            </Text>

            <TextInput
              style={styles.notesInput}
              placeholder="Describe completed work or remaining tasks..."
              placeholderTextColor="#999999"
              multiline
              value={notes[task.id] || ""}
              onChangeText={(value) =>
                updateTaskNote(task.id, value)
              }
            />

            <TouchableOpacity
              style={[
                styles.taskDoneButton,
                task.done && styles.taskDoneButtonDisabled,
              ]}
              disabled={task.done}
              onPress={() => markTaskDone(task.id)}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={20}
                color="#FFFFFF"
              />

              <Text style={styles.taskDoneButtonText}>
                {task.done ? "Task Completed" : "Mark Task as Done"}
              </Text>
            </TouchableOpacity>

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
              <TextInput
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
                {completedTasks}/{tasks.length}
              </Text>
              <Text style={styles.statLabel}>Tasks Completed</Text>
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

        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Assigned Tasks</Text>
            <Text style={styles.sectionSubtitle}>
              Deadlines, remaining time and work progress.
            </Text>
          </View>

          <View style={styles.taskCountBadge}>
            <Text style={styles.taskCountText}>{tasks.length}</Text>
          </View>
        </View>

        {tasks.length > 0 ? (
          tasks.map((task, index) => renderTask(task, index))
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons
              name="clipboard-outline"
              size={36}
              color={COLORS.secondary}
            />

            <Text style={styles.emptyTitle}>No Tasks Assigned</Text>

            <Text style={styles.emptySubtitle}>
              Tasks and deadlines will appear here when assigned by
              the client.
            </Text>
          </View>
        )}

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
                >
                  <Ionicons
                    name="trash-outline"
                    size={17}
                    color="#FFFFFF"
                  />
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
            Complete every assigned task before marking the entire
            project as done.
          </Text>

          <TouchableOpacity
            style={[
              styles.completeProjectButton,
              (projectDone ||
                tasks.length === 0 ||
                !tasks.every((task) => task.done)) &&
                styles.completeProjectButtonDisabled,
            ]}
            disabled={
              projectDone ||
              tasks.length === 0 ||
              !tasks.every((task) => task.done)
            }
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

          {!projectDone &&
            tasks.length > 0 &&
            !tasks.every((task) => task.done) && (
              <Text style={styles.completionHint}>
                Complete all {tasks.length - completedTasks} remaining
                task(s) first.
              </Text>
            )}
        </View>

        <View style={styles.bottomNote}>
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={COLORS.secondary}
          />

          <Text style={styles.bottomNoteText}>
            Red alerts indicate an approaching deadline or overdue task.
            Deadlines are taken from the assigned task information.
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
    marginBottom: 16,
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

  taskCountBadge: {
    minWidth: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: COLORS.lightBrown,
    justifyContent: "center",
    alignItems: "center",
  },

  taskCountText: {
    fontWeight: "700",
    color: COLORS.primary,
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

  deadlineAlert: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 7,
    marginTop: 8,
    flexWrap: "wrap",
  },

  deadlineAlertText: {
    fontSize: 9,
    fontWeight: "800",
    flexShrink: 1,
  },

  deadlineMessage: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    borderRadius: 12,
    gap: 9,
    marginBottom: 18,
  },

  deadlineMessageTitle: {
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 4,
  },

  deadlineMessageText: {
    fontSize: 11,
    lineHeight: 17,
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
