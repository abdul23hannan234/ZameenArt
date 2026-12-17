import React, { useEffect } from 'react';
import { Image, ImageBackground, StyleSheet, View } from 'react-native';
import Text from './ThemedText';

const AboutScreen = ({ navigation }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('Started');
    }, 4000);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <ImageBackground
      source={require('../../assets/images/about-bg.png')}
      resizeMode="cover"
      style={styles.screen}
    >

      <View style={styles.copy}>
        <Text style={styles.eyebrow}>ABOUT ZAMEENART</Text>
        <Text style={styles.title}>Your vision, beautifully planned.</Text>
        <Text style={styles.description}>
          Find inspiration, connect with architects, and bring your dream space to life.
        </Text>
        <Image
          source={require('../../assets/images/info.png')}
          resizeMode="contain"
          style={styles.infoImage}
          accessibilityLabel="About information"
        />
      </View>

      <View style={styles.bottomMark}>
        <View style={styles.markLine} />
        <Text style={styles.brand}>ZameenArt</Text>
      </View>
    </ImageBackground>
  );
};

export default AboutScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  copy: {
    position: 'absolute',
    top: '14%',
    left: 28,
    right: 28,
  },
  eyebrow: {
    color: '#8C6246',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.2,
    marginBottom: 10,
  },
  title: {
    maxWidth: 310,
    color: '#573C2D',
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    marginBottom: 9,
  },
  description: {
    maxWidth: 300,
    color: '#765B49',
    fontSize: 14,
    lineHeight: 21,
  },
  infoImage: {
    width: '118%',
    height: 373,
    marginTop: -70,
    marginLeft: -28,
  },
  bottomMark: {
    position: 'absolute',
    left: 28,
    bottom: 34,
    flexDirection: 'row',
    alignItems: 'center',
  },
  markLine: {
    width: 22,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#C28D65',
    marginRight: 9,
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
