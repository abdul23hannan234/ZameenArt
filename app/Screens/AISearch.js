import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from 'react-native';
import Text from './ThemedText';

import Ionicons from '@expo/vector-icons/Ionicons';
import { supabase } from '@/Supabase';
import { useTheme } from "../Theme/ThemeProvider";
import { generateDesignImage } from '../utils/generateDesignImage';

const AISearch = ({ navigation }) => {
  const { theme, darkMode } = useTheme();

  // Counters
  const [bedroom, setBedroom] = useState(0);
  const [washroom, setWashroom] = useState(0);
  const [kitchen, setKitchen] = useState(0);
  const [lounge, setLounge] = useState(0);
  const [drawingRoom, setDrawingRoom] = useState(0);

  // Area Size (pehle ye inputs uncontrolled the, ab state hai)
  const [areaSize, setAreaSize] = useState('');
  const [areaSq, setAreaSq] = useState('');
  const [areaFt, setAreaFt] = useState('');

  // Estimated Budget (pehle ye bhi uncontrolled tha)
  const [estimatedBudget, setEstimatedBudget] = useState('');

  // Description
  const [description, setDescription] = useState('');

  // Saving / Generating state
  const [generating, setGenerating] = useState(false);

  // Increase Counter
  const increase = (setter, value) => {
    setter(value + 1);
  };

  // Decrease Counter
  const decrease = (setter, value) => {
    if (value > 0) {
      setter(value - 1);
    }
  };

  // Description - Maximum 500 Words
  const handleDescription = (text) => {
    const words = text.trim().split(/\s+/);

    if (text.trim() === '') {
      setDescription('');
      return;
    }

    if (words.length <= 500) {
      setDescription(text);
    }
  };

  // Word Counter
  const wordCount =
    description.trim() === ''
      ? 0
      : description.trim().split(/\s+/).length;

  // =========================================================
  // Save the form details, request an image from Gemini, then show the result.
  // =========================================================

  const handleGenerate = async () => {
    if (!areaSize.trim()) {
      Alert.alert('Area Size Required', 'Please enter the area size.');
      return;
    }

    if (!description.trim()) {
      Alert.alert('Description Required', 'Please describe your requirements.');
      return;
    }

    try {
      setGenerating(true);

      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert('Error', 'Unable to find logged in user.');
        return;
      }

      const { data, error } = await supabase
        .from('ai_generated_designs')
        .insert({
          user_id: user.id,
          area_size: areaSize ? Number(areaSize) : null,
          area_sq: areaSq ? Number(areaSq) : null,
          area_ft: areaFt ? Number(areaFt) : null,
          bedroom,
          washroom,
          kitchen,
          lounge,
          drawing_room: drawingRoom,
          estimated_budget: estimatedBudget ? Number(estimatedBudget) : null,
          description: description.trim(),
          status: 'pending',
        })
        .select()
        .single();

      if (error) {
        console.log('AI Design save error:', error);
        Alert.alert('Unable to save details', error.message);
        return;
      }

      const imageUri = await generateDesignImage({
        description: description.trim(),
        areaSize,
        areaSq,
        areaFt,
        bedroom,
        washroom,
        kitchen,
        lounge,
        drawingRoom,
        estimatedBudget,
      });

      navigation.navigate('GeneratedDesign', { designId: data.id, imageUri });
    } catch (error) {
      console.log('Generate Error:', error);
      Alert.alert('Error', error?.message || 'Unable to generate design. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <View style={[styles.bg, darkMode && { backgroundColor: theme.background }]}>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >

          {/* ================= HEADER ================= */}

          <View style={styles.header}>

            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <Ionicons
                name="arrow-back"
                size={27}
                color="#222"
              />
            </TouchableOpacity>

          </View>


          {/* ================= INTRO SECTION ================= */}

          <View style={styles.introSection}>

            {/* House Icon */}
            <View style={styles.iconCircle}>

              <Ionicons
                name="home-outline"
                size={30}
                color="#6D4D35"
              />

            </View>

            <View style={styles.introText}>

              <Text style={styles.welcomeText}>
                Let&apos;s Design Your Home
              </Text>

              <Text style={styles.subtitle}>
                Enter your house details and let AI create
                the perfect design for your space.
              </Text>

            </View>

          </View>


          {/* ================= PROGRESS / INFO ================= */}

          <View style={styles.infoBar}>

            <View style={styles.infoItem}>

              <Ionicons
                name="create-outline"
                size={18}
                color="#6D4D35"
              />

              <Text style={styles.infoText}>
                Add Details
              </Text>

            </View>


            <View style={styles.divider} />


            <View style={styles.infoItem}>

              <Ionicons
                name="sparkles-outline"
                size={18}
                color="#6D4D35"
              />

              <Text style={styles.infoText}>
                AI Design
              </Text>

            </View>


            <View style={styles.divider} />


            <View style={styles.infoItem}>

              <Ionicons
                name="home-outline"
                size={18}
                color="#6D4D35"
              />

              <Text style={styles.infoText}>
                Your Home
              </Text>

            </View>

          </View>


          {/* ================= MAIN CARD ================= */}

          <View style={[styles.card, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>

            {/* Heading */}
            <Text style={styles.heading}>
              House Details
            </Text>

            <Text style={styles.cardSubtitle}>
              Tell us about your space
            </Text>


            {/* ================= AREA SIZE ================= */}

            <View style={styles.row}>

              <TextInput
                placeholder="Area size"
                placeholderTextColor="#555"
                style={styles.input}
                keyboardType="numeric"
                value={areaSize}
                onChangeText={setAreaSize}
              />

              <TextInput
                placeholder="sq"
                placeholderTextColor="#555"
                style={styles.smallInput}
                keyboardType="numeric"
                value={areaSq}
                onChangeText={setAreaSq}
              />

              <TextInput
                placeholder="ft"
                placeholderTextColor="#555"
                style={styles.smallInput}
                keyboardType="numeric"
                value={areaFt}
                onChangeText={setAreaFt}
              />

            </View>


            {/* ================= BEDROOM ================= */}

            <View style={styles.row}>

              <Text style={styles.labelBox}>
                Bedroom
              </Text>

              <View style={styles.counterBox}>

                <Text style={styles.counterNumber}>
                  {bedroom}
                </Text>

                <View style={styles.counterButtons}>

                  <TouchableOpacity
                    style={styles.plusButton}
                    onPress={() =>
                      increase(setBedroom, bedroom)
                    }
                  >
                    <Ionicons
                      name="add"
                      size={17}
                      color="#555"
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.minusButton}
                    onPress={() =>
                      decrease(setBedroom, bedroom)
                    }
                  >
                    <Ionicons
                      name="remove"
                      size={17}
                      color="#555"
                    />
                  </TouchableOpacity>

                </View>

              </View>

            </View>


            {/* ================= WASHROOM ================= */}

            <View style={styles.row}>

              <Text style={styles.labelBox}>
                Washroom
              </Text>

              <View style={styles.counterBox}>

                <Text style={styles.counterNumber}>
                  {washroom}
                </Text>

                <View style={styles.counterButtons}>

                  <TouchableOpacity
                    style={styles.plusButton}
                    onPress={() =>
                      increase(setWashroom, washroom)
                    }
                  >
                    <Ionicons
                      name="add"
                      size={17}
                      color="#555"
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.minusButton}
                    onPress={() =>
                      decrease(setWashroom, washroom)
                    }
                  >
                    <Ionicons
                      name="remove"
                      size={17}
                      color="#555"
                    />
                  </TouchableOpacity>

                </View>

              </View>

            </View>


            {/* ================= KITCHEN ================= */}

            <View style={styles.row}>

              <Text style={styles.labelBox}>
                Kitchen
              </Text>

              <View style={styles.counterBox}>

                <Text style={styles.counterNumber}>
                  {kitchen}
                </Text>

                <View style={styles.counterButtons}>

                  <TouchableOpacity
                    style={styles.plusButton}
                    onPress={() =>
                      increase(setKitchen, kitchen)
                    }
                  >
                    <Ionicons
                      name="add"
                      size={17}
                      color="#555"
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.minusButton}
                    onPress={() =>
                      decrease(setKitchen, kitchen)
                    }
                  >
                    <Ionicons
                      name="remove"
                      size={17}
                      color="#555"
                    />
                  </TouchableOpacity>

                </View>

              </View>

            </View>


            {/* ================= LOUNGE ================= */}

            <View style={styles.row}>

              <Text style={styles.labelBox}>
                Lounge
              </Text>

              <View style={styles.counterBox}>

                <Text style={styles.counterNumber}>
                  {lounge}
                </Text>

                <View style={styles.counterButtons}>

                  <TouchableOpacity
                    style={styles.plusButton}
                    onPress={() =>
                      increase(setLounge, lounge)
                    }
                  >
                    <Ionicons
                      name="add"
                      size={17}
                      color="#555"
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.minusButton}
                    onPress={() =>
                      decrease(setLounge, lounge)
                    }
                  >
                    <Ionicons
                      name="remove"
                      size={17}
                      color="#555"
                    />
                  </TouchableOpacity>

                </View>

              </View>

            </View>


            {/* ================= DRAWING ROOM ================= */}

            <View style={styles.row}>

              <Text style={styles.labelBox}>
                Drawing Room
              </Text>

              <View style={styles.counterBox}>

                <Text style={styles.counterNumber}>
                  {drawingRoom}
                </Text>

                <View style={styles.counterButtons}>

                  <TouchableOpacity
                    style={styles.plusButton}
                    onPress={() =>
                      increase(
                        setDrawingRoom,
                        drawingRoom
                      )
                    }
                  >
                    <Ionicons
                      name="add"
                      size={17}
                      color="#555"
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.minusButton}
                    onPress={() =>
                      decrease(
                        setDrawingRoom,
                        drawingRoom
                      )
                    }
                  >
                    <Ionicons
                      name="remove"
                      size={17}
                      color="#555"
                    />
                  </TouchableOpacity>

                </View>

              </View>

            </View>


            {/* ================= ESTIMATED BUDGET ================= */}

            <View style={styles.row}>

              <Text
                style={styles.labelBox}
                numberOfLines={1}
                adjustsFontSizeToFit={true}
              >
                Estimated Budget
              </Text>

              <TextInput
                placeholder="Enter"
                placeholderTextColor="#555"
                style={styles.budgetInput}
                keyboardType="numeric"
                value={estimatedBudget}
                onChangeText={setEstimatedBudget}
              />

            </View>


            {/* ================= DESCRIPTION ================= */}

            <TextInput
              placeholder="Describe your requirements..."
              placeholderTextColor="#777"
              multiline
              value={description}
              onChangeText={handleDescription}
              style={styles.description}
              textAlignVertical="top"
            />


            {/* Word Counter */}
            <Text style={styles.wordCounter}>
              {wordCount}/500 words
            </Text>


            {/* ================= CONTINUE BUTTON ================= */}

            <TouchableOpacity
              style={styles.continueButton}
              onPress={handleGenerate}
              disabled={generating}
            >

              {generating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.buttonText}>
                    Genrate
                  </Text>

                  <Ionicons
                    name="arrow-forward"
                    size={21}
                    color="#FFFFFF"
                  />
                </>
              )}

            </TouchableOpacity>

          </View>

        </ScrollView>

      </KeyboardAvoidingView>

    </View>
  );
};

