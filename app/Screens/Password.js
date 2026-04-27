import { View, Text , TextInput , TouchableOpacity} from 'react-native'
import React from 'react'

const Password = ({navigation}) => {
  return (
    <View style={{
        flex:1,
        justifyContent:"center",
        backgroundColor:"#315385" }}>
        <TextInput 
            
              style={{
                width:"92%",
                height:50,
                borderWidth:4,
                marginTop:20,
                borderColor:"#e2a242",
                backgroundColor:"#f4f6f8",
                alignSelf:"center",
                borderRadius:10,
                paddingLeft:10
              }}
              placeholder='Enter your Phone Number'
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
              height:"8%",
              alignSelf: 'center' }}>
                   
             <Text style={{color:'white', fontsize:20}}>
              Enter your phone number </Text>
         </TouchableOpacity>
            
    </View>
  )
}

export default Password