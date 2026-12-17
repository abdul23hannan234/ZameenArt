import React, { useCallback, useState } from "react";
import { View, StyleSheet, TouchableOpacity, SafeAreaView, Image, FlatList, ScrollView } from 'react-native';
import Text from './ThemedText';

import {
  Ionicons,
  Feather,
  MaterialIcons,
} from "@expo/vector-icons";
import { useDispatch } from 'react-redux';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../Supabase';
import { clearSession } from '../../redux/Slices/HomeDataSlice';
import { useTheme } from "../Theme/ThemeProvider";

export default function FProfile({ navigation }) {
  const { theme, darkMode, language } = useTheme();
  const isRTL = language === "Urdu";
  const dispatch = useDispatch();
  const [profile, setProfile] = useState({ name: '', imageUrl: '' });

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadProfile = async () => {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData.user) return;

        const userId = authData.user.id;
        const [publicResult, userResult, architectResult] = await Promise.all([
          supabase.from('public_profile').select('display_name, profile_image_url').eq('id', userId).maybeSingle(),
          supabase.from('users').select('full_name, surname').eq('id', userId).maybeSingle(),
          supabase.from('architect_profile').select('profile_image_url').eq('id', userId).maybeSingle(),
        ]);

        if (!active) return;
        const metadata = authData.user.user_metadata || {};
        const accountName = [
          userResult.data?.full_name || metadata.full_name,
          userResult.data?.surname || metadata.surname,
        ].filter(Boolean).join(' ');
        setProfile({
          name: publicResult.data?.display_name || accountName || authData.user.email || 'Architect',
          imageUrl: publicResult.data?.profile_image_url || architectResult.data?.profile_image_url || '',
        });
      };

      loadProfile().catch((error) => console.warn('Could not load profile header:', error));
      return () => { active = false; };
    }, [])
  );

  const handleLogout = async () => {
    await supabase.auth.signOut();
    dispatch(clearSession());
  };

  const menu = [
    {
      id: "2",
      title: "My Profile",
      icon: "person-outline",
      color: "#666",
      screen: "MyProfile",
    },
    {
      id: "3",
      title: "My Portfolio",
      icon: "briefcase-outline",
      color: "#666",
      screen: "Portfolio",
    },
    {
      id: "4",
      title: "My Projects",
      icon: "folder-outline",
      color: "#666",
      screen: "Projects",
    },
    
    {
      id: "6",
      title: "Earning",
      icon: "wallet-outline",
      color: "#666",
      screen: "Earning",
    },
    
    {
      id: "8",
      title: "Setting",
      icon: "settings-outline",
      color: "#666",
      screen: "Setting",
    },
  ];

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.menuItem, isRTL && styles.menuItemRTL, darkMode && { borderBottomColor: theme.border }]}
      onPress={() => navigation.navigate(item.screen)}>
      <View style={styles.leftSide}>

        <Ionicons
          name={item.icon}
          size={22}
          color={darkMode ? theme.subText : item.color} />

        <Text
          style={[
            styles.menuText,
            isRTL && styles.menuTextRTL,
            item.id === "1" && {
              color: "#6D4D35",
              fontWeight: "700",
            },
          ]}>
          {item.title}
        </Text>

      </View>

      <View style={[styles.rightSide, isRTL && styles.sideRTL]}>

        {item.badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {item.badge}
            </Text>
          </View>
        )}

        <Feather
          name={isRTL ? "chevron-left" : "chevron-right"}
          size={20}
          color={darkMode ? theme.subText : "#999"}/>

      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, darkMode && { backgroundColor: theme.background }]}>

      {/* HEADER */}
      <View style={styles.header}>

       

        <View style={{ width: 24 }} />

      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
      >

        {/* PROFILE CARD */}
        <View style={[styles.profileCard, isRTL && styles.profileCardRTL, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>

          {profile.imageUrl ? (
            <Image source={{ uri: profile.imageUrl }} style={styles.image} />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]}>
              <Ionicons name="person" size={38} color="#7A5134" />
            </View>
          )}

          <View style={[styles.profileInfo, isRTL && styles.profileInfoRTL]}>

            <Text style={styles.name}>
              {profile.name || 'Architect'}
            </Text>

            <Text style={styles.role}>
              Architect
            </Text>

          </View>

        </View>

        {/* MENU */}
        <View style={[styles.menuContainer, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>

          <FlatList
            data={menu}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />

        </View>

        {/* LOGOUT */}
        <TouchableOpacity style={[styles.logout, isRTL && styles.logoutRTL, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]} onPress={handleLogout}>

          <MaterialIcons
            name="logout"
            size={22}
            color="red"
          />

          <Text style={[styles.logoutText, isRTL && styles.logoutTextRTL]}>
            Logout
          </Text>

        </TouchableOpacity>

      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#F6F2EE",
  },
  profileCard: {
    backgroundColor: "#7A5134",
    marginHorizontal: 15,
    marginTop: 40,
    height: 120,
    borderRadius: 25,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    elevation: 5,
  },
  profileCardRTL: {
    flexDirection: "row-reverse",
  },

  image: {
    width: 75,
    height: 75,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },

  imagePlaceholder: {
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  profileInfo: {
    marginLeft: 15,
  },
  profileInfoRTL: {
    marginLeft: 0,
    marginRight: 15,
    alignItems: "flex-end",
  },

  name: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#FFFFFF",
  },

  role: {
    fontSize: 15,
    color: "#F4E8DE",
    marginTop: 5,
  },

  menuContainer: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 15,
    marginTop: 20,
    borderRadius: 20,
    paddingVertical: 5,
    elevation: 3,
    borderWidth: 1,
    borderColor: "transparent",
  },

  menuItem: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },
  menuItemRTL: {
    flexDirection: "row-reverse",
  },

  leftSide: {
    flexDirection: "row",
    alignItems: "center",
  },
  sideRTL: {
    flexDirection: "row-reverse",
  },

  menuText: {
    fontSize: 16,
    color: "#6D4D35",
    marginLeft: 15,
  },
  menuTextRTL: {
    marginLeft: 0,
    marginRight: 15,
    textAlign: "right",
  },

  rightSide: {
    flexDirection: "row",
    alignItems: "center",
  },

  badge: {
    backgroundColor: "#6D4D35",
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },

  badgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },

  logout: {
    marginHorizontal: 15,
    marginTop: 20,
    marginBottom: 30,
    backgroundColor: "#FFFFFF",
    height: 60,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    elevation: 3,
    borderWidth: 1,
    borderColor: "transparent",
  },
  logoutRTL: {
    flexDirection: "row-reverse",
  },

  logoutText: {
    color: "red",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 15,
  },
  logoutTextRTL: {
    marginLeft: 0,
    marginRight: 15,
    textAlign: "right",
  },

});
