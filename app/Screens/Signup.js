import { View, Text ,TextInput , TouchableOpacity} from 'react-native'
import React from 'react'

const Signup = ({navigation}) => {
  return (
   <View style={{flex:1, backgroundColor:"#315385", justifyContent:"center"}}>
         <Text style ={{color:"white",textAlign:"center",marginTop:"4%",fontSize:20}}>Welcome Back</Text>
         
         <TextInput 
        
         style={{
           width:"92%",
           height:50,
           borderWidth:4,
           marginTop:20,
           borderColor:"#e2a242",
           backgroundColor:"#f7f5f2",
           alignSelf:"center",
           borderRadius:10,
           paddingLeft:10
         }}
         placeholder='Enter your Email'
         />
         <TextInput 
         style={{
           width:"92%",
           height:50,
           borderWidth:4,
           marginTop:20,
           borderColor:"#e2a242",
           backgroundColor:"#f7f5f2",
           alignSelf:"center",
           borderRadius:10,
           paddingLeft:10
         }}
         placeholder='Enter your Password'
         />
   
         <TouchableOpacity 
         onPress={()=>navigation.navigate('Home')}
           style={{
             backgroundColor: "#e2a242",
                   padding: 5,
                   borderRadius: 5,
                   marginTop: 20,
                   alignItems: 'center',
                   width: "92%",
                   alignSelf: 'center',
           height:'8%'}}>
          
           <Text style={{color:'white', fontsize:20}}>
             Signup
           </Text>
         </TouchableOpacity>
   
          <TouchableOpacity 
         onPress={()=>navigation.navigate('Login')}
           style={{
                   padding: 5,
                   borderRadius: 5,
                   marginTop: 20,
                   alignItems: 'center',
                   width: "92%",
                   alignSelf: 'center'
           }}>
          
           <Text style={{color:'white', fontsize:'25'}}>
            I have an account ? Login
           </Text>
         </TouchableOpacity>
   
         
       </View>
  )
}

export default Signup