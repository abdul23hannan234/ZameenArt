import React, { useEffect } from 'react';
import {
  View,
  Text,
  ImageBackground,
  Dimensions,
  Image,
  StyleSheet,
} from 'react-native';

const { width, height } = Dimensions.get('window');

const SplashScreen = ({ navigation }) => {

  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('Started');
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <ImageBackground
      source={require('../../assets/images/bg image.png')}
      resizeMode="cover"
      style={styles.background}
    >
      <View style={styles.container}>

        <Image
          source={require('../../assets/images/logo.png')}
          style={styles.logo}
        />

        <Text style={styles.title}>
          ZameenArt
        </Text>

      </View>
    </ImageBackground>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  background: {
    width,
    height,
    flex: 1,
    
  },

  container: {
    flexDirection: 'row',
    alignItems: 'center',
    margin:40,
    marginLeft:20,
    marginTop:120,
  },

  logo: {
    margintop:120,
    marginLeft:10,
    width: 100,
    height: 90,
    resizeMode: 'contain',
  },

  title: {
    
    fontSize: 32,
    fontWeight: 'bold',
    color: '#6D4D35',
    marginLeft: 2,
  },
});