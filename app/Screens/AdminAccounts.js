import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Text from './ThemedText';
import { supabase } from '@/Supabase';

const accountFields = [
  ['Account title', 'account_title'],
  ['Account number / mobile number', 'account_number'],
];

export default function AdminAccounts({ navigation, route }) {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadAccounts = async () => {
      const { data, error: queryError } = await supabase
        .from('payment_accounts')
        .select('id, method, account_title, account_number, enabled')
        .eq('enabled', true)
        .order('updated_at', { ascending: false });
      if (!active) return;
      if (queryError) setError(queryError.message || 'Admin account details are not available right now.');
      else setAccounts(data || []);
      setLoading(false);
    };
    loadAccounts();
    return () => { active = false; };
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={22} color="#6D4D35" />
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.headerIcon}><Ionicons name="wallet-outline" size={25} color="#6D4D35" /></View>
          <Text style={styles.eyebrow}>PAYMENT DETAILS</Text>
          <Text style={styles.title}>Admin Payment Accounts</Text>
          <Text style={styles.subtitle}>Send your payment using an external bank or wallet app, then upload the receipt for admin review.</Text>
        </View>

        {loading ? <ActivityIndicator color="#6D4D35" style={styles.loader} /> : null}
        {!loading && error ? (
          <View style={styles.emptyCard}><Ionicons name="alert-circle-outline" size={28} color="#9A5C45" /><Text style={styles.emptyTitle}>Could not load accounts</Text><Text style={styles.emptyText}>{error}</Text></View>
        ) : null}
        {!loading && !error && accounts.length === 0 ? (
          <View style={styles.emptyCard}><Ionicons name="card-outline" size={28} color="#6D4D35" /><Text style={styles.emptyTitle}>No admin accounts available</Text><Text style={styles.emptyText}>The admin has not added an active payment account yet.</Text></View>
        ) : null}
        {!loading && !error && accounts.map((account, index) => (
          <TouchableOpacity
            key={account.id || index}
            style={styles.accountCard}
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel={`Select ${account.method || 'payment'} and upload receipt`}
            onPress={() => navigation.navigate('PaymentReceipt', {
              account,
              architectId: route?.params?.architectId,
              requestData: route?.params?.requestData,
            })}
          >
            <View style={styles.cardTop}>
              <View style={styles.bankIcon}><Ionicons name="business-outline" size={21} color="#6D4D35" /></View>
              <Text style={styles.accountHeading}>{account.method || `Account ${index + 1}`}</Text>
            </View>
            {accountFields.map(([label, key]) => {
              const value = account[key];
              return value ? <View style={styles.detailRow} key={label}><Text style={styles.detailLabel}>{label}</Text><Text selectable style={styles.detailValue}>{String(value)}</Text></View> : null;
            })}
            <View style={styles.selectRow}><Text style={styles.selectText}>Pay externally and upload receipt</Text><Ionicons name="chevron-forward" size={18} color="#6D4D35" /></View>
          </TouchableOpacity>
        ))}

        <View style={styles.note}><Ionicons name="information-circle-outline" size={18} color="#80644F" /><Text style={styles.noteText}>Your receipt will be reviewed by the admin before the request is sent to the architect.</Text></View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F1EF' },
  content: { paddingHorizontal: 20, paddingBottom: 36, maxWidth: 560, width: '100%', alignSelf: 'center' },
  backButton: { marginTop: 24, width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  header: { alignItems: 'center', paddingTop: 28, paddingBottom: 24 },
  headerIcon: { width: 58, height: 58, borderRadius: 20, backgroundColor: '#EAE1DA', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  eyebrow: { color: '#8B6B54', fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  title: { color: '#3B2E27', fontSize: 27, fontWeight: '700', marginTop: 6 },
  subtitle: { color: '#77716D', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, maxWidth: 320 },
  loader: { marginTop: 34 },
  accountCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: '#E7DED7' },
  selectRow: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F0EBE7', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { color: '#6D4D35', fontSize: 12, fontWeight: '600' },
  cardTop: { flexDirection: 'row', alignItems: 'center', paddingBottom: 14, marginBottom: 2, borderBottomWidth: 1, borderBottomColor: '#F0EBE7' },
  bankIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#F4F0ED', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  accountHeading: { flex: 1, color: '#3B2E27', fontWeight: '700', fontSize: 16 },
  detailRow: { paddingTop: 13 },
  detailLabel: { color: '#8A817B', fontSize: 12, marginBottom: 4 },
  detailValue: { color: '#3B2E27', fontSize: 15, fontWeight: '600' },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#E7DED7' },
  emptyTitle: { color: '#3B2E27', fontSize: 16, fontWeight: '700', marginTop: 12 },
  emptyText: { color: '#77716D', fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 6 },
  note: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EEE7E1', borderRadius: 12, padding: 13, marginTop: 4 },
  noteText: { flex: 1, color: '#6F5A49', fontSize: 12, lineHeight: 18, marginLeft: 8 },
});
