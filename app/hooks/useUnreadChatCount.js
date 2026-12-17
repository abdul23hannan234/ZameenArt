import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { supabase } from '../../Supabase';

export function useUnreadChatCount() {
  const userId = useSelector((state) => state.home.user?.id);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  useEffect(() => {
    if (!userId) {
      setUnreadChatCount(0);
      return undefined;
    }

    let active = true;
    let refreshTimeout;
    let fallbackInterval;

    const refreshCount = async () => {
      const { data: conversations, error: conversationsError } = await supabase
        .from('conversations')
        .select('id')
        .or(`user1.eq.${userId},user2.eq.${userId}`);

      if (conversationsError) {
        console.warn('Could not load conversations for unread badge:', conversationsError.message);
        return;
      }

      const conversationIds = (conversations || []).map(({ id }) => id);
      if (!conversationIds.length) {
        if (active) setUnreadChatCount(0);
        return;
      }

      const { data: unreadMessages, error: messagesError } = await supabase
        .from('messages')
        .select('conversation_id')
        .in('conversation_id', conversationIds)
        .neq('sender_id', userId)
        .eq('is_read', false);

      if (messagesError) {
        console.warn('Could not load unread messages for badge:', messagesError.message);
        return;
      }

      if (active) {
        setUnreadChatCount(new Set((unreadMessages || []).map(({ conversation_id }) => conversation_id)).size);
      }
    };

    const scheduleRefresh = () => {
      clearTimeout(refreshTimeout);
      refreshTimeout = setTimeout(refreshCount, 150);
    };

    const startFallbackRefresh = () => {
      // Realtime can temporarily fail when the device loses its WebSocket
      // connection. Keep the badge current while Supabase reconnects.
      if (fallbackInterval) return;
      fallbackInterval = setInterval(refreshCount, 30000);
    };

    const stopFallbackRefresh = () => {
      clearInterval(fallbackInterval);
      fallbackInterval = undefined;
    };

    refreshCount();
    const channel = supabase
      // The hook can mount from either tab navigator, and React Strict Mode
      // may remount it before the previous channel has finished removing.
      // Unique topics prevent Supabase from reusing an already-subscribed channel.
      .channel(`unread-chat-count-${userId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, scheduleRefresh)
      .subscribe((status, error) => {
        if (status === 'SUBSCRIBED') {
          stopFallbackRefresh();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('Unread chat badge realtime error:', error?.message || status);
          startFallbackRefresh();
        }
      });

    return () => {
      active = false;
      clearTimeout(refreshTimeout);
      stopFallbackRefresh();
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return unreadChatCount;
}
