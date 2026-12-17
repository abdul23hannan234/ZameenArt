import React, { useEffect } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Text from './ThemedText';

const SplashScreen = ({ navigation }) => {

  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('AboutScreen');
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.background}>
      <Image
        source={require('../../assets/images/bg image.png')}
        resizeMode="stretch"
        style={styles.backgroundImage}
      />
      <View style={styles.container}>

        <Image
          source={require('../../assets/images/logo.png')}
          style={styles.logo}
        />

        <Text style={styles.title}>
          ameenArt
        </Text>

      </View>
    </View>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },

  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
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
