import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Image,
  StatusBar,
  Modal,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import Alert from "../utils/LocalizedAlert";
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '@/Supabase';
import Text from './ThemedText';
//import { setProfileCompleted } from '../../redux/Slices/HomeDataSlice';

/* =========================================================
   SUPABASE TABLES (expected schema)
   ---------------------------------------------------------
   architect_profile : id (uuid), profile_completed (bool),
                       city (text), country (text), avatar_url (text)

   project_requests  : id, title, client_name, location,
                       budget (numeric, PKR), icon (text),
                       project_type, plot_size, floors,
                       bedrooms, bathrooms, deadline,
                       description, requirements,
                       status ('pending' | 'accepted' | 'completed'),
                       architect_id (uuid, null jab tak accept na ho),
                       created_at (timestamptz default now())

   rejected_requests : id, request_id, architect_id, created_at

   outgoing_payments : architect_id, amount, status, received_at,
                       sent_at, created_at

   notifications     : id, user_id, is_read (bool), created_at

   Realtime: project_requests table par Realtime ON karein.
   ========================================================= */

// =========================================================
// HELPERS
// =========================================================

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  if (hour < 21) return 'Good Evening';
  return 'Good Night';
};

const timeAgo = (dateString) => {
  if (!dateString) return '';
  const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateString).toLocaleDateString();
};

const formatPKR = (amount) => {
  const n = Number(amount) || 0;
  return `PKR ${n.toLocaleString('en-PK')}`;
};

const formatBudget = (amount) => {
  const n = Number(amount) || 0;
  if (n >= 100000) {
    const lakh = n / 100000;
    return `PKR ${Number.isInteger(lakh) ? lakh : lakh.toFixed(1)} Lakh`;
  }
  return `PKR ${n.toLocaleString('en-PK')}`;
};

// =========================================================
// CLIENT NAME CONFIG  (apni table ke hisaab se badal lein)
// project_requests.client_id  ->  CLIENT_TABLE.id
// =========================================================
const CLIENT_TABLE = 'client_profile';
const CLIENT_NAME_COLUMN = 'full_name';
const REQUEST_CLIENT_FK = 'client_id';

// =========================================================
// NOTIFICATION CONFIG  (apni table ke hisaab se badal lein)
// Recent Requests = client ki taraf se aayi hui notifications
// =========================================================
const NOTIF_TABLE = 'notifications';
const NOTIF_USER_COL = 'user_id'; // jis architect ko notification gayi
const NOTIF_TYPE_COL = 'type'; // notification ki type
const NOTIF_REQUEST_TYPE = 'project_request'; // client request wali type
const NOTIF_REQUEST_ID_COL = 'request_id'; // project_requests.id

// DB row -> UI object
const isGenericClientName = (value) =>
  !value || ['client', 'a client', 'unknown'].includes(String(value).trim().toLowerCase());

const getNotificationSender = (notification) => {
  const storedName =
    notification?.data?.from ||
    notification?.data?.client_name ||
    notification?.data?.clientName ||
    notification?.data?.sender_name;
  if (!isGenericClientName(storedName)) return String(storedName).trim();

  const message = String(notification?.body || '').trim();
  const englishMatch = message.match(/^(.+?)\s+(?:has\s+)?sent\b/i);
  const romanUrduMatch = message.match(/^(.+?)\s+(?:ny|ne)\s+request\b/i);
  const extractedName = (englishMatch?.[1] || romanUrduMatch?.[1] || '').trim();
  return isGenericClientName(extractedName) ? '' : extractedName;
};

const mapRequest = (row, clientMap = {}) => ({
  id: String(row.id),
  notificationId: row._notificationId,
  isRead: row._isRead,
  // project type hi project ka title hai
  title: row.project_type || row.title || 'Untitled Project',
  clientName:
    [row.client_name, row._notificationClientName, clientMap[String(row[REQUEST_CLIENT_FK])]]
      .find((name) => !isGenericClientName(name)) || 'Client',
  location: row.location || '-',
  budget: formatBudget(row.budget),
  serviceAmount: row.service_amount == null ? null : formatBudget(row.service_amount),
  requestedServices: Array.isArray(row.requested_services) ? row.requested_services : [],
  serviceAreaMarla: row.service_area_marla == null ? null : Number(row.service_area_marla),
  time: timeAgo(row._notifCreatedAt || row.created_at),
  icon: row.icon || 'home-outline',
  projectType: row.project_type || '-',
  plotSize: row.plot_size || '-',
  floors: row.floors || '-',
  bedrooms: row.bedrooms || 'N/A',
  bathrooms: row.bathrooms || 'N/A',
  deadline: row.deadline || '-',
  description: row.description || 'No description provided.',
  requirements: row.requirements || 'No requirements provided.',
});

