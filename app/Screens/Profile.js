
import React, { useCallback, useEffect, useState } from "react";
import { View, StyleSheet, TouchableOpacity, Image, ScrollView, Modal, FlatList, ActivityIndicator } from 'react-native';
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';

import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from 'react-redux';
import { supabase } from '../../Supabase';
import { clearSession } from '../../redux/Slices/HomeDataSlice';
import { useTheme } from "../Theme/ThemeProvider";
import { readPickedImageBytes } from '../utils/readLocalFileBytes';

const Profile = ({ navigation }) => {
  const { theme, darkMode } = useTheme();
  const dispatch = useDispatch();
  const authUser = useSelector((state) => state.home.user);

  // ================= PROFILE DATA =================

  const [profileImage, setProfileImage] = useState(
    "https://randomuser.me/api/portraits/women/44.jpg"
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  // ================= EDIT PROFILE =================

  const [showEditProfile, setShowEditProfile] = useState(false);

  const [editName, setEditName] = useState(name);
  const [editEmail, setEditEmail] = useState(email);
  const [editPassword, setEditPassword] = useState("");

  useEffect(() => {
    let isActive = true;

    const loadClientProfile = async () => {
      const user = authUser?.id ? authUser : (await supabase.auth.getUser()).data?.user;
      if (!user?.id) return;

      const [{ data: profile }, { data: account }] = await Promise.all([
        supabase
        .from('profiles')
        .select('name, avatar_url')
        .eq('id', user.id)
        .maybeSingle(),
        supabase
          .from('users')
          .select('full_name, surname')
          .eq('id', user.id)
          .maybeSingle(),
      ]);

      if (!isActive) return;

      const metadata = user.user_metadata || {};
      const displayName = [
        account?.full_name || metadata.full_name,
        account?.surname || metadata.surname,
      ].filter(Boolean).join(' ');

      setName(displayName || user.email?.split('@')[0] || '');
      setEmail(user.email || '');
      if (profile?.avatar_url) setProfileImage(profile.avatar_url);
    };

    loadClientProfile();
    return () => { isActive = false; };
  }, [authUser]);

  // ================= PAYMENT HISTORY =================

  const [showPayments, setShowPayments] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);

  // ================= ABOUT =================

  const [showAbout, setShowAbout] = useState(false);

  // ================= PAYMENT DATA =================

  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState('');

  const loadPayments = useCallback(async () => {
    setPaymentsLoading(true);
    setPaymentsError('');
    try {
      const user = authUser?.id ? authUser : (await supabase.auth.getUser()).data?.user;
      if (!user?.id) {
        setPayments([]);
        return;
      }
      const { data, error } = await supabase
        .from('payment_receipts')
        .select('id, project_request_id, architect_id, project_type, payment_method, account_title, amount_due, amount_paid, receipt_path, verification_status, created_at')
        .eq('client_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;

      const requestIds = [...new Set((data || []).map((item) => item.project_request_id).filter(Boolean))];
      const [requestResult, refundResult] = await Promise.all([
        requestIds.length
          ? supabase.from('project_requests').select('id, payment_status, project_type').in('id', requestIds)
          : Promise.resolve({ data: [], error: null }),
        supabase.from('payment_refunds').select('id, project_request_id, amount, receipt_path, refunded_at').eq('client_id', user.id),
      ]);
      if (requestResult.error) throw requestResult.error;
      if (refundResult.error) throw refundResult.error;
      const requestsById = new Map((requestResult.data || []).map((row) => [String(row.id), row]));
      const refundsByRequest = new Map((refundResult.data || []).map((row) => [String(row.project_request_id), row]));

      const records = await Promise.all((data || []).map(async (item) => {
        const { data: imageData } = await supabase.storage.from('payment-receipts').createSignedUrl(item.receipt_path, 3600);
        const refund = refundsByRequest.get(String(item.project_request_id));
        let refundUrl = null;
        if (refund?.receipt_path) {
          const { data: refundImage } = await supabase.storage.from('settlement-receipts').createSignedUrl(refund.receipt_path, 3600);
          refundUrl = refundImage?.signedUrl || null;
        }
        const request = requestsById.get(String(item.project_request_id));
        const status = refund
          ? 'Refunded'
          : request?.payment_status === 'refund_pending'
            ? 'Refund pending'
            : request?.payment_status === 'approved' || item.verification_status === 'approved'
              ? 'Payment approved'
              : item.verification_status === 'rejected'
                ? 'Receipt rejected'
                : 'Waiting for admin review';
        const createdAt = new Date(item.created_at);
        return {
          id: item.id,
          transactionId: item.id,
          date: Number.isNaN(createdAt.getTime()) ? 'Date unavailable' : createdAt.toLocaleDateString(),
          time: Number.isNaN(createdAt.getTime()) ? '' : createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          receiver: 'Admin',
          receiverAccount: item.account_title || item.payment_method || 'Admin account',
          amount: Number(item.amount_paid || 0).toLocaleString(),
          amountDue: Number(item.amount_due ?? item.amount_paid ?? 0).toLocaleString(),
          refundAmount: Number(refund?.amount || 0),
          purpose: request?.project_type || 'Project service payment',
          status,
          receiptUrl: imageData?.signedUrl || null,
          refundUrl,
        };
      }));
      setPayments(records);
    } catch (error) {
      setPaymentsError(error?.message || 'Payment history could not be loaded.');
    } finally {
      setPaymentsLoading(false);
    }
  }, [authUser?.id]);

  useEffect(() => {
    loadPayments();
    const channel = supabase.channel(`payment-history-${authUser?.id || 'client'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payment_receipts', filter: `client_id=eq.${authUser?.id || ''}` }, loadPayments)
      .subscribe();
    const refundChannel = supabase.channel(`payment-refunds-${authUser?.id || 'client'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payment_refunds', filter: `client_id=eq.${authUser?.id || ''}` }, loadPayments)
      .subscribe();
    const requestChannel = supabase.channel(`payment-request-status-${authUser?.id || 'client'}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'project_requests', filter: `client_id=eq.${authUser?.id || ''}` }, loadPayments)
      .subscribe();
    const unsubscribe = navigation?.addListener?.('focus', loadPayments);
    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(refundChannel);
      supabase.removeChannel(requestChannel);
      unsubscribe?.();
    };
  }, [authUser?.id, loadPayments, navigation]);

  const totalPayments = payments.reduce((total, payment) => {
    const verified = ['Payment approved', 'Refund pending', 'Refunded'].includes(payment.status);
    if (!verified) return total;
    return total + Math.max(0, (Number(String(payment.amount).replace(/,/g, '')) || 0) - payment.refundAmount);
  }, 0);

  // ================= CHANGE PROFILE IMAGE =================

  const changeProfileImage = async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permission Required",
        "Please allow gallery permission to change your profile picture."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled) {
      try {
        const userId = authUser?.id || (await supabase.auth.getUser()).data?.user?.id;
        if (!userId) throw new Error('Please sign in again to save your profile picture.');

        const asset = result.assets[0];
        const extension = asset.uri.split('?')[0].split('.').pop()?.toLowerCase();
        const imageType = asset.mimeType || (extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg');
        const safeExtension = imageType === 'image/png' ? 'png' : imageType === 'image/webp' ? 'webp' : 'jpg';
        const imageBody = await readPickedImageBytes(asset);
        const imagePath = `${userId}/client-avatar-${Date.now()}.${safeExtension}`;
        const { error: uploadError } = await supabase.storage
          .from('public-profile')
          .upload(imagePath, imageBody, { contentType: imageType });
        if (uploadError) throw uploadError;

        const imageUrl = supabase.storage.from('public-profile').getPublicUrl(imagePath).data.publicUrl;
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ avatar_url: imageUrl })
          .eq('id', userId);
        if (profileError) throw profileError;

        setProfileImage(imageUrl);
      } catch (error) {
        Alert.alert('Unable to save profile picture', error?.message || 'Please try again.');
      }
    }
  };

  // ================= EDIT PROFILE =================

  const openEditProfile = () => {
    setEditName(name);
    setEditEmail(email);
    setEditPassword("");
    setShowEditProfile(true);
  };

  const saveProfile = async () => {
    if (
      editName.trim() === "" ||
      editEmail.trim() === ""
    ) {
      Alert.alert(
        "Required Fields",
        "Please enter your name and email."
      );
      return;
    }

    const userId = authUser?.id || (await supabase.auth.getUser()).data?.user?.id;
    const authUpdates = {};
    if (editEmail.trim().toLowerCase() !== (authUser?.email || email).toLowerCase()) {
      authUpdates.email = editEmail.trim().toLowerCase();
    }
    if (editPassword.trim()) authUpdates.password = editPassword;

    if (Object.keys(authUpdates).length) {
      const { error: authError } = await supabase.auth.updateUser(authUpdates);
      if (authError) {
        Alert.alert('Account update failed', authError.message);
        return;
      }
    }

    if (userId) {
      const nameParts = editName.trim().split(/\s+/);
      const { error } = await supabase
        .from('users')
        .update({
          full_name: nameParts[0] || '',
          surname: nameParts.slice(1).join(' '),
        })
        .eq('id', userId);

      if (error) {
        Alert.alert('Profile update failed', error.message);
        return;
      }
    }

    setName(editName.trim());
    setEmail(editEmail.trim().toLowerCase());
    setShowEditProfile(false);

    Alert.alert(
      "Profile Updated",
      "Your profile has been updated successfully."
    );
  };

  // ================= PAYMENT DETAIL =================

  const openPaymentDetail = (payment) => {
    setSelectedPayment(payment);
  };

  // ================= LOGOUT =================

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            await supabase.auth.signOut();
            dispatch(clearSession());
          },
        },
      ]
    );
  };

  // ================= PAYMENT ITEM =================

  const renderPaymentItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.paymentItem, darkMode && { backgroundColor: theme.card, borderBottomColor: theme.border }]}
      activeOpacity={0.8}
      onPress={() => openPaymentDetail(item)}
    >
      <View style={[styles.paymentIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
        <Ionicons
          name="card-outline"
          size={23}
          color="#6D4D35"
        />
      </View>

      <View style={styles.paymentInfo}>
        <Text style={styles.paymentReceiver}>
          {item.receiver}
        </Text>

        <Text style={styles.paymentPurpose}>
          {item.purpose}
        </Text>

        <Text style={styles.paymentDate}>
          {item.date}
        </Text>
      </View>

      <View style={styles.paymentAmountContainer}>
        <Text style={styles.paymentAmount}>
          PKR {item.amount}
        </Text>

        <Text style={styles.successText}>
          {item.status}
        </Text>

        <Text style={styles.paymentPurpose}>
          Due: PKR {item.amountDue}
        </Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={18}
        color="#999"
      />
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={[styles.container, darkMode && { backgroundColor: theme.background }]}
      showsVerticalScrollIndicator={false}
    >

      {/* ================= HEADER ================= */}

      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          My Profile
        </Text>
      </View>

      {/* ================= PROFILE ================= */}

      <View style={styles.profileSection}>

        <View style={styles.imageContainer}>

          <Image
            source={{ uri: profileImage }}
            style={styles.profileImage}
          />

          <TouchableOpacity
            style={styles.cameraButton}
            onPress={changeProfileImage}
            activeOpacity={0.8}
          >
            <Ionicons
              name="camera"
              size={18}
              color="#FFFFFF"
            />
          </TouchableOpacity>

        </View>

        <Text style={styles.userName}>
          {name}
        </Text>

        <Text style={styles.userEmail}>
          {email}
        </Text>

        {/* EDIT PROFILE */}

        <TouchableOpacity
          style={[styles.editButton, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}
          activeOpacity={0.8}
          onPress={openEditProfile}
        >
          <Ionicons
            name="create-outline"
            size={18}
            color="#6D4D35"
          />

          <Text style={styles.editText}>
            Edit Profile
          </Text>
        </TouchableOpacity>

      </View>

      {/* ================= MENU ================= */}

      <View style={[styles.menuContainer, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>

        {/* REQUEST RECORDS */}

        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => navigation.navigate("ProjectRequest")}
        >

          <View style={[styles.iconBox, darkMode && { backgroundColor: theme.cardMuted }]}>
            <Ionicons
              name="document-text-outline"
              size={23}
              color="#6D4D35"
            />
          </View>

          <View style={styles.menuTextContainer}>

            <Text style={styles.menuTitle}>
              Request Records
            </Text>

            <Text style={styles.menuSubtitle}>
              View your project request records
            </Text>

          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color="#999"
          />

        </TouchableOpacity>

        {/* PAYMENT HISTORY */}

        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => setShowPayments(true)}
        >

          <View style={[styles.iconBox, darkMode && { backgroundColor: theme.cardMuted }]}>
            <Ionicons
              name="receipt-outline"
              size={23}
              color="#6D4D35"
            />
          </View>

          <View style={styles.menuTextContainer}>

            <Text style={styles.menuTitle}>
              Payment History
            </Text>

            <Text style={styles.menuSubtitle}>
              View all your payment records
            </Text>

          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color="#999"
          />

        </TouchableOpacity>

        {/* ABOUT */}

        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => setShowAbout(true)}
        >

          <View style={[styles.iconBox, darkMode && { backgroundColor: theme.cardMuted }]}>
            <Ionicons
              name="information-circle-outline"
              size={23}
              color="#6D4D35"
            />
          </View>

          <View style={styles.menuTextContainer}>

            <Text style={styles.menuTitle}>
              About
            </Text>

            <Text style={styles.menuSubtitle}>
              Learn more about ZameenArt
            </Text>

          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color="#999"
          />

        </TouchableOpacity>

        {/* SETTINGS */}

        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => navigation.navigate("Setting")}
        >

          <View style={[styles.iconBox, darkMode && { backgroundColor: theme.cardMuted }]}>
            <Ionicons
              name="settings-outline"
              size={23}
              color="#6D4D35"
            />
          </View>

          <View style={styles.menuTextContainer}>

            <Text style={styles.menuTitle}>
              Settings
            </Text>

            <Text style={styles.menuSubtitle}>
              Manage your account settings
            </Text>

          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color="#999"
          />

        </TouchableOpacity>

        {/* LOGOUT */}

        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={handleLogout}
        >

          <View style={[styles.logoutIconBox, darkMode && { backgroundColor: theme.cardMuted }]}>
            <Ionicons
              name="log-out-outline"
              size={23}
              color="#B23B3B"
            />
          </View>

          <View style={styles.menuTextContainer}>

            <Text style={styles.logoutTitle}>
              Logout
            </Text>

            <Text style={styles.menuSubtitle}>
              Sign out from your account
            </Text>

          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color="#999"
          />

        </TouchableOpacity>

      </View>

      <Text style={styles.version}>
        ZameenArt • Version 1.0.0
      </Text>

      {/* ================================================= */}
      {/* PAYMENT HISTORY POPUP */}
      {/* ================================================= */}

      <Modal
        visible={showPayments}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPayments(false)}
      >

        <View style={styles.modalBackground}>

          <View style={[styles.paymentModal, darkMode && { backgroundColor: theme.card }]}>

            {/* HEADER */}

            <View style={styles.modalHeader}>

              <View>

                <Text style={styles.modalTitle}>
                  Payment History
                </Text>

                <Text style={styles.modalSmallText}>
                  {payments.length} payment records
                </Text>

              </View>

              <TouchableOpacity
                onPress={() => setShowPayments(false)}
              >
                <Ionicons
                  name="close"
                  size={26}
                  color="#555"
                />
              </TouchableOpacity>

            </View>

            {/* TOTAL */}

              <View style={[styles.totalPaymentBox, darkMode && { backgroundColor: theme.cardMuted }]}>

              <View>
                <Text style={styles.totalLabel}>
                  Total Payments
                </Text>

                <Text style={styles.totalCount}>
                  PKR {totalPayments.toLocaleString()}
                </Text>
              </View>

              <Ionicons
                name="receipt"
                size={35}
                color="#6D4D35"
              />

            </View>

            {/* PAYMENT LIST */}

            {paymentsLoading ? <ActivityIndicator style={{ margin: 28 }} color="#6D4D35" /> : null}
            {!!paymentsError && <Text style={{ textAlign: 'center', color: '#B42318', padding: 16 }}>{paymentsError}</Text>}
            {!paymentsLoading && !paymentsError && payments.length === 0 ? (
              <Text style={{ textAlign: 'center', color: darkMode ? theme.textSecondary : '#777', padding: 24 }}>No payment records yet.</Text>
            ) : null}
            <FlatList
              data={payments}
              keyExtractor={(item) => item.id}
              renderItem={renderPaymentItem}
              showsVerticalScrollIndicator={false}
              style={styles.paymentList}
            />

          </View>

        </View>

      </Modal>

      {/* ================================================= */}
      {/* PAYMENT DETAIL POPUP */}
      {/* ================================================= */}

      <Modal
        visible={selectedPayment !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedPayment(null)}
      >

        <View style={styles.modalBackground}>

          {selectedPayment && (

            <View style={[styles.detailModal, darkMode && { backgroundColor: theme.card }]}>

              {/* CLOSE */}

              <TouchableOpacity
                style={styles.detailClose}
                onPress={() => setSelectedPayment(null)}
              >
                <Ionicons
                  name="close"
                  size={24}
                  color="#555"
                />
              </TouchableOpacity>

              {/* ICON */}

              <View style={[styles.successCircle, darkMode && { backgroundColor: theme.cardMuted }]}>
                <Ionicons
                  name="checkmark"
                  size={38}
                  color="#6D4D35"
                />
              </View>

              <Text style={styles.detailTitle}>
                Payment Details
              </Text>

              <Text style={styles.detailStatus}>
                {selectedPayment.status}
              </Text>

              {/* AMOUNT */}

              <Text style={styles.detailAmount}>
                PKR {selectedPayment.amount}
              </Text>

              {/* DETAILS */}

              <View style={[styles.detailContainer, darkMode && { backgroundColor: theme.cardMuted }]}>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>
                    Date
                  </Text>

                  <Text style={styles.detailValue}>
                    {selectedPayment.date}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>
                    Time
                  </Text>

                  <Text style={styles.detailValue}>
                    {selectedPayment.time}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>
                    Sent To
                  </Text>

                  <Text style={styles.detailValue}>
                    {selectedPayment.receiver}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Amount Due</Text>
                  <Text style={styles.detailValue}>PKR {selectedPayment.amountDue}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Amount Submitted</Text>
                  <Text style={styles.detailValue}>PKR {selectedPayment.amount}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>
                    Receiver Account
                  </Text>

                  <Text style={styles.detailValue}>
                    {selectedPayment.receiverAccount}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>
                    Purpose
                  </Text>

                  <Text style={styles.detailValue}>
                    {selectedPayment.purpose}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Receipt ID</Text>
                  <Text style={styles.detailValue}>{selectedPayment.transactionId}</Text>
                </View>

              </View>

              {selectedPayment.receiptUrl ? (
                <Image source={{ uri: selectedPayment.receiptUrl }} style={{ width: '100%', height: 150, resizeMode: 'contain', marginTop: 12 }} />
              ) : null}
              {selectedPayment.refundUrl ? (
                <>
                  <Text style={[styles.detailStatus, { marginTop: 12 }]}>Admin refund receipt</Text>
                  <Image source={{ uri: selectedPayment.refundUrl }} style={{ width: '100%', height: 150, resizeMode: 'contain', marginTop: 8 }} />
                </>
              ) : null}

              <TouchableOpacity
                style={styles.closeDetailButton}
                onPress={() => setSelectedPayment(null)}
              >
                <Text style={styles.closeDetailText}>
                  Close
                </Text>
              </TouchableOpacity>

            </View>

          )}

        </View>

      </Modal>

      {/* ================================================= */}
      {/* ABOUT POPUP */}
      {/* ================================================= */}

      <Modal
        visible={showAbout}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowAbout(false)}
      >

        <View style={styles.modalBackground}>

          <View style={[styles.aboutModal, darkMode && { backgroundColor: theme.card }]}>

            <View style={[styles.aboutIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Ionicons
                name="information"
                size={35}
                color="#6D4D35"
              />
            </View>

            <Text style={styles.modalTitle}>
              About ZameenArt
            </Text>

            <Text style={styles.aboutText}>
              ZameenArt is an AI-powered architectural
              platform designed to help users create
              beautiful and practical architectural
              designs.
            </Text>

            <Text style={styles.aboutText}>
              Users can generate designs, estimate
              budgets, connect with architects and
              manage their construction projects through
              one platform.
            </Text>

            <Text style={styles.aboutVersion}>
              Version 1.0.0
            </Text>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowAbout(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.closeButtonText}>
                Close
              </Text>
            </TouchableOpacity>

          </View>

        </View>

      </Modal>

      {/* ================================================= */}
      {/* EDIT PROFILE POPUP */}
      {/* ================================================= */}

      <Modal
        visible={showEditProfile}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowEditProfile(false)}
      >

        <View style={styles.modalBackground}>

          <View style={[styles.editModal, darkMode && { backgroundColor: theme.card }]}>

            <View style={styles.editHeader}>

              <Text style={styles.modalTitle}>
                Edit Profile
              </Text>

              <TouchableOpacity
                onPress={() => setShowEditProfile(false)}
              >
                <Ionicons
                  name="close"
                  size={25}
                  color="#555"
                />
              </TouchableOpacity>

            </View>

            {/* NAME */}

            <Text style={styles.inputLabel}>
              Name
            </Text>

            <LocalizedTextInput
              style={[styles.modalInput, darkMode && { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter your name"
              placeholderTextColor="#999"
            />

            {/* EMAIL */}

            <Text style={styles.inputLabel}>
              Email
            </Text>

            <LocalizedTextInput
              style={[styles.modalInput, darkMode && { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]}
              value={editEmail}
              onChangeText={setEditEmail}
              placeholder="Enter your email"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            {/* PASSWORD */}

            <Text style={styles.inputLabel}>
              Password
            </Text>

            <LocalizedTextInput
              style={[styles.modalInput, darkMode && { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]}
              value={editPassword}
              onChangeText={setEditPassword}
              placeholder="Enter new password"
              placeholderTextColor="#999"
              secureTextEntry={true}
            />

            <TouchableOpacity
              style={styles.saveButton}
              onPress={saveProfile}
              activeOpacity={0.8}
            >
              <Text style={styles.saveButtonText}>
                Save Changes
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowEditProfile(false)}
            >
              <Text style={styles.cancelText}>
                Cancel
              </Text>
            </TouchableOpacity>

          </View>

        </View>

      </Modal>

    </ScrollView>
  );
};

export default Profile;

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  header: {
    paddingHorizontal: 20,
    paddingTop: 25,
    paddingBottom: 15,
  },

  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#3B2E27",
  },

  /* PROFILE */

  profileSection: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 25,
  },

  imageContainer: {
    position: "relative",
  },

  profileImage: {
    width: 105,
    height: 105,
    borderRadius: 55,
    borderWidth: 3,
    borderColor: "#E8DED7",
  },

  cameraButton: {
    position: "absolute",
    right: 0,
    bottom: 3,
    width: 34,
    height: 34,
    borderRadius: 18,
    backgroundColor: "#6D4D35",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },

  userName: {
    fontSize: 21,
    fontWeight: "700",
    color: "#3B2E27",
    marginTop: 12,
  },

  userEmail: {
    fontSize: 14,
    color: "#777777",
    marginTop: 4,
  },

  editButton: {
    height: 40,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: "#6D4D35",
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
  },

  editText: {
    color: "#6D4D35",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 7,
  },

  /* MENU */

  menuContainer: {
    marginHorizontal: 20,
    borderRadius: 15,
    backgroundColor: "#FAF8F6",
    overflow: "hidden",
  },

  menuItem: {
    minHeight: 75,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E9E3DE",
  },

  iconBox: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#F0E9E4",
    justifyContent: "center",
    alignItems: "center",
  },

  logoutIconBox: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#F9EAEA",
    justifyContent: "center",
    alignItems: "center",
  },

  menuTextContainer: {
    flex: 1,
    marginLeft: 13,
  },

  menuTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#3B2E27",
  },

  logoutTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#B23B3B",
  },

  menuSubtitle: {
    fontSize: 12,
    color: "#888888",
    marginTop: 3,
  },

  version: {
    textAlign: "center",
    color: "#AAAAAA",
    fontSize: 12,
    marginTop: 25,
    marginBottom: 30,
  },

  /* MODALS */

  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },

  paymentModal: {
    width: "100%",
    maxHeight: "88%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
  },

  detailModal: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 23,
    alignItems: "center",
  },

  aboutModal: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
  },

  editModal: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 25,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  modalTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#3B2E27",
  },

  modalSmallText: {
    fontSize: 12,
    color: "#888888",
    marginTop: 4,
  },

  /* INPUT */

  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3B2E27",
    marginTop: 15,
    marginBottom: 7,
  },

  modalInput: {
    height: 50,
    borderWidth: 1,
    borderColor: "#D8D0CA",
    borderRadius: 10,
    backgroundColor: "#FAFAFA",
    paddingHorizontal: 14,
    fontSize: 14,
    color: "#222222",
  },

  saveButton: {
    height: 52,
    backgroundColor: "#6D4D35",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 23,
  },

  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  cancelText: {
    textAlign: "center",
    color: "#777777",
    fontSize: 14,
    marginTop: 15,
  },

  /* PAYMENT HISTORY */

  totalPaymentBox: {
    backgroundColor: "#F5F0EC",
    borderRadius: 13,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  totalLabel: {
    fontSize: 13,
    color: "#777777",
  },

  totalCount: {
    fontSize: 22,
    fontWeight: "700",
    color: "#6D4D35",
    marginTop: 3,
  },

  paymentList: {
    marginTop: 5,
  },

  paymentItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#EAEAEA",
  },

  paymentIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#F0E9E4",
    justifyContent: "center",
    alignItems: "center",
  },

  paymentInfo: {
    flex: 1,
    marginLeft: 10,
  },

  paymentReceiver: {
    fontSize: 14,
    fontWeight: "700",
    color: "#3B2E27",
  },

  paymentPurpose: {
    fontSize: 12,
    color: "#777777",
    marginTop: 3,
  },

  paymentDate: {
    fontSize: 11,
    color: "#999999",
    marginTop: 3,
  },

  paymentAmountContainer: {
    alignItems: "flex-end",
    marginRight: 7,
  },

  paymentAmount: {
    fontSize: 13,
    fontWeight: "700",
    color: "#3B2E27",
  },

  successText: {
    fontSize: 10,
    color: "#5E8063",
    marginTop: 3,
  },

  /* PAYMENT DETAIL */

  detailClose: {
    position: "absolute",
    right: 18,
    top: 18,
  },

  successCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#F0E9E4",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },

  detailTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#3B2E27",
    marginTop: 12,
  },

  detailStatus: {
    fontSize: 13,
    color: "#5E8063",
    marginTop: 4,
  },

  detailAmount: {
    fontSize: 27,
    fontWeight: "700",
    color: "#6D4D35",
    marginTop: 12,
    marginBottom: 18,
  },

  detailContainer: {
    width: "100%",
    backgroundColor: "#FAF8F6",
    borderRadius: 12,
    padding: 14,
  },

  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#EAE3DE",
  },

  detailLabel: {
    fontSize: 12,
    color: "#777777",
    flex: 1,
  },

  detailValue: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3B2E27",
    flex: 1.3,
    textAlign: "right",
  },

  closeDetailButton: {
    width: "100%",
    height: 48,
    backgroundColor: "#6D4D35",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 18,
  },

  closeDetailText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  /* ABOUT */

  aboutIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#F0E9E4",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },

  aboutText: {
    fontSize: 14,
    color: "#666666",
    lineHeight: 21,
    textAlign: "center",
    marginTop: 12,
  },

  aboutVersion: {
    fontSize: 12,
    color: "#999999",
    marginTop: 15,
  },

  closeButton: {
    width: "100%",
    height: 50,
    backgroundColor: "#6D4D35",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },

  closeButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  /* EDIT PROFILE */

  editHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

});
