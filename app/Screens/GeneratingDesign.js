import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import Text from './ThemedText';

const GeneratingDesign = () => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>

        {/* ================= TITLE ================= */}

        <Text style={styles.title}>
          Generating Your
        </Text>

        <Text style={styles.title}>
          Dream Design
        </Text>


        {/* ================= DESCRIPTION ================= */}

        <Text style={styles.description}>
          Our AI is working on
        </Text>

        <Text style={styles.description}>
          creating the best design
        </Text>

        <Text style={styles.description}>
          for you...
        </Text>


        {/* ================= BUILDING ILLUSTRATION ================= */}

        <View style={styles.illustrationArea}>

          {/* BACKGROUND CIRCLE */}
          <View style={styles.backgroundCircle} />

          {/* LEFT BUILDING */}
          <View style={styles.leftBuilding}>

            <View style={styles.leftRoof} />

            <View style={styles.leftWindowsRow}>
              <View style={styles.smallWindow} />
              <View style={styles.smallWindow} />
            </View>

            <View style={styles.leftWindowsRow}>
              <View style={styles.smallWindow} />
              <View style={styles.smallWindow} />
            </View>

            <View style={styles.leftDoor} />

          </View>


          {/* CENTER BUILDING */}
          <View style={styles.centerBuilding}>

            <View style={styles.centerRoof} />

            <View style={styles.centerWindowRow}>
              <View style={styles.centerWindow} />
              <View style={styles.centerWindow} />
            </View>

            <View style={styles.centerWindowRow}>
              <View style={styles.centerWindow} />
              <View style={styles.centerWindow} />
            </View>

            <View style={styles.centerWindowRow}>
              <View style={styles.centerWindow} />
              <View style={styles.centerWindow} />
            </View>

            <View style={styles.centerDoor} />

          </View>


          {/* RIGHT BUILDING */}
          <View style={styles.rightBuilding}>

            <View style={styles.rightRoof} />

            <View style={styles.rightWindowRow}>
              <View style={styles.smallWindow} />
              <View style={styles.smallWindow} />
            </View>

            <View style={styles.rightWindowRow}>
              <View style={styles.smallWindow} />
              <View style={styles.smallWindow} />
            </View>

            <View style={styles.rightDoor} />

          </View>


          {/* GROUND */}
          <View style={styles.ground} />

        </View>


        {/* ================= PROGRESS ================= */}

        <View style={styles.progressRow}>

          <View style={styles.progressBackground}>

            <View style={styles.progressFill} />

          </View>

          <Text style={styles.progressText}>
            30%
          </Text>

        </View>


        {/* ================= WAIT TEXT ================= */}

        <Text style={styles.waitText}>
          Please wait...
        </Text>


        {/* ================= BOTTOM DOTS ================= */}

        <View style={styles.loadingDots}>

          <View style={styles.dot} />
          <View style={[styles.dot, styles.activeDot]} />
          <View style={styles.dot} />

        </View>

      </View>
    </SafeAreaView>
  );
};


export default GeneratingDesign;


/* =====================================================
                      STYLES
===================================================== */

