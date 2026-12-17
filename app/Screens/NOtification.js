import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Platform,
} from 'react-native';
import Alert from "../utils/LocalizedAlert";
import Text from './ThemedText';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../Theme/ThemeProvider";
import { supabase } from '@/Supabase';
import getNotificationCopy from '../utils/notificationCopy';
import { translateText } from '../i18n/translations';

// =========================================================
// HELPERS: public.notifications row -> UI item
//   notifications: id, user_id, type, title, body, data(jsonb),
//                  is_read, created_at
// Trigger se aane wali types: request_accepted / request_declined
//   data = { request_id, status, from, project_type, screen, ... }
// =========================================================

const GREEN = '#4CAF50';
const RED = '#D9534F';
const BROWN = '#A26E4F';

const timeAgo = (iso, language = 'English') => {
  if (!iso) return '';

  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);

  if (diff < 60) return translateText(language, 'Just now');
  if (diff < 3600) return translateText(language, `${Math.floor(diff / 60)} min ago`);
  if (diff < 86400) return translateText(language, `${Math.floor(diff / 3600)} hour ago`);
  if (diff < 172800) return translateText(language, 'Yesterday');
  if (diff < 604800) return translateText(language, `${Math.floor(diff / 86400)} days ago`);

  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

// 250000 -> "PKR 2.5 Lakh", 90000 -> "PKR 90,000"
const formatBudgetPKR = (value) => {
  const n = Number(value);

  if (value === null || value === undefined || value === '' || Number.isNaN(n)) {
    return '-';
  }

  if (n >= 10000000) return `PKR ${Number((n / 10000000).toFixed(2))} Crore`;
  if (n >= 100000) return `PKR ${Number((n / 100000).toFixed(2))} Lakh`;

  return `PKR ${n.toLocaleString('en-US')}`;
};

