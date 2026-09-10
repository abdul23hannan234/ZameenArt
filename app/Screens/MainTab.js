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
import Template from "./Template";
//import Projects from"./Projects";

const Tab = createBottomTabNavigator();

const BottomTab = () => {
  return (
    <Tab.Navigator initialRouteName="Home">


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
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
        <FontAwesome5 name="user-tie" size={24} color="#6D4D35" /> ), }} />


{/* Chat Screen */}
      <Tab.Screen
          name="Chat"
          component={Chat}
          options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
         <Entypo name="chat" size={24} color="#6D4D35" /> ), }} />


      {/* Home Screen */}
      <Tab.Screen
        name="Home"
        component={Home}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={24} color="#6D4D35" />
        ), }}/>

     

      {/* Template Screen */}
      <Tab.Screen
        name="Template"
        component={Template}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Octicons name="repo-template" size={24} color="#6D4D35" />
          ),
        }}
      />
       
       <Tab.Screen
        name="Profile"
        component={Profile}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
           <FontAwesome name="user-circle-o" size={24} color="#6D4D35" />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default BottomTab;