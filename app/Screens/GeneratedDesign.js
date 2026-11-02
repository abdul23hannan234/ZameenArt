import React from 'react';
import { Image, SafeAreaView, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Text from './ThemedText';

export default function GeneratedDesign({ navigation, route }) {
  const imageUri = route?.params?.imageUri;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={23} color="#3E2723" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Your AI Design</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} resizeMode="contain" />
        ) : (
          <View style={styles.errorCard}>
            <Ionicons name="image-outline" size={42} color="#795548" />
            <Text style={styles.errorText}>Generated image nahi mili. Wapas ja kar dobara try karein.</Text>
          </View>
        )}
        <Text style={styles.caption}>Aapka design Gemini AI ne aapki di hui details ke mutabiq banaya hai.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { minHeight: 58, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3ECE8', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#3E2723', fontSize: 18, fontWeight: '700' },
  headerSpacer: { width: 40 },
  content: { flexGrow: 1, padding: 16, justifyContent: 'center' },
  image: { width: '100%', aspectRatio: 4 / 3, backgroundColor: '#F5F1EE', borderRadius: 16 },
  errorCard: { minHeight: 280, borderRadius: 16, backgroundColor: '#F5F1EE', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  errorText: { color: '#5D4037', textAlign: 'center', fontSize: 15 },
  caption: { marginTop: 16, color: '#795548', fontSize: 14, lineHeight: 21, textAlign: 'center' },
});