export default AISearch;


/* =========================================================
   STYLES
========================================================= */

const styles = StyleSheet.create({

  /* Main Background */
  bg: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },


  scrollContent: {
    paddingBottom: 40,
  },


  /* ================= HEADER ================= */

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingTop: 25,
    marginBottom: 5,
  },


  backButton: {
    width: 34,
    height: 34,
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


  /* ================= INTRO ================= */

  introSection: {
    marginHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },


  iconCircle: {
    width: 62,
    height: 62,

    borderRadius: 31,

    backgroundColor: '#EDE5DF',

    alignItems: 'center',

    justifyContent: 'center',

    marginRight: 5,
  },


  introText: {
    flex: 1,
  },


  welcomeText: {
    fontSize: 25,
    fontWeight: '1000',
    color: '#351805',
    marginBottom: 5,
  },


  subtitle: {
    fontSize: 12.5,

    lineHeight: 18,

    color: '#777',

    paddingRight: 5,
  },


  /* ================= INFO BAR ================= */

  infoBar: {
    marginHorizontal: 15,

    height: 52,

    backgroundColor: '#FFFFFF',

    borderRadius: 12,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'space-around',

    marginBottom: 18,

    elevation: 3,

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 2,
    },

    shadowOpacity: 0.10,

    shadowRadius: 4,
  },


  infoItem: {
    flexDirection: 'row',

    alignItems: 'center',

    gap: 5,
  },


  infoText: {
    fontSize: 11,

    color: '#555',

    fontWeight: '600',
  },


  divider: {
    width: 1,

    height: 24,

    backgroundColor: '#E5E5E5',
  },


  /* ================= CARD ================= */

  card: {
    backgroundColor: '#FFFFFF',

    marginHorizontal: 10,

    borderRadius: 16,

    padding: 15,

    elevation: 8,

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 5,
    },

    shadowOpacity: 0.20,

    shadowRadius: 7,
  },


  heading: {
    textAlign: 'center',

    fontSize: 22,

    fontWeight: 'bold',

    color: '#351805',

    marginBottom: 4,
  },


  cardSubtitle: {
    textAlign: 'center',

    fontSize: 12,

    color: '#888',

    marginBottom: 18,
  },


  /* ================= ROW ================= */

  row: {
    flexDirection: 'row',

    justifyContent: 'space-between',

    alignItems: 'center',

    marginBottom: 12,
  },


  /* ================= LABEL ================= */

  labelBox: {
    backgroundColor: '#F4F4F4',

    width: '48%',

    height: 40,

    borderRadius: 8,

    paddingHorizontal: 8,

    borderWidth: 1.5,

    borderColor: '#6D4D35',

    color: '#333',

    fontSize: 13,

    fontWeight: '600',

    textAlignVertical: 'center',

    includeFontPadding: false,

    lineHeight: 40,
  },


  /* ================= AREA ================= */

  input: {
    backgroundColor: '#F4F4F4',
    width: '48%',
    height: 40,
    borderRadius: 8,
    paddingHorizontal: 10,
    borderWidth: 1.5,
    borderColor: '#6D4D35',
    color: '#351805',
    fontSize: 14,
    fontWeight: '500',
  },


  smallInput: {
    backgroundColor: '#F4F4F4',

    width: '22%',

    height: 40,

    borderRadius: 8,

    textAlign: 'center',

    borderWidth: 1.5,

    borderColor: '#6D4D35',

    color: '#351805',

    fontSize: 13,
  },


  /* ================= COUNTER ================= */

  counterBox: {
    width: '48%',

    height: 40,

    backgroundColor: '#F4F4F4',

    borderRadius: 8,

    borderWidth: 1.5,

    borderColor: '#6D4D35',

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'space-between',

    overflow: 'hidden',
  },


  counterNumber: {
    flex: 1,

    textAlign: 'center',

    fontSize: 16,

    fontWeight: '600',

    color: '#351805',
  },


  counterButtons: {
    width: 28,

    height: '100%',

    justifyContent: 'center',

    alignItems: 'center',
  },


  plusButton: {
    height: '50%',

    width: 28,

    backgroundColor: 'transparent',

    alignItems: 'center',

    justifyContent: 'center',
  },


  minusButton: {
    height: '50%',

    width: 28,

    backgroundColor: 'transparent',

    alignItems: 'center',

    justifyContent: 'center',
  },


  /* ================= BUDGET ================= */

  budgetInput: {
    backgroundColor: '#F4F4F4',

    width: '48%',

    height: 40,

    borderRadius: 8,

    paddingHorizontal: 10,

    borderWidth: 1.5,

    borderColor: '#6D4D35',

    color: '#351805',

    fontSize: 14,

    fontWeight: '500',
  },


  /* ================= DESCRIPTION ================= */

  description: {
    backgroundColor: '#F4F4F4',
    borderRadius: 8,
    height: 120,
    textAlignVertical: 'top',
    padding: 10,
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: '#6D4D35',
    color: '#351805',
    fontSize: 14,
  },
  wordCounter: {
    textAlign: 'right',
    marginTop: 5,
    marginRight: 5,
    fontSize: 12,
    color: '#666',
  },


  /* ================= BUTTON ================= */

  continueButton: {
    backgroundColor: '#6D4D35',

    height: 50,
    borderRadius: 10,
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.18,
    shadowRadius: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },

});

