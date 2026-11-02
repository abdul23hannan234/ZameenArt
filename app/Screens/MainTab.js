import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Ionicons from '@expo/vector-icons/Ionicons';
import Entypo from '@expo/vector-icons/Entypo';
import Octicons from '@expo/vector-icons/Octicons';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import AntDesign from '@expo/vector-icons/AntDesign';
import Architect from "./Architect"
import Profile from "./Profile";
import Chat from "./Chat";
import Home from "./Home";
import History from "./History";
import { useTheme } from "../Theme/ThemeProvider";
import { useUnreadChatCount } from "../hooks/useUnreadChatCount";
//import Projects from"./Projects";

const Tab = createBottomTabNavigator();

const BottomTab = () => {
  const { theme, t } = useTheme();
  const unreadChatCount = useUnreadChatCount();
  return (
    <Tab.Navigator
      initialRouteName="Home"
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
      }}
    >


{/* Projects Screen 
      <Tab.Screen
          name="Projects"
          component={Projects}
          options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
        <AntDesign name="project" size={24} color="#6D4D35" /> ), }} />*/}

  {/* Architect Screen */}
         <Tab.Screen
          name="Architect"
          component={Architect}
          options={{
          tabBarLabel: t("architect"),
          tabBarIcon: ({ color, size }) => (
        <FontAwesome5 name="user-tie" size={24} color={color} /> ), }} />


{/* Chat Screen */}
      <Tab.Screen
          name="Chat"
          component={Chat}
          options={{
          tabBarLabel: t("chat"),
          tabBarBadge: unreadChatCount > 0 ? (unreadChatCount > 99 ? "99+" : unreadChatCount) : undefined,
          tabBarBadgeStyle: { backgroundColor: "#6D4D35", color: "#FFFFFF" },
          tabBarIcon: ({ color, size }) => (
         <Entypo name="chat" size={24} color={color} /> ), }} />


      {/* Home Screen */}
      <Tab.Screen
        name="Home"
        component={Home}
        options={{
          tabBarLabel: t("home"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={24} color={color} />
        ), }}/>

     

      {/* History Screen: renamed from Template because this bottom tab now shows history. */}
      <Tab.Screen
        name="History"
        component={History}
        options={{
          tabBarLabel: t("history"),
          tabBarIcon: ({ color, size }) => (
            <Octicons name="history" size={24} color={color} />
          ),
        }}
      />
       
       <Tab.Screen
        name="Profile"
        component={Profile}
        options={{
          tabBarLabel: t("profile"),
          tabBarIcon: ({ color, size }) => (
           <FontAwesome name="user-circle-o" size={24} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default BottomTab;
