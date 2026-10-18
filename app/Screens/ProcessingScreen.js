import React, { useEffect } from 'react';

import { View, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import Text from './ThemedText';

import Ionicons from '@expo/vector-icons/Ionicons';


const ProcessingScreen = ({ navigation }) => {

  // ============================================
  // AUTOMATICALLY GO TO NEXT SCREEN
  // ============================================

  useEffect(() => {

    const timer = setTimeout(() => {

      // Baad mein yahan GeneratedDesign screen
      // ka naam add kar sakte hain.

      navigation.replace('GeneratedDesign');

    }, 2000);


    return () => clearTimeout(timer);

  }, []);


  return (

    <View style={styles.container}>

      {/* ========================================
          TOP AREA
      ======================================== */}

      <View style={styles.topArea}>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>

          <Ionicons
            name="arrow-back"
            size={26}
            color="#222"/>

        </TouchableOpacity>

      </View>


      {/* ========================================
          CENTER CARD
      ======================================== */}

      <View style={styles.card}>

        {/* Title */}

        <Text style={styles.title}>
          Generated Design
        </Text>


        {/* Small Line */}

        <View style={styles.line} />

        {/* ====================================
            PROCESSING CIRCLE
        ==================================== */}
        <View style={styles.processingCircle}>
          {/* Loading */}

          <ActivityIndicator
            size="large"
            color="#6D4D35"/>
          {/* House Icon */}
          <View style={styles.houseIcon}>
            <Ionicons
              name="home-outline"
              size={38}
              color="#6D4D35"/>
          </View>
        </View>
        {/* Processing */}
        <Text style={styles.processingText}>
          Processing...
        </Text>
        {/* Description */}
        <Text style={styles.description}>
          AI is generating your
          {'\n'}
          house design
        </Text>
        {/* ====================================
            DOTS
        ==================================== */}

        <View style={styles.dots}>
          <View style={styles.dot} />
          <View style={styles.dot} />
          <View style={styles.dot} />
        </View>
      </View>
    </View>
  );};
export default ProcessingScreen;

/* =================================================
   STYLES
================================================= */

const styles = StyleSheet.create({

  /* ================================================
     MAIN SCREEN
  ================================================ */

  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
  },
  /* ================================================
     TOP AREA
  ================================================ */

  topArea: {
    width: '100%',
    paddingTop: 45,
    paddingHorizontal: 15,
    marginTop: 44,
  },

  /* ================================================
     BACK BUTTON
  ================================================ */

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },

  /* ================================================
     CARD
  ================================================ */

  card: {
    width: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 38,
    paddingHorizontal: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.20,
    shadowRadius: 10,},


  /* ================================================
     TITLE
  ================================================ */

  title: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#6D4D35',
    textAlign: 'center',
  },

  /* ================================================
     LINE
  ================================================ */

  line: {
    width: 50,
    height: 4,
    borderRadius: 5,
    backgroundColor: '#6D4D35',
    marginTop: 9,
    marginBottom: 30,
  },


  /* ================================================
     PROCESSING CIRCLE
  ================================================ */

  processingCircle: {
    width: 85,
    height: 85,
    borderRadius: 48,
    backgroundColor: '#F1EBE7',
    borderWidth: 2,
    borderColor: '#E2D5CC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  /* ================================================
     HOUSE ICON
  ================================================ */

  houseIcon: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
},

  /* ================================================
     PROCESSING TEXT
  ================================================ */
  processingText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 8,
  },


  /* ================================================
     DESCRIPTION
  ================================================ */

  description: {
    fontSize: 14,
    color: '#777',
    textAlign: 'center',
    lineHeight: 21,},
  /* ================================================
     DOTS
  ================================================ */

  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    gap: 7,},
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#6D4D35',},

});