import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import LocalizedTextInput from "../components/LocalizedTextInput";
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import Text from './ThemedText';
import { supabase } from '../../Supabase';
import { setProfileCompleted } from '../../redux/Slices/HomeDataSlice';

const providers = ['Easypaisa', 'JazzCash', 'UBL'];
const emptyForm = { provider: 'Easypaisa', account_title: '', account_number: '', iban: '' };

export default function ArchitectPaymentAccounts({ navigation }) {
  const dispatch = useDispatch();
  const [userId, setUserId] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [accountActionError, setAccountActionError] = useState('');

  const loadAccounts = useCallback(async (id) => {
    const { data, error } = await supabase.from('architect_payment_accounts')
      .select('id, provider, account_title, account_number, iban, created_at')
      .eq('architect_id', id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    setAccounts(data || []);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error || !user) throw error || new Error('Please sign in again.');
        if (!active) return;
        setUserId(user.id);
        await loadAccounts(user.id);
      } catch (error) {
        Alert.alert('Unable to load payment accounts', error?.message || 'Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [loadAccounts]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const saveAccount = async () => {
    if (!form.account_title.trim() || !form.account_number.trim()) {
      Alert.alert('Details required', 'Enter the account holder name and account number or mobile number.');
      return;
    }
    if (form.provider !== 'UBL' && !/^\d{11}$/.test(form.account_number)) {
      Alert.alert('Invalid mobile number', 'Enter an 11-digit mobile number.');
      return;
    }
    if (!userId) return;
    try {
      setSaving(true);
      const values = {
        architect_id: userId,
        provider: form.provider,
        account_title: form.account_title.trim(),
        account_number: form.account_number.trim(),
        iban: form.iban.trim() || null,
        updated_at: new Date().toISOString(),
      };
      const hadAccount = accounts.length > 0;
      const { error } = await supabase.from('architect_payment_accounts')
        .upsert(values, { onConflict: 'architect_id' });
      if (error) throw error;
      await loadAccounts(userId);
      resetForm();

      // During onboarding, saving the receiving account completes setup and
      // takes the architect straight to the home screen.
      if (!hadAccount) {
        const { error: profileError } = await supabase.from('architect_profile')
          .update({ profile_completed: true })
          .eq('id', userId);
        if (profileError) throw profileError;
        dispatch(setProfileCompleted(true));
        navigation.replace('Amaintab');
      }
    } catch (error) {
      Alert.alert('Unable to save account', error?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const editAccount = (account) => {
    setForm({
      provider: account.provider,
      account_title: account.account_title || '',
      account_number: account.account_number || '',
      iban: account.iban || '',
    });
    setEditingId(account.id);
  };

  const deleteAccount = (account) => {
    setAccountActionError('');
    setAccountToDelete(account);
  };

  const confirmDeleteAccount = async () => {
    if (!accountToDelete || !userId) return;
    try {
      setDeletingId(accountToDelete.id);
      setAccountActionError('');
      const { data, error } = await supabase.from('architect_payment_accounts')
        .delete()
        .eq('id', accountToDelete.id)
        .eq('architect_id', userId)
        .select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('Account was not deleted. Check the Supabase delete policy and try again.');
      await loadAccounts(userId);
      if (editingId === accountToDelete.id) resetForm();
      setAccountToDelete(null);
    } catch (error) {
      setAccountActionError(error?.message || 'Unable to remove account. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const finishSetup = async () => {
    if (!accounts.length) {
      Alert.alert('Add a payment account', 'Add at least one Easypaisa, JazzCash, or UBL account to continue.');
      return;
    }
    try {
      setFinishing(true);
      const { error } = await supabase.from('architect_profile')
        .update({ profile_completed: true })
        .eq('id', userId);
      if (error) throw error;
      dispatch(setProfileCompleted(true));
      navigation.replace('Amaintab');
    } catch (error) {
      Alert.alert('Unable to complete profile', error?.message || 'Please try again.');
    } finally {
      setFinishing(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} accessibilityLabel="Go back">
              <Ionicons name="arrow-back" size={23} color={palette.brown} />
            </TouchableOpacity>
            <View style={styles.heading}>
              <Text style={styles.title}>Add Payment Accounts</Text>
              <Text style={styles.subtitle}>Add where clients can send your service payments</Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeading}>
              <View style={styles.sectionIcon}><Ionicons name="wallet-outline" size={22} color={palette.brown} /></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.sectionTitle}>{editingId ? 'Edit account' : 'Your receiving account'}</Text>
                <Text style={styles.sectionSubtitle}>Choose a payment method and add its details</Text>
              </View>
            </View>

            <View style={styles.providerRow}>
              {providers.map((provider) => (
                <TouchableOpacity key={provider} onPress={() => setForm((current) => ({
                  ...current,
                  provider,
                  account_number: provider === 'UBL' ? current.account_number : current.account_number.replace(/\D/g, '').slice(0, 11),
                }))}
                  style={[styles.providerChip, form.provider === provider && styles.providerChipSelected]}>
                  <Text style={[styles.providerText, form.provider === provider && styles.providerTextSelected]}>{provider}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Account holder name</Text>
            <LocalizedTextInput style={styles.input} value={form.account_title} onChangeText={(value) => setForm((current) => ({ ...current, account_title: value }))}
              placeholder="Name registered on the account" placeholderTextColor={palette.placeholder} autoCapitalize="words" />

            <Text style={styles.label}>{form.provider === 'UBL' ? 'Account number' : 'Mobile number'}</Text>
            <LocalizedTextInput style={styles.input} value={form.account_number}
              placeholder={form.provider === 'UBL' ? 'Enter UBL account number' : '03XX XXXXXXX'} placeholderTextColor={palette.placeholder}
              keyboardType="phone-pad"
              maxLength={form.provider === 'UBL' ? 30 : 11}
              onChangeText={(value) => setForm((current) => ({
                ...current,
                account_number: current.provider === 'UBL' ? value : value.replace(/\D/g, '').slice(0, 11),
              }))} />

            {form.provider === 'UBL' ? <>
              <Text style={styles.label}>IBAN (optional)</Text>
              <LocalizedTextInput style={styles.input} value={form.iban} onChangeText={(value) => setForm((current) => ({ ...current, iban: value.toUpperCase() }))}
                placeholder="PK00 XXXX 0000 0000 0000 0000" placeholderTextColor={palette.placeholder} autoCapitalize="characters" />
            </> : null}

            <TouchableOpacity style={[styles.saveButton, saving && styles.disabled]} onPress={saveAccount} disabled={saving}>
              {saving ? <ActivityIndicator color="#fff" /> : <>
                <Ionicons name={editingId ? 'save-outline' : 'add-circle-outline'} size={20} color="#fff" />
              <Text style={styles.saveButtonText}>{editingId || accounts.length ? 'Save changes' : 'Add account'}</Text>
              </>}
            </TouchableOpacity>
            {editingId ? <TouchableOpacity style={styles.cancelEdit} onPress={resetForm}><Text style={styles.cancelEditText}>Cancel editing</Text></TouchableOpacity> : null}
          </View>

          <View style={styles.listHeading}>
            <Text style={styles.sectionTitle}>Added accounts</Text>
            <Text style={styles.countText}>{accounts.length}</Text>
          </View>
          {accountActionError ? <Text style={styles.actionError}>{accountActionError}</Text> : null}

          {loading ? <ActivityIndicator style={{ marginVertical: 22 }} color={palette.brown} /> : accounts.length ? accounts.map((account) => (
            <View style={styles.accountCard} key={account.id}>
              <View style={styles.accountIcon}><Ionicons name={account.provider === 'UBL' ? 'business-outline' : 'phone-portrait-outline'} size={21} color={palette.brown} /></View>
              <View style={styles.accountInfo}>
                <Text style={styles.accountProvider}>{account.provider}</Text>
                <Text style={styles.accountTitle}>{account.account_title}</Text>
                <Text style={styles.accountNumber}>{account.account_number}</Text>
                {account.iban ? <Text style={styles.accountNumber}>{account.iban}</Text> : null}
              </View>
              <TouchableOpacity style={styles.iconButton} onPress={() => editAccount(account)} accessibilityLabel={`Edit ${account.provider} account`}>
                <Ionicons name="create-outline" size={20} color={palette.brown} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconButton} onPress={() => deleteAccount(account)} accessibilityLabel={`Remove ${account.provider} account`}>
                <Ionicons name="trash-outline" size={19} color="#A7473D" />
              </TouchableOpacity>
            </View>
          )) : !loading ? <View style={styles.emptyCard}><Ionicons name="wallet-outline" size={25} color={palette.muted} /><Text style={styles.emptyText}>No payment accounts added yet.</Text></View> : null}

          <View style={styles.note}>
            <Ionicons name="shield-checkmark-outline" size={19} color={palette.brown} />
            <Text style={styles.noteText}>Only add account details for receiving payments. Never enter a banking password, PIN, or OTP.</Text>
          </View>

          <TouchableOpacity style={[styles.continueButton, (finishing || !accounts.length) && styles.disabled]} onPress={finishSetup} disabled={finishing || loading}>
            {finishing ? <ActivityIndicator color="#fff" /> : <><Text style={styles.continueText}>Complete Profile</Text><Ionicons name="arrow-forward" size={20} color="#fff" /></>}
          </TouchableOpacity>
          <Text style={styles.stepText}>FINAL STEP · PAYMENT DETAILS</Text>
        </ScrollView>
      <Modal
        transparent
        visible={!!accountToDelete}
        animationType="fade"
        onRequestClose={() => deletingId ? null : setAccountToDelete(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.confirmCard}>
            <View style={styles.confirmIcon}><Ionicons name="trash-outline" size={22} color="#A7473D" /></View>
            <Text style={styles.confirmTitle}>Remove account?</Text>
            <Text style={styles.confirmMessage}>
              Remove this {accountToDelete?.provider || ''} receiving account from your profile?
            </Text>
            {accountActionError ? <Text style={styles.modalError}>{accountActionError}</Text> : null}
            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.cancelDeleteButton}
                onPress={() => setAccountToDelete(null)}
                disabled={!!deletingId}>
                <Text style={styles.cancelDeleteText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmDeleteButton, deletingId && styles.disabled]}
                onPress={confirmDeleteAccount}
                disabled={!!deletingId}>
                {deletingId ? <ActivityIndicator color="#fff" /> : <Text style={styles.confirmDeleteText}>Delete</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const palette = { background: '#FFF8F4', card: '#FFFFFF', brown: '#6D4D35', accent: '#A26E4F', border: '#EAD8CE', soft: '#FCE9DF', muted: '#806D61', placeholder: '#B3A197' };
const styles = StyleSheet.create({
  flex: { flex: 1 }, safeArea: { flex: 1, backgroundColor: palette.background },
  container: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 32, marginBottom: 22 },
  backButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: palette.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.border, marginRight: 12 },
  heading: { flex: 1 }, title: { fontSize: 22, fontWeight: '700', color: palette.brown }, subtitle: { marginTop: 4, color: palette.muted, fontSize: 13, lineHeight: 18 },
  card: { backgroundColor: palette.card, borderRadius: 20, borderWidth: 1, borderColor: palette.border, padding: 16, marginBottom: 20, shadowColor: palette.brown, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 }, sectionIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center', marginRight: 11 }, sectionCopy: { flex: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: palette.brown }, sectionSubtitle: { fontSize: 12, color: palette.muted, marginTop: 3, lineHeight: 17 },
  providerRow: { flexDirection: 'row', gap: 7, marginBottom: 16 }, providerChip: { flex: 1, minHeight: 38, borderWidth: 1, borderColor: palette.border, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFCFA', paddingHorizontal: 4 }, providerChipSelected: { backgroundColor: palette.soft, borderColor: palette.accent }, providerText: { fontSize: 12, color: palette.muted, fontWeight: '600' }, providerTextSelected: { color: palette.brown },
  label: { fontSize: 12, fontWeight: '600', color: palette.brown, marginBottom: 6, marginTop: 5 }, input: { minHeight: 46, borderWidth: 1, borderColor: palette.border, borderRadius: 11, paddingHorizontal: 12, color: '#382A22', fontSize: 14, backgroundColor: '#FFFCFA', marginBottom: 10 },
  saveButton: { minHeight: 47, borderRadius: 12, backgroundColor: palette.brown, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', marginTop: 6 }, saveButtonText: { color: '#fff', fontSize: 14, fontWeight: '700' }, disabled: { opacity: 0.65 }, cancelEdit: { alignItems: 'center', paddingTop: 11 }, cancelEditText: { color: palette.muted, fontSize: 13 },
  listHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }, countText: { color: palette.muted, fontSize: 13 }, accountCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: palette.card, borderWidth: 1, borderColor: palette.border, borderRadius: 16, padding: 12, marginBottom: 9 }, accountIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center', marginRight: 10 }, accountInfo: { flex: 1 }, accountProvider: { color: palette.brown, fontSize: 14, fontWeight: '700' }, accountTitle: { color: '#382A22', fontSize: 12, marginTop: 3 }, accountNumber: { color: palette.muted, fontSize: 12, marginTop: 2 }, iconButton: { padding: 7 },
  emptyCard: { minHeight: 70, borderWidth: 1, borderColor: palette.border, borderRadius: 15, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9, marginBottom: 14 }, emptyText: { color: palette.muted, fontSize: 13 },
  actionError: { color: '#A7473D', fontSize: 12, lineHeight: 18, marginBottom: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(28, 20, 16, 0.48)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  confirmCard: { width: '100%', maxWidth: 380, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 22, alignItems: 'center', borderWidth: 1, borderColor: palette.border },
  confirmIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#FCE9E5', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  confirmTitle: { color: palette.brown, fontSize: 18, fontWeight: '700' },
  confirmMessage: { color: palette.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 7 },
  modalError: { color: '#A7473D', fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 10 },
  confirmActions: { flexDirection: 'row', width: '100%', gap: 10, marginTop: 20 },
  cancelDeleteButton: { flex: 1, minHeight: 45, borderRadius: 12, backgroundColor: '#F6F1EE', alignItems: 'center', justifyContent: 'center' },
  cancelDeleteText: { color: palette.brown, fontWeight: '700', fontSize: 14 },
  confirmDeleteButton: { flex: 1, minHeight: 45, borderRadius: 12, backgroundColor: '#A7473D', alignItems: 'center', justifyContent: 'center' },
  confirmDeleteText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#F7E7DE', borderRadius: 13, paddingHorizontal: 13, paddingVertical: 11, marginTop: 8, marginBottom: 17 }, noteText: { flex: 1, color: '#654B3A', fontSize: 11, lineHeight: 16 },
  continueButton: { minHeight: 54, borderRadius: 15, backgroundColor: palette.brown, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }, continueText: { color: '#fff', fontWeight: '700', fontSize: 16 }, stepText: { textAlign: 'center', color: palette.muted, fontSize: 10, letterSpacing: 1.1, marginTop: 14 },
});
