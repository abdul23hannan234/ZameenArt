import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Modal } from 'react-native';
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import Text from './ThemedText';

import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Circle, Path } from 'react-native-svg';
import { supabase } from '@/Supabase';
import { useTheme } from "../Theme/ThemeProvider";
import { generateDesignImage, saveGeneratedDesign } from '../utils/generateDesignImage';

const WHEEL_HUES = ['Red', 'Vermilion', 'Orange', 'Amber', 'Yellow', 'Chartreuse', 'Yellow-green', 'Lime', 'Green', 'Emerald', 'Spring green', 'Mint', 'Cyan', 'Turquoise', 'Azure', 'Sky blue', 'Blue', 'Indigo', 'Violet', 'Purple', 'Magenta', 'Fuchsia', 'Rose', 'Crimson'];
const WHEEL_SHADES = [
  { label: 'Very light', lightness: 94 },
  { label: 'Light', lightness: 82 },
  { label: 'Soft', lightness: 69 },
  { label: 'Bright', lightness: 55 },
  { label: 'Deep', lightness: 40 },
];
const WHEEL_CENTER = 160;
const WHEEL_INNER_RADIUS = 30;
const WHEEL_OUTER_RADIUS = 151;

const hslToHex = (hue, saturation, lightness) => {
  const sat = saturation / 100;
  const light = lightness / 100;
  const chroma = (1 - Math.abs(2 * light - 1)) * sat;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - chroma / 2;
  const [red, green, blue] = hue < 60 ? [chroma, x, 0]
    : hue < 120 ? [x, chroma, 0]
      : hue < 180 ? [0, chroma, x]
        : hue < 240 ? [0, x, chroma]
          : hue < 300 ? [x, 0, chroma] : [chroma, 0, x];
  return `#${[red, green, blue].map((value) => Math.round((value + m) * 255).toString(16).padStart(2, '0')).join('')}`;
};

const wheelPoint = (radius, degrees) => {
  const radians = (degrees * Math.PI) / 180;
  return { x: WHEEL_CENTER + radius * Math.cos(radians), y: WHEEL_CENTER + radius * Math.sin(radians) };
};

const wheelSectorPath = (startDegrees, endDegrees, innerRadius, outerRadius) => {
  const outerStart = wheelPoint(outerRadius, startDegrees);
  const outerEnd = wheelPoint(outerRadius, endDegrees);
  const innerEnd = wheelPoint(innerRadius, endDegrees);
  const innerStart = wheelPoint(innerRadius, startDegrees);
  const largeArc = endDegrees - startDegrees > 180 ? 1 : 0;
  return `M ${outerStart.x} ${outerStart.y} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y} L ${innerEnd.x} ${innerEnd.y} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y} Z`;
};

