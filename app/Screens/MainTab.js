import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import About from "./About";
import Home from "./Home";
import EvilIcons from '@expo/vector-icons/EvilIcons';



const Tab = createBottomTabNavigator();

const MainTab = () => {
  return (
    <Tab.Navigator initialRouteName="Home">
      <Tab.Screen 
        name="Home" 
        component={Home}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name="home" size={20} color="#315385" />
          ),
          headerShown: false,
        }} />
        
      <Tab.Screen 
        name="About" 
        component={About}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <EvilIcons name="user" size={30} color="#315385" />
          ),
          headerShown: false,
        }} />
        
    

    </Tab.Navigator>
  );
};

export default MainTab;