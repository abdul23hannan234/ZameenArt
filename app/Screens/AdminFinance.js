import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, SafeAreaView, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Alert from "../utils/LocalizedAlert";
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Text from './ThemedText';
import { supabase } from '../../Supabase';
import { readPickedImageBytes } from '../utils/readLocalFileBytes';

const formatMoney = (value) => `PKR ${(Number(value) || 0).toLocaleString()}`;
const projectFee = (project) => {
  const budget = Number(project?.budget);
  if (Number.isFinite(budget) && budget > 0) return budget;
  const match = String(project?.requirements || '').match(/Total service amount:\s*PKR\s*([\d,]+(?:\.\d+)?)/i);
  return match ? Number(match[1].replace(/,/g, '')) || 0 : 0;
};

export default function AdminFinance({ navigation }) {
  const [tab, setTab] = useState('review');
  const [receipts, setReceipts] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [sentPayouts, setSentPayouts] = useState([]);
  const [architectReviews, setArchitectReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw authError || new Error('Please sign in again.');
      if (user.app_metadata?.role !== 'admin') throw new Error('Admin access is required.');

      const [receiptResult, refundResult, completedResult, outgoingResult, reviewResult] = await Promise.all([
        supabase.from('payment_receipts')
          .select('id, project_request_id, client_id, architect_id, amount_paid, payment_method, account_title, receipt_path, created_at')
          .eq('verification_status', 'pending').order('created_at', { ascending: false }),
        supabase.from('project_requests')
          .select('id, client_id, architect_id, project_type, requirements, budget, created_at')
          .eq('payment_status', 'refund_pending').order('created_at', { ascending: false }),
        supabase.from('project_requests')
          .select('id, client_id, architect_id, project_type, requirements, budget, created_at')
          .eq('status', 'completed').order('created_at', { ascending: false }),
        supabase.from('outgoing_payments')
          .select('id, project_id, architect_id, amount, status, receipt_path, sent_at, created_at')
          .order('created_at', { ascending: false }),
        supabase.from('architect_reviews')
          .select('id, project_id, architect_id, project_name, project_type, rating, review, completed_at')
          .order('completed_at', { ascending: false }),
      ]);
      for (const result of [receiptResult, refundResult, completedResult, outgoingResult, reviewResult]) {
        if (result.error) throw result.error;
      }

      const requestIds = [...new Set((receiptResult.data || []).map((row) => row.project_request_id).filter(Boolean))];
      const reviewProjectIds = [...new Set((reviewResult.data || []).map((row) => row.project_id).filter(Boolean))];
      const outgoingProjectIds = [...new Set((outgoingResult.data || []).map((row) => row.project_id).filter(Boolean))];
      const [requestResult, refundReceiptResult, outgoingProjectResult] = await Promise.all([
        requestIds.length
          ? supabase.from('project_requests').select('id, project_type, client_name, requirements').in('id', requestIds)
          : Promise.resolve({ data: [], error: null }),
        (refundResult.data || []).length
          ? supabase.from('payment_receipts').select('id, project_request_id, amount_paid, payment_method, account_title, receipt_path').in('project_request_id', refundResult.data.map((row) => row.id))
          : Promise.resolve({ data: [], error: null }),
        outgoingProjectIds.length
          ? supabase.from('project_requests').select('id, project_type, client_name').in('id', outgoingProjectIds)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (requestResult.error) throw requestResult.error;
      if (refundReceiptResult.error) throw refundReceiptResult.error;
      if (outgoingProjectResult.error) throw outgoingProjectResult.error;

      const requestsById = new Map((requestResult.data || []).map((row) => [String(row.id), row]));
      const reviewRequestsResult = reviewProjectIds.length
        ? await supabase.from('project_requests').select('id, client_name, project_type').in('id', reviewProjectIds)
        : { data: [], error: null };
      if (reviewRequestsResult.error) throw reviewRequestsResult.error;
      const reviewRequestsById = new Map((reviewRequestsResult.data || []).map((row) => [String(row.id), row]));
      const reviewRows = (reviewResult.data || []).map((row) => ({
        ...row,
        project: reviewRequestsById.get(String(row.project_id)),
      }));
      const receiptRows = await Promise.all((receiptResult.data || []).map(async (row) => {
        const { data } = await supabase.storage.from('payment-receipts').createSignedUrl(row.receipt_path, 3600);
        return { ...row, project: requestsById.get(String(row.project_request_id)), imageUrl: data?.signedUrl || '' };
      }));
      const refundRows = await Promise.all((refundResult.data || []).map(async (request) => {
        const receipt = (refundReceiptResult.data || []).find((row) => String(row.project_request_id) === String(request.id));
        const { data } = receipt?.receipt_path
          ? await supabase.storage.from('payment-receipts').createSignedUrl(receipt.receipt_path, 3600)
          : { data: null };
        return { ...request, receipt, originalReceiptUrl: data?.signedUrl || '' };
      }));

      const paidIds = new Set((outgoingResult.data || []).map((row) => String(row.project_id)));
      const eligibleProjects = (completedResult.data || []).filter((row) => !paidIds.has(String(row.id)));
      const architectIds = [...new Set(eligibleProjects.map((row) => row.architect_id).filter(Boolean))];
      const accountsResult = architectIds.length
        ? await supabase.from('architect_payment_accounts').select('id, architect_id, provider, account_title, account_number, iban').in('architect_id', architectIds)
        : { data: [], error: null };
      if (accountsResult.error) throw accountsResult.error;
      const accountsByArchitect = new Map();
      (accountsResult.data || []).forEach((row) => {
        const key = String(row.architect_id);
        accountsByArchitect.set(key, [...(accountsByArchitect.get(key) || []), row]);
      });
      const payoutRows = eligibleProjects.map((row) => ({
        ...row,
        gross: projectFee(row),
        commissionRate: 5,
        account: (accountsByArchitect.get(String(row.architect_id)) || [])[0] || null,
      }));

      const outgoingProjectsById = new Map((outgoingProjectResult.data || []).map((row) => [String(row.id), row]));
      const sentRows = await Promise.all((outgoingResult.data || [])
        .filter((row) => row.status === 'sent')
        .map(async (row) => {
          const { data } = row.receipt_path
            ? await supabase.storage.from('settlement-receipts').createSignedUrl(row.receipt_path, 3600)
            : { data: null };
          return {
            ...row,
            project: outgoingProjectsById.get(String(row.project_id)),
            receiptUrl: data?.signedUrl || '',
          };
        }));

      setReceipts(receiptRows);
      setRefunds(refundRows);
      setPayouts(payoutRows);
      setSentPayouts(sentRows);
      setArchitectReviews(reviewRows);
    } catch (loadError) {
      setError(loadError?.message || 'Finance records could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const updateReceipt = async (receipt, approved) => {
    try {
      setBusyId(receipt.id);
      const { data: requestId, error: reviewError } = await supabase.rpc('review_project_payment_receipt', {
        p_receipt_id: receipt.id,
        p_approved: approved,
      });
      if (reviewError) throw reviewError;
      if (approved) {
        try {
          await supabase.functions.invoke('send-project-request-push', { body: { request_id: requestId } });
        } catch (notifyError) {
          console.warn('Request approved, but architect notification failed:', notifyError?.message);
        }
      }
      await loadData();
    } catch (actionError) {
      Alert.alert('Could not update payment', actionError?.message || 'Please try again.');
    } finally {
      setBusyId('');
    }
  };

  const chooseProof = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Allow photo library access to upload the transfer receipt.');
      return null;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.8, base64: true });
    if (result.canceled || !result.assets?.[0]) return null;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > 10 * 1024 * 1024) {
      Alert.alert('Image too large', 'Choose a transfer receipt smaller than 10MB.');
      return null;
    }
    return asset;
  };

  const uploadProof = async (asset, projectId, type) => {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw authError || new Error('Please sign in again.');
    const bytes = await readPickedImageBytes(asset);
    const contentType = asset.mimeType || 'image/jpeg';
    const extension = contentType.includes('png') ? 'png' : 'jpg';
    const path = `${user.id}/${projectId}-${type}-${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from('settlement-receipts')
      .upload(path, bytes, { contentType, upsert: false });
    if (uploadError) throw uploadError;
    return { path, userId: user.id };
  };

  const recordRefund = async (project) => {
    try {
      setBusyId(String(project.id));
      const receipt = project.receipt;
      if (!receipt) throw new Error('Payment receipt for this project could not be found.');
      const proof = await chooseProof();
      if (!proof) return;
      const { path, userId } = await uploadProof(proof, project.id, 'refund');
      const { error: insertError } = await supabase.from('payment_refunds').insert({
        project_request_id: project.id,
        payment_receipt_id: receipt.id,
        client_id: project.client_id,
        amount: Number(receipt.amount_paid),
        receipt_path: path,
        refunded_by: userId,
      });
      if (insertError) throw insertError;
      const { error: updateError } = await supabase.from('project_requests')
        .update({ payment_status: 'refunded' }).eq('id', project.id);
      if (updateError) throw updateError;
      await loadData();
    } catch (actionError) {
      Alert.alert('Refund record could not be saved', actionError?.message || 'Please try again.');
    } finally {
      setBusyId('');
    }
  };

  const recordPayout = async (project) => {
    try {
      setBusyId(String(project.id));
      if (!project.account) throw new Error('Architect has not added a receiving account.');
      if (!project.gross) throw new Error('Project fee could not be read from this request.');
      const proof = await chooseProof();
      if (!proof) return;
      const { path, userId } = await uploadProof(proof, project.id, 'payout');
      const commissionAmount = Math.round(project.gross * project.commissionRate) / 100;
      const netAmount = Math.max(0, project.gross - commissionAmount);
      const { error: insertError } = await supabase.from('outgoing_payments').insert({
        recipient_name: project.account.account_title || 'Architect',
        method: project.account.provider || 'External transfer',
        transaction_reference: path,
        notes: `Architect payout for project ${project.id}`,
        project_request_id: String(project.id),
        project_id: project.id,
        architect_id: project.architect_id,
        amount: netAmount,
        status: 'sent',
        receipt_path: path,
        sent_by: userId,
      });
      if (insertError) throw insertError;
      const { error: updateError } = await supabase.from('project_requests')
        .update({ payment_status: 'paid_out' }).eq('id', project.id);
      if (updateError) throw updateError;
      await loadData();
    } catch (actionError) {
      Alert.alert('Payout record could not be saved', actionError?.message || 'Please try again.');
    } finally {
      setBusyId('');
    }
  };

  const markPayoutReceived = async (payment) => {
    try {
      setBusyId(String(payment.id));
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw authError || new Error('Please sign in again.');
      const { error: updateError } = await supabase.from('outgoing_payments')
        .update({ status: 'received', received_by: user.id, received_at: new Date().toISOString() })
        .eq('id', payment.id)
        .eq('status', 'sent');
      if (updateError) throw updateError;
      await loadData();
    } catch (actionError) {
      Alert.alert('Could not confirm payout receipt', actionError?.message || 'Please try again.');
    } finally {
      setBusyId('');
    }
  };

  const renderReceipt = (item) => (
    <View key={item.id} style={styles.card}>
      <Text style={styles.cardTitle}>{item.project?.project_type || 'Project request'}</Text>
      <Text style={styles.detail}>Client: {item.project?.client_name || item.client_id}</Text>
      <Text style={styles.detail}>Client transfer · {formatMoney(item.amount_paid)} · {item.payment_method || 'External payment'}</Text>
      {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.proofImage} resizeMode="contain" /> : <Text style={styles.detail}>Receipt image unavailable</Text>}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.approveButton} onPress={() => updateReceipt(item, true)} disabled={!!busyId}>
          {busyId === item.id ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Approve · send to architect</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.rejectButton} onPress={() => updateReceipt(item, false)} disabled={!!busyId}>
          <Text style={styles.buttonText}>Reject · refund due</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.back}><Ionicons name="arrow-back" size={22} color="#6D4D35" /></TouchableOpacity>
        <View style={{ flex: 1 }}><Text style={styles.title}>Admin Payment Workflow</Text><Text style={styles.subtitle}>External transfers, receipt review, refunds and architect payouts</Text></View>
        <TouchableOpacity onPress={() => navigation?.navigate?.('AdminNotifications')} style={styles.back} accessibilityLabel="Open admin notifications"><Ionicons name="notifications-outline" size={20} color="#6D4D35" /></TouchableOpacity>
        <TouchableOpacity onPress={() => navigation?.navigate?.('AdminAIChatImages')} style={styles.back} accessibilityLabel="Open AI chat image records"><Ionicons name="images-outline" size={20} color="#6D4D35" /></TouchableOpacity>
        <TouchableOpacity onPress={loadData} style={styles.back} accessibilityLabel="Refresh finance records"><Ionicons name="refresh" size={20} color="#6D4D35" /></TouchableOpacity>
      </View>
      <View style={styles.tabs}>
        {[['review', `Review (${receipts.length})`], ['refunds', `Refunds (${refunds.length})`], ['payouts', `Payouts (${payouts.length + sentPayouts.length})`], ['clientReviews', `Client reviews (${architectReviews.length})`]].map(([id, label]) => (
          <TouchableOpacity key={id} onPress={() => setTab(id)} style={[styles.tab, tab === id && styles.activeTab]}><Text style={[styles.tabText, tab === id && styles.activeTabText]}>{label}</Text></TouchableOpacity>
        ))}
      </View>
      {loading ? <ActivityIndicator color="#6D4D35" style={{ marginTop: 35 }} /> : <ScrollView contentContainerStyle={styles.content}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {tab === 'review' ? receipts.map(renderReceipt) : null}
        {tab === 'refunds' ? refunds.map((project) => (
          <View key={project.id} style={styles.card}>
            <Text style={styles.cardTitle}>{project.project_type || 'Project request'} · refund required</Text>
            <Text style={styles.detail}>Client: {project.client_id}</Text>
            <Text style={styles.detail}>Transfer the original payment back to the client using an external app, then record its receipt here.</Text>
            <Text style={styles.detail}>Original receipt amount: {formatMoney(project.receipt?.amount_paid)}</Text>
            {project.originalReceiptUrl ? <Image source={{ uri: project.originalReceiptUrl }} style={styles.proofImage} resizeMode="contain" /> : null}
            <TouchableOpacity style={styles.primaryButton} onPress={() => recordRefund(project)} disabled={!!busyId}>
              {busyId === String(project.id) ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Record refund receipt · mark refunded</Text>}
            </TouchableOpacity>
          </View>
        )) : null}
        {tab === 'payouts' ? sentPayouts.map((payment) => (
          <View key={payment.id} style={styles.card}>
            <Text style={styles.cardTitle}>{payment.project?.project_type || 'Architect payout'}</Text>
            <Text style={styles.detail}>Architect ID: {payment.architect_id}</Text>
            <Text style={styles.detail}>Payout sent · {formatMoney(payment.amount)}</Text>
            {payment.receiptUrl ? <Image source={{ uri: payment.receiptUrl }} style={styles.proofImage} resizeMode="contain" /> : <Text style={styles.detail}>Transfer receipt unavailable</Text>}
            <TouchableOpacity style={styles.primaryButton} onPress={() => markPayoutReceived(payment)} disabled={!!busyId}>
              {busyId === String(payment.id) ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Mark payout received</Text>}
            </TouchableOpacity>
          </View>
        )) : null}
        {tab === 'payouts' ? payouts.map((project) => {
          const commission = Math.round(project.gross * project.commissionRate) / 100;
          return <View key={project.id} style={styles.card}>
            <Text style={styles.cardTitle}>{project.project_type || 'Completed project'}</Text>
            <Text style={styles.detail}>Gross fee: {formatMoney(project.gross)}</Text>
            <Text style={styles.detail}>Admin commission ({project.commissionRate}%): {formatMoney(commission)}</Text>
            <Text style={styles.netAmount}>Architect payout: {formatMoney(project.gross - commission)}</Text>
            {project.account ? <Text style={styles.detail}>Send to {project.account.provider} · {project.account.account_title} · {project.account.account_number}</Text> : <Text style={styles.error}>Architect has not added a receiving account.</Text>}
            <TouchableOpacity style={styles.primaryButton} onPress={() => recordPayout(project)} disabled={!!busyId || !project.account}>
              {busyId === String(project.id) ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Record payout receipt after external transfer</Text>}
            </TouchableOpacity>
          </View>;
        }) : null}
        {tab === 'clientReviews' ? architectReviews.map((review) => (
          <View key={review.id} style={styles.card}>
            <Text style={styles.cardTitle}>{review.project?.project_type || review.project_type || review.project_name || 'Completed project'}</Text>
            <Text style={styles.detail}>Client: {review.project?.client_name || 'Client'}</Text>
            <Text style={styles.detail}>Architect ID: {review.architect_id}</Text>
            <Text style={styles.reviewRating}>{'★'.repeat(Number(review.rating) || 0)}{'☆'.repeat(5 - (Number(review.rating) || 0))}  {review.rating}/5</Text>
            {review.review ? <Text style={styles.detail}>{review.review}</Text> : <Text style={styles.detail}>No written comment.</Text>}
            <Text style={styles.reviewDate}>{new Date(review.completed_at).toLocaleDateString()}</Text>
          </View>
        )) : null}
        {!error && !receipts.length && tab === 'review' ? <Text style={styles.empty}>No client payment receipts are waiting for review.</Text> : null}
        {!error && !refunds.length && tab === 'refunds' ? <Text style={styles.empty}>No refunds are waiting to be recorded.</Text> : null}
        {!error && !payouts.length && !sentPayouts.length && tab === 'payouts' ? <Text style={styles.empty}>No completed projects are waiting for architect payout.</Text> : null}
        {!error && !architectReviews.length && tab === 'clientReviews' ? <Text style={styles.empty}>No client reviews have been submitted yet.</Text> : null}
      </ScrollView>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF8F4' },
  header: { padding: 16, paddingTop: 20, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: '#EAD8CE', backgroundColor: '#FFF' },
  back: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F7F0EB' },
  title: { color: '#6D4D35', fontSize: 18, fontWeight: '800' },
  subtitle: { color: '#806D61', fontSize: 11, lineHeight: 16, marginTop: 3 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingHorizontal: 14, paddingVertical: 12 },
  tab: { flex: 1, minHeight: 42, paddingHorizontal: 4, borderRadius: 11, backgroundColor: '#F3E9E3', alignItems: 'center', justifyContent: 'center' },
  activeTab: { backgroundColor: '#6D4D35' }, tabText: { color: '#6D4D35', fontSize: 11, fontWeight: '700' }, activeTabText: { color: '#FFF' },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  reviewRating: { color: '#D99B26', fontSize: 16, fontWeight: '800', marginVertical: 8 },
  reviewDate: { color: '#806D61', fontSize: 11, marginTop: 8 },
  card: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EAD8CE', borderRadius: 16, padding: 15, marginBottom: 13 },
  cardTitle: { color: '#3B2E27', fontSize: 15, fontWeight: '800', marginBottom: 7 },
  detail: { color: '#77685D', fontSize: 12, lineHeight: 18, marginBottom: 5 },
  proofImage: { width: '100%', height: 180, backgroundColor: '#F7F4F1', borderRadius: 12, marginVertical: 9 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  approveButton: { flex: 1, minHeight: 44, borderRadius: 11, backgroundColor: '#2E8552', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  rejectButton: { flex: 1, minHeight: 44, borderRadius: 11, backgroundColor: '#A7473D', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  primaryButton: { minHeight: 46, borderRadius: 12, backgroundColor: '#6D4D35', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, marginTop: 10 },
  buttonText: { color: '#FFF', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  netAmount: { color: '#2E8552', fontSize: 14, fontWeight: '800', marginVertical: 5 },
  empty: { color: '#806D61', fontSize: 13, textAlign: 'center', paddingVertical: 35 },
  error: { color: '#A7473D', fontSize: 12, lineHeight: 18, marginBottom: 8 },
});
