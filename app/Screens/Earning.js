import React from "react";
import { SafeAreaView, View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import Text from './ThemedText';
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../Theme/ThemeProvider";

const Earning = ({ navigation }) => {
  const { theme, darkMode } = useTheme();
  // Dummy earnings data
  const earningsData = [
    {
      id: "1",
      projectName: "Modern House Design",
      clientName: "Ahmed Khan",
      totalFee: 25000,
      received: 25000,
      pending: 0,
      date: "25 Aug 2026",
      status: "Paid",
    },
    {
      id: "2",
      projectName: "Villa Exterior Design",
      clientName: "Ali Raza",
      totalFee: 18000,
      received: 10000,
      pending: 8000,
      date: "20 Aug 2026",
      status: "Partial",
    },
    {
      id: "3",
      projectName: "Office Interior Design",
      clientName: "Usman Malik",
      totalFee: 30000,
      received: 0,
      pending: 30000,
      date: "15 Aug 2026",
      status: "Pending",
    },
    {
      id: "4",
      projectName: "Residential Floor Plan",
      clientName: "Hassan Ahmed",
      totalFee: 22000,
      received: 22000,
      pending: 0,
      date: "10 Aug 2026",
      status: "Paid",
    },
  ];

  // Calculate totals
  const totalEarnings = earningsData.reduce(
    (sum, item) => sum + item.totalFee,
    0
  );

  const receivedAmount = earningsData.reduce(
    (sum, item) => sum + item.received,
    0
  );

  const pendingAmount = earningsData.reduce(
    (sum, item) => sum + item.pending,
    0
  );

  return (
    <SafeAreaView style={[styles.container, darkMode && { backgroundColor: theme.background }]}>
      {/* Header */}
        <View style={[styles.header, darkMode && { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.backButton, darkMode && { backgroundColor: theme.card }]}
          onPress={() => navigation?.goBack()}>
          <Ionicons name="arrow-back" size={24} color={darkMode ? theme.text : "#A26E4F"} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>My Earnings</Text>

        <View style={{ width: 42 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Earnings Summary */}
        <Text style={styles.sectionTitle}>Earnings Summary</Text>

        <View style={[styles.mainCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.mainIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
            <Ionicons name="wallet-outline" size={30} color="#A26E4F" />
          </View>

          <Text style={styles.mainLabel}>Total Earnings</Text>

          <Text style={styles.mainAmount}>
            Rs. {totalEarnings.toLocaleString()}
          </Text>

          <Text style={styles.mainSubText}>
            Total amount earned through ZameenArt
          </Text>
        </View>

        {/* Small Cards */}
        <View style={styles.row}>
          <View style={[styles.smallCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.iconCircle, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Ionicons name="checkmark-circle-outline" size={24} color="#A26E4F" />
            </View>

            <Text style={styles.smallTitle}>Received</Text>

            <Text style={styles.receivedAmount}>
              Rs. {receivedAmount.toLocaleString()}
            </Text>
          </View>

          <View style={[styles.smallCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.iconCircle, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Ionicons name="time-outline" size={24} color="#A26E4F" />
            </View>

            <Text style={styles.smallTitle}>Pending</Text>

            <Text style={styles.pendingAmount}>
              Rs. {pendingAmount.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Projects Count */}
        <View style={[styles.projectSummary, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.projectIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
            <Ionicons name="briefcase-outline" size={25} color="#A26E4F" />
          </View>

          <View>
            <Text style={styles.projectLabel}>Total Projects</Text>
            <Text style={styles.projectCount}>
              {earningsData.length} Projects
            </Text>
          </View>
        </View>

        {/* Transaction History */}
        <View style={styles.historyHeader}>
          <Text style={styles.sectionTitle}>Earning History</Text>

          <Text style={styles.historyCount}>
            {earningsData.length} Records
          </Text>
        </View>

        {earningsData.map((item) => (
          <View key={item.id} style={[styles.earningCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
            {/* Top Row */}
            <View style={styles.cardTopRow}>
              <View style={styles.projectNameContainer}>
                <View style={[styles.projectSmallIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
                  <Ionicons
                    name="document-text-outline"
                    size={22}
                    color="#A26E4F"  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.projectName}>
                    {item.projectName}
                  </Text>

                  <Text style={styles.clientName}>
                    Client: {item.clientName}
                  </Text>
                </View>
              </View>

              {/* Status */}
              <View
                style={[
                  styles.statusBadge,
                  item.status === "Paid"
                    ? styles.paidBadge
                    : item.status === "Partial"
                    ? styles.partialBadge
                    : styles.pendingBadge,
                  darkMode && { backgroundColor: theme.cardMuted },
                ]} >
                <Text
                  style={[
                    styles.statusText,
                    item.status === "Paid"
                      ? styles.paidText
                      : item.status === "Partial"
                      ? styles.partialText
                      : styles.pendingText,
                  ]} >
                  {item.status}
                </Text>
              </View>
            </View>

            {/* Date */}
            <View style={styles.dateRow}>
              <Ionicons
                name="calendar-outline"
                size={16}
                color="#777" />
              <Text style={styles.dateText}>{item.date}</Text>
            </View>

            {/* Amount Details */}
            <View style={[styles.amountBox, darkMode && { backgroundColor: theme.cardMuted }]}>
              <View style={styles.amountItem}>
                <Text style={styles.amountLabel}>Total Fee</Text>
                <Text style={styles.totalFee}>
                  Rs. {item.totalFee.toLocaleString()}
                </Text>
              </View>

              <View style={styles.verticalLine} />

              <View style={styles.amountItem}>
                <Text style={styles.amountLabel}>Received</Text>
                <Text style={styles.receivedText}>
                  Rs. {item.received.toLocaleString()}
                </Text>
              </View>

              <View style={styles.verticalLine} />

              <View style={styles.amountItem}>
                <Text style={styles.amountLabel}>Pending</Text>
                <Text style={styles.pendingAmountText}>
                  Rs. {item.pending.toLocaleString()}
                </Text>
              </View>
            </View>
          </View>
        ))}

        {/* Bottom Note */}
        <View style={[styles.noteBox, darkMode && { backgroundColor: theme.card }]}>
          <Ionicons
            name="information-circle-outline"
            size={21}
            color="#A26E4F"/>

          <Text style={styles.noteText}>
            Pending payments will be added to your received earnings once
            the payment is completed by the client.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Earning;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8FA",
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 30,
  },

  /* Header */
  header: {
    height: 65,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E6E6E6",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F1F4F8",
    justifyContent: "center",
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: "#A26E4F",
  },

  /* Section */
  sectionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#333333",
    marginTop: 22,
    marginBottom: 13,
  },

  /* Main Earnings Card */
  mainCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingVertical: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E4E4E4",
  },

  mainIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#DDCFCA",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },

  mainLabel: {
    fontSize: 15,
    color: "#777777",
  },

  mainAmount: {
    fontSize: 30,
    fontWeight: "800",
    color: "#A26E4F",
    marginTop: 4,
  },

  mainSubText: {
    fontSize: 12,
    color: "#999999",
    marginTop: 5,
  },

  /* Small Cards */
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 13,
  },

  smallCard: {
    width: "48.5%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#DDCFCA",
  },

  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#DDCFCA",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 9,
  },

  smallTitle: {
    fontSize: 13,
    color: "#777777",
  },

  receivedAmount: {
    fontSize: 19,
    fontWeight: "700",
    color: "#A26E4F",
    marginTop: 3,
  },

  pendingAmount: {
    fontSize: 19,
    fontWeight: "700",
    color: "#A26E4F",
    marginTop: 3,
  },

  /* Project Summary */
  projectSummary: {
    marginTop: 13,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#DDCFCA",
  },

  projectIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#DDCFCA",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 13,
  },

  projectLabel: {
    fontSize: 13,
    color: "#777777",
  },

  projectCount: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333333",
    marginTop: 2,
  },

  /* History Header */
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  historyCount: {
    fontSize: 12,
    color: "#888888",
    marginTop: 22,
  },

  /* Earning Card */
  earningCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 15,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: "#E3E3E3",
  },

  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },

  projectNameContainer: {
    flexDirection: "row",
    flex: 1,
    paddingRight: 8,
  },

  projectSmallIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#DDCFCA",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  projectName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#333333",
    marginTop: 2,
  },

  clientName: {
    fontSize: 12,
    color: "#888888",
    marginTop: 4,
  },

  /* Status */
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
  },

  paidBadge: {
    backgroundColor: "#EAF3EE",
  },

  partialBadge: {
    backgroundColor: "#FFF4E8",
  },

  pendingBadge: {
    backgroundColor: "#F8ECE8",
  },

  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },

  paidText: {
    color: "#4D805F",
  },

  partialText: {
    color: "#A26E4F",
  },

  pendingAmountText: {
    color: "#A26E4F",
  },

  /* Date */
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    marginBottom: 12,
  },

  dateText: {
    fontSize: 12,
    color: "#777777",
    marginLeft: 6,
  },

  /* Amount Box */
  amountBox: {
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
  },

  amountItem: {
    flex: 1,
    alignItems: "center",
  },

  amountLabel: {
    fontSize: 10,
    color: "#888888",
    marginBottom: 4,
  },

  totalFee: {
    fontSize: 12,
    fontWeight: "700",
    color: "#333333",
  },

  receivedText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#A26E4F",
  },

  pendingText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#A26E4F",
  },

  verticalLine: {
    width: 1,
    height: 30,
    backgroundColor: "#DDDDDD",
  },

  /* Note */
  noteBox: {
    flexDirection: "row",
    backgroundColor: "#EEF3F8",
    borderRadius: 13,
    padding: 13,
    marginTop: 5,
    alignItems: "flex-start",
  },

  noteText: {
    flex: 1,
    fontSize: 11,
    color: "#555555",
    lineHeight: 17,
    marginLeft: 8,
  },
});
