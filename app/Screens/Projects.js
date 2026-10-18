import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import Text from './ThemedText';
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { useTheme } from "../Theme/ThemeProvider";
import { supabase } from '@/Supabase';

// =========================================================
// CONFIG (Freelancer.js wali config ke barabar rakhein)
// =========================================================
const CLIENT_TABLE = 'client_profile';
const CLIENT_NAME_COLUMN = 'full_name';
const REQUEST_CLIENT_FK = 'client_id';

const NOTIF_TABLE = 'notifications';
const NOTIF_USER_COL = 'user_id';
const NOTIF_TYPE_COL = 'type';
const NOTIF_REQUEST_TYPE = 'project_request';
const NOTIF_REQUEST_ID_COL = 'request_id';

// =========================================================
// HELPERS
// =========================================================
const formatBudget = (amount) => {
  const n = Number(amount) || 0;
  return `Rs. ${n.toLocaleString('en-US')}`;
};

// DB status -> UI status
const STATUS_LABEL = {
  pending: "Pending",
  accepted: "Active",
  completed: "Completed",
};

const mapProject = (row, clientMap, progressMap) => {
  const status = STATUS_LABEL[row._status] || "Pending";
  const rawProgress = Number(progressMap[String(row.id)]) || 0;

  return {
    id: String(row.id),
    // project type hi project ka title hai
    name: row.project_type || row.title || "Untitled Project",
    client:
      clientMap[String(row[REQUEST_CLIENT_FK])] || row.client_name || "Client",
    type: row.plot_size || row.location || "-",
    budget: formatBudget(row.budget),
    status,
    progress:
      status === "Completed" ? 100 : status === "Pending" ? 0 : Math.min(100, rawProgress),
    sortDate: row._sortDate || row.created_at,
  };
};