const styles = StyleSheet.create({

  /* ================= MAIN ================= */

  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',

    alignItems: 'center',

    paddingTop: 32,
    paddingHorizontal: 25,
  },


  /* ================= TITLE ================= */

  title: {
    color: '#3E2723',

    fontSize: 18,
    fontWeight: '800',

    textAlign: 'center',

    lineHeight: 22,
  },


  /* ================= DESCRIPTION ================= */

  description: {
    color: '#795548',

    fontSize: 11,

    textAlign: 'center',

    lineHeight: 16,
  },


  /* ================= ILLUSTRATION ================= */

  illustrationArea: {
    width: 250,
    height: 210,

    marginTop: 18,

    position: 'relative',

    justifyContent: 'flex-end',
    alignItems: 'center',
  },


  backgroundCircle: {
    position: 'absolute',

    width: 170,
    height: 170,

    borderRadius: 85,

    backgroundColor: '#F3ECE8',

    bottom: 20,
  },


  /* ================= LEFT BUILDING ================= */

  leftBuilding: {
    position: 'absolute',

    width: 58,
    height: 100,

    backgroundColor: '#BCAAA4',

    left: 35,
    bottom: 35,

    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },

  leftRoof: {
    position: 'absolute',

    width: 68,
    height: 12,

    backgroundColor: '#5D4037',

    left: -5,
    top: -8,

    transform: [
      {
        skewX: '-25deg',
      },
    ],
  },

  leftWindowsRow: {
    flexDirection: 'row',

    justifyContent: 'space-around',

    marginTop: 18,

    paddingHorizontal: 7,
  },

  smallWindow: {
    width: 12,
    height: 16,

    backgroundColor: '#D7CCC8',

    borderWidth: 2,
    borderColor: '#795548',
  },

  leftDoor: {
    position: 'absolute',

    width: 17,
    height: 30,

    backgroundColor: '#4E342E',

    bottom: 0,
    left: 20,
  },


  /* ================= CENTER BUILDING ================= */

  centerBuilding: {
    position: 'absolute',

    width: 75,
    height: 135,

    backgroundColor: '#795548',

    bottom: 35,

    zIndex: 3,

    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },

  centerRoof: {
    position: 'absolute',

    width: 84,
    height: 15,

    backgroundColor: '#3E2723',

    left: -4,
    top: -9,

    borderRadius: 2,
  },

  centerWindowRow: {
    flexDirection: 'row',

    justifyContent: 'space-around',

    paddingHorizontal: 8,

    marginTop: 15,
  },

  centerWindow: {
    width: 16,
    height: 18,

    backgroundColor: '#E8DCD6',

    borderWidth: 2,

    borderColor: '#4E342E',
  },

  centerDoor: {
    position: 'absolute',

    width: 23,
    height: 38,

    backgroundColor: '#3E2723',

    bottom: 0,
    left: 26,
  },


  /* ================= RIGHT BUILDING ================= */

  rightBuilding: {
    position: 'absolute',

    width: 62,
    height: 90,

    backgroundColor: '#A1887F',

    right: 35,
    bottom: 35,

    zIndex: 1,
  },

  rightRoof: {
    position: 'absolute',

    width: 70,
    height: 12,

    backgroundColor: '#4E342E',

    left: -4,
    top: -7,

    transform: [
      {
        skewX: '22deg',
      },
    ],
  },

  rightWindowRow: {
    flexDirection: 'row',

    justifyContent: 'space-around',

    marginTop: 17,

    paddingHorizontal: 7,
  },

  rightDoor: {
    position: 'absolute',

    width: 18,
    height: 28,

    backgroundColor: '#4E342E',

    bottom: 0,
    left: 22,
  },


  /* ================= GROUND ================= */

  ground: {
    position: 'absolute',

    width: 220,
    height: 5,

    borderRadius: 3,

    backgroundColor: '#5D4037',

    bottom: 30,
  },


  /* ================= PROGRESS ================= */

  progressRow: {
    width: '90%',

    flexDirection: 'row',

    alignItems: 'center',

    marginTop: 8,
  },

  progressBackground: {
    flex: 1,

    height: 5,

    borderRadius: 5,

    backgroundColor: '#D7CCC8',

    overflow: 'hidden',
  },

  progressFill: {
    width: '30%',

    height: '100%',

    borderRadius: 5,

    backgroundColor: '#5D4037',
  },

  progressText: {
    color: '#3E2723',

    fontSize: 10,

    fontWeight: '700',

    marginLeft: 8,
  },


  /* ================= WAIT ================= */

  waitText: {
    color: '#5D4037',

    fontSize: 10,

    fontWeight: '600',

    marginTop: 22,
  },


  /* ================= LOADING DOTS ================= */

  loadingDots: {
    flexDirection: 'row',

    alignItems: 'center',

    marginTop: 14,
  },

  dot: {
    width: 5,
    height: 5,

    borderRadius: 3,

    backgroundColor: '#D7CCC8',

    marginHorizontal: 3,
  },

  activeDot: {
    width: 7,
    height: 7,

    borderRadius: 4,

    backgroundColor: '#795548',
  },

});