import React, { useState, useEffect, useCallback, useRef } from "react";
import { View, StyleSheet, FlatList, TouchableOpacity, Modal, SafeAreaView, ActivityIndicator, ScrollView } from 'react-native';
import Alert from "../utils/LocalizedAlert";
import Text from './ThemedText';
import { useTheme } from "../Theme/ThemeProvider";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from '@/Supabase';
import { playAlertSound } from "../utils/playAlertSound";
import getNotificationCopy from "../utils/notificationCopy";
import { translateText } from "../i18n/translations";

// =========================================================
// HELPERS: map a row of public.notifications to what the UI shows
//   notifications: id, user_id, type, title, body, data(jsonb),
//                  is_read, created_at
// For type = 'project_request', `data` holds a snapshot of the request:
//   { request_id, from, location, project_type, plot_area, floors,
//     bedrooms, bathrooms, deadline, budget, description, requirements }
// =========================================================

const TYPE_ICONS = {
  project_request: "document-text-outline",
  payment: "wallet-outline",
  message: "chatbubble-ellipses-outline",
  design: "color-palette-outline",
  approval: "checkmark-circle-outline",
  contractor: "construct-outline",
  project: "time-outline",
  account: "person-circle-outline",
  security: "lock-closed-outline",
  system: "notifications-outline",
  general: "notifications-outline",
};

const formatType = (type = "general") =>
  String(type)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

// 250000 -> "PKR 2.5 Lakh", 90000 -> "PKR 90,000"
const formatBudgetPKR = (value) => {
  const n = Number(value);

  if (value === null || value === undefined || value === "" || Number.isNaN(n)) {
    return value ? String(value) : "-";
  }

  if (n >= 10000000) {
    return `PKR ${Number((n / 10000000).toFixed(2))} Crore`;
  }

  if (n >= 100000) {
    return `PKR ${Number((n / 100000).toFixed(2))} Lakh`;
  }

  return `PKR ${n.toLocaleString("en-US")}`;
};

// "2" -> "2 Floors", "" -> "N/A", "Multiple" -> "Multiple"
const withUnit = (value, singular, plural) => {
  const v = String(value ?? "").trim();

  if (!v) {
    return "N/A";
  }

  if (/^\d+$/.test(v)) {
    return `${v} ${v === "1" ? singular : plural}`;
  }

  return v;
};

const mapRow = (row, language = "English") => {
  const created = row.created_at ? new Date(row.created_at) : null;
  const data = row.data || {};
  const notificationCopy = getNotificationCopy(row);

  return {
    id: row.id,
    type: formatType(row.type),
    isRequest:
      ["project_request", "new_request", "request"].includes(
        String(row.type || "").toLowerCase().replace(/\s+/g, "_")
      ) ||
      !!(data.request_id || data.project_request_id),
    data,
    title: translateText(language, notificationCopy.title),
    message: translateText(language, notificationCopy.body),
    detail: translateText(language, notificationCopy.body || data.detail || ""),
    from: data.from || "ZameenArt",
    project: data.project || data.project_type || "-",
    budget:
      typeof data.budget === "number"
        ? formatBudgetPKR(data.budget)
        : data.budget || "-",
    date: created
      ? created.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : "",
    time: created
      ? created.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "",
    icon: TYPE_ICONS[String(row.type || "general").toLowerCase()] || "notifications-outline",
    unread: !row.is_read,
  };
};

// =========================================================
// DETAIL BOX (used in the project-request detail screen)
// =========================================================

const DetailBox = ({ icon, title, value }) => {
  return (
    <View style={styles.reqDetailBox}>
      <View style={styles.reqDetailIcon}>
        <Ionicons name={icon} size={17} color="#6D4D35" />
      </View>
      <Text style={styles.reqDetailLabel}>{title}</Text>
      <Text style={styles.reqDetailValue}>{value}</Text>
    </View>
  );
};

const STATUS_TEXT = {
  accepted: "You accepted this request.",
  declined: "You declined this request.",
  cancelled: "The client cancelled this request.",
};