const mapRow = (row, language = 'English') => {
  const type = String(row.type || 'general').toLowerCase();
  const data = row.data || {};
  const notificationCopy = getNotificationCopy(row);

  let icon = '✦';
  let color = BROWN;

  if (type === 'request_accepted' || data.status === 'accepted') {
    icon = '✓';
    color = GREEN;
  } else if (type === 'request_declined' || data.status === 'declined') {
    icon = '✕';
    color = RED;
  } else if (type === 'payment') {
    icon = 'Rs';
    color = GREEN;
  } else if (type === 'message') {
    icon = '✉';
  } else if (type === 'project_complaint' || type === 'profile_complaint') {
    icon = '⚑';
    color = RED;
  }

  return {
    id: row.id,
    // tabs: Requests / Updates
    type: type.startsWith('request') ? 'Requests' : 'Updates',
    title: translateText(language, notificationCopy.title),
    message: translateText(language, notificationCopy.body),
    createdAt: row.created_at,
    time: timeAgo(row.created_at, language),
    icon,
    color,
    unread: !row.is_read,
    screen: data.screen || null,
    // popup ke liye
    status: data.status || null, // 'accepted' | 'declined'
    requestId: data.request_id || null,
    architectId: data.architect_id || null,
    from: data.from || 'ZameenArt',
    project: data.project_type || '-',
    location: data.location || '-',
    budget: data.budget !== undefined && data.budget !== null ? formatBudgetPKR(data.budget) : '-',
    date: row.created_at
      ? new Date(row.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
      : '',
    clock: row.created_at
      ? new Date(row.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      : '',
  };
};

const Notification = ({ navigation }) => {
  const { theme, darkMode, language } = useTheme();
  const isRTL = language === 'Urdu';
  const [activeTab, setActiveTab] = useState('All');

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userId, setUserId] = useState(null);
  const [selected, setSelected] = useState(null); // popup mein khuli notification
  const [selectedNotificationIds, setSelectedNotificationIds] = useState([]);
  const [deletingSelected, setDeletingSelected] = useState(false);
  const longPressedNotificationId = useRef(null);
  const [chatLoading, setChatLoading] = useState(false);

  const tabs = ['All', 'Requests', 'Updates'];

  // Load this user's notifications
  const fetchNotifications = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setNotifications([]);
        return;
      }

      setUserId(user.id);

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

      setNotifications((data || []).map(row => mapRow(row, language)));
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

  // Realtime: architect accept/decline kare to list mein foran add ho
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`client-notifications-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const newItem = mapRow(payload.new, language);

          setNotifications((prev) =>
            prev.some((n) => n.id === newItem.id) ? prev : [newItem, ...prev]
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, language]);

  const filteredNotifications =
    activeTab === 'All'
      ? notifications
      : notifications.filter(item => item.type === activeTab);

  const unreadCount = notifications.filter(item => item.unread).length;

  const toggleNotificationSelection = (id) => {
    setSelectedNotificationIds(previous =>
      previous.includes(id)
        ? previous.filter(selectedId => selectedId !== id)
        : [...previous, id],
    );
  };

  const deleteSelectedNotifications = async () => {
    if (!userId || selectedNotificationIds.length === 0 || deletingSelected) return;
    const ids = selectedNotificationIds;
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

    setNotifications(previous => previous.filter(item => !ids.includes(item.id)));
    setSelectedNotificationIds([]);
  };

  const confirmDeleteSelected = () => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Delete ${selectedNotificationIds.length} selected notification${selectedNotificationIds.length === 1 ? '' : 's'}?`)) {
        deleteSelectedNotifications();
      }
      return;
    }

    Alert.alert(
      'Delete selected notifications?',
      `Delete ${selectedNotificationIds.length} selected notification${selectedNotificationIds.length === 1 ? '' : 's'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: deleteSelectedNotifications },
      ],
    );
  };

  const markAsRead = async (id) => {
    setNotifications(previous =>
      previous.map(item =>
        item.id === id ? { ...item, unread: false } : item,
      ),
    );

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);

    if (error) console.log('Mark read error:', error.message);
  };

  const markAllAsRead = async () => {
    setNotifications(previous =>
      previous.map(item => ({ ...item, unread: false })),
    );

    if (!userId) return;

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

  const deleteSingleNotification = async (item) => {
    if (!userId) return;
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', item.id)
      .eq('user_id', userId);

    if (error) {
      console.log('Delete notification error:', error.message);
      Alert.alert('Unable to delete notification', error.message);
      return;
    }

    setNotifications(previous => previous.filter(notification => notification.id !== item.id));
    if (selected?.id === item.id) closePopup();
  };

  const confirmDeleteNotification = (item) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('This notification will be removed from your list. Delete it?')) {
        deleteSingleNotification(item);
      }
      return;
    }

    Alert.alert(
      'Delete notification?',
      'This notification will be removed from your list.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteSingleNotification(item),
        },
      ],
    );
  };

  // Notification dabane par popup khulta hai
  const handleNotificationPress = item => {
    if (item.unread) markAsRead(item.id);
    setSelected(item);
  };

  const closePopup = () => setSelected(null);

  // Accepted request: Architect ke sath chat kholo (conversation na ho to bana do)
  const openChat = async () => {
    if (!selected || !userId) return;

    try {
      setChatLoading(true);

      // architect_id notification mein na ho (purani rows) to request se lo
      let architectId = selected.architectId;

      if (!architectId && selected.requestId) {
        const { data: reqRow } = await supabase
          .from('project_requests')
          .select('architect_id')
          .eq('id', selected.requestId)
          .maybeSingle();

        architectId = reqRow?.architect_id || null;
      }

      if (!architectId) {
        Alert.alert('Chat', 'Architect ki details nahi mili.');
        return;
      }

      const [{ data: publicProfile }, { data: accountProfile }, { data: baseProfile }, { data: availableArchitect }] = await Promise.all([
        supabase
          .from('public_profile')
          .select('display_name, profile_image_url')
          .eq('id', architectId)
          .maybeSingle(),
        supabase
          .from('users')
          .select('full_name, surname')
          .eq('id', architectId)
          .maybeSingle(),
        supabase
          .from('profiles')
          .select('avatar_url')
          .eq('id', architectId)
          .maybeSingle(),
        supabase
          .from('available_architects')
          .select('display_name, profile_image_url')
          .eq('id', architectId)
          .maybeSingle(),
      ]);
      const architectName =
        availableArchitect?.display_name ||
        publicProfile?.display_name ||
        [accountProfile?.full_name, accountProfile?.surname].filter(Boolean).join(' ') ||
        (selected.from !== 'ZameenArt' ? selected.from : 'Architect');
      const architectAvatar =
        availableArchitect?.profile_image_url ||
        publicProfile?.profile_image_url ||
        baseProfile?.avatar_url;

      // pehle se conversation hai?
      const { data: existing, error: findError } = await supabase
        .from('conversations')
        .select('id')
        .or(
          `and(user1.eq.${userId},user2.eq.${architectId}),and(user1.eq.${architectId},user2.eq.${userId})`
        )
        .limit(1)
        .maybeSingle();

      if (findError) throw findError;

      let conversationId = existing?.id;

      if (!conversationId) {
        const { data: created, error: createError } = await supabase
          .from('conversations')
          .insert({ user1: userId, user2: architectId })
          .select('id')
          .single();

        if (createError) throw createError;
        conversationId = created.id;
      }

      closePopup();

      navigation.navigate('MessageScreen', {
        conversationId,
        otherUserId: architectId,
        userName: architectName,
        userAvatar: architectAvatar,
      });
    } catch (err) {
      console.log('Open chat error:', err);
      Alert.alert('Unable to open chat', err.message || 'Please try again.');
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, darkMode && { backgroundColor: theme.background }]}>
      <StatusBar
        backgroundColor={darkMode ? theme.background : "#FFFCFA"}
        barStyle={darkMode ? "light-content" : "dark-content"}
      />

      {/* Header */}
      <View style={[styles.header, isRTL && styles.rowRTL, darkMode && { backgroundColor: theme.background }]}>
        <TouchableOpacity
          style={[styles.backButton, darkMode && { backgroundColor: theme.card }]}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backArrow}>{isRTL ? '›' : '‹'}</Text>
        </TouchableOpacity>

        <View style={[styles.headerTitleContainer, isRTL && styles.headerTitleContainerRTL]}>
          <Text style={styles.headerTitle}>Notifications</Text>
          <Text style={styles.headerSubtitle}>
            Stay updated with your projects
          </Text>
        </View>

        <View style={styles.headerRight}>
          {unreadCount > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{unreadCount}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Notification Summary */}
      <View style={[styles.summaryCard, isRTL && styles.rowRTL, darkMode && { backgroundColor: theme.card }]}>
        <View style={[styles.summaryIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
          <Text style={styles.summaryIconText}>♧</Text>
        </View>

        <View style={[styles.summaryContent, isRTL && styles.summaryContentRTL]}>
          <Text style={styles.summaryTitle}>
            {unreadCount > 0 ? 'New updates for you' : "You're all caught up!"}
          </Text>
          <Text style={styles.summarySubtitle}>
            {unreadCount > 0
              ? `You have ${unreadCount} unread notifications.`
              : 'You have no unread notifications.'}
          </Text>
        </View>

        <Text style={styles.summaryArrow}>{isRTL ? '‹' : '›'}</Text>
      </View>

      {/* Tabs */}
      <View style={[styles.tabContainer, isRTL && styles.rowRTL]}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tab,
              activeTab === tab && styles.activeTab,
              darkMode && activeTab !== tab && { backgroundColor: theme.cardMuted },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab && styles.activeTabText,
              ]}
            >
              {tab}
            </Text>

            {tab === 'All' && unreadCount > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Mark All Read */}
      <View style={[styles.sectionHeader, isRTL && styles.rowRTL]}>
        <Text style={styles.sectionTitle}>
          {activeTab === 'All' ? 'Recent Activity' : activeTab}
        </Text>

        {selectedNotificationIds.length === 0 && <TouchableOpacity onPress={markAllAsRead} disabled={unreadCount === 0}>
          <Text style={[styles.markReadText, unreadCount === 0 && { color: '#B4A69A' }]}>
            Mark all as read
          </Text>
        </TouchableOpacity>}
      </View>

      {selectedNotificationIds.length > 0 && (
        <View style={[styles.selectionToolbar, isRTL && styles.rowRTL]}>
          <TouchableOpacity onPress={() => setSelectedNotificationIds([])}>
            <Text style={styles.markReadText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.selectionCount}>{selectedNotificationIds.length} selected</Text>
          <TouchableOpacity onPress={confirmDeleteSelected} disabled={deletingSelected} style={[styles.selectionDeleteButton, isRTL && styles.rowRTL]}>
            {deletingSelected ? <ActivityIndicator size="small" color="#A34B43" /> : <Ionicons name="trash-outline" size={18} color="#A34B43" />}
            <Text style={styles.selectionDeleteText}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Notifications List */}
      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#6D4D35" />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchNotifications(true)}
              tintColor="#6D4D35"
              colors={['#6D4D35']}
            />
          }
        >
          {filteredNotifications.length > 0 ? (
            filteredNotifications.map(item => (
              (() => {
                const isSelected = selectedNotificationIds.includes(item.id);
                return (
              <View
                key={item.id}
                style={[
                  styles.notificationCard,
                  isRTL && styles.rowRTL,
                  item.unread && styles.unreadCard,
                  darkMode && { backgroundColor: item.unread ? theme.cardMuted : theme.card, borderColor: theme.border },
                  isSelected && styles.selectedNotificationCard,
                ]}
              >
                <TouchableOpacity
                  style={[styles.notificationMain, isRTL && styles.rowRTL]}
                  activeOpacity={0.75}
                  delayLongPress={500}
                  onLongPress={() => {
                    longPressedNotificationId.current = item.id;
                    toggleNotificationSelection(item.id);
                  }}
                  onPress={() => {
                    if (longPressedNotificationId.current === item.id) {
                      longPressedNotificationId.current = null;
                      return;
                    }
                    if (selectedNotificationIds.length > 0) toggleNotificationSelection(item.id);
                    else handleNotificationPress(item);
                  }}
                >
                <View
                  style={[
                    styles.notificationIcon,
                    { backgroundColor: item.color + '18' },
                  ]}
                >
                  <Text style={[styles.iconText, { color: item.color }]}>
                    {item.icon}
                  </Text>
                </View>

                <View style={[styles.notificationContent, isRTL && styles.notificationContentRTL]}>
                  <View style={styles.titleRow}>
                    <Text style={styles.notificationTitle}>
                      {item.title}
                    </Text>

                    {item.unread && <View style={styles.unreadDot} />}
                  </View>

                  <Text style={styles.notificationMessage}>
                    {item.message}
                  </Text>

                  <View style={[styles.bottomRow, isRTL && styles.rowRTL]}>
                    <Text style={styles.timeText}>{item.time}</Text>

                    {item.screen && (
                      <Text style={styles.viewDetails}>
                        View Details →
                      </Text>
                    )}
                  </View>
                </View>
                <Ionicons name={isSelected ? 'checkmark-circle' : 'chevron-forward'} size={19} color={isSelected ? '#6D4D35' : '#999'} />
                </TouchableOpacity>
                {selectedNotificationIds.length === 0 && <TouchableOpacity
                  style={[styles.singleDeleteButton, isRTL && styles.singleDeleteButtonRTL]}
                  accessibilityRole="button"
                  accessibilityLabel="Delete notification"
                  onPress={() => confirmDeleteNotification(item)}
                >
                  <Ionicons name="trash-outline" size={18} color="#A34B43" />
                </TouchableOpacity>}
              </View>
                );
              })()
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>♧</Text>
              <Text style={styles.emptyTitle}>No Notifications</Text>
              <Text style={styles.emptyMessage}>
                You don&apos;t have any notifications in this category.
              </Text>
            </View>
          )}

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              You&apos;re up to date with ZameenArt
            </Text>
          </View>
        </ScrollView>
      )}

      {/* =====================================================
          NOTIFICATION POPUP (accepted / rejected / other)
      ===================================================== */}
      <Modal
        visible={!!selected}
        transparent
        animationType="fade"
        onRequestClose={closePopup}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, darkMode && { backgroundColor: theme.card }]}>
            {selected && (
              <>
                <View style={styles.modalHeader}>
                  <View style={[styles.modalIcon, { backgroundColor: selected.color + '18' }]}>
                    <Text style={[styles.modalIconText, { color: selected.color }]}>
                      {selected.icon}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.closeButton, darkMode && { backgroundColor: theme.cardMuted }]}
                    onPress={closePopup}
                  >
                    <Text style={styles.closeText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.modalTitle}>{selected.title}</Text>

                {selected.status && (
                  <View style={[styles.statusPill, { backgroundColor: selected.color + '18' }]}>
                    <Text style={[styles.statusPillText, { color: selected.color }]}>
                      {selected.status === 'accepted' ? 'Request Accepted' : 'Request Rejected'}
                    </Text>
                  </View>
                )}

                <View style={[styles.messageBox, darkMode && { backgroundColor: theme.cardMuted }]}>
                  <Text style={styles.messageText}>{selected.message}</Text>
                </View>

                {selected.status && (
                  <View style={styles.infoContainer}>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Architect</Text>
                      <Text style={styles.infoValue}>{selected.from}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Project</Text>
                      <Text style={styles.infoValue}>{selected.project}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Location</Text>
                      <Text style={styles.infoValue}>{selected.location}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Budget</Text>
                      <Text style={styles.infoValue}>{selected.budget}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Received</Text>
                      <Text style={styles.infoValue}>
                        {selected.date} • {selected.clock}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Accepted -> Chat button */}
                {selected.status === 'accepted' && (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    activeOpacity={0.8}
                    disabled={chatLoading}
                    onPress={openChat}
                  >
                    {chatLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.primaryButtonText}>Chat with Architect</Text>
                    )}
                  </TouchableOpacity>
                )}

                {/* Rejected -> doosra architect dhoondo */}
                {selected.status === 'declined' && (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    activeOpacity={0.8}
                    onPress={() => {
                      closePopup();
                      navigation.navigate('SearchArchitect');
                    }}
                  >
                    <Text style={styles.primaryButtonText}>Find Another Architect</Text>
                  </TouchableOpacity>
                )}

                {/* Baqi types */}
                {!selected.status && selected.screen && (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    activeOpacity={0.8}
                    onPress={() => {
                      closePopup();
                      navigation.navigate(selected.screen);
                    }}
                  >
                    <Text style={styles.primaryButtonText}>View Details</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.secondaryButton} onPress={closePopup}>
                  <Text style={styles.secondaryButtonText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default Notification;

const styles = StyleSheet.create({
  rowRTL: {
    flexDirection: 'row-reverse',
  },

  headerTitleContainerRTL: {
    marginLeft: 0,
    marginRight: 13,
    alignItems: 'flex-end',
  },

  summaryContentRTL: {
    marginLeft: 0,
    marginRight: 13,
    alignItems: 'flex-end',
  },

  notificationContentRTL: {
    marginLeft: 0,
    marginRight: 12,
    alignItems: 'flex-end',
  },

  singleDeleteButtonRTL: {
    marginLeft: 0,
    marginRight: 8,
  },

  container: {
    flex: 1,
    backgroundColor: '#FFFCFA',
  },

  header: {
    marginTop: 35,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 20,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#F3EAE2',
    justifyContent: 'center',
    alignItems: 'center',
  },

  backArrow: {
    fontSize: 34,
    color: '#6D4D35',
    marginTop: -5,
  },

  headerTitleContainer: {
    flex: 1,
    marginLeft: 13,
  },

  headerTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#6D4D35',
  },

  headerSubtitle: {
    fontSize: 12,
    color: '#99918A',
    marginTop: 3,
  },

  headerRight: {
    width: 35,
    alignItems: 'flex-end',
  },

  countBadge: {
    backgroundColor: '#A26E4F',
    minWidth: 25,
    height: 25,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },

  countText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },

  summaryCard: {
    backgroundColor: '#F3EAE2',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },

  summaryIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: '#6D4D35',
    justifyContent: 'center',
    alignItems: 'center',
  },

  summaryIconText: {
    color: '#FFFFFF',
    fontSize: 25,
  },

  summaryContent: {
    flex: 1,
    marginLeft: 13,
  },

  summaryTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#6D4D35',
  },

  summarySubtitle: {
    fontSize: 11,
    color: '#8B796B',
    marginTop: 4,
  },

  summaryArrow: {
    fontSize: 25,
    color: '#6D4D35',
  },

  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    backgroundColor: '#F3EAE2',
    borderRadius: 12,
    padding: 5,
    marginBottom: 22,
  },

  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 9,
  },

  activeTab: {
    backgroundColor: '#6D4D35',
  },

  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8B796B',
  },

  activeTabText: {
    color: '#FFFFFF',
  },

  tabBadge: {
    backgroundColor: '#A26E4F',
    borderRadius: 10,
    paddingHorizontal: 5,
    paddingVertical: 2,
    marginLeft: 5,
  },

  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: 'bold',
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 13,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#6D4D35',
  },

  markReadText: {
    fontSize: 11,
    color: '#A26E4F',
    fontWeight: '600',
  },

  selectionToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },

  selectionCount: {
    color: '#6D4D35',
    fontSize: 12,
    fontWeight: '600',
  },

  selectionDeleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  selectionDeleteText: {
    color: '#A34B43',
    fontSize: 13,
    fontWeight: '700',
  },

  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  notificationCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F0E9E3',
  },

  selectedNotificationCard: {
    borderColor: '#6D4D35',
    borderWidth: 2,
    backgroundColor: '#F3EDE8',
  },

  notificationMain: {
    flex: 1,
    flexDirection: 'row',
  },

  singleDeleteButton: {
    width: 36,
    height: 38,
    marginLeft: 8,
    borderRadius: 12,
    backgroundColor: '#FBEFED',
    alignItems: 'center',
    justifyContent: 'center',
  },

  unreadCard: {
    backgroundColor: '#FDF8F3',
    borderColor: '#E8D8C9',
  },

  notificationIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },

  iconText: {
    fontSize: 20,
    fontWeight: 'bold',
  },

  notificationContent: {
    flex: 1,
    marginLeft: 12,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  notificationTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: 'bold',
    color: '#49382C',
  },

  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: '#A26E4F',
    marginLeft: 8,
  },

  notificationMessage: {
    fontSize: 11,
    color: '#81766E',
    lineHeight: 18,
    marginTop: 6,
  },

  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },

  timeText: {
    fontSize: 10,
    color: '#A69A90',
  },

  viewDetails: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#A26E4F',
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },

  emptyIcon: {
    fontSize: 45,
    color: '#A26E4F',
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#6D4D35',
    marginTop: 15,
  },

  emptyMessage: {
    fontSize: 12,
    color: '#99918A',
    textAlign: 'center',
    marginTop: 7,
    paddingHorizontal: 30,
  },

  footer: {
    alignItems: 'center',
    paddingVertical: 20,
  },

  footerText: {
    color: '#B4A69A',
    fontSize: 11,
  },

  // ======================================================
  // POPUP
  // ======================================================

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },

  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    maxHeight: '88%',
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  modalIcon: {
    width: 55,
    height: 55,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalIconText: {
    fontSize: 26,
    fontWeight: 'bold',
  },

  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3EAE2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  closeText: {
    fontSize: 16,
    color: '#6D4D35',
    fontWeight: 'bold',
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#49382C',
    marginTop: 15,
  },

  statusPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginTop: 8,
  },

  statusPillText: {
    fontSize: 12,
    fontWeight: 'bold',
  },

  messageBox: {
    backgroundColor: '#FDF8F3',
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
  },

  messageText: {
    color: '#5F544C',
    fontSize: 14,
    lineHeight: 21,
  },

  infoContainer: {
    marginTop: 14,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0E9E3',
  },

  infoLabel: {
    color: '#99918A',
    fontSize: 12,
  },

  infoValue: {
    color: '#49382C',
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: 12,
  },

  primaryButton: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#6D4D35',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  secondaryButton: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6D4D35',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },

  secondaryButtonText: {
    color: '#6D4D35',
    fontSize: 14,
    fontWeight: '600',
  },
});
