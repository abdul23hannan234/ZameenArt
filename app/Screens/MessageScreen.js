import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ImageBackground,
} from 'react-native';

import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';

const MessageScreen = ({navigation, route}) => {
  const [message, setMessage] = useState('');

  const [messages, setMessages] = useState([
    {
      id: '1',
      text: 'Hello 👋',
      time: '3:09 PM',
      sender: 'other',
    },
  ]);

  const userName = route?.params?.userName || 'User';

  // SEND MESSAGE
  const sendMessage = () => {
    if (!message.trim()) return;

    const userMsg = {
      id: Date.now().toString(),
      text: message,
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      sender: 'me',
    };

    setMessages(prev => [userMsg, ...prev]);
    setMessage('');
  };

  // IMAGE PICKER
  const openImagePicker = async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      alert('Permission required!');
      return;
    }

    const result =
      await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true, // crop option
        aspect: [4, 4],
        quality: 1,
      });

    if (!result.canceled) {
      const selectedImage =
        result.assets[0].uri;

      const imgMsg = {
        id: Date.now().toString(),
        image: selectedImage,
        time: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        sender: 'me',
      };

      setMessages(prev => [imgMsg, ...prev]);
    }
  };

  // RENDER MESSAGE
  const renderItem = ({item}) => {
    const isMe = item.sender === 'me';

    return (
      <View
        style={[
          styles.messageContainer,
          isMe
            ? styles.myMessage
            : styles.otherMessage,
        ]}>

        {/* TEXT MESSAGE */}
        {item.text && (
          <Text style={styles.messageText}>
            {item.text}
          </Text>
        )}

        {/* IMAGE MESSAGE */}
        {item.image && (
          <Image
            source={{uri: item.image}}
            style={styles.chatImage}
          />
        )}

        {/* TIME */}
        <Text style={styles.time}>
          {item.time}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{flex: 1}}
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : 'height'
      }>

      <ImageBackground
        source={{
          uri: 'https://i.pinimg.com/736x/5f/89/ef/5f89ef4e66f0dbf70d6c9a0a10f2f31.jpg',
        }}
        style={styles.container}>

        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() =>
              navigation.goBack()
            }>
            <Ionicons
              name="arrow-back"
              size={28}
              color="#000"
            />
          </TouchableOpacity>

          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330',
            }}
            style={styles.profile}
          />

          <Text style={styles.userName}>
            {userName}
          </Text>

          <MaterialIcons
            name="more-vert"
            size={28}
            color="#000"
          />
        </View>

        {/* CHAT */}
        <FlatList
          data={messages}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          inverted
          contentContainerStyle={{
            paddingBottom: 20,
          }}
        />

        {/* INPUT BAR */}
        <View style={styles.bottomBar}>
          <View
            style={styles.inputContainer}>

            <TextInput
              placeholder="Message"
              style={styles.input}
              value={message}
              onChangeText={setMessage}
              onSubmitEditing={
                sendMessage
              }
              returnKeyType="send"
            />

            {/* ATTACH IMAGE */}
            <TouchableOpacity
              onPress={openImagePicker}>
              <Ionicons
                name="attach"
                size={24}
                color="#555"
              />
            </TouchableOpacity>

            {/* CAMERA */}
            <TouchableOpacity
              onPress={openImagePicker}>
              <Ionicons
                name="camera-outline"
                size={24}
                color="#555"
                style={{
                  marginLeft: 10,
                }}
              />
            </TouchableOpacity>
          </View>

          {/* SEND BUTTON */}
          <TouchableOpacity
            style={styles.sendBtn}
            onPress={sendMessage}>
            <Ionicons
              name="send"
              size={22}
              color="#fff"
            />
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </KeyboardAvoidingView>
  );
};

export default MessageScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  header: {
    height: 85,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 20,
  },

  profile: {
    width: 45,
    height: 45,
    borderRadius: 25,
    marginLeft: 10,
  },

  userName: {
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 12,
    flex: 1,
  },

  messageContainer: {
    maxWidth: '75%',
    padding: 10,
    borderRadius: 12,
    margin: 8,
  },

  myMessage: {
    backgroundColor: '#DCF8C5',
    alignSelf: 'flex-end',
  },

  otherMessage: {
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
  },

  messageText: {
    fontSize: 16,
    color: '#000',
  },

  chatImage: {
    width: 200,
    height: 200,
    borderRadius: 15,
    resizeMode: 'cover',
  },

  time: {
    fontSize: 10,
    color: '#666',
    marginTop: 5,
    alignSelf: 'flex-end',
  },

  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 25,
  },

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