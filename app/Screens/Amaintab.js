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




const Tab = createBottomTabNavigator();

const BottomTab = () => {
  return (
    <Tab.Navigator
      initialRouteName="Freelancer"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#6D4D35",
        tabBarInactiveTintColor: "gray",}} >
      {/* Freelancer Screen */}
      <Tab.Screen
        name="Freelancer"
        component={Freelancer}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={"#6D4D35"} />
          ),
        }}/>

      {/* Chat Screen */}
      <Tab.Screen
        name="Chat"
        component={Chat}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Entypo name="chat" size={size} color={"#6D4D35"} />
          ),
        }}/>

      {/* Template Screen */}
      <Tab.Screen
        name="Projects"
        component={Projects}
        options={{
          tabBarIcon: ({ color, size }) => (
           <AntDesign name="project" size={24} color="#6D4D35" />
          ),
        }}/>

      {/* Profile Screen */}
      <Tab.Screen
        name="Profile"
        component={FProfile}
        options={{
          tabBarIcon: ({ color, size }) => (
            <FontAwesome
              name="user-circle-o" size={size}  color="#6D4D35" />
          ),
        }}/> 
    </Tab.Navigator>
  );
};

export default BottomTab;