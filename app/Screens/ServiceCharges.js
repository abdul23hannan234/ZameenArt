import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Text from './ThemedText';
import { supabase } from '../../Supabase';

const feeFields = [
  { key: 'architecture_fee', label: 'Architecture Fee', icon: 'home-outline' },
  { key: 'interior_design_fee', label: 'Interior Design Fee', icon: 'sofa-outline' },
  { key: 'exterior_design_fee', label: 'Exterior Design Fee', icon: 'bank-outline' },
];

export default function ServiceCharges({ navigation }) {
  const [fees, setFees] = useState({ architecture_fee: '', interior_design_fee: '', exterior_design_fee: '' });
  const [saving, setSaving] = useState(false);

  const updateFee = (key, value) => setFees((current) => ({ ...current, [key]: value.replace(/[^0-9]/g, '') }));

  const handleContinue = async () => {
    const missingFee = feeFields.find(({ key }) => !fees[key].trim());
    if (missingFee) {
      Alert.alert('Service charge required', `Enter your ${missingFee.label.toLowerCase()} per marla.`);
      return;
    }
    try {
      setSaving(true);
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw userError || new Error('Unable to find logged in user.');

      const { error } = await supabase.from('architect_profile').update({
        architecture_fee: Number(fees.architecture_fee),
        interior_design_fee: Number(fees.interior_design_fee),
        exterior_design_fee: Number(fees.exterior_design_fee),
        profile_completed: false,
      }).eq('id', user.id);
      if (error) throw error;

      const { error: publicProfileError } = await supabase.from('public_profile').upsert({
        id: user.id,
        architecture_fee: Number(fees.architecture_fee),
        interior_design_fee: Number(fees.interior_design_fee),
        exterior_design_fee: Number(fees.exterior_design_fee),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
      if (publicProfileError) throw publicProfileError;

      navigation.replace('ArchitectPaymentAccounts');
    } catch (error) {
      Alert.alert('Unable to save service charges', error?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} accessibilityLabel="Go back">
              <Ionicons name="arrow-back" size={24} color={palette.brown} />
            </TouchableOpacity>
            <View style={styles.heading}>
              <Text style={styles.title}>Set Your Service Charges</Text>
              <Text style={styles.subtitle}>Add your rates to complete your architect profile</Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionIcon}><MaterialCommunityIcons name="calculator-variant-outline" size={22} color={palette.brown} /></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.sectionTitle}>Your Service Charges</Text>
                <Text style={styles.sectionSubtitle}>Set your fee for each service</Text>
              </View>
            </View>

            {feeFields.map((field) => (
              <View style={styles.feeRow} key={field.key}>
                <View style={styles.feeIcon}><MaterialCommunityIcons name={field.icon} size={21} color={palette.brown} /></View>
                <View style={styles.feeLabelWrap}>
                  <Text style={styles.feeLabel}>{field.label}</Text>
                  <Text style={styles.perMarla}>Per Marla</Text>
                </View>
                <View style={styles.amountWrap}>
                  <Text style={styles.currency}>PKR</Text>
                  <LocalizedTextInput
                    style={styles.amountInput}
                    value={fees[field.key]}
                    onChangeText={(value) => updateFee(field.key, value)}
                    placeholder="e.g. 8,000"
                    placeholderTextColor={palette.placeholder}
                    keyboardType="number-pad"
                    maxLength={9}
                    accessibilityLabel={`${field.label} in PKR per marla`}
                  />
                </View>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeading}>
              <View style={styles.commissionIcon}><MaterialCommunityIcons name="handshake-outline" size={22} color={palette.brown} /></View>
              <View style={styles.sectionCopy}>
              <Text style={styles.sectionTitle}>Admin commission: 5%</Text>
              <Text style={styles.sectionSubtitle}>The admin will deduct 5% from your fee for each completed task</Text>
              </View>
            </View>
            <View style={styles.adminRateNotice}>
              <Ionicons name="lock-closed-outline" size={17} color={palette.brown} />
              <Text style={styles.adminRateText}>This 5% commission is deducted from the architect’s total fee after each completed task.</Text>
            </View>
          </View>

          <View style={styles.note}>
            <Ionicons name="information-circle" size={22} color={palette.brown} />
            <Text style={styles.noteText}>Your service charges are shown before the 5% admin commission is deducted.</Text>
          </View>

          <TouchableOpacity style={[styles.continueButton, saving && styles.disabledButton]} onPress={handleContinue} disabled={saving} activeOpacity={0.85}>
            {saving ? <ActivityIndicator color="#FFFFFF" /> : <><Text style={styles.continueText}>Continue</Text><Ionicons name="arrow-forward" size={21} color="#FFFFFF" /></>}
          </TouchableOpacity>
          <Text style={styles.stepText}>STEP 1 OF 2 · SERVICE PRICING</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const palette = { background: '#FFF8F4', card: '#FFFFFF', brown: '#6D4D35', accent: '#A26E4F', border: '#EAD8CE', soft: '#FCE9DF', muted: '#806D61', placeholder: '#B3A197' };
const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: 
  { flex: 1, 
    backgroundColor: palette.background 
  },
  container: 
  { paddingHorizontal: 20, 
    paddingTop: 12, 
    paddingBottom: 28 },
  header: 
  { flexDirection: 'row', 
    alignItems: 'center',
    marginTop: 32,
     marginBottom: 22 },
  backButton: 
  { width: 42,
     height: 42,
      borderRadius: 14,
     backgroundColor: palette.card,
      alignItems: 'center',
       justifyContent: 'center', 
       borderWidth: 1, 
       borderColor: palette.border, 
       marginRight: 12 },
  heading: 
  { flex: 1 },
  title: 
  { fontSize: 22, 
    fontWeight: '700', 
    color: palette.brown },
  subtitle: 
  { marginTop: 4,
     color: palette.muted, 
     fontSize: 13, 
     lineHeight: 18 },
  card: 
  { backgroundColor: palette.card,
     borderRadius: 20,
      borderWidth: 1,
       borderColor: palette.border, 
       padding: 16, 
       marginBottom: 14, 
       shadowColor: '#6D4D35', 
       shadowOffset: { width: 0, height: 3 }, 
       shadowOpacity: 0.06, 
       shadowRadius: 8,
        elevation: 2 },
  sectionHeading: 
  { flexDirection: 'row', 
    alignItems: 'center',
     marginBottom: 15 },
  sectionIcon: 
  { width: 42, 
    height: 42, 
    borderRadius: 13, 
    backgroundColor: palette.soft,
     alignItems: 'center',
      justifyContent: 'center', 
      marginRight: 11 },
  sectionCopy: 
  { flex: 1 },
  sectionTitle: 
  { fontSize: 16, 
  fontWeight: '700',
  color: palette.brown },
  sectionSubtitle:
   { fontSize: 12, 
    color: palette.muted,
     marginTop: 3, 
     lineHeight: 17 },
  feeRow: 
  { minHeight: 59, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F3E9E3', paddingVertical: 8 },
  feeIcon: 
  { width: 38, height: 38, borderRadius: 12, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center', marginRight: 9 },
  feeLabelWrap:
   { flex: 1 },
  feeLabel: 
  { color: '#382A22', fontSize: 12, fontWeight: '600' },
  perMarla: 
  { color: palette.muted, fontSize: 11, marginTop: 3 },
  amountWrap:
   { width: 129,
     height: 40,
      borderWidth: 1,
       borderColor: palette.border,
     borderRadius: 11,
      flexDirection: 'row',
      alignItems: 'center',
       paddingHorizontal: 9,
        backgroundColor: '#FFFCFA' },
  currency:
   { fontSize: 11, 
    fontWeight: '600',
     color: palette.brown, 
     marginRight: 5 },
  amountInput:
   { flex: 1, 
    padding: 0,
     color: '#382A22', 
     fontSize: 12 },
  commissionIcon: 
  { width: 42,
     height: 42,
     borderRadius: 21, 
     backgroundColor: palette.soft, 
     alignItems: 'center',
      justifyContent: 'center',
       marginRight: 11 },
  adminRateNotice: { minHeight: 42, borderRadius: 11, backgroundColor: '#FFFCFA', borderWidth: 1, borderColor: palette.border, paddingHorizontal: 11, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 8 },
  adminRateText: { flex: 1, color: palette.muted, fontSize: 11, lineHeight: 16 },
  note:
   { flexDirection: 'row',
     alignItems: 'center',
      backgroundColor: '#F7E7DE',
       borderRadius: 13, 
       paddingHorizontal: 13, 
       paddingVertical: 11,
        marginBottom: 18 },
  noteText:
   { flex: 1,
     marginLeft: 9,
     color: '#654B3A',
      fontSize: 11, 
      lineHeight: 16 },
  continueButton:
   { minHeight: 54,
     borderRadius: 15, 
     backgroundColor: palette.brown,
      flexDirection: 'row', 
      alignItems: 'center',
       justifyContent: 'center', 
       gap: 10 },
  disabledButton:
   { opacity: 0.7 },
  continueText: 
  { color: '#FFFFFF',
     fontWeight: '700',
      fontSize: 16 },
  stepText:
   { textAlign: 'center',
     color: palette.muted,
      fontSize: 10, 
      letterSpacing: 1.1, 
      marginTop: 14 },
});

