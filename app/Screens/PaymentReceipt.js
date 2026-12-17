import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import Alert from "../utils/LocalizedAlert";
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Text from './ThemedText';
import { supabase } from '../../Supabase';
import { readPickedImageBytes } from '../utils/readLocalFileBytes';

const makeUuid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
  const random = (Math.random() * 16) | 0;
  const value = character === 'x' ? random : (random & 0x3) | 0x8;
  return value.toString(16);
});

export default function PaymentReceipt({ navigation, route }) {
  const account = route?.params?.account || {};
  const architectId = route?.params?.architectId || null;
  const requestData = route?.params?.requestData || {};
  const [receipt, setReceipt] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [pricedServices, setPricedServices] = useState([]);
  const [feeLoading, setFeeLoading] = useState(true);
  const [feeError, setFeeError] = useState('');
  const [submitResult, setSubmitResult] = useState(null);

  useEffect(() => {
    let active = true;
    const validServiceKeys = ['architecture_fee', 'interior_design_fee', 'exterior_design_fee'];
    const services = (Array.isArray(requestData.services) ? requestData.services : [])
      .filter((service) => validServiceKeys.includes(service.key));
    const serviceKeys = services.map((service) => service.key);
    const areaMarla = Number(requestData.area_marla);

    const applyPublicProfile = (data) => {
      const nextPrices = services.map((service) => {
        const rate = data?.[service.key];
        if (rate == null || !Number.isFinite(Number(rate))) return null;
        const feePerMarla = Number(rate);
        return {
          key: service.key,
          label: service.label,
          fee_per_marla: feePerMarla,
          amount: Math.round(feePerMarla * areaMarla * 100) / 100,
        };
      });
      if (!nextPrices.length || nextPrices.some((service) => !service)) {
        setPricedServices([]);
        setFeeError('The current price for this service is unavailable. Please go back and contact the architect.');
      } else {
        setPricedServices(nextPrices);
        setFeeError('');
      }
      setFeeLoading(false);
    };

    if (!architectId || !serviceKeys.length || !Number.isFinite(areaMarla) || areaMarla <= 0) {
      setFeeError('Service or plot area is missing. Please go back and complete your request.');
      setFeeLoading(false);
      return undefined;
    }

    supabase.from('public_profile').select(serviceKeys.join(',')).eq('id', architectId).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setFeeError(error.message || 'Could not load the current service price.');
          setFeeLoading(false);
        } else {
          applyPublicProfile(data);
        }
      });

    const channel = supabase
      .channel(`payment-service-price-${architectId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'public_profile',
        filter: `id=eq.${architectId}`,
      }, ({ new: data }) => {
        if (active) applyPublicProfile(data);
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [architectId, requestData.area_marla, requestData.services]);

  const calculatedAmount = pricedServices.length
    ? Math.round(pricedServices.reduce((total, service) => total + service.amount, 0) * 100) / 100
    : null;
  const areaMarla = Number(requestData.area_marla);

  const chooseReceipt = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Allow photo library access to upload your payment receipt.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      const image = result.assets[0];
      if (image.fileSize && image.fileSize > 10 * 1024 * 1024) {
        Alert.alert('Image too large', 'Choose a receipt image smaller than 10MB.');
        return;
      }
      setReceipt(image);
    }
  };

  const submitReceipt = async () => {
    const numericAmount = Number(calculatedAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setSubmitResult({ title: 'Amount unavailable', message: feeError || 'The service amount could not be calculated.', success: false });
      return;
    }
    if (!receipt?.uri) {
      setSubmitResult({ title: 'Receipt required', message: 'Upload a clear image of your payment receipt.', success: false });
      return;
    }
    if (!architectId || !requestData.project_type || !requestData.location || !requestData.requirements || !pricedServices.length) {
      setSubmitResult({ title: 'Request details missing', message: 'Go back and complete the project request before sending payment proof.', success: false });
      return;
    }

    let savedRequestId = null;
    let uploadedReceiptPath = null;
    try {
      setUploading(true);
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw userError || new Error('Please sign in again.');

      const requestId = makeUuid();
      const { data: clientAccount } = await supabase
        .from('users')
        .select('full_name, surname')
        .eq('id', user.id)
        .maybeSingle();
      const clientName = [
        clientAccount?.full_name || user.user_metadata?.full_name,
        clientAccount?.surname || user.user_metadata?.surname,
      ].filter(Boolean).join(' ') || user.email?.split('@')[0] || '';

      const { error: requestError } = await supabase.from('project_requests').insert({
        id: requestId,
        client_id: user.id,
        client_name: clientName,
        architect_id: architectId,
        project_type: requestData.project_type,
        location: requestData.location,
        plot_area: requestData.plot_area,
        requirements: `${requestData.requirements}\n\nRequested services:\n${pricedServices.map((service) => `${service.label}: PKR ${service.fee_per_marla} per Marla × ${areaMarla.toFixed(2)} Marla = PKR ${service.amount}`).join('\n')}\nPlot area: ${requestData.plot_area} (${areaMarla.toFixed(2)} Marla).\nTotal service amount: PKR ${numericAmount}.`,
        budget: requestData.budget,
        floors: requestData.floors,
        bedrooms: requestData.bedrooms,
        bathrooms: requestData.bathrooms,
        deadline: requestData.deadline,
        description: requestData.description,
      });
      if (requestError) throw requestError;
      savedRequestId = requestId;

      // Save the request first. It stays hidden from the architect until Admin
      // verifies the receipt and changes payment_status to "approved".
      const imageBuffer = await readPickedImageBytes(receipt);
      const contentType = receipt.mimeType || 'image/jpeg';
      const extension = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
      const path = `${user.id}/${Date.now()}-receipt.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from('payment-receipts')
        .upload(path, imageBuffer, { contentType, upsert: false });
      if (uploadError) throw uploadError;
      uploadedReceiptPath = path;

      const { error: recordError } = await supabase.from('payment_receipts').insert({
        client_id: user.id,
        architect_id: architectId,
        project_request_id: requestId,
        project_type: requestData.project_type,
        payment_account_id: account.id == null ? null : String(account.id),
        payment_method: account.method || account.bank_name || account.provider || null,
        account_title: account.account_title || null,
        amount_due: numericAmount,
        amount_paid: numericAmount,
        receipt_path: path,
        verification_status: 'pending',
      });
      if (recordError) {
        throw recordError;
      }

      setSubmitResult({
        title: 'Payment receipt submitted',
        message: 'Your request is pending approval from Admin. You will be notified after the payment receipt is reviewed.',
        success: true,
      });
    } catch (error) {
      if (uploadedReceiptPath) {
        await supabase.storage.from('payment-receipts').remove([uploadedReceiptPath]);
      }
      if (savedRequestId) {
        await supabase.from('project_requests').delete().eq('id', savedRequestId);
      }
      setSubmitResult({
        title: 'Request could not be sent',
        message: error?.message || 'The request and receipt could not be saved. Please try again.',
        success: false,
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} accessibilityLabel="Go back">
            <Ionicons name="arrow-back" size={22} color={palette.brown} />
          </TouchableOpacity>

          <View style={styles.header}>
            <View style={styles.headerIcon}><Ionicons name="receipt-outline" size={25} color={palette.brown} /></View>
            <Text style={styles.title}>Payment receipt</Text>
          <Text style={styles.subtitle}>The amount is calculated from the selected service and plot area. Upload the receipt for our payment record.</Text>
          </View>

          <View style={styles.accountCard}>
            <Text style={styles.accountLabel}>Selected payment account</Text>
            <Text style={styles.accountMethod}>{account.method || account.bank_name || account.provider || 'Payment account'}</Text>
            {!!account.account_title && <Text style={styles.accountDetail}>{account.account_title}</Text>}
            {!!account.account_number && <Text style={styles.accountDetail}>{account.account_number}</Text>}
          </View>

          <Text style={styles.label}>Amount to pay (PKR)</Text>
          <View style={styles.amountCard}>
            {feeLoading ? <ActivityIndicator color={palette.brown} /> : calculatedAmount != null ? (
              <>
                <Text style={styles.amountValue}>PKR {calculatedAmount.toLocaleString()}</Text>
                <Text style={styles.amountBreakdown}>Plot area: {requestData.plot_area} = {areaMarla.toFixed(2)} Marla</Text>
                {pricedServices.map((service) => (
                  <Text key={service.key} style={styles.amountBreakdown}>
                    {service.label}: PKR {service.fee_per_marla.toLocaleString()} / Marla × {areaMarla.toFixed(2)} = PKR {service.amount.toLocaleString()}
                  </Text>
                ))}
              </>
            ) : <Text style={styles.amountUnavailable}>{feeError || 'Amount unavailable'}</Text>}
          </View>

          <Text style={[styles.label, styles.receiptLabel]}>Receipt image</Text>
          <TouchableOpacity style={styles.uploadBox} onPress={chooseReceipt} activeOpacity={0.82}>
            {receipt?.uri ? (
              <>
                <Image source={{ uri: receipt.uri }} style={styles.receiptPreview} />
                <View style={styles.changePhoto}><Ionicons name="camera-outline" size={16} color="#FFFFFF" /><Text style={styles.changePhotoText}>Change image</Text></View>
              </>
            ) : (
              <>
                <View style={styles.uploadIcon}><Ionicons name="cloud-upload-outline" size={28} color={palette.brown} /></View>
                <Text style={styles.uploadTitle}>Upload receipt image</Text>
                <Text style={styles.uploadHint}>JPG or PNG · Max 10MB</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={[styles.submitButton, uploading && styles.disabled]} onPress={submitReceipt} disabled={uploading} activeOpacity={0.85}>
            {uploading ? <ActivityIndicator color="#FFFFFF" /> : <><Text style={styles.submitText}>Send receipt</Text><Ionicons name="arrow-forward" size={20} color="#FFFFFF" /></>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={!!submitResult} transparent animationType="fade" onRequestClose={() => setSubmitResult(null)}>
        <View style={styles.resultBackdrop}>
          <View style={styles.resultCard}>
            <View style={[styles.resultIcon, submitResult?.success ? styles.resultIconSuccess : styles.resultIconError]}>
              <Ionicons name={submitResult?.success ? 'checkmark' : 'alert'} size={28} color="#FFFFFF" />
            </View>
            <Text style={styles.resultTitle}>{submitResult?.title}</Text>
            <Text style={styles.resultMessage}>{submitResult?.message}</Text>
            <TouchableOpacity
              style={styles.resultButton}
              onPress={() => {
                const success = submitResult?.success;
                setSubmitResult(null);
                if (success) navigation.popTo('FreelancerProfile', { architectId });
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.resultButtonText}>{submitResult?.success ? 'Thank You' : 'OK'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const palette = { background: '#F4F1EF', card: '#FFFFFF', brown: '#6D4D35', border: '#E7DED7', muted: '#77716D', soft: '#F4F0ED' };
const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: palette.background },
  content: { paddingHorizontal: 20, paddingBottom: 36, maxWidth: 560, width: '100%', alignSelf: 'center' },
  backButton: { marginTop: 20, width: 42, height: 42, borderRadius: 14, backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.border },
  header: { alignItems: 'center', paddingTop: 22, paddingBottom: 22 },
  headerIcon: { width: 56, height: 56, borderRadius: 19, backgroundColor: '#EAE1DA', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  title: { color: '#3B2E27', fontSize: 24, fontWeight: '700' },
  subtitle: { color: palette.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 7, maxWidth: 335 },
  accountCard: { backgroundColor: palette.card, borderRadius: 15, borderWidth: 1, borderColor: palette.border, padding: 16, marginBottom: 18 },
  accountLabel: { color: palette.muted, fontSize: 11, marginBottom: 6 },
  accountMethod: { color: '#3B2E27', fontSize: 16, fontWeight: '700' },
  accountDetail: { color: '#5E5047', fontSize: 13, marginTop: 4 },
  label: { color: '#4D3C31', fontSize: 13, fontWeight: '600', marginBottom: 7 },
  amountCard: { minHeight: 76, backgroundColor: palette.card, borderWidth: 1, borderColor: palette.border, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 11, justifyContent: 'center' },
  amountValue: { color: palette.brown, fontSize: 20, fontWeight: '800' },
  amountBreakdown: { color: palette.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
  amountUnavailable: { color: '#9A5C45', fontSize: 12, lineHeight: 18 },
  receiptLabel: { marginTop: 18 },
  uploadBox: { minHeight: 176, backgroundColor: palette.card, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#CDB9AA', borderRadius: 15, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  uploadIcon: { width: 52, height: 52, borderRadius: 17, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' },
  uploadTitle: { color: palette.brown, fontSize: 14, fontWeight: '700', marginTop: 10 },
  uploadHint: { color: palette.muted, fontSize: 11, marginTop: 5 },
  receiptPreview: { width: '100%', height: 230, resizeMode: 'contain', backgroundColor: '#F8F6F4' },
  changePhoto: { position: 'absolute', right: 9, bottom: 9, backgroundColor: palette.brown, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 5 },
  changePhotoText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
  submitButton: { minHeight: 52, borderRadius: 13, backgroundColor: palette.brown, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 22 },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.7 },
  resultBackdrop: { flex: 1, backgroundColor: 'rgba(36, 25, 18, 0.48)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 25 },
  resultCard: { width: '100%', maxWidth: 380, backgroundColor: '#FFFFFF', borderRadius: 21, padding: 23, alignItems: 'center', borderWidth: 1, borderColor: palette.border },
  resultIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  resultIconSuccess: { backgroundColor: '#2C8A52' },
  resultIconError: { backgroundColor: '#B64D3E' },
  resultTitle: { color: '#3B2E27', fontSize: 19, fontWeight: '800', textAlign: 'center' },
  resultMessage: { color: palette.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 8 },
  resultButton: { minHeight: 46, paddingHorizontal: 20, borderRadius: 12, backgroundColor: palette.brown, alignItems: 'center', justifyContent: 'center', marginTop: 19, alignSelf: 'stretch' },
  resultButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
