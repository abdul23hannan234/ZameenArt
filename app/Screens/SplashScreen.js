import React, { useEffect } from 'react';
import { View, ImageBackground, Image, StyleSheet } from 'react-native';
import Text from './ThemedText';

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
          ameenArt
        </Text>

      </View>
    </ImageBackground>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
  },

  container: {
    flexDirection: 'row',
    alignItems: 'center',
    margin:40,
    marginLeft:20,
    marginTop:120,
  },

  logo: {

    marginTop: 0,
    marginLeft: 30,
    width: 70,
    height: 90,
    resizeMode: 'contain',
  },

  title: {
    marginRight: 0,
    fontSize: 32,
    fontWeight: 'bold',
    color: '#6D4D35',
    marginLeft: -8,
  },
});