const Freelancer = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();

  // =====================================================
  // REDUX USER DATA (from "home" slice)
  // =====================================================
  const homeData = useSelector((state) => state.home);
  const userId = homeData?.user?.id; // Supabase auth user id
  const role = homeData?.role; // 'client' or 'architect'

  const [checkingProfile, setCheckingProfile] = useState(true);
  const [showCompletePopup, setShowCompletePopup] = useState(false);

  // =====================================================
  // DYNAMIC DASHBOARD STATE
  // =====================================================
  const [requests, setRequests] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [profileInfo, setProfileInfo] = useState({
    display_name: '',
    city: '',
    country: '',
    avatar_url: '',
  });
  const [earnings, setEarnings] = useState({
    totalReceived: 0,
    thisMonth: 0,
    lastMonth: 0,
  });
  const [stats, setStats] = useState({ ongoing: 0, completed: 0 });
  const [unreadCount, setUnreadCount] = useState(0);

  // =====================================================
  // CHECK IF ARCHITECT PROFILE IS COMPLETE
  // =====================================================
  useEffect(() => {
    let popupTimer;

    const checkProfile = async () => {
      if (role !== 'architect' || !userId) {
        setCheckingProfile(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('architect_profile')
          .select('profile_completed')
          .eq('id', userId)
          .maybeSingle();

        if (error) {
          console.log('Profile check error:', error.message);
          setCheckingProfile(false);
          return;
        }

        const isComplete = data !== null && data.profile_completed === true;

        if (typeof setProfileCompleted === 'function') {
          dispatch(setProfileCompleted(isComplete));
        }

        if (!isComplete) {
          const popupSeenKey = `architect_profile_popup_seen_${userId}`;
          const popupWasSeen = await AsyncStorage.getItem(popupSeenKey);
          if (!popupWasSeen) {
            popupTimer = setTimeout(() => {
              setShowCompletePopup(true);
            }, 1000);
          }
        } else {
          setShowCompletePopup(false);
        }

        setCheckingProfile(false);
      } catch (err) {
        console.log('Unexpected error while checking profile:', err);
        setCheckingProfile(false);
      }
    };

    checkProfile();

    return () => {
      if (popupTimer) clearTimeout(popupTimer);
    };
  }, [userId, role]);

  // =====================================================
  // FETCH ALL DASHBOARD DATA
  // =====================================================
  const fetchDashboard = useCallback(async () => {
    if (!userId || role !== 'architect') {
      setLoadingData(false);
      return;
    }

    try {
      setLoadError(null);

      const now = new Date();
      const startThisMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const startLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();

      const [
        incomingReqRes,
        reqNotifRes,
        rejRes,
        profRes,
        publicProfRes,
        accountProfRes,
        payoutEarningsRes,
        ongoingRes,
        completedRes,
        notifRes,
      ] = await Promise.all([
        // Pending client requests are stored directly against the architect.
        supabase
          .from('project_requests')
          .select('*')
          .eq('architect_id', userId)
          .eq('status', 'pending')
          .eq('payment_status', 'approved')
          .order('created_at', { ascending: false }),

        // Notification rows are optional; use them for unread state when present.
        supabase
          .from(NOTIF_TABLE)
          .select('*')
          .eq(NOTIF_USER_COL, userId)
          .eq(NOTIF_TYPE_COL, NOTIF_REQUEST_TYPE)
          .order('created_at', { ascending: false }),

        // jo requests is architect ne reject ki hain
        supabase.from('rejected_requests').select('request_id').eq('architect_id', userId),

        // profile (city / avatar)
        supabase
          .from('architect_profile')
          .select('profile_image_url')
          .eq('id', userId)
          .maybeSingle(),

        // Profile editor ka latest city aur photo
        supabase
          .from('public_profile')
          .select('display_name, city, profile_image_url')
          .eq('id', userId)
          .maybeSingle(),

        // Signup ka asli naam users table mein save hota hai
        supabase
          .from('users')
          .select('full_name, surname')
          .eq('id', userId)
          .maybeSingle(),

        // Confirmed architect payouts are the source of earned income.
        supabase
          .from('outgoing_payments')
          .select('amount, status, received_at, sent_at, created_at')
          .eq('architect_id', userId)
          .order('created_at', { ascending: false }),

        // ongoing projects count
        supabase
          .from('project_requests')
          .select('id', { count: 'exact', head: true })
          .eq('architect_id', userId)
          .eq('status', 'accepted'),

        // completed projects count
        supabase
          .from('project_requests')
          .select('id', { count: 'exact', head: true })
          .eq('architect_id', userId)
          .eq('status', 'completed'),

        // unread notifications count
        supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('is_read', false),
      ]);

      // Profile editor ki city / photo aur signup ka account name
      const accountName = [accountProfRes.data?.full_name, accountProfRes.data?.surname]
        .filter(Boolean)
        .join(' ');
      const metadata = homeData?.user?.user_metadata || {};
      const metadataName = [metadata.full_name, metadata.surname].filter(Boolean).join(' ');
      setProfileInfo({
        display_name:
          publicProfRes.data?.display_name ||
          accountName ||
          metadataName ||
          homeData?.name ||
          '',
        city: publicProfRes.data?.city || '',
        country: '',
        avatar_url:
          publicProfRes.data?.profile_image_url ||
          profRes.data?.profile_image_url ||
          '',
      });

      if (incomingReqRes.error) throw incomingReqRes.error;
      if (payoutEarningsRes.error) throw payoutEarningsRes.error;

      // Requests (rejected wali nikaal kar); notification rows sirf read state ke liye.
      const rejectedIds = new Set((rejRes.data || []).map((r) => String(r.request_id)));
      const requestNotifications = reqNotifRes.data || [];
      const notificationsByRequestId = new Map();
      requestNotifications.forEach((notification) => {
        const requestId =
          notification[NOTIF_REQUEST_ID_COL] ||
          notification.data?.request_id ||
          notification.data?.project_request_id;
        if (requestId && !notificationsByRequestId.has(String(requestId))) {
          notificationsByRequestId.set(String(requestId), notification);
        }
      });

      const visibleRows = (incomingReqRes.data || [])
        .filter((request) => !rejectedIds.has(String(request.id)))
        .map((request) => {
          const notification = notificationsByRequestId.get(String(request.id));
          return {
            ...request,
            _notificationId: notification?.id,
            _notifCreatedAt: notification?.created_at,
            _isRead: notification ? notification.is_read === true : true,
            _notificationClientName: getNotificationSender(notification),
          };
        });

      // Clients ke naam (client table se)
      const clientIds = [
        ...new Set(visibleRows.map((r) => r[REQUEST_CLIENT_FK]).filter(Boolean)),
      ];
      const clientMap = {};
      const saveClientName = (id, candidate) => {
        const name = String(candidate || '').trim();
        if (id && !isGenericClientName(name) && isGenericClientName(clientMap[String(id)])) {
          clientMap[String(id)] = name;
        }
      };
      if (clientIds.length > 0) {
        const [clientsResult, accountResult, publicResult, profilesResult] = await Promise.all([
          supabase.from(CLIENT_TABLE).select(`id, ${CLIENT_NAME_COLUMN}`).in('id', clientIds),
          supabase.from('users').select('id, full_name, surname').in('id', clientIds),
          supabase.from('public_profile').select('id, display_name').in('id', clientIds),
          supabase.from('profiles').select('id, name').in('id', clientIds),
        ]);

        (clientsResult.data || []).forEach((client) => saveClientName(client.id, client[CLIENT_NAME_COLUMN]));
        (accountResult.data || []).forEach((client) => {
          saveClientName(client.id, [client.full_name, client.surname].filter(Boolean).join(' '));
        });
        (publicResult.data || []).forEach((client) => saveClientName(client.id, client.display_name));
        (profilesResult.data || []).forEach((client) => saveClientName(client.id, client.name));

        [clientsResult, accountResult, publicResult, profilesResult]
          .filter((result) => result.error)
          .forEach((result) => console.log('Client name source unavailable:', result.error.message));

      }

      setRequests(visibleRows.map((row) => mapRequest(row, clientMap)));

      // Earnings total includes every confirmed Admin payout; monthly figures
      // remain available for the month-over-month comparison below.
      let totalReceived = 0;
      let thisMonth = 0;
      let lastMonth = 0;
      (payoutEarningsRes.data || []).forEach((e) => {
        if (String(e.status || '').toLowerCase() !== 'received') return;
        const amt = Number(e.amount) || 0;
        totalReceived += amt;
        const receivedAt = e.received_at || e.sent_at || e.created_at;
        if (!receivedAt || receivedAt < startLastMonth) return;
        if (receivedAt >= startThisMonth) thisMonth += amt;
        else lastMonth += amt;
      });
      setEarnings({ totalReceived, thisMonth, lastMonth });

      // Stats
      setStats({
        ongoing: ongoingRes.count || 0,
        completed: completedRes.count || 0,
      });

      // Notifications
      setUnreadCount(notifRes.count || 0);
    } catch (err) {
      console.log('Dashboard fetch error:', err?.message || err);
      setLoadError('Data load nahi ho saka. Neeche kheench kar dobara try karein.');
    } finally {
      setLoadingData(false);
      setRefreshing(false);
    }
  }, [userId, role]);

  // pehli dafa load
  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // =====================================================
  // REALTIME: naya request aate hi list update
  // =====================================================
  useEffect(() => {
    if (!userId || role !== 'architect') return;

    const channel = supabase
      .channel(`architect-dashboard-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'project_requests' },
        () => fetchDashboard()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => fetchDashboard()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, role, fetchDashboard]);

  // Screen par wapas aane par refresh (e.g. CompleteProfile ke baad)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchDashboard();
    });
    return unsubscribe;
  }, [navigation, fetchDashboard]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboard();
  };

  // =====================================================
  // ACCEPT / REJECT
  // =====================================================
  const handleAccept = async () => {
    if (!selectedRequest || !userId) return;

    try {
      setActionLoading(true);

      // sirf tab accept ho jab abhi bhi pending ho (koi aur pehle na le gaya ho)
      const { data, error } = await supabase
        .from('project_requests')
        .update({
          status: 'accepted',
          accepted_at: new Date().toISOString(),
          architect_id: userId,
          architect_response_status: 'accepted',
          architect_response_at: new Date().toISOString(),
        })
        .eq('id', selectedRequest.id)
        .eq('status', 'pending')
        .eq('payment_status', 'approved')
        .select('id');

      if (error) throw error;

      if (!data || data.length === 0) {
        Alert.alert('Not available', 'Ye request ab available nahi hai.');
      } else {
        Alert.alert('Accepted', 'Request accept ho gayi hai.');
      }

      setDetailModalVisible(false);
      fetchDashboard();
    } catch (err) {
      console.log('Accept error:', err?.message || err);
      Alert.alert('Error', 'Request accept nahi ho saki. Dobara try karein.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest || !userId) return;

    try {
      setActionLoading(true);

      const { data: updatedRows, error: requestError } = await supabase.from('project_requests')
        .update({ payment_status: 'refund_pending' })
        .eq('id', selectedRequest.id)
        .eq('architect_id', userId)
        .eq('status', 'pending')
        .eq('payment_status', 'approved')
        .select('id');
      if (requestError) throw requestError;
      if (!updatedRows?.length) throw new Error('This request is no longer available.');

      const { error } = await supabase.from('rejected_requests').insert({
        request_id: selectedRequest.id,
        architect_id: userId,
      });

      if (error) throw error;

      // foran list se hata do
      setRequests((prev) => prev.filter((r) => r.id !== selectedRequest.id));
      setDetailModalVisible(false);
    } catch (err) {
      console.log('Reject error:', err?.message || err);
      Alert.alert('Error', err?.message || 'Request reject nahi ho saki. Dobara try karein.');
    } finally {
      setActionLoading(false);
    }
  };

  // =====================================================
  // UI STATES
  // =====================================================
  const [showAllRequests, setShowAllRequests] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  const visibleRequests = showAllRequests ? requests : requests.slice(0, 3);

  const openRequestDetails = async (item) => {
    setSelectedRequest(item);
    setDetailModalVisible(true);

    // notification ko read mark karo
    if (item.notificationId && !item.isRead) {
      setRequests((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, isRead: true } : r))
      );
      setUnreadCount((c) => Math.max(0, c - 1));

      const { error } = await supabase
        .from(NOTIF_TABLE)
        .update({ is_read: true })
        .eq('id', item.notificationId);

      if (error) console.log('Mark read error:', error.message);
    }
  };

  const locationLabel =
    [profileInfo.city, profileInfo.country].filter(Boolean).join(', ') || 'Location not set';

  // =====================================================
  // LOADER WHILE CHECKING PROFILE
  // =====================================================
  if (checkingProfile) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.loaderContainer]}>
        <ActivityIndicator size="large" color="#6D4D35" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#3E2723" />

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#6D4D35"
            colors={['#6D4D35']}
          />
        }
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={styles.brand}>
              <Image
                source={require('../../assets/images/logo.png')}
                style={styles.headerLogo}
                resizeMode="contain"
              />
              <Text style={styles.brandName}>ameenArt</Text>
            </View>

            <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.notificationButton}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Ionicons name="notifications-outline" size={22} color="#6D4D35" />
              {unreadCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.profileButton} activeOpacity={0.7}>
              <Image
                source={{
                  uri:
                    profileInfo.avatar_url ||
                    homeData?.avatar_url ||
                    'https://i.pravatar.cc/150?img=12',
                }}
                style={styles.profileImage}
              />
            </TouchableOpacity>
            </View>
          </View>

          <View style={styles.headerInfo}>
            <Text style={styles.welcomeText}>{getGreeting()}</Text>
            <Text style={styles.userName} numberOfLines={1} adjustsFontSizeToFit>
              {profileInfo.display_name || homeData?.name || 'Architect'}
            </Text>
            {!!(profileInfo.display_name || homeData?.name) && (
              <Text style={styles.userRole}>Architect</Text>
            )}
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={14} color="#D7C9C3" />
              <Text style={styles.locationText}>{locationLabel}</Text>
            </View>
          </View>
        </View>

        {/* EARNING CARD */}
        <View style={styles.earningCard}>
          <View>
            <Text style={styles.earningTitle}>Total Earnings</Text>
            <Text style={styles.earningAmount}>{formatPKR(earnings.totalReceived)}</Text>
            <View style={styles.growthRow}>
              <Text style={[styles.growthText, { color: '#867772', marginLeft: 0 }]}>
                Received from Admin payouts
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.detailsButton}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Earning')}
          >
            <Text style={styles.detailsText}>View Details</Text>
            <Ionicons name="chevron-forward" size={14} color="#6D4D35" />
          </TouchableOpacity>
        </View>

        {/* STATS */}
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <View style={styles.statIconCircle}>
              <Ionicons name="mail-unread-outline" size={18} color="#6D4D35" />
            </View>
            <Text style={styles.statNumber}>{requests.length}</Text>
            <Text style={styles.statTitle}>Requests</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statBox}>
            <View style={styles.statIconCircle}>
              <Ionicons name="time-outline" size={18} color="#6D4D35" />
            </View>
            <Text style={styles.statNumber}>{stats.ongoing}</Text>
            <Text style={styles.statTitle}>Ongoing</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statBox}>
            <View style={styles.statIconCircle}>
              <Ionicons name="checkmark-done-outline" size={18} color="#6D4D35" />
            </View>
            <Text style={styles.statNumber}>{stats.completed}</Text>
            <Text style={styles.statTitle}>Completed</Text>
          </View>
        </View>

        {/* REQUEST SECTION */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              {showAllRequests ? 'All Requests' : 'Recent Requests'}
            </Text>
            <Text style={styles.sectionSubtitle}>
              Latest project requests from clients
            </Text>
          </View>

          {requests.length > 3 && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setShowAllRequests(!showAllRequests)}
            >
              <Text style={styles.seeAll}>
                {showAllRequests ? 'Show Less' : 'See All'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* REQUEST LIST */}
        {loadingData ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="small" color="#6D4D35" />
            <Text style={[styles.emptyText, { marginTop: 10 }]}>Loading requests...</Text>
          </View>
        ) : loadError ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons name="cloud-offline-outline" size={33} color="#6D4D35" />
            </View>
            <Text style={styles.emptyTitle}>Something went wrong</Text>
            <Text style={styles.emptyText}>{loadError}</Text>
          </View>
        ) : requests.length > 0 ? (
          visibleRequests.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.requestCard}
              activeOpacity={0.7}
              onPress={() => openRequestDetails(item)}
            >
              <View style={styles.projectIcon}>
                <Ionicons name={item.icon} size={24} color="#6D4D35" />
              </View>

              <View style={styles.requestInfo}>
                <Text style={styles.projectTitle}>{item.title}</Text>
                <Text style={styles.requestClient}>
                  {isGenericClientName(item.clientName) ? 'Client' : `${item.clientName} sent a request`}
                </Text>

                <View style={styles.smallInfoRow}>
                  <Ionicons name="location-outline" size={12} color="#8E817C" />
                  <Text style={styles.clientName}>{item.location}</Text>
                </View>

                <Text style={styles.budget}>{item.budget}</Text>
              </View>

              <View style={styles.requestRight}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {!item.isRead && <View style={styles.unreadDot} />}
                  <Text style={styles.timeText}>{item.time}</Text>
                </View>
                <View style={styles.arrowCircle}>
                  <Ionicons name="chevron-forward" size={17} color="#6D4D35" />
                </View>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons name="file-tray-outline" size={33} color="#6D4D35" />
            </View>
            <Text style={styles.emptyTitle}>No Requests Available</Text>
            <Text style={styles.emptyText}>
              New project requests will appear here when clients send them.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* REQUEST DETAIL MODAL */}
      <Modal
        visible={detailModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalSmallTitle}>PROJECT REQUEST</Text>
                <Text style={styles.modalTitle}>{selectedRequest?.title}</Text>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                activeOpacity={0.7}
                onPress={() => setDetailModalVisible(false)}
              >
                <Ionicons name="close" size={21} color="#6D4D35" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.clientBox}>
                <View style={styles.clientAvatar}>
                  <Ionicons name="person-outline" size={22} color="#FFFFFF" />
                </View>

                <View>
                  <Text style={styles.modalClientName}>
                    {selectedRequest?.clientName}
                  </Text>
                  <Text style={styles.modalLocation}>
                    {selectedRequest?.location}
                  </Text>
                </View>
              </View>

              <View style={styles.infoGrid}>
                <DetailBox
                  icon="business-outline"
                  title="Project Type"
                  value={selectedRequest?.projectType}
                />
                <DetailBox
                  icon="resize-outline"
                  title="Plot Size"
                  value={selectedRequest?.plotSize}
                />
                <DetailBox
                  icon="layers-outline"
                  title="Floors"
                  value={selectedRequest?.floors}
                />
                <DetailBox
                  icon="bed-outline"
                  title="Bedrooms"
                  value={selectedRequest?.bedrooms}
                />
                <DetailBox
                  icon="water-outline"
                  title="Bathrooms"
                  value={selectedRequest?.bathrooms}
                />
                <DetailBox
                  icon="calendar-outline"
                  title="Deadline"
                  value={selectedRequest?.deadline}
                />
              </View>

              <View style={styles.budgetBox}>
                <View>
                  <Text style={styles.modalBudgetLabel}>Client Budget</Text>
                  <Text style={styles.modalBudget}>{selectedRequest?.budget}</Text>
                </View>

                <View style={styles.walletCircle}>
                  <Ionicons name="wallet-outline" size={22} color="#6D4D35" />
                </View>
              </View>

              {!!selectedRequest?.requestedServices?.length && (
                <View style={styles.serviceAmountBox}>
                  <Text style={styles.detailHeading}>Requested services and fees</Text>
                  {selectedRequest.requestedServices.map((service) => (
                    <View key={service.key || service.label} style={styles.serviceAmountRow}>
                      <Text style={styles.serviceAmountLabel}>{service.label}</Text>
                      <Text style={styles.serviceAmountValue}>{formatBudget(service.amount)}</Text>
                    </View>
                  ))}
                  <View style={styles.serviceAmountTotal}>
                    <Text style={styles.serviceAmountTotalLabel}>Total service amount</Text>
                    <Text style={styles.serviceAmountTotalValue}>{selectedRequest.serviceAmount}</Text>
                  </View>
                </View>
              )}

              <Text style={styles.detailHeading}>Project Description</Text>
              <View style={styles.descriptionBox}>
                <Text style={styles.descriptionText}>
                  {selectedRequest?.description}
                </Text>
              </View>

              <Text style={styles.detailHeading}>Client Requirements</Text>
              <View style={styles.descriptionBox}>
                <Text style={styles.descriptionText}>
                  {selectedRequest?.requirements}
                </Text>
              </View>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.rejectButton, actionLoading && styles.disabledButton]}
                  activeOpacity={0.7}
                  disabled={actionLoading}
                  onPress={handleReject}
                >
                  <Text style={styles.rejectText}>Reject</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.acceptButton, actionLoading && styles.disabledButton]}
                  activeOpacity={0.7}
                  disabled={actionLoading}
                  onPress={handleAccept}
                >
                  {actionLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark" size={17} color="#FFFFFF" />
                      <Text style={styles.acceptText}>Accept Request</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* "Complete your profile" POPUP */}
      <Modal
        visible={showCompletePopup}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {}}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.popupContainer}>
            <View style={styles.popupIconCircle}>
              <Ionicons name="person-circle-outline" size={30} color="#6D4D35" />
            </View>
            <Text style={styles.popupTitle}>Complete your profile</Text>
            <Text style={styles.popupMessage}>
              Aage badhne ke liye pehle apni profile complete karna zaroori hai.
            </Text>

            <TouchableOpacity
              style={styles.popupButton}
              activeOpacity={0.8}
              onPress={() => {
                AsyncStorage.setItem(`architect_profile_popup_seen_${userId}`, '1').catch((error) => {
                  console.warn('Could not save profile popup state:', error?.message || error);
                });
                setShowCompletePopup(false);
                navigation.navigate('CNICVerification');
              }}
            >
              <Text style={styles.popupButtonText}>Now</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// =========================================================
// DETAIL BOX COMPONENT
// =========================================================

const DetailBox = ({ icon, title, value }) => {
  return (
    <View style={styles.detailBox}>
      <View style={styles.detailIcon}>
        <Ionicons name={icon} size={17} color="#6D4D35" />
      </View>
      <Text style={styles.detailLabel}>{title}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
};

export default Freelancer;

// =========================================================
// STYLES
// =========================================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F5F3',
  },
  loaderContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8F5F3',
  },
  contentContainer: {
    paddingBottom: 20,
  },
  header: {
    backgroundColor: '#6D4D35',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 36,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTopRow: {
    backgroundColor: '#F8F3EC',
    marginHorizontal: -20,
    marginTop: -20,
    paddingHorizontal: 20,
    paddingVertical: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  brandName: {
    color: '#6D4D35',
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  headerInfo: {
    marginTop: 22,
  },
  headerLogo: {
    width: 66,
    height: 66,
    marginRight: -8,
  },
  welcomeText: {
    color: '#CDBDB7',
    fontSize: 13,
    marginBottom: 3,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  userRole: {
    color: '#E8DDD7',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 7,
  },
  locationText: {
    color: '#D7C9C3',
    fontSize: 11,
    marginLeft: 4,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EFE3D6',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -1,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#6D4D35',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#3E2723',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '700',
  },
  profileButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    padding: 2,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  earningCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    marginTop: -18,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  earningTitle: {
    color: '#867772',
    fontSize: 11,
    marginBottom: 4,
  },
  earningAmount: {
    color: '#3E2723',
    fontSize: 21,
    fontWeight: '800',
  },
  growthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  growthText: {
    color: '#438A5E',
    fontSize: 9,
    marginLeft: 4,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F5EFEC',
  },
  detailsText: {
    color: '#6D4D35',
    fontSize: 10,
    fontWeight: '700',
    marginRight: 3,
  },
  statsContainer: {
    flexDirection: 'row',
    marginHorizontal: 18,
    marginTop: 17,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#EEE7E4',
    marginVertical: 7,
  },
  statIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F3EAE6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  statNumber: {
    color: '#3E2723',
    fontSize: 18,
    fontWeight: '800',
  },
  statTitle: {
    color: '#81736E',
    fontSize: 9,
    marginTop: 2,
  },
  sectionHeader: {
    marginHorizontal: 20,
    marginTop: 25,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: '#3E2723',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: '#968A85',
    fontSize: 9,
    marginTop: 3,
  },
  seeAll: {
    color: '#6D4D35',
    fontSize: 11,
    fontWeight: '800',
  },
  requestCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    marginBottom: 10,
    padding: 13,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  projectIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#F2E8E4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  requestInfo: {
    flex: 1,
    marginLeft: 12,
  },
  projectTitle: {
    color: '#3E2723',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  requestClient: {
    color: '#6D4D35',
    fontSize: 9,
    fontWeight: '600',
    marginBottom: 4,
  },
  smallInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clientName: {
    color: '#8E817C',
    fontSize: 9,
    marginLeft: 3,
  },
  budget: {
    color: '#6D4D35',
    fontSize: 9,
    fontWeight: '700',
    marginTop: 5,
  },
  requestRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 48,
  },
  timeText: {
    color: '#AAA09C',
    fontSize: 8,
  },
  arrowCircle: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#F6F0ED',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    marginHorizontal: 18,
    backgroundColor: '#FFFFFF',
    paddingVertical: 35,
    paddingHorizontal: 25,
    borderRadius: 18,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: '#F3EAE6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 13,
  },
  emptyTitle: {
    color: '#3E2723',
    fontSize: 15,
    fontWeight: '800',
  },
  emptyText: {
    color: '#958984',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(30,20,17,0.60)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  modalHeaderText: {
    flex: 1,
    paddingRight: 10,
  },
  modalSmallTitle: {
    color: '#A3948E',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  modalTitle: {
    color: '#3E2723',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 3,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3EAE6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clientBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F4F2',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  clientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#6D4D35',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },
  modalClientName: {
    color: '#3E2723',
    fontSize: 13,
    fontWeight: '800',
  },
  modalLocation: {
    color: '#948680',
    fontSize: 9,
    marginTop: 3,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  detailBox: {
    width: '48%',
    backgroundColor: '#FAF7F5',
    borderRadius: 13,
    padding: 11,
    marginBottom: 9,
  },
  detailIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EFE4DF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 7,
  },
  detailLabel: {
    color: '#9B8D87',
    fontSize: 8,
  },
  detailValue: {
    color: '#3E2723',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
  },
  budgetBox: {
    backgroundColor: '#6D4D35',
    borderRadius: 15,
    padding: 15,
    marginTop: 5,
    marginBottom: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  serviceAmountBox: {
    backgroundColor: '#F9F6F4',
    borderRadius: 13,
    padding: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E8E1D9',
  },
  serviceAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  serviceAmountLabel: { color: '#71645F', fontSize: 10, flex: 1 },
  serviceAmountValue: { color: '#6D4D35', fontSize: 10, fontWeight: '700', marginLeft: 8 },
  serviceAmountTotal: {
    borderTopWidth: 1,
    borderTopColor: '#E8E1D9',
    marginTop: 5,
    paddingTop: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  serviceAmountTotalLabel: { color: '#3E2723', fontSize: 10, fontWeight: '800' },
  serviceAmountTotalValue: { color: '#6D4D35', fontSize: 11, fontWeight: '800' },
  modalBudgetLabel: {
    color: '#DDCFCA',
    fontSize: 9,
  },
  modalBudget: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 3,
  },
  walletCircle: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailHeading: {
    color: '#3E2723',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 7,
  },
  descriptionBox: {
    backgroundColor: '#F9F6F4',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#6D4D35',
  },
  descriptionText: {
    color: '#71645F',
    fontSize: 9,
    lineHeight: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 3,
    marginBottom: 5,
  },
  rejectButton: {
    flex: 1,
    height: 45,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6D4D35',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rejectText: {
    color: '#6D4D35',
    fontSize: 11,
    fontWeight: '800',
  },
  acceptButton: {
    flex: 1.6,
    height: 45,
    borderRadius: 12,
    backgroundColor: '#6D4D35',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
  },
  acceptText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.6,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#C0392B',
    marginRight: 5,
  },
  // "Complete your profile" POPUP STYLES
  popupContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  popupIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F3EAE6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  popupTitle: {
    color: '#3E2723',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  popupMessage: {
    color: '#71645F',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  popupButton: {
    backgroundColor: '#6D4D35',
    borderRadius: 12,
    paddingVertical: 13,
    width: '100%',
    alignItems: 'center',
  },
  popupButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