export default function Projects({ navigation }) {
  const { theme, darkMode } = useTheme();
  const [selectedTab, setSelectedTab] = useState("All");
  const [search, setSearch] = useState("");

  // =====================================================
  // USER (architect) from redux
  // =====================================================
  const homeData = useSelector((state) => state.home);
  const userId = homeData?.user?.id;

  // =====================================================
  // DYNAMIC STATE
  // =====================================================
  const [projectsData, setProjectsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);

  // =====================================================
  // FETCH PROJECTS
  // Active    = accepted   (is architect ne accept kiye)
  // Completed = completed
  // Pending   = client ki bheji hui, abhi jawab nahi diya
  // =====================================================
  const fetchProjects = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoadError(null);

      const [ownRes, progRes, notifRes, rejRes] = await Promise.all([
        // accept kiye hue + mukammal projects
        supabase
          .from('project_requests')
          .select('*')
          .eq('architect_id', userId)
          .in('status', ['accepted', 'completed']),

        // progress (tasks ke hisaab se)
        supabase
          .from('architect_project_details')
          .select('project_id, progress_percent')
          .eq('architect_id', userId),

        // client ki bheji hui request notifications
        supabase
          .from(NOTIF_TABLE)
          .select('*')
          .eq(NOTIF_USER_COL, userId)
          .eq(NOTIF_TYPE_COL, NOTIF_REQUEST_TYPE),

        // reject ki hui requests
        supabase.from('rejected_requests').select('request_id').eq('architect_id', userId),
      ]);

      if (ownRes.error) throw ownRes.error;
      if (progRes.error) console.log('Progress fetch error:', progRes.error.message);

      // progress map
      const progressMap = {};
      (progRes.data || []).forEach((p) => {
        progressMap[String(p.project_id)] = p.progress_percent;
      });

      // active + completed rows
      const ownRows = (ownRes.data || []).map((r) => ({
        ...r,
        _status: r.status,
        _sortDate: r.accepted_at || r.created_at,
      }));

      // pending rows (notifications se)
      const rejectedIds = new Set((rejRes.data || []).map((r) => String(r.request_id)));
      const notifRows = (notifRes.data || []).filter(
        (n) => n[NOTIF_REQUEST_ID_COL] && !rejectedIds.has(String(n[NOTIF_REQUEST_ID_COL]))
      );
      const notifByRequest = {};
      notifRows.forEach((n) => {
        notifByRequest[String(n[NOTIF_REQUEST_ID_COL])] = n;
      });

      let pendingRows = [];
      const pendingIds = Object.keys(notifByRequest);
      if (pendingIds.length > 0) {
        const { data: pendingData, error: pendingError } = await supabase
          .from('project_requests')
          .select('*')
          .in('id', pendingIds)
          .eq('status', 'pending');

        if (pendingError) throw pendingError;

        pendingRows = (pendingData || []).map((r) => ({
          ...r,
          _status: 'pending',
          _sortDate: notifByRequest[String(r.id)]?.created_at || r.created_at,
        }));
      }

      const allRows = [...ownRows, ...pendingRows];

      // client ke naam
      const clientIds = [
        ...new Set(allRows.map((r) => r[REQUEST_CLIENT_FK]).filter(Boolean)),
      ];
      const clientMap = {};
      if (clientIds.length > 0) {
        const { data: clients, error: clientError } = await supabase
          .from(CLIENT_TABLE)
          .select(`id, ${CLIENT_NAME_COLUMN}`)
          .in('id', clientIds);

        if (clientError) {
          console.log('Client names fetch error:', clientError.message);
        } else {
          (clients || []).forEach((c) => {
            clientMap[String(c.id)] = c[CLIENT_NAME_COLUMN];
          });
        }
      }

      const list = allRows
        .map((row) => mapProject(row, clientMap, progressMap))
        .sort((a, b) => new Date(b.sortDate) - new Date(a.sortDate));

      setProjectsData(list);
    } catch (err) {
      console.log('Projects fetch error:', err?.message || err);
      setLoadError("Projects load nahi ho sake. Neeche kheench kar dobara try karein.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // screen par wapas aane par refresh
  useEffect(() => {
    if (!navigation?.addListener) return;
    const unsubscribe = navigation.addListener('focus', () => {
      fetchProjects();
    });
    return unsubscribe;
  }, [navigation, fetchProjects]);

  // realtime: request / task / notification badalte hi update
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`architect-projects-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_requests' }, () =>
        fetchProjects()
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_tasks' }, () =>
        fetchProjects()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: NOTIF_TABLE, filter: `${NOTIF_USER_COL}=eq.${userId}` },
        () => fetchProjects()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchProjects]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProjects();
  };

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
    <SafeAreaView style={[styles.container, darkMode && { backgroundColor: theme.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#6D4D35"
            colors={['#6D4D35']}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>My Projects</Text>
            <Text style={styles.subtitle}>
              Manage and track your projects
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.notificationButton, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => navigation?.navigate && navigation.navigate('Notifications')}
          >
            <Ionicons
              name="notifications-outline"
              size={23}
              color={darkMode ? theme.text : "#6D4D35"}/>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={[styles.searchBox, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Ionicons
            name="search-outline"
            size={21}
            color={darkMode ? theme.subText : "#777"}/>
          <TextInput
            style={[styles.searchInput, darkMode && { color: theme.text }]}
            placeholder="Search projects..."
            placeholderTextColor={darkMode ? theme.subText : "#999"}
            value={search}
            onChangeText={setSearch}/>

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons
                name="close-circle"
                size={20}
                color={darkMode ? theme.subText : "#999"} />
            </TouchableOpacity> )}
        </View>

        {/* Status Summary */}
        <View style={styles.summaryContainer}>
          <View style={[styles.summaryCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={styles.summaryNumber}>
              {projectsData.length}
            </Text>
            <Text style={styles.summaryText}>Total</Text>
          </View>

          <View style={[styles.summaryCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={styles.summaryNumber}>
              {projectsData.filter(
                (item) => item.status === "Active"
              ).length}
            </Text>
            <Text style={styles.summaryText}>Active</Text>
          </View>

          <View style={[styles.summaryCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={styles.summaryNumber}>
              {projectsData.filter(
                (item) => item.status === "Pending"
              ).length}
            </Text>
            <Text style={styles.summaryText}>Pending</Text>
          </View>

          <View style={[styles.summaryCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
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
                darkMode && { backgroundColor: theme.card, borderColor: theme.border },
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
        {loading ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="large" color="#6D4D35" />
          </View>
        ) : loadError ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="cloud-offline-outline"
              size={55}
              color="#aaa"/>

            <Text style={styles.emptyTitle}>
              Something went wrong
            </Text>

            <Text style={styles.emptyText}>
              {loadError}
            </Text>
          </View>
        ) : filteredProjects.length > 0 ? (
          filteredProjects.map((project) => (
            <View key={project.id} style={[styles.projectCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
              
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
                    navigation.navigate("ViewProject", {
                      projectId: project.id,
                      projectName: project.name,
                      project,
                    });
                  }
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
    marginTop: 30,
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
