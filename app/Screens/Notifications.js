import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  Alert,
  SafeAreaView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const Notifications = ({ navigation }) => {
  const [notifications, setNotifications] = useState([
    {
      id: "1",
      type: "Project Request",
      title: "New Project Request",
      message: "Ahmed Khan has sent you a new residential project request.",
      detail:
        "The client is looking for a modern house design for a 10 Marla residential plot. The client has shared project requirements, preferred design style and estimated budget.",
      from: "Ahmed Khan",
      project: "Modern House Design",
      budget: "Rs. 250,000",
      date: "September 1, 2026",
      time: "09:30 AM",
      icon: "document-text-outline",
      unread: true,
    },
    {
      id: "2",
      type: "Payment",
      title: "Payment Received",
      message: "You received Rs. 15,000 from Sara Ali.",
      detail:
        "The consultation payment has been successfully received. The amount has been added to your earnings.",
      from: "Sara Ali",
      project: "Living Room Consultation",
      budget: "Rs. 15,000",
      date: "September 1, 2026",
      time: "08:45 AM",
      icon: "wallet-outline",
      unread: true,
    },
    {
      id: "3",
      type: "Message",
      title: "New Message",
      message: "Sara Ali sent you a new message.",
      detail:
        "The client has sent you a new message regarding the changes required in the living room design.",
      from: "Sara Ali",
      project: "Modern Interior Design",
      budget: "Rs. 80,000",
      date: "August 31, 2026",
      time: "07:20 PM",
      icon: "chatbubble-ellipses-outline",
      unread: true,
    },
    {
      id: "4",
      type: "Design",
      title: "Revision Requested",
      message: "Client requested changes to the kitchen design.",
      detail:
        "The client has requested changes in the kitchen layout, cabinet color and lighting arrangement.",
      from: "Usman Raza",
      project: "Modern Kitchen Design",
      budget: "Rs. 95,000",
      date: "August 31, 2026",
      time: "04:10 PM",
      icon: "color-palette-outline",
      unread: false,
    },
    {
      id: "5",
      type: "Approval",
      title: "Design Approved",
      message: "Your 3D exterior design has been approved.",
      detail:
        "The client has reviewed the submitted 3D exterior design and approved it successfully.",
      from: "Hassan Ahmed",
      project: "Luxury House Exterior",
      budget: "Rs. 180,000",
      date: "August 30, 2026",
      time: "02:35 PM",
      icon: "checkmark-circle-outline",
      unread: false,
    },
    {
      id: "6",
      type: "Contractor",
      title: "Contractor Assigned",
      message: "A contractor has been assigned to your project.",
      detail:
        "The project contractor has been assigned successfully. You can now coordinate project progress and timeline with the contractor.",
      from: "ZameenArt",
      project: "10 Marla House Construction",
      budget: "Rs. 1,500,000",
      date: "August 29, 2026",
      time: "11:00 AM",
      icon: "construct-outline",
      unread: false,
    },
    {
      id: "7",
      type: "Project",
      title: "Project Deadline Approaching",
      message: "Your project deadline is approaching.",
      detail:
        "The deadline for completing the project is approaching. Please review the remaining tasks and submit the final design before the deadline.",
      from: "ZameenArt",
      project: "Contemporary House Design",
      budget: "Rs. 220,000",
      date: "August 28, 2026",
      time: "10:15 AM",
      icon: "time-outline",
      unread: false,
    },
    {
      id: "8",
      type: "Account",
      title: "Profile Updated",
      message: "Your architect profile was updated successfully.",
      detail:
        "Your profile information has been updated successfully. Your latest profile details are now available to clients.",
      from: "ZameenArt",
      project: "Architect Account",
      budget: "-",
      date: "August 27, 2026",
      time: "05:30 PM",
      icon: "person-circle-outline",
      unread: false,
    },
    {
      id: "9",
      type: "Security",
      title: "Password Changed",
      message: "Your account password was changed successfully.",
      detail:
        "Your ZameenArt account password was changed successfully. If you did not make this change, please secure your account immediately.",
      from: "ZameenArt Security",
      project: "Account Security",
      budget: "-",
      date: "August 26, 2026",
      time: "03:20 PM",
      icon: "lock-closed-outline",
      unread: false,
    },
    {
      id: "10",
      type: "System",
      title: "New Feature Available",
      message: "ZameenArt has introduced a new feature.",
      detail:
        "A new project management feature is now available for architects. You can use it to manage your projects more easily.",
      from: "ZameenArt",
      project: "System Update",
      budget: "-",
      date: "August 25, 2026",
      time: "12:00 PM",
      icon: "notifications-outline",
      unread: false,
    },
  ]);

  const [selectedNotification, setSelectedNotification] = useState(null);

  // Open notification detail
  const openNotification = (item) => {
    setSelectedNotification(item);

    // Mark selected notification as read
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === item.id
          ? { ...notification, unread: false }
          : notification
      )
    );
  };

  // Delete notification
  const deleteNotification = (id) => {
    setNotifications((prev) =>
      prev.filter((notification) => notification.id !== id)
    );

    setSelectedNotification(null);
  };

  // Mark all as read
  const markAllAsRead = () => {
    setNotifications((prev) =>
      prev.map((notification) => ({
        ...notification,
        unread: false,
      }))
    );
  };

  // Clear all notifications
  const clearAll = () => {
    Alert.alert(
      "Clear Notifications",
      "Are you sure you want to remove all notifications?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => setNotifications([]),
        },
      ]
    );
  };

  const unreadCount = notifications.filter(
    (item) => item.unread
  ).length;

  const renderNotification = ({ item }) => {
    return (
      <TouchableOpacity
        style={[
          styles.notificationCard,
          item.unread && styles.unreadCard,
        ]}
        activeOpacity={0.75}
        onPress={() => openNotification(item)}
      >
        {/* Icon */}
        <View style={styles.iconContainer}>
          <Ionicons
            name={item.icon}
            size={24}
            color="#6D4D35"
          />
        </View>

        {/* Content */}
        <View style={styles.notificationContent}>
          <View style={styles.titleRow}>
            <Text style={styles.notificationTitle}>
              {item.title}
            </Text>

            {item.unread && <View style={styles.unreadDot} />}
          </View>

          <Text
            style={styles.notificationMessage}
            numberOfLines={2}
          >
            {item.message}
          </Text>

          <View style={styles.bottomRow}>
            <Text style={styles.fromText}>
              From: {item.from}
            </Text>

            <Text style={styles.timeText}>
              {item.time}
            </Text>
          </View>
        </View>

        <Ionicons
          name="chevron-forward"
          size={20}
          color="#999"
        />
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color="#6D4D35"
          />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>
            Notifications
          </Text>

          {unreadCount > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>
                {unreadCount}
              </Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          onPress={markAllAsRead}
          disabled={unreadCount === 0}
        >
          <Text
            style={[
              styles.markText,
              unreadCount === 0 && styles.disabledText,
            ]}
          >
            Read All
          </Text>
        </TouchableOpacity>
      </View>

      {/* Action Row */}
      {notifications.length > 0 && (
        <View style={styles.actionRow}>
          <Text style={styles.notificationCount}>
            {notifications.length} Notifications
          </Text>

          <TouchableOpacity onPress={clearAll}>
            <Text style={styles.clearText}>Clear All</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Notification List */}
      {notifications.length > 0 ? (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderNotification}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name="notifications-off-outline"
              size={50}
              color="#6D4D35"
            />
          </View>

          <Text style={styles.emptyTitle}>
            No Notifications
          </Text>

          <Text style={styles.emptyText}>
            You&apos;re all caught up! New updates will appear here.
          </Text>
        </View>
      )}

      {/* Notification Detail Modal */}
      <Modal
        visible={selectedNotification !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedNotification(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {selectedNotification && (
              <>
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <View style={styles.modalIcon}>
                    <Ionicons
                      name={selectedNotification.icon}
                      size={27}
                      color="#6D4D35"
                    />
                  </View>

                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={() =>
                      setSelectedNotification(null)
                    }
                  >
                    <Ionicons
                      name="close"
                      size={24}
                      color="#555"
                    />
                  </TouchableOpacity>
                </View>

                {/* Title */}
                <Text style={styles.modalTitle}>
                  {selectedNotification.title}
                </Text>

                <Text style={styles.modalType}>
                  {selectedNotification.type}
                </Text>

                {/* Message */}
                <View style={styles.detailBox}>
                  <Text style={styles.detailHeading}>
                    Notification Details
                  </Text>

                  <Text style={styles.detailText}>
                    {selectedNotification.detail}
                  </Text>
                </View>

                {/* Information */}
                <View style={styles.infoContainer}>
                  <View style={styles.infoRow}>
                    <Ionicons
                      name="person-outline"
                      size={19}
                      color="#6D4D35"
                    />

                    <View style={styles.infoText}>
                      <Text style={styles.infoLabel}>
                        Received From
                      </Text>

                      <Text style={styles.infoValue}>
                        {selectedNotification.from}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons
                      name="folder-outline"
                      size={19}
                      color="#6D4D35"
                    />

                    <View style={styles.infoText}>
                      <Text style={styles.infoLabel}>
                        Project
                      </Text>

                      <Text style={styles.infoValue}>
                        {selectedNotification.project}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons
                      name="cash-outline"
                      size={19}
                      color="#6D4D35"
                    />

                    <View style={styles.infoText}>
                      <Text style={styles.infoLabel}>
                        Budget / Amount
                      </Text>

                      <Text style={styles.infoValue}>
                        {selectedNotification.budget}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={19}
                      color="#6D4D35"
                    />

                    <View style={styles.infoText}>
                      <Text style={styles.infoLabel}>
                        Date & Time
                      </Text>

                      <Text style={styles.infoValue}>
                        {selectedNotification.date} •{" "}
                        {selectedNotification.time}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Delete */}
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() =>
                    deleteNotification(
                      selectedNotification.id
                    )
                  }
                >
                  <Ionicons
                    name="trash-outline"
                    size={19}
                    color="#6D4D35"
                  />

                  <Text style={styles.deleteText}>
                    Delete Notification
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default Notifications;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F5F2",
  },

  header: {
    height: 68,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F3EDE8",
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#6D4D35",
  },

  countBadge: {
    minWidth: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: "#6D4D35",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 7,
  },

  countText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },

  markText: {
    color: "#6D4D35",
    fontSize: 13,
    fontWeight: "600",
  },

  disabledText: {
    color: "#aaa",
  },

  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 14,
  },

  notificationCount: {
    fontSize: 14,
    color: "#777",
    fontWeight: "500",
  },

  clearText: {
    color: "#6D4D35",
    fontSize: 14,
    fontWeight: "600",
  },

  list: {
    paddingHorizontal: 15,
    paddingBottom: 25,
  },

  notificationCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    marginBottom: 11,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#eee",
  },

  unreadCard: {
    backgroundColor: "#F3EDE8",
    borderColor: "#D9C8BA",
  },

  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F3EDE8",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 11,
  },

  notificationContent: {
    flex: 1,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  notificationTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#333",
    flex: 1,
  },

  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#6D4D35",
    marginLeft: 5,
  },

  notificationMessage: {
    fontSize: 13,
    color: "#666",
    lineHeight: 18,
    marginTop: 4,
  },

  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 7,
  },

  fromText: {
    fontSize: 11,
    color: "#6D4D35",
    fontWeight: "500",
  },

  timeText: {
    fontSize: 11,
    color: "#999",
  },

  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 45,
  },

  emptyIcon: {
    width: 95,
    height: 95,
    borderRadius: 48,
    backgroundColor: "#F3EDE8",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },

  emptyTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#6D4D35",
  },

  emptyText: {
    textAlign: "center",
    color: "#888",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    paddingHorizontal: 18,
  },

  modalContainer: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    maxHeight: "88%",
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  modalIcon: {
    width: 55,
    height: 55,
    borderRadius: 28,
    backgroundColor: "#F3EDE8",
    justifyContent: "center",
    alignItems: "center",
  },

  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F5F5F5",
    alignItems: "center",
    justifyContent: "center",
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#333",
    marginTop: 15,
  },

  modalType: {
    color: "#6D4D35",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 3,
  },

  detailBox: {
    backgroundColor: "#F8F5F2",
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
  },

  detailHeading: {
    color: "#6D4D35",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 7,
  },

  detailText: {
    color: "#555",
    fontSize: 14,
    lineHeight: 21,
  },

  infoContainer: {
    marginTop: 15,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 13,
  },

  infoText: {
    marginLeft: 12,
    flex: 1,
  },

  infoLabel: {
    color: "#999",
    fontSize: 11,
  },

  infoValue: {
    color: "#333",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 2,
  },

  deleteButton: {
    height: 47,
    borderWidth: 1,
    borderColor: "#6D4D35",
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
  },

  deleteText: {
    color: "#6D4D35",
    fontWeight: "600",
    fontSize: 14,
    marginLeft: 7,
  },
});
