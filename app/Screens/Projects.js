import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const projectsData = [
  {
    id: "1",
    name: "Modern House Design",
    client: "Ahmed Ali",
    type: "Residential",
    budget: "Rs. 8,500,000",
    status: "Active",
    progress: 65,
  },
  {
    id: "2",
    name: "5 Marla House Plan",
    client: "Sara Khan",
    type: "Residential",
    budget: "Rs. 5,500,000",
    status: "Pending",
    progress: 20,
  },
  {
    id: "3",
    name: "Villa Exterior & Interior",
    client: "Ali Raza",
    type: "Villa",
    budget: "Rs. 15,000,000",
    status: "Completed",
    progress: 100,
  },
  {
    id: "4",
    name: "Commercial Plaza Design",
    client: "Usman Malik",
    type: "Commercial",
    budget: "Rs. 25,000,000",
    status: "Active",
    progress: 45,
  },
  {
    id: "5",
    name: "10 Marla House",
    client: "Hassan Ahmed",
    type: "Residential",
    budget: "Rs. 12,000,000",
    status: "Pending",
    progress: 10,
  },
];

export default function Projects({ navigation }) {
  const [selectedTab, setSelectedTab] = useState("All");
  const [search, setSearch] = useState("");

  const filteredProjects = projectsData.filter((project) => {
    const matchesTab =
      selectedTab === "All" || project.status === selectedTab;

    const matchesSearch =
      project.name.toLowerCase().includes(search.toLowerCase()) ||
      project.client.toLowerCase().includes(search.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const getStatusIcon = (status) => {
    if (status === "Active") return "play-circle";
    if (status === "Pending") return "time";
    return "checkmark-circle";
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>My Projects</Text>
            <Text style={styles.subtitle}>
              Manage and track your projects
            </Text>
          </View>

          <TouchableOpacity style={styles.notificationButton}>
            <Ionicons
              name="notifications-outline"
              size={23}
              color="#6D4D35"/>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={21}
            color="#777"/>
          <TextInput
            style={styles.searchInput}
            placeholder="Search projects..."
            placeholderTextColor="#999"
            value={search}
            onChangeText={setSearch}/>

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons
                name="close-circle"
                size={20}
                color="#999" />
            </TouchableOpacity> )}
        </View>

        {/* Status Summary */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>
              {projectsData.length}
            </Text>
            <Text style={styles.summaryText}>Total</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>
              {projectsData.filter(
                (item) => item.status === "Active"
              ).length}
            </Text>
            <Text style={styles.summaryText}>Active</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>
              {projectsData.filter(
                (item) => item.status === "Pending"
              ).length}
            </Text>
            <Text style={styles.summaryText}>Pending</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>
              {projectsData.filter(
                (item) => item.status === "Completed"
              ).length}
            </Text>
            <Text style={styles.summaryText}>Done</Text>
          </View>
        </View>

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabsScroll} >
          {["All", "Active", "Pending", "Completed"].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tab,
                selectedTab === tab && styles.activeTab, ]}
              onPress={() => setSelectedTab(tab)} >
              <Text
                style={[
                  styles.tabText,
                  selectedTab === tab && styles.activeTabText,]} >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Projects Heading */}
        <View style={styles.projectHeading}>
          <Text style={styles.projectTitle}>Projects</Text>
          <Text style={styles.projectCount}>
            {filteredProjects.length} projects
          </Text>
        </View>

        {/* Project Cards */}
        {filteredProjects.length > 0 ? (
          filteredProjects.map((project) => (
            <View key={project.id} style={styles.projectCard}>
              
              {/* Card Top */}
              <View style={styles.cardTop}>
                <View style={styles.projectIcon}>
                  <Ionicons
                    name="business-outline"
                    size={25}
                    color="#6D4D35"/>
                </View>

                <View style={styles.projectInfo}>
                  <Text style={styles.projectName}>
                    {project.name}
                  </Text>

                  <Text style={styles.clientName}>
                    Client: {project.client}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    project.status === "Active"
                      ? styles.activeBadge
                      : project.status === "Pending"
                      ? styles.pendingBadge
                      : styles.completedBadge,]}   >
                  <Ionicons
                    name={getStatusIcon(project.status)}
                    size={14}
                    color={
                      project.status === "Active"
                        ? "#2E7D32"
                        : project.status === "Pending"
                        ? "#C77700"
                        : "#315385"} />

                  <Text
                    style={[
                      styles.statusText,
                      project.status === "Active"
                        ? styles.activeStatusText
                        : project.status === "Pending"
                        ? styles.pendingStatusText
                        : styles.completedStatusText,]} >
                    {project.status}
                  </Text>
                </View>
              </View>

              {/* Details */}
              <View style={styles.detailsRow}>
                <View style={styles.detailItem}>
                  <Ionicons
                    name="home-outline"
                    size={17}
                    color="#777"/>
                  <Text style={styles.detailText}>
                    {project.type}
                  </Text>
                </View>

                <View style={styles.detailItem}>
                  <Ionicons
                    name="cash-outline"
                    size={17}
                    color="#777" />
                  <Text style={styles.detailText}>
                    {project.budget}
                  </Text>
                </View>
              </View>

              {/* Progress */}
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>
                  Project Progress
                </Text>

                <Text style={styles.progressPercentage}>
                  {project.progress}%
                </Text>
              </View>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${project.progress}%` },]} />
              </View>

              {/* Button */}
              <TouchableOpacity
                style={styles.viewButton}
                onPress={() => {
                  if (navigation) {
                    navigation.navigate("ProjectDetails", {
                      projectId: project.id,
                      projectName: project.name,
                    }); }
                }} >
                <Text style={styles.viewButtonText}>
                  View Project
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="folder-open-outline"
              size={55}
              color="#aaa"/>

            <Text style={styles.emptyTitle}>
              No Projects Found
            </Text>

            <Text style={styles.emptyText}>
              There are no projects in this category.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8FA",
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 30,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
    marginBottom: 18,
  },

  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#222",
  },

  subtitle: {
    fontSize: 14,
    color: "#777",
    marginTop: 4,
  },

  notificationButton: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },

  searchBox: {
    height: 50,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    marginLeft: 10,
    color: "#333",
  },

  summaryContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  summaryCard: {
    backgroundColor: "#FFFFFF",
    width: "23%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    elevation: 2,
  },

  summaryNumber: {
    fontSize: 21,
    fontWeight: "700",
    color: "#6D4D35",
  },

  summaryText: {
    fontSize: 12,
    color: "#777",
    marginTop: 3,
  },

  tabsScroll: {
    marginBottom: 20,
  },

  tab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#E1E1E1",
  },

  activeTab: {
    backgroundColor: "#6D4D35",
    borderColor: "#6D4D35",
  },

  tabText: {
    fontSize: 14,
    color: "#555",
    fontWeight: "600",
  },

  activeTabText: {
    color: "#FFFFFF",
  },

  projectHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  projectTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#222",
  },

  projectCount: {
    fontSize: 13,
    color: "#777",
  },

  projectCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 16,
    marginBottom: 15,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#E8E8E8",
  },

  cardTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  projectIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#EEF3F8",
    justifyContent: "center",
    alignItems: "center",
  },

  projectInfo: {
    flex: 1,
    marginLeft: 12,
  },

  projectName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#222",
  },

  clientName: {
    fontSize: 13,
    color: "#777",
    marginTop: 4,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
  },

  activeBadge: {
    backgroundColor: "#E8F5E9",
  },

  pendingBadge: {
    backgroundColor: "#FFF4E0",
  },

  completedBadge: {
    backgroundColor: "#EAF0F7",
  },

  statusText: {
    fontSize: 11,
    fontWeight: "700",
    marginLeft: 3,
  },

  activeStatusText: {
    color: "#2E7D32",
  },

  pendingStatusText: {
    color: "#C77700",
  },

  completedStatusText: {
    color: "#315385",
  },

  detailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
    marginBottom: 15,
  },

  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: "48%",
  },

  detailText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 6,
  },

  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 7,
  },

  progressLabel: {
    fontSize: 12,
    color: "#666",
  },

  progressPercentage: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6D4D35",
  },

  progressBackground: {
    height: 7,
    backgroundColor: "#E7E7E7",
    borderRadius: 10,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: "#6D4D35",
    borderRadius: 10,
  },

  viewButton: {
    height: 43,
    backgroundColor: "#6D4D35",
    borderRadius: 10,
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },

  viewButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    marginRight: 8,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 70,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#555",
    marginTop: 12,
  },

  emptyText: {
    fontSize: 13,
    color: "#999",
    marginTop: 5,
  },
});