import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import Ionicons from "@expo/vector-icons/Ionicons";
import Entypo from "@expo/vector-icons/Entypo";
import AntDesign from '@expo/vector-icons/AntDesign';
import FontAwesome from "@expo/vector-icons/FontAwesome";

import FProfile from "./FProfile";
import Chat from "./Chat";
import Projects from "./Projects";
import Freelancer from "./Freelancer";
import { useTheme } from "../Theme/ThemeProvider";
import { useUnreadChatCount } from "../hooks/useUnreadChatCount";




const Tab = createBottomTabNavigator();

const BottomTab = () => {
  const { theme, t } = useTheme();
  const unreadChatCount = useUnreadChatCount();
  return (
    <Tab.Navigator
      initialRouteName="Freelancer"
      style={{ flex: 1, minHeight: "100%" }}
      screenOptions={{
        headerShown: false,
        sceneStyle: { flex: 1, backgroundColor: theme.background },
        tabBarActiveTintColor: "#6D4D35",
        tabBarInactiveTintColor: theme.subText,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
        },
      }} >
      {/* Freelancer Screen */}
      <Tab.Screen
        name="Freelancer"
        component={Freelancer}
        options={{
          tabBarLabel: t("freelancer"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}/>

      {/* Chat Screen */}
      <Tab.Screen
        name="Chat"
        component={Chat}
        options={{
          tabBarLabel: t("chat"),
          tabBarBadge: unreadChatCount > 0 ? (unreadChatCount > 99 ? "99+" : unreadChatCount) : undefined,
          tabBarBadgeStyle: { backgroundColor: "#6D4D35", color: "#FFFFFF" },
          tabBarIcon: ({ color, size }) => (
            <Entypo name="chat" size={size} color={color} />
          ),
        }}/>

      {/* Template Screen */}
      <Tab.Screen
        name="Projects"
        component={Projects}
        options={{
          tabBarLabel: t("projects"),
          tabBarIcon: ({ color, size }) => (
           <AntDesign name="project" size={24} color={color} />
          ),
        }}/>

      {/* Profile Screen */}
      <Tab.Screen
        name="Profile"
        component={FProfile}
        options={{
          tabBarLabel: t("profile"),
          tabBarIcon: ({ color, size }) => (
            <FontAwesome
              name="user-circle-o" size={size} color={color} />
          ),
        }}/> 
    </Tab.Navigator>
  );
};

export default BottomTab;
