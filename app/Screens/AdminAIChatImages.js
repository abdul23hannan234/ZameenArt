import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Image, RefreshControl, SafeAreaView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Text from './ThemedText';
import { supabase } from '../../Supabase';

export default function AdminAIChatImages({ navigation }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || user?.app_metadata?.role !== 'admin') throw new Error('Admin access is required.');
      const { data, error: queryError } = await supabase
        .from('ai_design_chat_messages')
        .select('id, design_id, user_id, content, image_path, created_at')
        .not('image_path', 'is', null)
        .order('created_at', { ascending: false })
        .limit(100);
      if (queryError) throw queryError;
      const signedRows = await Promise.all((data || []).map(async (row) => {
        const { data: signed, error: signedError } = await supabase.storage
          .from('ai-designs').createSignedUrl(row.image_path, 900);
        return { ...row, imageUrl: signedError ? '' : signed?.signedUrl || '' };
      }));
      setRows(signedRows);
    } catch (loadError) {
      setError(loadError?.message || 'Generated chat images could not be loaded.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const renderItem = ({ item }) => <View style={styles.card}>
    {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="contain" /> : <View style={styles.imageUnavailable}><Ionicons name="image-outline" size={32} color="#80644F" /><Text style={styles.detail}>Image preview unavailable</Text></View>}
    <Text style={styles.message}>{item.content}</Text>
    <Text style={styles.detail}>Client ID: {item.user_id}</Text>
    <Text style={styles.detail}>Design ID: {item.design_id}</Text>
    <Text style={styles.detail}>{new Date(item.created_at).toLocaleString()}</Text>
  </View>;

  return <SafeAreaView style={styles.safe}>
    <View style={styles.header}>
      <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityLabel="Go back"><Ionicons name="arrow-back" size={22} color="#6D4D35" /></TouchableOpacity>
      <View style={{ flex: 1 }}><Text style={styles.title}>AI Chat Images</Text><Text style={styles.subtitle}>Private images saved with client chats</Text></View>
      <TouchableOpacity style={styles.back} onPress={() => load(true)} accessibilityLabel="Refresh images"><Ionicons name="refresh" size={20} color="#6D4D35" /></TouchableOpacity>
    </View>
    {loading ? <ActivityIndicator color="#6D4D35" style={{ marginTop: 35 }} /> : error ? <View style={styles.empty}><Ionicons name="alert-circle-outline" size={30} color="#9A5C45" /><Text style={styles.emptyTitle}>Could not load images</Text><Text style={styles.detail}>{error}</Text><Text style={styles.detail}>Run supabase/ai-design-chat-image-persistence.sql in Supabase SQL Editor.</Text></View> : <FlatList
      data={rows} keyExtractor={(item) => item.id} renderItem={renderItem}
      contentContainerStyle={rows.length ? styles.list : styles.emptyList}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#6D4D35" />}
      ListEmptyComponent={<View style={styles.empty}><Ionicons name="images-outline" size={34} color="#80644F" /><Text style={styles.emptyTitle}>No generated chat images yet</Text><Text style={styles.detail}>New AI revisions will appear here after generation.</Text></View>}
    />}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F1EF' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  back: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#3B2E27', fontSize: 20, fontWeight: '800' }, subtitle: { color: '#77716D', fontSize: 12, marginTop: 3 },
  list: { paddingHorizontal: 16, paddingBottom: 28 }, emptyList: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  card: { padding: 14, marginBottom: 12, backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#E7DED7', gap: 6 },
  image: { width: '100%', height: 300, borderRadius: 10, backgroundColor: '#F5F1EE', marginBottom: 6 },
  imageUnavailable: { height: 150, borderRadius: 10, backgroundColor: '#F5F1EE', alignItems: 'center', justifyContent: 'center', gap: 8 },
  message: { color: '#3B2E27', fontSize: 14, fontWeight: '600', lineHeight: 20 }, detail: { color: '#77716D', fontSize: 12, lineHeight: 17 },
  empty: { alignItems: 'center', gap: 8, padding: 24 }, emptyTitle: { color: '#3B2E27', fontSize: 16, fontWeight: '700' },
});
