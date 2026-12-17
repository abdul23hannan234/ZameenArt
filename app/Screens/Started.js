import React from 'react';
import { View, Dimensions, ImageBackground, Image, TouchableOpacity, StyleSheet } from 'react-native';
import Text from './ThemedText';

const { width, height } = Dimensions.get('window');

const Started = ({ navigation }) => {
  return (
    <View style={{ flex: 1 }}>
      <ImageBackground
        source={require('../../assets/images/bg image.png')}
        resizeMode="cover"
        style={styles.background}>

          {/* Image */}
          <Image
            style={styles.image}
            source={require('../../assets/images/startedimg.png')} />
         <View style={styles.container}>
          {/* Text */}
          <Text style={styles.title}>
            Visualize your future property with smart layout,
            realistic design and clear planning insight
          </Text>

          {/* Button */}
          <TouchableOpacity
            onPress={() => navigation.navigate('SelectID')}
            style={styles.button}
          >
            <Text style={styles.buttonText}>
              Get Started
            </Text>
          </TouchableOpacity>

        </View>

      </ImageBackground>
    </View>
  );
};

export default Started;

const styles = StyleSheet.create({
  background: {
    width,
    height:900,
    flex: 1,
  },

  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,

  },

  image: {
    marginTop:100,
    width: '90%',
    height: '65%',
    marginLeft:0,
  },

  title: {
    
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    lineHeight: 22,
    marginBottom: 40,
  },

  button: {
    marginBottom:40,
    backgroundColor: '#6D4D35',
    width: '70%',
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },

  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
