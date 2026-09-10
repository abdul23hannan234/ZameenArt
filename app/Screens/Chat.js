import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  StatusBar,
} from 'react-native';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';

const chats = [
  {
    id: '1',
    name: 'Nihan',
    message: 'Photo',
    time: '5/16/26',
    image:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=400',
    unread: 0,
    tick: true,
  },
  {
    id: '2',
    name: 'Maryam Artitact',
    message: 'Assalam o Alaikum?',
    time: '9:32 PM',
    image:
      'https://cdn-icons-png.flaticon.com/512/149/149071.png',
    unread: 0,
    tick: false,
  },
  {
    id: '3',
    name: 'M. Faizan',
    message: 'allhumdulliha sb thk thak hai or...',
    time: '9:05 PM',
    image:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=400',
    unread: 1,
    tick: true,
  },
  {
    id: '4',
    name: 'Abdul Hannan Architect',
    message: 'Me: Alhumdulillah 💞',
    time: '8:28 PM',
    image:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400',
    unread: 0,
    tick: false,
  },
  {
    id: '5',
    name: 'Mahoor',
    message: '👏',
    time: '8:27 PM',
    image:
      'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=400',
    unread: 0,
    tick: true,
  },
  {
    id: '6',
    name: 'M.Hanzala Architect',
    message: 'Me: Alhumdulillah 💞',
    time: '8:28 PM',
    image:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400',
    unread: 0,
    tick: false,
  },
  {
    id: '7',
    name: 'Abdul Mannan',
    message: 'Me: Alhumdulillah 💞',
    time: '8:28 PM',
    image:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400',
    unread: 0,
    tick: false,
  },
];

const Chat = ({navigation}) => {
  const [showUnread, setShowUnread] = useState(false);

  const sortedChats = [...chats].sort((a, b) => {
    if (showUnread) {
      return b.unread - a.unread;
    }
    return 0;
  });

  const ChatItem = ({item}) => {
    return (
      <TouchableOpacity
        style={styles.chatContainer}
        activeOpacity={0.8}
        onPress={() =>
          navigation.navigate('MessageScreen', {
            userName: item.name,
          })
        }>

        <Image
          source={{uri: item.image}}
          style={styles.profileImage}
        />

        <View style={styles.chatMiddle}>
          <Text style={styles.name}>{item.name}</Text>

          <View style={styles.messageRow}>
            {item.tick && (
              <Ionicons
                name="checkmark-done"
                size={18}
                color="#8d603d"
                style={{marginRight: 4}}
              />
            )}

            <Text
              style={styles.message}
              numberOfLines={1}>
              {item.message}
            </Text>
          </View>
        </View>

        <View style={styles.chatCheck}>
          <Text
            style={[
              styles.time,
              item.unread > 0 && {
                color: '#7491b3',
                fontWeight: 'bold',
              },
            ]}>
            {item.time}
          </Text>

          {item.unread > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>
                {item.unread}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        backgroundColor="#fff"
        barStyle="dark-content"
      />

      {/* Search */}
      <View style={styles.searchContainer}>
        <Icon
          name="magnify"
          size={28}
          color="#666"
        />

        <TextInput
          placeholder="Ask or Search"
          placeholderTextColor="#666"
          style={styles.input}
        />
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={
            !showUnread
              ? styles.activeTab
              : styles.tab
          }
          onPress={() => setShowUnread(false)}>
          <Text
            style={
              !showUnread
                ? styles.activeTabText
                : styles.tabText
            }>
            All
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={
            showUnread
              ? styles.activeTab
              : styles.tab
          }
          onPress={() => setShowUnread(true)}>
          <Text
            style={
              showUnread
                ? styles.activeTabText
                : styles.tabText
            }>
            Unread 3
          </Text>
        </TouchableOpacity>
      </View>

      {/* Chat List */}
      <FlatList
        data={sortedChats}
        keyExtractor={item => item.id}
        renderItem={({item}) => (
          <ChatItem item={item} />
        )}
        showsVerticalScrollIndicator={false}
      />

      {/* Floating Button */}
      <TouchableOpacity
        style={styles.floatingButton}>
        <Icon
          name="message-plus"
          size={28}
          color="#fff"
        />
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default Chat;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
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
  },

  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    marginTop: 18,
  },

  activeTab: {
    backgroundColor: '#e0ba87',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    marginRight: 10,
  },

  activeTabText: {
    color: '#6D4D35',
    fontWeight: 'bold',
    fontSize: 17,
  },

  tab: {
    borderWidth: 1,
    borderColor: '#D0D0D0',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    marginRight: 10,
  },

  tabText: {
    color: '#555',
    fontSize: 17,
    fontWeight: '600',
  },

  chatContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },

  profileImage: {
    width: 65,
    height: 65,
    borderRadius: 35,
  },

  chatMiddle: {
    flex: 1,
    marginLeft: 14,
  },

  name: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },

  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },

  message: {
    fontSize: 17,
    color: '#666',
    flex: 1,
  },

  chatCheck: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 55,
  },

  time: {
    fontSize: 16,
    color: '#666',
  },

  unreadBadge: {
    backgroundColor: '#6D4D35',
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },

  unreadText: {
    color: '#fff',
    fontWeight: 'bold',
  },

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