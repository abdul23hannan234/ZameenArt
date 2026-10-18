
import React from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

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

const milestones = [
  {
    title: "Requirement gathering",
    status: "Completed",
    type: "completed",
  },
  {
    title: "Floor plan",
    status: "Completed",
    type: "completed",
  },
  {
    title: "3D design",
    status: "In Progress",
    type: "progress",
  },
  {
    title: "Final drawings",
    status: "Pending",
    type: "pending",
  },
];

const updates = [
  {
    title: "3D Interior View",
    date: "16 Oct 2025",
    description: "Working on interior design. Here is the latest preview.",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=300",
  },
  {
    title: "Floor Plan Update",
    date: "14 Oct 2025",
    description: "Updated floor plan as per your feedback.",
    image:
      "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=300",
  },
  {
    title: "Exterior Design",
    date: "10 Oct 2025",
    description: "Initial 3D exterior design completed.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=300",
  },
];

const ProjectProgress = ({ navigation, route }) => {
  const project = route?.params?.project || {};

  const projectName = project.name || "Modern Home Design";
  const architectName = project.architectName || "Ar. Saad Khan";
  const progress = project.progress ?? 60;

  const handleMessageArchitect = () => {
    // Change "Chat" to your registered messaging screen name if needed.
    if (navigation?.navigate) {
      navigation.navigate("Chat", {
        architectName,
        projectName,
      });
    } else {
      Alert.alert(
        "Message Architect",
        "Messaging screen is not connected yet."
      );
    }
  };

  const renderMilestoneIcon = (type) => {
    if (type === "completed") {
      return (
        <View style={[styles.milestoneIcon, styles.completedIcon]}>
          <Ionicons name="checkmark" size={15} color="#FFFFFF" />
        </View>
      );
    }

    if (type === "progress") {
      return (
        <View style={[styles.milestoneIcon, styles.progressIcon]}>
          <Ionicons name="time-outline" size={14} color="#FFFFFF" />
        </View>
      );
    }

    return (
      <View style={[styles.milestoneIcon, styles.pendingIcon]}>
        <Ionicons name="time-outline" size={17} color="#444444" />
      </View>
    );
  };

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
      >
        {/* PROJECT CARD */}
        <View style={styles.projectCard}>
          <Image
            source={{
              uri:
                project.image ||
                "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=500",
            }}
            style={styles.projectImage}
          />

          <View style={styles.projectInfo}>
            <Text style={styles.projectName}>{projectName}</Text>

            <View style={styles.architectRow}>
              <Image
                source={{
                  uri:
                    project.architectImage ||
                    "https://randomuser.me/api/portraits/men/32.jpg",
                }}
                style={styles.architectImage}
              />

              <Text style={styles.architectName}>
                by {architectName}
              </Text>
            </View>

            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>In Progress</Text>
            </View>
          </View>
        </View>

        {/* PROGRESS SUMMARY */}
        <View style={styles.progressSection}>
          <View style={styles.progressCircle}>
            <View style={styles.progressCircleInner}>
              <Text style={styles.progressPercentage}>{progress}%</Text>
            </View>
          </View>

          <View style={styles.progressDetails}>
            <Text style={styles.progressHeading}>Project Progress</Text>
            <Text style={styles.progressSubheading}>
              {progress}% Complete
            </Text>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.min(100, Math.max(0, progress))}%` },
                ]}
              />
            </View>
          </View>
        </View>

        {/* MILESTONES */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Milestones</Text>

          <View style={styles.milestonesCard}>
            {milestones.map((item, index) => (
              <View
                key={item.title}
                style={[
                  styles.milestoneRow,
                  index === milestones.length - 1 && styles.lastMilestone,
                ]}
              >
                {renderMilestoneIcon(item.type)}

                <Text style={styles.milestoneTitle}>{item.title}</Text>

                <Text
                  style={[
                    styles.milestoneStatus,
                    item.type === "completed" && styles.completedText,
                    item.type === "progress" && styles.progressText,
                    item.type === "pending" && styles.pendingText,
                  ]}
                >
                  {item.status}
                </Text>

                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color="#777777"
                />
              </View>
            ))}
          </View>
        </View>

        {/* UPDATES TIMELINE */}
        <View style={styles.timelineSection}>
          <Text style={styles.sectionTitle}>Updates Timeline</Text>

          {updates.map((item, index) => (
            <TouchableOpacity
              key={item.title}
              activeOpacity={0.8}
              style={styles.timelineItem}
              onPress={() =>
                Alert.alert(item.title, item.description)
              }
            >
              <View style={styles.timelineRail}>
                <View style={styles.timelineDot} />
                {index !== updates.length - 1 && (
                  <View style={styles.timelineLine} />
                )}
              </View>

              <Image
                source={{ uri: item.image }}
                style={styles.updateImage}
              />

              <View style={styles.updateInfo}>
                <Text style={styles.updateTitle}>{item.title}</Text>
                <Text style={styles.updateDate}>{item.date}</Text>
                <Text style={styles.updateDescription} numberOfLines={2}>
                  {item.description}
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={16}
                color="#555555"
              />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* MESSAGE ARCHITECT BUTTON */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.messageButton}
          activeOpacity={0.85}
          onPress={handleMessageArchitect}
        >
          <Ionicons
            name="chatbubble-outline"
            size={17}
            color="#FFFFFF"
          />
          <Text style={styles.messageButtonText}>Message Architect</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ProjectProgress;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    paddingBottom: 12,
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

  progressCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 9,
    borderColor: COLORS.brown,
    borderTopColor: "#D8CFC6",
    borderLeftColor: "#D8CFC6",
    justifyContent: "center",
    alignItems: "center",
    transform: [{ rotate: "-35deg" }],
  },

  progressCircleInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
    transform: [{ rotate: "35deg" }],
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

  section: {
    paddingHorizontal: 14,
    paddingTop: 12,
  },

  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.text,
    marginBottom: 8,
  },

  milestonesCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EEE7E0",
    borderRadius: 11,
    paddingHorizontal: 10,
  },

  milestoneRow: {
    minHeight: 30,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F0EBE6",
  },

  lastMilestone: {
    borderBottomWidth: 0,
  },

  milestoneIcon: {
    width: 19,
    height: 19,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  completedIcon: {
    backgroundColor: COLORS.green,
  },

  progressIcon: {
    backgroundColor: COLORS.blue,
  },

  pendingIcon: {
    backgroundColor: "#FFFFFF",
  },

  milestoneTitle: {
    flex: 1,
    fontSize: 10,
    color: "#222222",
  },

  milestoneStatus: {
    fontSize: 9,
    marginRight: 8,
  },

  completedText: {
    color: COLORS.green,
  },

  progressText: {
    color: COLORS.blue,
  },

  pendingText: {
    color: "#777777",
  },

  timelineSection: {
    paddingHorizontal: 14,
    paddingTop: 14,
  },

  timelineItem: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 9,
  },

  timelineRail: {
    width: 17,
    alignSelf: "stretch",
    alignItems: "center",
    marginRight: 7,
  },

  timelineDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.brown,
    borderWidth: 1,
    borderColor: "#FFFFFF",
    zIndex: 1,
    marginTop: 10,
  },

  timelineLine: {
    width: 1,
    flex: 1,
    backgroundColor: "#BCA18C",
    marginTop: -1,
  },

  updateImage: {
    width: 59,
    height: 53,
    borderRadius: 8,
    backgroundColor: "#E6DED5",
    marginRight: 10,
  },

  updateInfo: {
    flex: 1,
    justifyContent: "center",
  },

  updateTitle: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.text,
  },

  updateDate: {
    fontSize: 9,
    color: "#888888",
    marginTop: 3,
  },

  updateDescription: {
    fontSize: 9,
    lineHeight: 12,
    color: "#666666",
    marginTop: 3,
  },

  bottomSpace: {
    height: 8,
  },

  bottomBar: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  messageButton: {
    height: 47,
    backgroundColor: COLORS.brown,
    borderRadius: 11,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
  },

  messageButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
