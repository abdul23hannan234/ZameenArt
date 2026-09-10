import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ScrollView,
  Modal,
  TextInput,
  FlatList,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch } from 'react-redux';
import { supabase } from '../../Supabase';
import { clearSession } from '../redux/Slices/HomeDataSlice';

const Profile = ({ navigation }) => {
  const dispatch = useDispatch();
  // ================= PROFILE DATA =================

  const [profileImage, setProfileImage] = useState(
    "https://randomuser.me/api/portraits/women/44.jpg"
  );

  const [name, setName] = useState("Asma Zulfiqar");
  const [email, setEmail] = useState("asma@example.com");
  const [password, setPassword] = useState("12345678");

  // ================= EDIT PROFILE =================

  const [showEditProfile, setShowEditProfile] = useState(false);

  const [editName, setEditName] = useState(name);
  const [editEmail, setEditEmail] = useState(email);
  const [editPassword, setEditPassword] = useState(password);

  // ================= ACCOUNT =================

  const [showAccount, setShowAccount] = useState(false);

  const [bankId, setBankId] = useState("PK12ABCD34567890");
  const [editBankId, setEditBankId] = useState(bankId);

  // ================= PAYMENT HISTORY =================

  const [showPayments, setShowPayments] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);

  // ================= ABOUT =================

  const [showAbout, setShowAbout] = useState(false);

  // ================= PAYMENT DATA =================

  const [payments] = useState([
    {
      id: "1",
      transactionId: "TXN-2026-00125",
      date: "28 August 2026",
      time: "02:35 PM",
      receiver: "Ar. Sarah Khan",
      receiverAccount: "PK98ARCH458921",
      amount: "2,000",
      purpose: "Architect Request Fee",
      status: "Successful",
    },
    {
      id: "2",
      transactionId: "TXN-2026-00112",
      date: "20 August 2026",
      time: "11:20 AM",
      receiver: "Ar. Hamza Ali",
      receiverAccount: "PK45ARCH782341",
      amount: "3,500",
      purpose: "Design Approval Fee",
      status: "Successful",
    },
    {
      id: "3",
      transactionId: "TXN-2026-00098",
      date: "12 August 2026",
      time: "04:15 PM",
      receiver: "Ar. Maria Ahmed",
      receiverAccount: "PK72ARCH349821",
      amount: "5,000",
      purpose: "3D Design Service",
      status: "Successful",
    },
    {
      id: "4",
      transactionId: "TXN-2026-00081",
      date: "05 August 2026",
      time: "01:10 PM",
      receiver: "Ar. Usman Tariq",
      receiverAccount: "PK61ARCH983245",
      amount: "2,500",
      purpose: "Project Consultation",
      status: "Successful",
    },
  ]);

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
    });

    if (!result.canceled) {
      setProfileImage(result.assets[0].uri);
    }
  };

  // ================= EDIT PROFILE =================

  const openEditProfile = () => {
    setEditName(name);
    setEditEmail(email);
    setEditPassword(password);
    setShowEditProfile(true);
  };

  const saveProfile = () => {
    if (
      editName.trim() === "" ||
      editEmail.trim() === "" ||
      editPassword.trim() === ""
    ) {
      Alert.alert(
        "Required Fields",
        "Please fill all the fields."
      );
      return;
    }

    setName(editName);
    setEmail(editEmail);
    setPassword(editPassword);

    setShowEditProfile(false);

    Alert.alert(
      "Profile Updated",
      "Your profile has been updated successfully."
    );
  };

  // ================= ACCOUNT =================

  const openAccount = () => {
    setEditBankId(bankId);
    setShowAccount(true);
  };

  const saveBankId = () => {
    if (editBankId.trim() === "") {
      Alert.alert(
        "Bank ID Required",
        "Please enter your Bank ID."
      );
      return;
    }

    setBankId(editBankId);

    setShowAccount(false);

    Alert.alert(
      "Bank ID Updated",
      "Your Bank ID has been updated successfully."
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
      style={styles.paymentItem}
      activeOpacity={0.8}
      onPress={() => openPaymentDetail(item)}
    >
      <View style={styles.paymentIcon}>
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
          Successful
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
      style={styles.container}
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
          style={styles.editButton}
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

      <View style={styles.menuContainer}>

        {/* ACCOUNT */}

        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={openAccount}
        >

          <View style={styles.iconBox}>
            <Ionicons
              name="wallet-outline"
              size={23}
              color="#6D4D35"
            />
          </View>

          <View style={styles.menuTextContainer}>

            <Text style={styles.menuTitle}>
              Account
            </Text>

            <Text style={styles.menuSubtitle}>
              Manage your bank account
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

          <View style={styles.iconBox}>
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

          <View style={styles.iconBox}>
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

          <View style={styles.iconBox}>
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

          <View style={styles.logoutIconBox}>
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
      {/* ACCOUNT POPUP */}
      {/* ================================================= */}

      <Modal
        visible={showAccount}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowAccount(false)}
      >

        <View style={styles.modalBackground}>

          <View style={styles.accountModal}>

            {/* HEADER */}

            <View style={styles.modalHeader}>

              <View>
                <Text style={styles.modalTitle}>
                  Account
                </Text>

                <Text style={styles.modalSmallText}>
                  Your payment account information
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setShowAccount(false)}
              >
                <Ionicons
                  name="close"
                  size={26}
                  color="#555"
                />
              </TouchableOpacity>

            </View>

            {/* ACCOUNT ICON */}

            <View style={styles.largeIconBox}>
              <Ionicons
                name="wallet"
                size={34}
                color="#6D4D35"
              />
            </View>

            <Text style={styles.accountLabel}>
              Current Bank ID
            </Text>

            <Text style={styles.currentBankId}>
              {bankId}
            </Text>

            {/* CHANGE BANK ID */}

            <Text style={styles.inputLabel}>
              Change Bank ID
            </Text>

            <TextInput
              style={styles.modalInput}
              value={editBankId}
              onChangeText={setEditBankId}
              placeholder="Enter new Bank ID"
              placeholderTextColor="#999"
            />

            <TouchableOpacity
              style={styles.saveButton}
              onPress={saveBankId}
              activeOpacity={0.8}
            >
              <Text style={styles.saveButtonText}>
                Update Bank ID
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowAccount(false)}
            >
              <Text style={styles.cancelText}>
                Close
              </Text>
            </TouchableOpacity>

          </View>

        </View>

      </Modal>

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

          <View style={styles.paymentModal}>

            {/* HEADER */}

            <View style={styles.modalHeader}>

              <View>

                <Text style={styles.modalTitle}>
                  Payment History
                </Text>

                <Text style={styles.modalSmallText}>
                  {payments.length} payments made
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

            <View style={styles.totalPaymentBox}>

              <View>
                <Text style={styles.totalLabel}>
                  Total Payments
                </Text>

                <Text style={styles.totalCount}>
                  {payments.length}
                </Text>
              </View>

              <Ionicons
                name="receipt"
                size={35}
                color="#6D4D35"
              />

            </View>

            {/* PAYMENT LIST */}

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

            <View style={styles.detailModal}>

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

              <View style={styles.successCircle}>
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
                Payment Successful
              </Text>

              {/* AMOUNT */}

              <Text style={styles.detailAmount}>
                PKR {selectedPayment.amount}
              </Text>

              {/* DETAILS */}

              <View style={styles.detailContainer}>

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
                  <Text style={styles.detailLabel}>
                    Transaction ID
                  </Text>

                  <Text style={styles.detailValue}>
                    {selectedPayment.transactionId}
                  </Text>
                </View>

              </View>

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

          <View style={styles.aboutModal}>

            <View style={styles.aboutIcon}>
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

          <View style={styles.editModal}>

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

            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter your name"
              placeholderTextColor="#999"
            />

            {/* EMAIL */}

            <Text style={styles.inputLabel}>
              Email
            </Text>

            <TextInput
              style={styles.modalInput}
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

            <TextInput
              style={styles.modalInput}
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

  accountModal: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 23,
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

  /* ACCOUNT */

  largeIconBox: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#F0E9E4",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 15,
  },

  accountLabel: {
    textAlign: "center",
    color: "#777777",
    fontSize: 13,
  },

  currentBankId: {
    textAlign: "center",
    fontSize: 17,
    fontWeight: "700",
    color: "#3B2E27",
    marginTop: 5,
    marginBottom: 10,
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