const AISearch = ({ navigation }) => {
  const { theme, darkMode } = useTheme();

  // Counters
  const [bedroom, setBedroom] = useState(0);
  const [washroom, setWashroom] = useState(0);
  const [kitchen, setKitchen] = useState(0);
  const [lounge, setLounge] = useState(0);
  const [drawingRoom, setDrawingRoom] = useState(0);
  const [floors, setFloors] = useState(1);
  const [designStyle, setDesignStyle] = useState('Modern');
  const [selectedColor, setSelectedColor] = useState({ name: 'Very light orange', hex: '#fff6ed', hue: 30, shade: 0 });
  const [colorPickerVisible, setColorPickerVisible] = useState(false);

  // Area Size (pehle ye inputs uncontrolled the, ab state hai)
  const [areaLength, setAreaLength] = useState('');
  const [areaWidth, setAreaWidth] = useState('');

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
  // Save the form details, request an image from OpenAI, then show the result.
  // =========================================================

  const handleGenerate = async () => {
    if (!areaLength.trim() || !areaWidth.trim()) {
      Alert.alert('Area Size Required', 'Please enter both length and width in feet.');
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

      const areaSize = Number(areaLength) * Number(areaWidth);
      const plotDescription = `${description.trim()}\nPlot dimensions: ${areaLength} ft length × ${areaWidth} ft width.`;
      const fullDescription = [plotDescription, `Required floors: ${floors}.`, `Architectural design style: ${designStyle}.`, `Preferred color palette: ${selectedColor.name} (${selectedColor.hex}). Apply this palette consistently to the exterior and interior where appropriate.`].join('\n');
      const images = await generateDesignImage({
        description: fullDescription,
        areaSize,
        areaLength,
        areaWidth,
        bedroom,
        washroom,
        kitchen,
        lounge,
        drawingRoom,
        floors,
        designStyle,
        selectedColor: selectedColor.name,
        selectedColorHex: selectedColor.hex,
        estimatedBudget,
      });

      const { data, error } = await supabase
        .from('ai_generated_designs')
        .insert({
          user_id: user.id,
          area_size: areaSize,
          bedroom,
          washroom,
          kitchen,
          lounge,
          drawing_room: drawingRoom,
          estimated_budget: estimatedBudget ? Number(estimatedBudget) : null,
          description: fullDescription,
          status: 'pending',
        })
        .select()
        .single();

      if (error) {
        console.log('AI Design save error:', error);
        Alert.alert('Unable to save details', error.message);
        return;
      }

      await saveGeneratedDesign({ userId: user.id, designId: data.id, images });

      navigation.navigate('GeneratedDesign', {
        designId: data.id,
        designChatContext: {
          description: fullDescription,
          areaSize,
          areaLength: Number(areaLength),
          areaWidth: Number(areaWidth),
          bedroom,
          washroom,
          kitchen,
          lounge,
          drawingRoom,
          floors,
          designStyle,
          selectedColor: selectedColor.name,
          estimatedBudget: estimatedBudget ? Number(estimatedBudget) : null,
        },
        budgetContext: {
          areaSize,
          areaLength: Number(areaLength),
          areaWidth: Number(areaWidth),
          estimatedBudget: estimatedBudget ? Number(estimatedBudget) : null,
          floors,
          designStyle,
        },
      });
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
              <Text style={styles.labelBox}>Area size</Text>
              <LocalizedTextInput
                style={styles.areaDimensionInput}
                placeholder="Length (ft)"
                placeholderTextColor="#777"
                keyboardType="decimal-pad"
                value={areaLength}
                onChangeText={setAreaLength}
                autoFocus={false}
                editable={!generating}
                accessibilityLabel="Length in feet"
              />
              <LocalizedTextInput
                style={styles.areaDimensionInput}
                placeholder="Width (ft)"
                placeholderTextColor="#777"
                keyboardType="decimal-pad"
                value={areaWidth}
                onChangeText={setAreaWidth}
                autoFocus={false}
                editable={!generating}
                accessibilityLabel="Width in feet"
              />
            </View>


            {/* ================= FLOORS ================= */}
            <View style={styles.row}>
              <Text style={styles.labelBox}>Floors</Text>
              <View style={styles.counterBox}>
                <Text style={styles.counterNumber}>{floors}</Text>
                <View style={styles.counterButtons}>
                  <TouchableOpacity style={styles.plusButton} onPress={() => setFloors((value) => Math.min(4, value + 1))} accessibilityLabel="Add floor">
                    <Ionicons name="add" size={17} color="#555" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.minusButton} onPress={() => setFloors((value) => Math.max(1, value - 1))} accessibilityLabel="Remove floor">
                    <Ionicons name="remove" size={17} color="#555" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.preferenceSection}>
              <Text style={styles.preferenceLabel}>Color design / style</Text>
              <View style={styles.styleOptions}>
                {['Simple', 'Modern', 'Luxury'].map((style) => {
                  const active = designStyle === style;
                  return <TouchableOpacity key={style} onPress={() => setDesignStyle(style)} style={[styles.styleOption, active && styles.styleOptionActive]} accessibilityRole="button" accessibilityState={{ selected: active }}>
                    <Text style={[styles.styleOptionText, active && styles.styleOptionTextActive]}>{style}</Text>
                  </TouchableOpacity>;
                })}
              </View>
            </View>

            <View style={styles.preferenceSection}>
              <Text style={styles.preferenceLabel}>Choose color</Text>
              <TouchableOpacity style={styles.colorPickerButton} onPress={() => setColorPickerVisible(true)} accessibilityRole="button" accessibilityLabel={`Selected color ${selectedColor.name}. Open color palette`}>
                <View style={[styles.selectedColorSwatch, { backgroundColor: selectedColor.hex }]} />
                <Text style={styles.selectedColorText}>{selectedColor.name}</Text>
                <Text style={styles.colorHex}>{selectedColor.hex}</Text>
                <Ionicons name="chevron-down" size={18} color="#6D4D35" />
              </TouchableOpacity>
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
                style={[styles.labelBox, styles.budgetLabel]}
                numberOfLines={1}
                adjustsFontSizeToFit={true}
              >
                Estimated Budget
              </Text>

              <LocalizedTextInput
                placeholder="Enter"
                placeholderTextColor="#555"
                style={[styles.budgetInput, styles.budgetInputLarge]}
                keyboardType="decimal-pad"
                value={estimatedBudget}
                onChangeText={setEstimatedBudget}
              />

            </View>


            {/* ================= DESCRIPTION ================= */}

            <LocalizedTextInput
              placeholder="Write about your preferred theme, interior, exterior, or number of floors..."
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

      <Modal visible={colorPickerVisible} transparent animationType="slide" onRequestClose={() => setColorPickerVisible(false)}>
        <View style={styles.paletteBackdrop}>
          <View style={[styles.paletteSheet, darkMode && { backgroundColor: theme.card }]}>
            <View style={styles.paletteHeader}>
              <Text style={[styles.paletteTitle, darkMode && { color: theme.text }]}>Choose a color</Text>
              <TouchableOpacity onPress={() => setColorPickerVisible(false)} accessibilityLabel="Close color palette"><Ionicons name="close" size={24} color={darkMode ? theme.text : '#351805'} /></TouchableOpacity>
            </View>
            <View style={styles.wheelWrap}>
              <Svg width="100%" height={300} viewBox="0 0 320 320" accessibilityLabel="Color wheel with hue and shade rings">
                {WHEEL_HUES.map((hueName, hueIndex) => WHEEL_SHADES.map((shade, shadeIndex) => {
                  const startAngle = -97.5 + hueIndex * 15;
                  const endAngle = startAngle + 15;
                  const ringWidth = (WHEEL_OUTER_RADIUS - WHEEL_INNER_RADIUS) / WHEEL_SHADES.length;
                  const innerRadius = WHEEL_INNER_RADIUS + shadeIndex * ringWidth;
                  const outerRadius = innerRadius + ringWidth + 0.35;
                  const hex = hslToHex(hueIndex * 15, 90, shade.lightness);
                  return <Path
                    key={`${hueIndex}-${shadeIndex}`}
                    d={wheelSectorPath(startAngle, endAngle, innerRadius, outerRadius)}
                    fill={hex}
                    stroke="#FFFFFF"
                    strokeWidth={0.7}
                    onPress={() => setSelectedColor({ name: `${shade.label} ${hueName}`, hex, hue: hueIndex * 15, shade: shadeIndex })}
                    accessibilityLabel={`${shade.label} ${hueName}`}
                  />;
                }))}
                <Circle cx={WHEEL_CENTER} cy={WHEEL_CENTER} r={WHEEL_INNER_RADIUS - 1} fill="#FFFFFF" stroke="#E6E0DC" strokeWidth={1} />
                {(() => {
                  const selectedHueIndex = Math.round((selectedColor.hue || 0) / 15) % WHEEL_HUES.length;
                  const selectedShadeIndex = Math.max(0, Math.min(WHEEL_SHADES.length - 1, selectedColor.shade || 0));
                  const ringWidth = (WHEEL_OUTER_RADIUS - WHEEL_INNER_RADIUS) / WHEEL_SHADES.length;
                  const marker = wheelPoint(WHEEL_INNER_RADIUS + (selectedShadeIndex + 0.5) * ringWidth, selectedHueIndex * 15 - 90);
                  return <Circle cx={marker.x} cy={marker.y} r={11} fill="none" stroke="#FFFFFF" strokeWidth={5} pointerEvents="none" />;
                })()}
                {(() => {
                  const selectedHueIndex = Math.round((selectedColor.hue || 0) / 15) % WHEEL_HUES.length;
                  const selectedShadeIndex = Math.max(0, Math.min(WHEEL_SHADES.length - 1, selectedColor.shade || 0));
                  const ringWidth = (WHEEL_OUTER_RADIUS - WHEEL_INNER_RADIUS) / WHEEL_SHADES.length;
                  const marker = wheelPoint(WHEEL_INNER_RADIUS + (selectedShadeIndex + 0.5) * ringWidth, selectedHueIndex * 15 - 90);
                  return <Circle cx={marker.x} cy={marker.y} r={11} fill="none" stroke="#201A18" strokeWidth={2.5} pointerEvents="none" />;
                })()}
              </Svg>
            </View>
            <View style={styles.wheelSelection}>
              <View style={[styles.wheelSelectedSwatch, { backgroundColor: selectedColor.hex }]} />
              <View style={styles.wheelSelectionText}>
                <Text style={[styles.selectedColorText, darkMode && { color: theme.text }]}>{selectedColor.name}</Text>
                <Text style={styles.colorHex}>{selectedColor.hex.toUpperCase()}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.useColorButton} onPress={() => setColorPickerVisible(false)}>
              <Text style={styles.useColorButtonText}>Use this color</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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


  areaDimensionInput: {
    backgroundColor: '#F4F4F4',
    width: '23%',
    height: 40,
    borderRadius: 8,
    paddingHorizontal: 6,
    borderWidth: 1.5,
    borderColor: '#6D4D35',
    color: '#351805',
    fontSize: 11,
    fontWeight: '500',
  },

  preferenceSection: { marginBottom: 13 },
  preferenceLabel: { color: '#351805', fontSize: 13, fontWeight: '700', marginBottom: 7 },
  styleOptions: { flexDirection: 'row', gap: 8 },
  styleOption: { flex: 1, minHeight: 40, borderRadius: 8, borderWidth: 1.5, borderColor: '#6D4D35', backgroundColor: '#F4F4F4', alignItems: 'center', justifyContent: 'center' },
  styleOptionActive: { backgroundColor: '#6D4D35' },
  styleOptionText: { color: '#6D4D35', fontSize: 13, fontWeight: '600' },
  styleOptionTextActive: { color: '#FFFFFF' },
  colorPickerButton: { minHeight: 46, borderRadius: 9, borderWidth: 1.5, borderColor: '#6D4D35', backgroundColor: '#F4F4F4', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, gap: 9 },
  selectedColorSwatch: { width: 25, height: 25, borderRadius: 13, borderWidth: 1, borderColor: '#B7ACA3' },
  selectedColorText: { flex: 1, color: '#351805', fontSize: 13, fontWeight: '600' },
  colorHex: { color: '#777', fontSize: 11 },
  paletteBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.42)', justifyContent: 'flex-end' },
  paletteSheet: { height: '78%', backgroundColor: '#FFFFFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18 },
  paletteHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  paletteTitle: { color: '#351805', fontSize: 18, fontWeight: '700' },
  wheelWrap: { width: '100%', height: 300, alignItems: 'center', justifyContent: 'center' },
  wheelSelection: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 5, marginBottom: 12 },
  wheelSelectedSwatch: { width: 38, height: 38, borderRadius: 20, borderWidth: 1, borderColor: '#B7ACA3' },
  wheelSelectionText: { flex: 1, gap: 3 },
  useColorButton: { minHeight: 44, borderRadius: 10, backgroundColor: '#6D4D35', alignItems: 'center', justifyContent: 'center' },
  useColorButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },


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

  budgetLabel: {
    height: 48,
    fontSize: 17,
    paddingHorizontal: 10,
    lineHeight: 48,
  },

  budgetInputLarge: {
    height: 52,
    fontSize: 18,
    paddingHorizontal: 12,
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

