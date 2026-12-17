import React, { useCallback, useState } from "react";
import { ActivityIndicator, Image, Modal, SafeAreaView, View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import Text from './ThemedText';
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../Theme/ThemeProvider";
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../Supabase';

const Earning = ({ navigation }) => {
  const { theme, darkMode } = useTheme();
  const [earningsData, setEarningsData] = useState([]);
  const [paymentAccounts, setPaymentAccounts] = useState([]);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useFocusEffect(useCallback(() => {
    let active = true;
    const loadEarnings = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) throw userError || new Error('Please sign in again.');

        const [requestsResult, payoutsResult, accountsResult] = await Promise.all([
          supabase.from('project_requests')
            .select('id, project_type, client_name, requirements, budget, created_at, completed_at, work_completed_at')
            .eq('architect_id', user.id)
            .order('created_at', { ascending: false }),
          supabase.from('outgoing_payments')
            .select('id, project_id, amount, status, receipt_path, sent_at, received_at, created_at')
            .eq('architect_id', user.id)
            .order('created_at', { ascending: false }),
          supabase.from('architect_payment_accounts')
            .select('id, provider, account_title, account_number, iban')
            .eq('architect_id', user.id)
            .order('created_at', { ascending: false }),
        ]);
        if (!active) return;
        if (accountsResult.error) throw accountsResult.error;

        // Show the saved receiving account even if an earnings/receipt query
        // needs a database migration or otherwise fails.
        setPaymentAccounts(accountsResult.data || []);
        if (requestsResult.error) throw requestsResult.error;
        if (payoutsResult.error) throw payoutsResult.error;
        const payoutsByRequest = new Map((payoutsResult.data || []).map((payout) => [String(payout.project_id), payout]));
        const parseProjectFee = (requirements) => {
          const match = String(requirements || '').match(/Total service amount:\s*PKR\s*([\d,]+(?:\.\d+)?)/i);
          return match ? Number(match[1].replace(/,/g, '')) || 0 : 0;
        };
        const requestsById = new Map((requestsResult.data || []).map((request) => [String(request.id), request]));
        // Only payouts actually recorded by the admin appear in architect earnings.
        const projectIds = [...payoutsByRequest.keys()];
        const rows = await Promise.all([...projectIds].map(async (projectId) => {
          const request = requestsById.get(projectId);
          const payout = payoutsByRequest.get(projectId);
          const parsedFee = parseProjectFee(request?.requirements);
          const payoutGross = Number(payout?.gross_amount);
          const paidAmount = Number(payout?.amount);
          const totalFee = (Number(request?.budget) > 0 ? Number(request.budget) : 0) || parsedFee || (Number.isFinite(payoutGross) && payoutGross > 0
            ? payoutGross
            : Number.isFinite(paidAmount) && paidAmount > 0
              ? Math.round(paidAmount / 0.95)
              : 0);
          const netAmount = payout && Number.isFinite(paidAmount)
            ? paidAmount
            : Math.max(totalFee - Math.round(totalFee * 5) / 100, 0);
          const commission = Math.max(totalFee - netAmount, 0);
          const wasReceived = payout?.status === 'received';
          let receiptUrl = '';
          if (payout?.receipt_path) {
            for (const bucket of ['settlement-receipts', 'project-payout-proofs']) {
              const { data } = await supabase.storage.from(bucket).createSignedUrl(payout.receipt_path, 3600);
              if (data?.signedUrl) {
                receiptUrl = data.signedUrl;
                break;
              }
            }
          }
          return {
            id: projectId,
            projectName: request?.project_type || 'Project',
            clientName: request?.client_name || 'Client',
            totalFee,
            commission,
            netAmount,
            received: wasReceived ? netAmount : 0,
            date: payout?.received_at || payout?.sent_at || payout?.created_at
              ? new Date(payout.received_at || payout.sent_at || payout.created_at).toLocaleDateString()
              : (request?.created_at ? new Date(request.created_at).toLocaleDateString() : '—'),
            completedDate: request?.work_completed_at || request?.completed_at
              ? new Date(request.work_completed_at || request.completed_at).toLocaleDateString()
              : payout?.sent_at ? new Date(payout.sent_at).toLocaleDateString()
              : '—',
            status: payout?.status === 'received' ? 'Received' : 'Sent',
            receiptUrl,
          };
        }));
        setEarningsData(rows);
      } catch (error) {
        if (active) setLoadError(error?.message || 'Unable to load earnings. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadEarnings();
    return () => { active = false; };
  }, []));

  // Calculate totals
  const receivedAmount = earningsData.reduce(
    (sum, item) => sum + item.received,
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
        <View style={[styles.accountSection, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.accountSectionHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.accountSectionTitle}>Payment receiving account</Text>
              <Text style={styles.accountSectionSubtitle}>Account where admin sends your project payout</Text>
            </View>
            <TouchableOpacity
              style={styles.accountEditButton}
              onPress={() => navigation.navigate('ArchitectPaymentAccounts')}
              accessibilityRole="button"
              accessibilityLabel="Edit payment accounts">
              <Ionicons name="create-outline" size={21} color="#A26E4F" />
            </TouchableOpacity>
          </View>
          {loading ? <ActivityIndicator color="#A26E4F" style={{ paddingVertical: 12 }} /> : paymentAccounts.length ? paymentAccounts.map((account) => (
            <View key={account.id} style={styles.receivingAccountRow}>
              <Ionicons name={account.provider === 'UBL' ? 'business-outline' : 'phone-portrait-outline'} size={20} color="#A26E4F" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.receivingProvider}>{account.provider}</Text>
                <Text style={styles.receivingAccountText}>{account.account_title} · {account.account_number}</Text>
                {account.iban ? <Text style={styles.receivingAccountText}>{account.iban}</Text> : null}
              </View>
            </View>
          )) : <Text style={styles.emptyAccountText}>No receiving account added yet.</Text>}
        </View>

        {/* Earnings Summary */}
        <Text style={styles.sectionTitle}>Earnings Summary</Text>

        <View style={[styles.mainCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.mainIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
            <Ionicons name="wallet-outline" size={30} color="#A26E4F" />
          </View>

          <Text style={styles.mainLabel}>Received from Admin payouts</Text>

          <Text style={styles.mainAmount}>
            Rs. {receivedAmount.toLocaleString()}
          </Text>

          <Text style={styles.mainSubText}>
            Confirmed transfers sent by Admin after commission
          </Text>
        </View>

        {/* Received totals */}
        <View style={styles.row}>
          <View style={[styles.smallCard, { width: '100%' }, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.iconCircle, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Ionicons name="checkmark-circle-outline" size={24} color="#A26E4F" />
            </View>

            <Text style={styles.smallTitle}>Received</Text>

            <Text style={styles.receivedAmount}>
              Rs. {receivedAmount.toLocaleString()}
            </Text>
          </View>

        </View>

        {/* Projects Count */}
        <View style={[styles.projectSummary, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.projectIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
            <Ionicons name="briefcase-outline" size={25} color="#A26E4F" />
          </View>

          <View>
            <Text style={styles.projectLabel}>Projects with Admin payouts</Text>
            <Text style={styles.projectCount}>
              {earningsData.length} Projects
            </Text>
          </View>
        </View>

        {/* Architect payout history */}
        <View style={styles.historyHeader}>
          <Text style={styles.sectionTitle}>Earning History</Text>

          <Text style={styles.historyCount}>
            {earningsData.length} Records
          </Text>
        </View>

        {loading ? <ActivityIndicator color="#A26E4F" style={{ marginVertical: 24 }} /> : loadError ? (
          <Text style={styles.emptyHistory}>{loadError}</Text>
        ) : earningsData.length ? earningsData.map((item) => (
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
                  <Text style={styles.completedProjectText}>
                    Project completed · {item.completedDate}
                  </Text>
                </View>
              </View>

              {/* Status */}
              <View
                style={[
                  styles.statusBadge,
                  item.status === "Received" || item.status === "Paid"
                    ? styles.paidBadge
                    : styles.pendingBadge,
                  darkMode && { backgroundColor: theme.cardMuted },
                ]} >
                <Text
                  style={[
                    styles.statusText,
                    item.status === "Received" || item.status === "Paid"
                      ? styles.paidText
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
            <View style={[styles.earnedSummary, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Text style={styles.earnedSummaryLabel}>Admin payout for this project</Text>
              <Text style={styles.earnedSummaryAmount}>Rs. {item.netAmount.toLocaleString()}</Text>
            </View>

            <View style={[styles.amountBox, darkMode && { backgroundColor: theme.cardMuted }]}>
              <View style={styles.amountItem}>
                <Text style={styles.amountLabel}>Total Fee</Text>
                <Text style={styles.totalFee}>
                  Rs. {item.totalFee.toLocaleString()}
                </Text>
              </View>

              <View style={styles.verticalLine} />

              <View style={styles.amountItem}>
                <Text style={styles.amountLabel}>Admin payout</Text>
                <Text style={styles.receivedText}>Rs. {item.netAmount.toLocaleString()}</Text>
              </View>
            </View>
            <Text style={styles.commissionLine}>Admin commission: Rs. {item.commission.toLocaleString()}</Text>
            {item.receiptUrl ? <TouchableOpacity style={styles.payoutReceiptButton} onPress={() => setSelectedReceipt(item.receiptUrl)}>
              <Ionicons name="receipt-outline" size={17} color="#FFFFFF" /><Text style={styles.payoutReceiptText}>View payment receipt</Text>
            </TouchableOpacity> : null}
          </View>
        )) : <Text style={styles.emptyHistory}>No earning or payment records yet.</Text>}

        {/* Bottom Note */}
        <View style={[styles.noteBox, darkMode && { backgroundColor: theme.card }]}>
          <Ionicons
            name="information-circle-outline"
            size={21}
            color="#A26E4F"/>

          <Text style={styles.noteText}>
            Admin sends your net payout after the project is completed. The transfer receipt will appear here once it is recorded.
          </Text>
        </View>
      </ScrollView>
      <Modal visible={!!selectedReceipt} transparent animationType="fade" onRequestClose={() => setSelectedReceipt(null)}>
        <View style={styles.receiptOverlay}>
          <View style={[styles.receiptModal, darkMode && { backgroundColor: theme.card }]}>
            <View style={styles.receiptModalHeader}>
              <Text style={[styles.sectionTitle, { marginTop: 0, marginBottom: 0 }, darkMode && { color: theme.text }]}>Payout receipt</Text>
              <TouchableOpacity onPress={() => setSelectedReceipt(null)} accessibilityLabel="Close receipt">
                <Ionicons name="close-circle" size={28} color="#6D4D35" />
              </TouchableOpacity>
            </View>
            {selectedReceipt ? <Image source={{ uri: selectedReceipt }} style={styles.receiptImage} resizeMode="contain" /> : null}
          </View>
        </View>
      </Modal>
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

  accountSection: {
    marginTop: 16,
    padding: 15,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E4E4',
  },
  accountSectionHeader: { flexDirection: 'row', alignItems: 'center' },
  accountSectionTitle: { color: '#333333', fontSize: 15, fontWeight: '700' },
  accountSectionSubtitle: { color: '#888888', fontSize: 11, marginTop: 3 },
  accountEditButton: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8F1ED', marginLeft: 10 },
  receivingAccountRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 13, marginTop: 12, borderTopWidth: 1, borderTopColor: '#EEE4DF' },
  receivingProvider: { color: '#4A3A32', fontSize: 13, fontWeight: '700' },
  receivingAccountText: { color: '#777777', fontSize: 12, marginTop: 3 },
  emptyAccountText: { color: '#888888', fontSize: 12, paddingTop: 14 },
  emptyHistory: { textAlign: 'center', color: '#888888', fontSize: 13, paddingVertical: 24, lineHeight: 20 },
  completedProjectText: { color: '#27845B', fontSize: 11, fontWeight: '700', marginTop: 4 },
  earnedSummary: { marginTop: 12, paddingVertical: 11, paddingHorizontal: 13, borderRadius: 11, backgroundColor: '#EAF5EE', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  earnedSummaryLabel: { color: '#466B53', fontSize: 12, fontWeight: '600', flex: 1 },
  earnedSummaryAmount: { color: '#187647', fontSize: 15, fontWeight: '800', marginLeft: 8 },
  commissionLine: { textAlign: 'center', color: '#806D61', fontSize: 11, marginTop: 10 },
  payoutReceiptButton: { minHeight: 40, borderRadius: 10, backgroundColor: '#6D4D35', flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  payoutReceiptText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  receiptOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: 18 },
  receiptModal: { backgroundColor: '#FFFFFF', borderRadius: 17, padding: 15 },
  receiptModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  receiptImage: { width: '100%', height: 430, backgroundColor: '#F4F1EF', borderRadius: 12 },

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
