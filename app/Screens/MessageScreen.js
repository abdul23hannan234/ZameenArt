import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ImageBackground,
  ActivityIndicator,
  Linking,
} from 'react-native';
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../Theme/ThemeProvider';
import { supabase, supabaseKey, supabaseUrl } from '../../Supabase';
import { playAlertSound } from '../utils/playAlertSound';

const DEFAULT_AVATAR = 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
const STORAGE_BUCKET = 'chat-images'; // Supabase Storage mein public bucket banayein

const addPublicGatewayKeyToShareLink = (value) => {
  try {
    const link = new URL(value);
    if (
      link.origin === supabaseUrl &&
      link.pathname === '/functions/v1/share-template' &&
      !link.searchParams.has('apikey')
    ) {
      link.searchParams.set('apikey', supabaseKey);
    }
    return link.toString();
  } catch {
    return value;
  }
};

const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const MessageScreen = ({ navigation, route }) => {
  const { theme, darkMode } = useTheme();

  const params = route?.params || {};
  const userName = params.userName || 'User';
  const otherUserId = params.otherUserId;
  const userAvatar = params.userAvatar || DEFAULT_AVATAR;

  const [me, setMe] = useState(null);
  const [conversationId, setConversationId] = useState(params.conversationId || null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [imageError, setImageError] = useState('');
  const [selectedMessageIds, setSelectedMessageIds] = useState([]);
  const [deletingSelected, setDeletingSelected] = useState(false);
  const meRef = useRef(null);
  const longPressedMessageId = useRef(null);

  // 1) user + conversation (agar nahi hai to dhoondo ya banao)
  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data?.user?.id;
      if (!uid || !active) return;
      setMe(uid);
      meRef.current = uid;

      if (!conversationId && otherUserId) {
        const { data: existing } = await supabase
          .from('conversations')
          .select('id')
          .or(
            `and(user1.eq.${uid},user2.eq.${otherUserId}),and(user1.eq.${otherUserId},user2.eq.${uid})`
          )
          .maybeSingle();

        if (existing?.id) {
          setConversationId(existing.id);
        } else {
          const { data: created, error } = await supabase
            .from('conversations')
            .insert({ user1: uid, user2: otherUserId })
            .select('id')
            .single();
          if (error) {
            Alert.alert('Error', error.message);
            setLoading(false);
            return;
          }
          setConversationId(created.id);
        }
      } else if (!conversationId) {
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // 2) messages load + read mark
  const markRead = useCallback(async () => {
    if (!conversationId || !meRef.current) return;
    await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .neq('sender_id', meRef.current)
      .eq('is_read', false);
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;
    let active = true;

    (async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false }); // inverted list ke liye newest first
      if (!active) return;
      if (!error) setMessages(data || []);
      setLoading(false);
      markRead();
    })();

    // 3) realtime
    const channel = supabase
      .channel('messages-' + conversationId)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const m = payload.new;
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [m, ...prev]));
          if (m.sender_id !== meRef.current) {
            playAlertSound();
            markRead();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          setMessages((prev) => prev.map((x) => (x.id === payload.new.id ? payload.new : x)));
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [conversationId, markRead]);

  const pushLocal = (m) =>
    setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [m, ...prev]));

  const toggleMessageSelection = (id) => {
    setSelectedMessageIds((current) =>
      current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id]
    );
  };

  const deleteSelectedMessages = async () => {
    if (!me || !conversationId || selectedMessageIds.length === 0 || deletingSelected) return;
    const ids = selectedMessageIds;
    setDeletingSelected(true);
    const { error } = await supabase
      .from('messages')
      .delete()
      .eq('conversation_id', conversationId)
      .in('id', ids);
    setDeletingSelected(false);

    if (error) {
      console.warn('Delete selected messages failed:', error.message);
      Alert.alert('Unable to delete messages', error.message);
      return;
    }

    setMessages((current) => current.filter((item) => !ids.includes(item.id)));
    setSelectedMessageIds([]);
  };

  const confirmDeleteSelectedMessages = () => {
    const messageCount = selectedMessageIds.length;
    const prompt = `Delete ${messageCount} selected message${messageCount === 1 ? '' : 's'}?`;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(prompt)) deleteSelectedMessages();
      return;
    }

    Alert.alert('Delete selected messages?', prompt, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: deleteSelectedMessages },
    ]);
  };

  const copySelectedMessages = async () => {
    const selectedContent = messages
      .filter((item) => selectedMessageIds.includes(item.id))
      .slice()
      .reverse()
      .map((item) => item.content || item.image_url || '')
      .filter(Boolean)
      .join('\n');

    if (!selectedContent) {
      Alert.alert('Nothing to copy', 'The selected messages have no copyable text.');
      return;
    }

    try {
      await Clipboard.setStringAsync(selectedContent);
      setSelectedMessageIds([]);
    } catch (error) {
      console.warn('Copy selected messages failed:', error?.message);
      Alert.alert('Copy failed', 'Could not copy the selected messages.');
    }
  };

  // SEND TEXT
  const sendMessage = async () => {
    const text = message.trim();
    if (!text || !conversationId || sending) return;

    setSending(true);
    setMessage('');
    const senderId = me || (await supabase.auth.getUser()).data?.user?.id;
    if (!senderId) {
      setSending(false);
      setMessage(text);
      Alert.alert('Message not sent', 'Please sign in again and retry.');
      return;
    }
    if (!me) {
      setMe(senderId);
      meRef.current = senderId;
    }

    const { data, error } = await supabase
      .from('messages')
      .insert({ conversation_id: conversationId, sender_id: senderId, content: text })
      .select()
      .single();
    setSending(false);

    if (error) {
      setMessage(text);
      Alert.alert('Message not sent', error.message);
      return;
    }
    pushLocal(data);
  };

  // IMAGE PICKER + UPLOAD
  const openImagePicker = async () => {
    setImageError('');
    if (!conversationId) {
      setImageError('Chat is still opening. Please wait a moment and try again.');
      return;
    }

    try {
      // Web opens the browser file picker directly; the native permission
      // request is not supported consistently by Expo on web.
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Permission required', 'Allow photo library access to send an image.');
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 4],
        quality: 0.7,
      });
      if (result.canceled || !result.assets?.[0]) return;

      setSending(true);
      const asset = result.assets[0];
      const uri = asset.uri;
      const mimeType = asset.mimeType || 'image/jpeg';
      const supportedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!supportedTypes.includes(mimeType)) throw new Error('Choose a JPG, PNG, WEBP, or GIF image.');
      const ext = (mimeType.split('/')[1] || 'jpeg').replace('jpeg', 'jpg');
      const path = `${conversationId}/${Date.now()}.${ext}`;

      let buffer;
      if (Platform.OS === 'web') {
        const res = await fetch(uri);
        if (!res.ok) throw new Error('The selected image could not be read. Please choose it again.');
        buffer = await res.arrayBuffer();
      } else {
        // Android gallery assets can use content:// URIs; read them through
        // Expo FileSystem instead of fetch, which may return a non-OK response.
        buffer = await new File(uri).arrayBuffer();
      }
      if (!buffer.byteLength) throw new Error('The selected image is empty. Please choose another image.');

      const { error: upErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, buffer, { contentType: mimeType });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
      const senderId = me || (await supabase.auth.getUser()).data?.user?.id;
      if (!senderId) throw new Error('Please sign in again and retry.');

      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: senderId,
          image_url: pub.publicUrl,
        })
        .select()
        .single();
      if (error) throw error;
      if (!me) {
        setMe(senderId);
        meRef.current = senderId;
      }
      pushLocal(data);
    } catch (e) {
      const details = e?.message || 'Image upload failed. Please try again.';
      console.warn('[MessageScreen] image upload failed:', e);
      setImageError(details);
      if (/bucket not found|row-level security|permission/i.test(details)) {
        Alert.alert('Image not sent', `${details}\n\nCheck that the chat-images Supabase Storage bucket and its upload policy are set up.`);
      } else {
        Alert.alert('Image not sent', details);
      }
    } finally {
      setSending(false);
    }
  };

  // RENDER MESSAGE
  const renderItem = ({ item }) => {
    const isMe = item.sender_id === me;
    const isSelected = selectedMessageIds.includes(item.id);
    const contentParts = item.content ? item.content.split(/(https?:\/\/[^\s]+)/gi) : [];

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        delayLongPress={500}
        onLongPress={() => {
          longPressedMessageId.current = item.id;
          toggleMessageSelection(item.id);
        }}
        onPress={() => {
          if (longPressedMessageId.current === item.id) {
            longPressedMessageId.current = null;
            return;
          }
          if (selectedMessageIds.length > 0) toggleMessageSelection(item.id);
        }}
        style={[
          styles.messageContainer,
          isMe ? styles.myMessage : styles.otherMessage,
          darkMode && { backgroundColor: isMe ? '#3b4a2f' : theme.card },
          isSelected && styles.selectedMessage,
        ]}>
        {!!item.content && (
          <Text style={[styles.messageText, darkMode && { color: theme.text }]}>
            {contentParts.map((part, index) => {
              if (!/^https?:\/\//i.test(part)) return part;
              const trailingPunctuation = part.match(/[),.!?;:]+$/)?.[0] || '';
              const url = trailingPunctuation ? part.slice(0, -trailingPunctuation.length) : part;
              return (
                <Text
                  key={`link-${index}`}
                  accessibilityRole="link"
                  onPress={() => Linking.openURL(addPublicGatewayKeyToShareLink(url)).catch(() => {
                    Alert.alert('Link unavailable', 'This link could not be opened. The shared page may not be published yet.');
                  })}
                  style={styles.messageLink}>
                  {url}
                </Text>
              );
            })}
          </Text>
        )}

        {!!item.image_url && <Image source={{ uri: item.image_url }} style={styles.chatImage} />}

        <View style={styles.metaRow}>
          <Text style={[styles.time, darkMode && { color: theme.subText }]}>
            {formatTime(item.created_at)}
          </Text>
          {isMe && (
            <Ionicons
              name="checkmark-done"
              size={14}
              color={item.is_read ? '#34B7F1' : '#999'}
              style={{ marginLeft: 4, marginTop: 5 }}
            />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ImageBackground
        source={
          darkMode
            ? undefined
            : {
                uri: 'https://i.pinimg.com/736x/5f/89/ef/5f89ef4e66f0dbf70d6c9a0a10f2f31.jpg',
              }
        }
        style={[styles.container, darkMode && { backgroundColor: theme.background }]}>
        {/* HEADER */}
        <View
          style={[
            styles.header,
            darkMode && { backgroundColor: theme.background, borderBottomColor: theme.border },
          ]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={28} color={darkMode ? theme.text : '#000'} />
          </TouchableOpacity>

          <Image source={{ uri: userAvatar }} style={styles.profile} />

          <Text style={[styles.userName, darkMode && { color: theme.text }]}>{userName}</Text>

        </View>

        {selectedMessageIds.length > 0 && (
          <View style={[styles.selectionToolbar, darkMode && { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
            <Text style={[styles.selectionCount, darkMode && { color: theme.text }]}>{selectedMessageIds.length} selected</Text>
            <View style={styles.selectionActions}>
              <TouchableOpacity onPress={copySelectedMessages} accessibilityRole="button" accessibilityLabel="Copy selected messages" style={styles.selectionIconButton}>
                <Ionicons name="copy-outline" size={20} color={darkMode ? theme.text : '#6D4D35'} />
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmDeleteSelectedMessages} disabled={deletingSelected} accessibilityRole="button" accessibilityLabel="Delete selected messages" style={styles.selectionIconButton}>
                {deletingSelected ? <ActivityIndicator size="small" color="#B42318" /> : <Ionicons name="trash-outline" size={20} color="#B42318" />}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setSelectedMessageIds([])} accessibilityRole="button" accessibilityLabel="Cancel message selection" style={styles.selectionIconButton}>
                <Ionicons name="close" size={22} color={darkMode ? theme.text : '#6D4D35'} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* CHAT */}
        {loading ? (
          <ActivityIndicator size="large" color="#6D4D35" style={{ flex: 1 }} />
        ) : (
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            inverted
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        )}

        {/* INPUT BAR */}
        <View style={styles.bottomArea}>
          {!!imageError && (
            <Text accessibilityRole="alert" style={styles.imageError}>
              Image not sent: {imageError}
            </Text>
          )}
          {sending && <ActivityIndicator size="small" color="#704329" style={styles.uploadProgress} />}
          <View style={styles.bottomBar}>
            <View style={[styles.inputContainer, darkMode && { backgroundColor: theme.card }]}>
              <LocalizedTextInput
                placeholder="Message"
                placeholderTextColor={darkMode ? theme.subText : '#999'}
                style={[styles.input, darkMode && { color: theme.text }]}
                value={message}
                onChangeText={setMessage}
                onSubmitEditing={sendMessage}
                returnKeyType="send"
              />

              <TouchableOpacity onPress={openImagePicker} disabled={sending} accessibilityRole="button" accessibilityLabel="Attach image">
                <Ionicons name="attach" size={24} color={darkMode ? theme.subText : '#555'} />
              </TouchableOpacity>

              <TouchableOpacity onPress={openImagePicker} disabled={sending} accessibilityRole="button" accessibilityLabel="Choose image">
                <Ionicons
                  name="camera-outline"
                  size={24}
                  color={darkMode ? theme.subText : '#555'}
                  style={{ marginLeft: 10 }}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.sendBtn, sending && { opacity: 0.6 }]}
              onPress={sendMessage}
              disabled={sending}>
              {sending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Ionicons name="send" size={22} color="#fff" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>
    </KeyboardAvoidingView>
  );
};

export default MessageScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    height: 85,
    backgroundColor: '#fff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 20,
  },

  profile: { width: 45, height: 45, borderRadius: 25, marginLeft: 10 },

  userName: { fontSize: 20, fontWeight: '600', marginLeft: 12, flex: 1 },

  messageContainer: { maxWidth: '75%', padding: 10, borderRadius: 12, margin: 8 },

  selectedMessage: { borderWidth: 2, borderColor: '#6D4D35' },

  selectionToolbar: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ddd',
  },

  selectionCount: { color: '#333', fontSize: 13, fontWeight: '600' },
  selectionActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  selectionIconButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },

  myMessage: { backgroundColor: '#DCF8C5', alignSelf: 'flex-end' },

  otherMessage: { backgroundColor: '#fff', alignSelf: 'flex-start' },

  messageText: { fontSize: 16, color: '#000' },
  messageLink: { color: '#075EAA', textDecorationLine: 'underline' },

  chatImage: { width: 200, height: 200, borderRadius: 15, resizeMode: 'cover' },

  metaRow: { flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center' },

  time: { fontSize: 10, color: '#666', marginTop: 5 },

  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 25,
  },

  bottomArea: { paddingBottom: 4 },
  imageError: { color: '#B42318', fontSize: 12, paddingHorizontal: 16, paddingBottom: 8 },
  uploadProgress: { alignSelf: 'flex-start', marginLeft: 18, marginBottom: 6 },

  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 30,
    paddingHorizontal: 15,
    height: 55,
  },

  input: {
    flex: 1,
    fontSize: 16,
    borderWidth: 0,
    outlineStyle: 'none',
    outlineWidth: 0,
    boxShadow: 'none',
    backgroundColor: 'transparent',
  },

  sendBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#6D4D35',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
});
