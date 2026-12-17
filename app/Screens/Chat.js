import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
  Image,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';
import { MaterialCommunityIcons as Icon, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../Theme/ThemeProvider';
import { supabase } from '../../Supabase';

const DEFAULT_AVATAR = 'https://cdn-icons-png.flaticon.com/512/149/149071.png';

const formatTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const y = new Date();
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: '2-digit' });
};

const Chat = ({ navigation }) => {
  const { theme, darkMode } = useTheme();
  const [me, setMe] = useState(null);
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showUnread, setShowUnread] = useState(false);
  const [search, setSearch] = useState('');

  // current user
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const uid = data?.user?.id || null;
      setMe(uid);
      if (!uid) setLoading(false);
    });
  }, []);

  const loadChats = useCallback(async () => {
    if (!me) return;

    // 1) meri conversations
    const { data: convs, error } = await supabase
      .from('conversations')
      .select('id, user1, user2, created_at')
      .or(`user1.eq.${me},user2.eq.${me}`);

    if (error || !convs?.length) {
      setChats([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const convIds = convs.map((c) => c.id);
    const otherIds = convs.map((c) => (c.user1 === me ? c.user2 : c.user1));

    // 2) doosre users ke profiles + sab messages
    const [
      { data: publicProfiles },
      { data: availableArchitects },
      { data: usersData },
      { data: profilesData },
      { data: msgs },
    ] = await Promise.all([
      supabase.from('public_profile').select('id, display_name, profile_image_url').in('id', otherIds),
      supabase.from('available_architects').select('id, display_name, profile_image_url').in('id', otherIds),
      supabase.from('users').select('id, full_name, surname').in('id', otherIds), // NEW: client + architect dono
      supabase.from('profiles').select('id, name, avatar_url').in('id', otherIds), // NEW: avatar fallback
      supabase
        .from('messages')
        .select('id, conversation_id, sender_id, content, image_url, is_read, created_at')
        .in('conversation_id', convIds)
        .order('created_at', { ascending: false }),
    ]);

    const publicProfileMap = {};
    (publicProfiles || []).forEach((p) => (publicProfileMap[p.id] = p));
    const availableArchitectMap = {};
    (availableArchitects || []).forEach((p) => (availableArchitectMap[p.id] = p));
    const usersMap = {};
    (usersData || []).forEach((u) => (usersMap[u.id] = u));
    const profilesMap = {};
    (profilesData || []).forEach((p) => (profilesMap[p.id] = p));

    const lastMap = {};
    const unreadMap = {};
    (msgs || []).forEach((m) => {
      if (!lastMap[m.conversation_id]) lastMap[m.conversation_id] = m; // sorted desc
      if (m.sender_id !== me && !m.is_read) {
        unreadMap[m.conversation_id] = (unreadMap[m.conversation_id] || 0) + 1;
      }
    });

    const list = convs.map((c) => {
      const otherId = c.user1 === me ? c.user2 : c.user1;
      const last = lastMap[c.id];
      const publicProfile = publicProfileMap[otherId];
      const availableArchitect = availableArchitectMap[otherId];
      const u = usersMap[otherId];
      const prof = profilesMap[otherId];

      const usersName = [u?.full_name, u?.surname].filter(Boolean).join(' ');
      const profilesName = prof?.name && prof.name !== 'User' ? prof.name : '';

      let text = 'Say hello 👋';
      if (last) {
        text = last.image_url && !last.content ? 'Photo' : last.content;
        if (last.sender_id === me) text = 'Me: ' + text;
      }
      return {
        id: c.id,
        otherId,
        name:
          publicProfile?.display_name ||
          usersName ||
          availableArchitect?.display_name ||
          profilesName ||
          'User',
        image:
          publicProfile?.profile_image_url ||
          availableArchitect?.profile_image_url ||
          prof?.avatar_url ||
          DEFAULT_AVATAR,
        message: text,
        time: formatTime(last?.created_at || c.created_at),
        sortTime: new Date(last?.created_at || c.created_at).getTime(),
        unread: unreadMap[c.id] || 0,
        tick: !!last && last.sender_id === me, // maine bheja
        read: !!last?.is_read,
      };
    });

    list.sort((a, b) => b.sortTime - a.sortTime);
    setChats(list);
    setLoading(false);
    setRefreshing(false);
  }, [me]);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  // realtime: koi bhi naya/updated message aaye to list refresh
  useEffect(() => {
    if (!me) return;
    // Give every mount a unique topic. React can remount this screen before
    // Supabase finishes removing the previous channel; reusing the same topic
    // can return an already-subscribed channel and throw when .on() is called.
    const channel = supabase
      .channel(`chat-list-${me}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => loadChats())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversations' }, () => loadChats())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [me, loadChats]);

  // refresh jab screen wapas focus ho
  useEffect(() => {
    const unsub = navigation?.addListener?.('focus', loadChats);
    return unsub;
  }, [navigation, loadChats]);

  const totalUnread = useMemo(() => chats.filter((c) => c.unread > 0).length, [chats]);

  const visibleChats = useMemo(() => {
    let list = chats;
    if (showUnread) list = list.filter((c) => c.unread > 0);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (c) => c.name.toLowerCase().includes(q) || (c.message || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [chats, showUnread, search]);

  const ChatItem = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.chatContainer,
        darkMode && { backgroundColor: theme.card, borderColor: theme.border },
      ]}
      activeOpacity={0.8}
      onPress={() =>
        navigation.navigate('MessageScreen', {
          conversationId: item.id,
          otherUserId: item.otherId,
          userName: item.name,
          userAvatar: item.image,
        })
      }>
      <Image source={{ uri: item.image }} style={styles.profileImage} />

      <View style={styles.chatMiddle}>
        <Text style={[styles.name, darkMode && { color: theme.text }]}>{item.name}</Text>

        <View style={styles.messageRow}>
          {item.tick && (
            <Ionicons
              name="checkmark-done"
              size={18}
              color={item.read ? '#34B7F1' : '#8d603d'}
              style={{ marginRight: 4 }}
            />
          )}
          <Text
            style={[styles.message, darkMode && { color: theme.text }]}
            numberOfLines={1}>
            {item.message}
          </Text>
        </View>
      </View>

      <View style={styles.chatCheck}>
        <Text
          style={[
            styles.time,
            darkMode && { color: theme.text },
            item.unread > 0 && {
              color: darkMode ? '#D3D8E0' : '#7491b3',
              fontWeight: 'bold',
            },
          ]}>
          {item.time}
        </Text>

        {item.unread > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>{item.unread}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: darkMode ? theme.background : '#fff' }]}>
      <StatusBar
        backgroundColor={darkMode ? theme.background : '#fff'}
        barStyle={darkMode ? 'light-content' : 'dark-content'}
      />

      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home')}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={23} color={darkMode ? theme.text : '#493628'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, darkMode && { color: theme.text }]}>Messages</Text>
      </View>

      {/* Search */}
      <View
        style={[
          styles.searchContainer,
          darkMode && { backgroundColor: theme.card, borderColor: theme.border },
        ]}>
        <Icon name="magnify" size={28} color={darkMode ? theme.subText : '#666'} />
        <LocalizedTextInput
          placeholder="Ask or Search"
          placeholderTextColor={darkMode ? theme.subText : '#666'}
          style={[styles.input, darkMode && { color: theme.text }]}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Icon name="close" size={22} color={darkMode ? theme.subText : '#666'} />
          </TouchableOpacity>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={
            !showUnread
              ? [styles.activeTab, darkMode && { backgroundColor: theme.card }]
              : [styles.tab, darkMode && { borderColor: theme.border }]
          }
          onPress={() => setShowUnread(false)}>
          <Text
            style={
              !showUnread
                ? [styles.activeTabText, darkMode && { color: theme.text }]
                : [styles.tabText, darkMode && { color: theme.text }]
            }>
            All
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={
            showUnread
              ? [styles.activeTab, darkMode && { backgroundColor: theme.card }]
              : [styles.tab, darkMode && { borderColor: theme.border }]
          }
          onPress={() => setShowUnread(true)}>
          <Text
            style={
              showUnread
                ? [styles.activeTabText, darkMode && { color: theme.text }]
                : [styles.tabText, darkMode && { color: theme.text }]
            }>
            Unread {totalUnread}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Chat List */}
      {loading ? (
        <ActivityIndicator size="large" color="#6D4D35" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={visibleChats}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ChatItem item={item} />}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadChats();
              }}
            />
          }
          ListEmptyComponent={
            <Text
              style={{
                textAlign: 'center',
                marginTop: 40,
                fontSize: 16,
                color: darkMode ? theme.subText : '#888',
              }}>
              {showUnread ? 'No unread chats' : 'No conversations yet'}
            </Text>
          }
        />
      )}

      {/* Floating Button */}
      <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => navigation.navigate('Architects')} // <-- apni architects list screen ka naam
      >
        <Icon name="message-plus" size={28} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default Chat;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 35,
    marginHorizontal: 16,
  },

  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },

  headerTitle: {
    marginTop: 20,
    marginLeft: 6,
    color: '#493628',
    fontSize: 28,
    fontWeight: '700',
  },

  searchContainer: {
    marginTop: 10,
    marginHorizontal: 16,
    backgroundColor: '#e7e5e5',
    borderRadius: 20,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    height: 55,
  },

  input: {
    flex: 1,
    marginLeft: 10,
    fontSize: 18,
    color: '#000',
    outlineStyle: 'none',
    outlineWidth: 0,
    borderWidth: 0,
  },

  tabsContainer: { flexDirection: 'row', paddingHorizontal: 15, marginTop: 18 },

  activeTab: {
    backgroundColor: '#e0ba87',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    marginRight: 10,
  },

  activeTabText: { color: '#6D4D35', fontWeight: 'bold', fontSize: 17 },

  tab: {
    borderWidth: 1,
    borderColor: '#D0D0D0',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    marginRight: 10,
  },

  tabText: { color: '#555', fontSize: 17, fontWeight: '600' },

  chatContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    marginHorizontal: 12,
    marginVertical: 4,
  },

  profileImage: { width: 65, height: 65, borderRadius: 35 },

  chatMiddle: { flex: 1, marginLeft: 14 },

  name: { fontSize: 20, fontWeight: 'bold', color: '#000' },

  messageRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },

  message: { fontSize: 17, color: '#666', flex: 1 },

  chatCheck: { alignItems: 'flex-end', justifyContent: 'space-between', height: 55 },

  time: { fontSize: 16, color: '#666' },

  unreadBadge: {
    backgroundColor: '#6D4D35',
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },

  unreadText: { color: '#fff', fontWeight: 'bold' },

  floatingButton: {
    position: 'absolute',
    bottom: 95,
    right: 22,
    width: 65,
    height: 65,
    borderRadius: 35,
    backgroundColor: '#6D4D35',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
});
