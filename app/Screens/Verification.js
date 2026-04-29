import {View,Text,
  TextInput,StyleSheet,TouchableOpacity}from 'react-native'


const Verification = () =>{
  const [code, setCode] = useState("");
  const handleChange = (text) => {
    // sirf numbers allow karne ke liye
    const numericText = text.replace(/[^0-9]/g, "");
    setCode(numericText);
  };
    return(
        <View>
            <Text style={styles.title}>Enter Code</Text>
        </View>
    )
}

export default Verification

const styles = StyleSheet.create({
     title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 10,
  },
})