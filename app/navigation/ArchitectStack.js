import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Amaintab from '../Screens/Amaintab';
import Freelancer from '../Screens/Freelancer';
import Chat from '../Screens/Chat';
import MessageScreen from '../Screens/MessageScreen';
import Projects from '../Screens/Projects';
import FProfile from '../Screens/FProfile';
import MyProfile from '../Screens/MyProfile';
import Portfolio from '../Screens/Portfolio';
import ProjectRequest from '../Screens/ProjectRequest';
import ViewProject from '../Screens/ViewProject';
import Earning from '../Screens/Earning';
import Setting from '../Screens/Setting';
import Notifications from '../Screens/Notifications';
import CompleteProfile from '../Screens/CompleteProfile';
import BankVerification from '../Screens/BankVerification';
import GeneratingDesign from '../Screens/GeneratingDesign';
import ServiceCharges from '../Screens/ServiceCharges';
import ArchitectPaymentAccounts from '../Screens/ArchitectPaymentAccounts';

const Stack = createNativeStackNavigator();

export default function ArchitectStack({ initialRouteName = 'Amaintab' }) {
  return (
    <Stack.Navigator initialRouteName={initialRouteName}>
      <Stack.Screen name="Amaintab" component={Amaintab} options={{ headerShown: false }} />
      <Stack.Screen name="Freelancer" component={Freelancer} options={{ headerShown: false }} />
      <Stack.Screen name="Chat" component={Chat} />
      <Stack.Screen name="MessageScreen" component={MessageScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Projects" component={Projects} options={{ headerShown: false }} />
      <Stack.Screen name="FProfile" component={FProfile} options={{ headerShown: false }} />
      <Stack.Screen name="MyProfile" component={MyProfile} options={{ headerShown: false }} />
      <Stack.Screen name="Portfolio" component={Portfolio} options={{ headerShown: false }} />
      <Stack.Screen name="ProjectRequest" component={ProjectRequest} options={{ headerShown: false }} />
      <Stack.Screen name="ViewProject" component={ViewProject} options={{ headerShown: false }} />
      <Stack.Screen name="Earning" component={Earning} options={{ headerShown: false }} />
      <Stack.Screen name="Setting" component={Setting} options={{ headerShown: false }} />
      <Stack.Screen name="Notifications" component={Notifications} options={{ headerShown: false }} />
      <Stack.Screen name="CompleteProfile" component={CompleteProfile} options={{ title: 'ZameenArt' }} />
      <Stack.Screen name="ServiceCharges" component={ServiceCharges} options={{ headerShown: false }} />
      <Stack.Screen name="ArchitectPaymentAccounts" component={ArchitectPaymentAccounts} options={{ headerShown: false }} />
      <Stack.Screen name="BankVerification" component={BankVerification} options={{ headerShown: false }} />
      <Stack.Screen name="GeneratingDesign" component={GeneratingDesign} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}