const Notifications = ({ navigation }) => {
  const { theme, darkMode, language } = useTheme();
  const isRTL = language === "Urdu";

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [selectedNotificationIds, setSelectedNotificationIds] = useState([]);
  const [deletingSelected, setDeletingSelected] = useState(false);

  // status of the project_requests row behind an opened request notification
  const [requestStatus, setRequestStatus] = useState(null);
  const [requestRow, setRequestRow] = useState(null); // full project_requests row
  const [responding, setResponding] = useState(false);

  const userIdRef = useRef(null);

  // NEW: play a sound when a new notification arrives
  const playNotificationSound = async () => {
    await playAlertSound();
  };

  // Load this user's notifications from Supabase
  const fetchNotifications = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      }

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setNotifications([]);
        return;
      }

      userIdRef.current = user.id;

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.log('Notifications load error:', error.message);
        Alert.alert('Unable to load notifications', error.message);
        return;
      }

      setNotifications((data || []).map((row) => mapRow(row, language)));
    } catch (err) {
      console.log('Notifications load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [language]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // NEW: Realtime - naya notification aaye to list me add + sound
  useEffect(() => {
    let channel;
    let cancelled = false;

    const setupRealtime = async () => {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user || cancelled) {
        return;
      }

      channel = supabase
        .channel(`notifications-${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            const newItem = mapRow(payload.new, language);

            setNotifications((prev) =>
              prev.some((n) => n.id === newItem.id) ? prev : [newItem, ...prev]
            );

            playNotificationSound();
          }
        )
        .subscribe();
    };

    setupRealtime();

    return () => {
      cancelled = true;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [language]);

  const closeNotification = () => {
    setSelectedNotification(null);
    setRequestStatus(null);
    setRequestRow(null);
  };

  // Open notification detail
  const openNotification = async (item) => {
    setSelectedNotification(item);
    setRequestStatus(null);
    setRequestRow(null);

    if (item.unread) {
      // Mark selected notification as read (screen first, then database)
      setNotifications((prev) =>
        prev.map((notification) =>
          notification.id === item.id
            ? { ...notification, unread: false }
            : notification
        )
      );

      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', item.id);

      if (error) {
        console.log('Mark read error:', error.message);
      }
    }

    // For a project request, check if it was already accepted/declined
    const reqId = item.data?.request_id || item.data?.project_request_id;

    if (item.isRequest && reqId) {
      const { data, error } = await supabase
        .from('project_requests')
        .select('*')
        .eq('id', reqId)
        .maybeSingle();

      if (error) {
        console.log('Request load error:', error.message);
      } else if (data) {
        let clientName = '';
        if (data.client_id) {
          const { data: clientProfile, error: clientProfileError } = await supabase
            .from('users')
            .select('full_name, surname')
            .eq('id', data.client_id)
            .maybeSingle();

          if (clientProfileError) {
            console.log('Client name load error:', clientProfileError.message);
          } else {
            clientName = [clientProfile?.full_name, clientProfile?.surname]
              .filter(Boolean)
              .join(' ');
          }
        }

        setRequestRow({
          ...data,
          client_name: clientName || data.client_name || data.from || data.client,
        });
        setRequestStatus(data.status);
      }
    }
  };

  // Accept / Reject a project request
  const respondToRequest = async (newStatus) => {
    const requestId =
      selectedNotification?.data?.request_id ||
      selectedNotification?.data?.project_request_id;

    if (!requestId) {
      return;
    }

    try {
      setResponding(true);

      const { error } = await supabase
        .from('project_requests')
        .update({ status: newStatus })
        .eq('id', requestId);

      if (error) {
        console.log('Respond to request error:', error.message);
        Alert.alert('Unable to update request', error.message);
        return;
      }

      setRequestStatus(newStatus);
    } finally {
      setResponding(false);
    }
  };

  // Delete notification
  const deleteNotification = async (id) => {
    const userId = userIdRef.current;
    if (!userId) return;

    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.log('Delete notification error:', error.message);
      Alert.alert('Unable to delete notification', error.message);
      return;
    }

    setNotifications((prev) =>
      prev.filter((notification) => notification.id !== id)
    );

    closeNotification();
  };

  const toggleNotificationSelection = (id) => {
    setSelectedNotificationIds((current) =>
      current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id]
    );
  };

  const deleteSelectedNotifications = async () => {
    const userId = userIdRef.current;
    const ids = selectedNotificationIds;
    if (!userId || ids.length === 0 || deletingSelected) return;

    setDeletingSelected(true);
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('user_id', userId)
      .in('id', ids);

    setDeletingSelected(false);
    if (error) {
      console.log('Delete selected notifications error:', error.message);
      Alert.alert('Unable to delete notifications', error.message);
      return;
    }

    setNotifications((prev) => prev.filter((item) => !ids.includes(item.id)));
    setSelectedNotificationIds([]);
  };

  const confirmDeleteSelected = () => {
    Alert.alert(
      'Delete selected notifications?',
      `Delete ${selectedNotificationIds.length} selected notification${selectedNotificationIds.length === 1 ? '' : 's'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: deleteSelectedNotifications },
      ],
    );
  };

  // Mark all as read
  const markAllAsRead = async () => {
    const userId = userIdRef.current;

    setNotifications((prev) =>
      prev.map((notification) => ({
        ...notification,
        unread: false,
      }))
    );

    if (!userId) {
      return;
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      console.log('Mark all read error:', error.message);
      fetchNotifications();
    }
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
          onPress: async () => {
            const userId = userIdRef.current;

            if (!userId) {
              return;
            }

            const { error } = await supabase
              .from('notifications')
              .delete()
              .eq('user_id', userId);

            if (error) {
              console.log('Clear all error:', error.message);
              Alert.alert('Unable to clear notifications', error.message);
              return;
            }

            setNotifications([]);
          },
        },
      ]
    );
  };

  const unreadCount = notifications.filter(
    (item) => item.unread
  ).length;

  // data for the project-request detail screen (null for other types)
  // notification.data + project_requests row ko merge karta hai
  const pick = (...vals) =>
    vals.find((v) => v !== undefined && v !== null && v !== "");

  const req = (() => {
    if (!selectedNotification?.isRequest) return null;

    const d = selectedNotification.data || {};
    const r = requestRow || {};

    return {
      ...d,
      from: pick(r.client_name, r.from, r.client, d.from),
      location: pick(d.location, r.location, r.city),
      project_type: pick(d.project_type, r.project_type, r.type, r.service),
      plot_area: pick(d.plot_area, r.plot_area, r.plot_size),
      floors: pick(d.floors, r.floors, r.floor),
      bedrooms: pick(d.bedrooms, r.bedrooms, r.rooms),
      bathrooms: pick(d.bathrooms, r.bathrooms),
      deadline: pick(d.deadline, r.deadline, r.deadline_days),
      budget: pick(d.budget, r.budget),
      description: pick(d.description, r.description),
      requirements: pick(d.requirements, r.requirements, d.detail),
    };
  })();

  const requestTitle = req
    ? [req.plot_area, req.project_type].filter(Boolean).join(" ") ||
      "Project Request"
    : "";

  const renderNotification = ({ item }) => {
    const isSelected = selectedNotificationIds.includes(item.id);
    return (
      <View style={[styles.notificationCard, isRTL && styles.rowRTL, darkMode && { backgroundColor: item.unread ? theme.cardMuted : theme.card, borderColor: theme.border }, isSelected && styles.selectedNotificationCard]}>
        <TouchableOpacity
          style={[styles.notificationMain, isRTL && styles.rowRTL]}
          activeOpacity={0.75}
          delayLongPress={500}
          onLongPress={() => toggleNotificationSelection(item.id)}
          onPress={() => selectedNotificationIds.length > 0 ? toggleNotificationSelection(item.id) : openNotification(item)}
        >
        {/* Icon */}
        <View style={[styles.iconContainer, isRTL && styles.iconContainerRTL, darkMode && { backgroundColor: theme.cardMuted }]}>
          <Ionicons
            name={item.icon}
            size={24}
            color="#6D4D35"
          />
        </View>

        {/* Content */}
        <View style={[styles.notificationContent, isRTL && styles.notificationContentRTL]}>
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

          <View style={[styles.bottomRow, isRTL && styles.rowRTL]}>
            <Text style={styles.fromText}>
              From: {item.from}
            </Text>

            <Text style={styles.timeText}>
              {item.time}
            </Text>
          </View>
        </View>

        <Ionicons
          name={isSelected ? "checkmark-circle" : isRTL ? "chevron-back" : "chevron-forward"}
          size={20}
          color={isSelected ? "#6D4D35" : "#999"}
        />
        </TouchableOpacity>
        {selectedNotificationIds.length === 0 && <TouchableOpacity
          style={[styles.singleDeleteButton, isRTL && styles.singleDeleteButtonRTL]}
          accessibilityRole="button"
          accessibilityLabel="Delete notification"
          onPress={() => Alert.alert(
            'Delete notification?',
            'This notification will be removed from your list.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => deleteNotification(item.id) },
            ],
          )}
        >
          <Ionicons name="trash-outline" size={19} color="#A34B43" />
        </TouchableOpacity>}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, darkMode && { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, isRTL && styles.rowRTL, darkMode && { backgroundColor: theme.background }]}>
        <TouchableOpacity
          style={[styles.backButton, darkMode && { backgroundColor: theme.card }]}
          onPress={() => navigation?.goBack()}
        >
          <Ionicons
            name={isRTL ? "arrow-forward" : "arrow-back"}
            size={24}
            color="#6D4D35"
          />
        </TouchableOpacity>

        <View style={[styles.headerTitleContainer, isRTL && styles.headerTitleContainerRTL]}>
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
      {!loading && notifications.length > 0 && (
        <View style={[styles.actionRow, isRTL && styles.rowRTL]}>
          {selectedNotificationIds.length > 0 ? (
            <>
              <TouchableOpacity onPress={() => setSelectedNotificationIds([])}>
                <Text style={styles.clearText}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.notificationCount}>{selectedNotificationIds.length} selected</Text>
              <TouchableOpacity onPress={confirmDeleteSelected} disabled={deletingSelected} style={[styles.selectedDeleteAction, isRTL && styles.rowRTL]}>
                {deletingSelected ? <ActivityIndicator size="small" color="#A34B43" /> : <Ionicons name="trash-outline" size={18} color="#A34B43" />}
                <Text style={styles.selectedDeleteText}>Delete</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.notificationCount}>{notifications.length} Notifications</Text>
              <TouchableOpacity onPress={clearAll}>
                <Text style={styles.clearText}>Clear All</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {/* Notification List */}
      {loading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#6D4D35" />
        </View>
      ) : notifications.length > 0 ? (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderNotification}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={() => fetchNotifications(true)}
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

      {/* =====================================================
          PROJECT REQUEST DETAIL (same design as the Freelancer
          screen's request modal)
      ===================================================== */}
      <Modal
        visible={!!req}
        transparent
        animationType="fade"
        onRequestClose={closeNotification}
      >
        <View style={styles.reqOverlay}>
          <View style={styles.reqContainer}>
            {req && (
              <>
                <View style={styles.reqHeader}>
                  <View style={styles.reqHeaderText}>
                    <Text style={styles.reqSmallTitle}>PROJECT REQUEST</Text>
                    <Text style={styles.reqTitle}>{requestTitle}</Text>
                  </View>

                  <TouchableOpacity
                    style={styles.reqCloseButton}
                    activeOpacity={0.7}
                    onPress={closeNotification}
                  >
                    <Ionicons name="close" size={21} color="#6D4D35" />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <View style={styles.reqClientBox}>
                    <View style={styles.reqClientAvatar}>
                      <Ionicons name="person-outline" size={22} color="#FFFFFF" />
                    </View>

                    <View>
                      <Text style={styles.reqClientName}>
                        {req.from || "Client"}
                      </Text>
                      <Text style={styles.reqLocation}>
                        {req.location || "-"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.reqInfoGrid}>
                    <DetailBox
                      icon="business-outline"
                      title="Project Type"
                      value={req.project_type || "N/A"}
                    />
                    <DetailBox
                      icon="resize-outline"
                      title="Plot Size"
                      value={req.plot_area || "N/A"}
                    />
                    <DetailBox
                      icon="layers-outline"
                      title="Floors"
                      value={withUnit(req.floors, "Floor", "Floors")}
                    />
                    <DetailBox
                      icon="bed-outline"
                      title="Bedrooms"
                      value={withUnit(req.bedrooms, "Bedroom", "Bedrooms")}
                    />
                    <DetailBox
                      icon="water-outline"
                      title="Bathrooms"
                      value={withUnit(req.bathrooms, "Bathroom", "Bathrooms")}
                    />
                    <DetailBox
                      icon="calendar-outline"
                      title="Deadline"
                      value={withUnit(req.deadline, "Day", "Days")}
                    />
                  </View>

                  <View style={styles.reqBudgetBox}>
                    <View>
                      <Text style={styles.reqBudgetLabel}>Client Budget</Text>
                      <Text style={styles.reqBudget}>
                        {formatBudgetPKR(req.budget)}
                      </Text>
                    </View>

                    <View style={styles.reqWalletCircle}>
                      <Ionicons name="wallet-outline" size={22} color="#6D4D35" />
                    </View>
                  </View>

                  <Text style={styles.reqDetailHeading}>Project Description</Text>
                  <View style={styles.reqDescriptionBox}>
                    <Text style={styles.reqDescriptionText}>
                      {req.description || "Not provided."}
                    </Text>
                  </View>

                  <Text style={styles.reqDetailHeading}>Client Requirements</Text>
                  <View style={styles.reqDescriptionBox}>
                    <Text style={styles.reqDescriptionText}>
                      {req.requirements || req.detail || "Not provided."}
                    </Text>
                  </View>

                  {requestStatus === "pending" && (
                    <View style={styles.reqModalButtons}>
                      <TouchableOpacity
                        style={styles.reqRejectButton}
                        activeOpacity={0.7}
                        disabled={responding}
                        onPress={() => respondToRequest("declined")}
                      >
                        <Text style={styles.reqRejectText}>Reject</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.reqAcceptButton}
                        activeOpacity={0.7}
                        disabled={responding}
                        onPress={() => respondToRequest("accepted")}
                      >
                        {responding ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Ionicons name="checkmark" size={17} color="#FFFFFF" />
                            <Text style={styles.reqAcceptText}>Accept Request</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  )}

                  {requestStatus && requestStatus !== "pending" && (
                    <View style={styles.reqStatusBox}>
                      <Text style={styles.reqStatusText}>
                        {STATUS_TEXT[requestStatus] || requestStatus}
                      </Text>
                    </View>
                  )}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* =====================================================
          GENERIC NOTIFICATION DETAIL (all other types)
      ===================================================== */}
      <Modal
        visible={!!selectedNotification && !selectedNotification.isRequest}
        transparent
        animationType="fade"
        onRequestClose={closeNotification}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, darkMode && { backgroundColor: theme.card }]}>
            {selectedNotification && !selectedNotification.isRequest && (
              <>
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <View style={[styles.modalIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
                    <Ionicons
                      name={selectedNotification.icon}
                      size={27}
                      color="#6D4D35"
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.closeButton, darkMode && { backgroundColor: theme.cardMuted }]}
                    onPress={closeNotification}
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
                <View style={[styles.detailBox, darkMode && { backgroundColor: theme.cardMuted }]}>
                  <Text style={styles.detailHeading}>
                    Notification Details
                  </Text>

                  <Text style={styles.detailText}>
                    {selectedNotification.detail}
                  </Text>
                </View>

                {/* Information */}
                <View style={[styles.infoContainer, darkMode && { backgroundColor: theme.cardMuted }]}>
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
  rowRTL: {
    flexDirection: "row-reverse",
  },

  headerTitleContainerRTL: {
    flexDirection: "row-reverse",
  },

  iconContainerRTL: {
    marginRight: 0,
    marginLeft: 11,
  },

  notificationContentRTL: {
    alignItems: "flex-end",
  },

  singleDeleteButtonRTL: {
    marginLeft: 0,
    marginRight: 8,
  },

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

  selectedNotificationCard: {
    borderColor: "#6D4D35",
    borderWidth: 2,
    backgroundColor: "#F3EDE8",
  },

  selectedDeleteAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  selectedDeleteText: {
    color: "#A34B43",
    fontSize: 14,
    fontWeight: "700",
  },

  notificationMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },

  singleDeleteButton: {
    width: 38,
    height: 40,
    marginLeft: 8,
    borderRadius: 12,
    backgroundColor: "#FBEFED",
    alignItems: "center",
    justifyContent: "center",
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

  // ======================================================
  // GENERIC NOTIFICATION MODAL
  // ======================================================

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

  // ======================================================
  // PROJECT REQUEST DETAIL MODAL (same look as Freelancer screen)
  // ======================================================

  reqOverlay: {
    flex: 1,
    backgroundColor: "rgba(30,20,17,0.60)",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  reqContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    maxHeight: "88%",
  },
  reqHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  reqHeaderText: {
    flex: 1,
    paddingRight: 10,
  },
  reqSmallTitle: {
    color: "#A3948E",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  reqTitle: {
    color: "#3E2723",
    fontSize: 20,
    fontWeight: "800",
    marginTop: 3,
  },
  reqCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F3EAE6",
    justifyContent: "center",
    alignItems: "center",
  },
  reqClientBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F4F2",
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  reqClientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#6D4D35",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 11,
  },
  reqClientName: {
    color: "#3E2723",
    fontSize: 13,
    fontWeight: "800",
  },
  reqLocation: {
    color: "#948680",
    fontSize: 9,
    marginTop: 3,
  },
  reqInfoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  reqDetailBox: {
    width: "48%",
    backgroundColor: "#FAF7F5",
    borderRadius: 13,
    padding: 11,
    marginBottom: 9,
  },
  reqDetailIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#EFE4DF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 7,
  },
  reqDetailLabel: {
    color: "#9B8D87",
    fontSize: 8,
  },
  reqDetailValue: {
    color: "#3E2723",
    fontSize: 10,
    fontWeight: "700",
    marginTop: 3,
  },
  reqBudgetBox: {
    backgroundColor: "#6D4D35",
    borderRadius: 15,
    padding: 15,
    marginTop: 5,
    marginBottom: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reqBudgetLabel: {
    color: "#DDCFCA",
    fontSize: 9,
  },
  reqBudget: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    marginTop: 3,
  },
  reqWalletCircle: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  reqDetailHeading: {
    color: "#3E2723",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 7,
  },
  reqDescriptionBox: {
    backgroundColor: "#F9F6F4",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: "#6D4D35",
  },
  reqDescriptionText: {
    color: "#71645F",
    fontSize: 9,
    lineHeight: 16,
  },
  reqModalButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 3,
    marginBottom: 5,
  },
  reqRejectButton: {
    flex: 1,
    height: 45,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#6D4D35",
    justifyContent: "center",
    alignItems: "center",
  },
  reqRejectText: {
    color: "#6D4D35",
    fontSize: 11,
    fontWeight: "800",
  },
  reqAcceptButton: {
    flex: 1.6,
    height: 45,
    borderRadius: 12,
    backgroundColor: "#6D4D35",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 5,
  },
  reqAcceptText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  reqStatusBox: {
    backgroundColor: "#F3EAE6",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginBottom: 5,
  },
  reqStatusText: {
    color: "#6D4D35",
    fontSize: 11,
    fontWeight: "800",
  },
});
