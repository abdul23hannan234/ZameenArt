import { View, Text, Settings } from 'react-native'
import React from 'react'
import Login from './app/Screens/Login'
import Home from './app/Screens/Home'
import About from './app/Screens/About'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NavigationContainer } from '@react-navigation/native'
import Setting from './app/Screens/Setting'
import Signup from './app/Screens/Signup'
import Password from './app/Screens/Password'
import BottomTab from './app/Screens/BottomTab'
import CreateAccount from './app/Screens/CreateAccount'

const Stack = createNativeStackNavigator()


const App = () => {
  return (
    <NavigationContainer style={{flex:1}}>
       <Stack.Navigator initialRouteName='Login'>
        <Stack.Screen 
                  options={{
             headerShown: true,
            headerTitle: "Login",
            headerStyle: {
            backgroundColor:"#315385"
            }
            }}
        
        
        name="Login" component={Login} />    
        {/* <Stack.Screen name="Home" component={Home} />*/}
          <Stack.Screen name="About" component={About} />
          <Stack.Screen name="Setting" component={Setting} />
          



          {/* Buyer Stack */}

           <Stack.Screen 
           
            options={{
            headerShown: true,
            headerTitle: "ZameenArt",
            headerStyle: {
            backgroundColor:"#315385",
            color:"#f8cb4d"
            }
            }}
            name="Home" component={Home} />
            <Stack.Screen 
           
            options={{
            headerShown: true,
            headerTitle: "Create Account",
            headerStyle: {
            backgroundColor:"#315385",
            color:"#f8cb4d"
            }
            }}
            name="CreateAccount" component={CreateAccount} />
           <Stack.Screen 
           
            options={{
            headerShown: true,
            headerTitle: "Sign Up",
            headerStyle: {
            backgroundColor:"#315385"
            }
            }}
            name="Signup" component={Signup} />
            <Stack.Screen 

             options={{
            headerShown: true,
            headerTitle: "Home",
            headerStyle: {
            backgroundColor:"#315385"
            }
             }}
            name="MainTab" component={BottomTab} />

             <Stack.Screen 

            options={{
            headerShown: true,
            headerTitle: "Password",
            headerStyle: {
            backgroundColor:"#315385"
            }
            }}
            name="Password" component={Password} />
  
          
  

                                            

         </Stack.Navigator>

    </NavigationContainer>
  )
}

export default App;
