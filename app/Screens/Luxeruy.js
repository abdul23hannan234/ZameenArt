import React, { useEffect, useRef, useState } from 'react';

import { View, Image, StyleSheet, Dimensions, FlatList, ScrollView, TouchableOpacity } from 'react-native';
import Text from './ThemedText';

import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');


// =====================================================
// COLORS
// =====================================================

const DARK_BROWN = '#4B2615';
const LIGHT_BROWN = '#F3EDE8';


// =====================================================
// SLIDER DATA
// =====================================================

const sliderImages = [

  {
    category: 'simple',
    img: require('../../assets/images/2D 1.jpg'),
    title: '2D Architecture Design',
    tag: 'Simple Design',
    text: 'Required Area: 10 Marla',
  },
  {
    category: 'modern',
    img: require('../../assets/images/2D 2.jpg'),
    title: 'Modern Building Design',
    tag: 'Modern Style',
    text: 'Required Area: 8 Marla',
  },
  {
    category: 'luxury',
    img: require('../../assets/images/2D 3.jpg'),
    title: 'Luxury House Design',
    tag: 'Luxury View',
    text: 'Required Area: 5 Marla',
  },
];

// =====================================================
// CARD DATA
// =====================================================

const cardData = [
  {
    img: require('../../assets/images/2D 1.jpg'),
    title: 'Modern Home Design',
    text: 'Required Area: 10 Marla',
  },
  {
    img: require('../../assets/images/2D 2.jpg'),
    title: 'Luxury House',
    text: 'Required Area: 8 Marla',
  },
  {
    img: require('../../assets/images/2D 3.jpg'),
    title: 'Classic Design',
    text: 'Required Area: 5 Marla',
  },
  {
    img: require('../../assets/images/2D 1.jpg'),
    title: 'Beautiful House',
    text: 'Required Area: 7 Marla',
  },
];
// =====================================================
// ARCHITECTURE SCREEN
// =====================================================

const Architecture = () => {
  const navigation = useNavigation();
  const flatListRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] =
    useState('simple');

  // ===================================================
  // FILTER SLIDER DATA
  // ===================================================

  const filteredSliderImages =
    sliderImages.filter(
      item => item.category === selectedCategory
    );


  // ===================================================
  // AUTO SLIDER
  // ===================================================

  useEffect(() => {
    setActiveIndex(0);
    flatListRef.current?.scrollToIndex({
      index: 0,
      animated: false,
    });
  }, [selectedCategory]);
  useEffect(() => {

    const interval = setInterval(() => {
      if (filteredSliderImages.length === 0) {
        return;}
      const nextIndex =
        activeIndex === filteredSliderImages.length - 1
          ? 0
          : activeIndex + 1;
      flatListRef.current?.scrollToIndex({
        index: nextIndex,
        animated: true,
      });

      setActiveIndex(nextIndex);
    }, 3000);
    return () => clearInterval(interval);
  }, [activeIndex, selectedCategory]);


  // ===================================================
  // CATEGORY BUTTON
  // ===================================================

  const CategoryButton = ({
    title,
    value,
  }) => {
    const isActive =
      selectedCategory === value;
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setSelectedCategory(value)}
        style={[
          styles.categoryButton,
          isActive &&
            styles.categoryButtonActive,]}>
        <Text
          style={[
            styles.categoryText,
            isActive &&
              styles.categoryTextActive,]}>
          {title}
        </Text>
      </TouchableOpacity>
    );
  };
  return (

    <View style={styles.screenContainer}>

      {/* =================================================
          BACK BUTTON
      ================================================= */}

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
        activeOpacity={0.8}>
        <Text style={styles.backButtonText}>
          ‹
        </Text>
      </TouchableOpacity>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.mainContainer}>


        {/* =================================================
            PAGE TITLE
        ================================================= */}

        <View style={styles.header}>
          <Text style={styles.heading}>
            Architecture Designs
          </Text>

          <Text style={styles.subHeading}>
            Explore our latest house designs
          </Text>
        </View>
        {/* =================================================
            CATEGORY BUTTONS
        ================================================= */}

        <View style={styles.buttonContainer}>

          <CategoryButton
            title="Simple"
            value="simple"/>
          <CategoryButton
            title="Modern"
            value="modern"/>

          <CategoryButton
            title="Luxury"
            value="luxury"
          />

        </View>


        {/* =================================================
            TOP SLIDER
        ================================================= */}

        <FlatList
          ref={flatListRef}

          data={filteredSliderImages}

          horizontal

          pagingEnabled

          showsHorizontalScrollIndicator={false}

          keyExtractor={(item, index) =>
            `${item.category}-${index}`
          }

          renderItem={({ item }) => (

            <View style={styles.sliderCard}>

              <Image
                source={item.img}
                style={styles.image}
                resizeMode="cover"
              />


              <View style={styles.sliderInfo}>

                <Text style={styles.title}>
                  {item.title}
                </Text>


                <Text style={styles.tag}>
                  {item.tag}
                </Text>


                <Text style={styles.text}>
                  {item.text}
                </Text>

              </View>

            </View>

          )}

        />


        {/* =================================================
            SLIDER DOT
        ================================================= */}

        <View style={styles.dotsContainer}>

          {filteredSliderImages.map(
            (_, index) => (

              <View
                key={index}
                style={[
                  styles.dot,

                  activeIndex === index &&
                    styles.activeDot,
                ]}
              />

            )
          )}

        </View>


        {/* =================================================
            MULTIPLE CARDS BELOW
        ================================================= */}

        <View style={styles.cardContainer}>

          {cardData.map((item, index) => (

            <View
              key={index}
              style={styles.card}
            >

              <Image
                source={item.img}
                style={styles.cardImage}
                resizeMode="cover"
              />


              <Text style={styles.cardTitle}>
                {item.title}
              </Text>


              <Text style={styles.cardText}>
                {item.text}
              </Text>

            </View>

          ))}

        </View>


      </ScrollView>

    </View>

  );

};


export default Architecture;


// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({

  // ===================================================
  // SCREEN
  // ===================================================

  screenContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },


  // ===================================================
  // MAIN
  // ===================================================

  mainContainer: {

    paddingBottom: 30,

    backgroundColor: '#FFFFFF',

  },


  // ===================================================
  // BACK BUTTON
  // ===================================================

  backButton: {

    position: 'absolute',

    top: 15,

    left: 15,

    width: 42,

    height: 42,

    borderRadius: 21,

    backgroundColor: DARK_BROWN,

    justifyContent: 'center',

    alignItems: 'center',

    zIndex: 100,

    elevation: 6,

    shadowColor: '#000000',

    shadowOffset: {
      width: 0,
      height: 2,
    },

    shadowOpacity: 0.2,

    shadowRadius: 4,

  },


  backButtonText: {

    color: '#FFFFFF',

    fontSize: 32,

    fontWeight: '600',

    lineHeight: 35,

    marginTop: -2,

  },


  // ===================================================
  // HEADER
  // ===================================================

  header: {

    paddingHorizontal: 20,

    paddingTop: 20,

    marginBottom: 18,

  },


  heading: {
    marginTop:35,
    fontSize: 28,

    fontWeight: '800',

    color: DARK_BROWN,

  },


  subHeading: {

    fontSize: 14,

    color: '#777777',

    marginTop: 5,

  },


  // ===================================================
  // BUTTONS
  // ===================================================

  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 15,

    gap: 8,

  },


  categoryButton: {

    flex: 1,

    height: 40,

    borderRadius: 12,

    backgroundColor: LIGHT_BROWN,

    borderWidth: 1,

    borderColor: DARK_BROWN,

    justifyContent: 'center',

    alignItems: 'center',

  },


  categoryButtonActive: {

    backgroundColor: DARK_BROWN,

    borderColor: DARK_BROWN,

  },


  categoryText: {

    fontSize: 14,

    fontWeight: '700',

    color: DARK_BROWN,

  },


  categoryTextActive: {

    color: '#FFFFFF',

  },


  // ===================================================
  // SLIDER CARD
  // ===================================================

  sliderCard: {

    width: '85%',
    paddingHorizontal: 18,

    paddingBottom: 10,

    alignItems: 'center',

  },


  // ===================================================
  // SLIDER IMAGE
  // ===================================================

  image: {

    width: width - 36,

    height: 235,

    borderRadius: 20,

  },


  // ===================================================
  // SLIDER INFORMATION
  // ===================================================

  sliderInfo: {

    width: width - 36,

    paddingHorizontal: 5,

    marginTop: 10,

  },


  title: {

    fontSize: 21,

    fontWeight: '800',

    color: '#333333',

  },


  tag: {

    fontSize: 14,

    color: DARK_BROWN,

    fontWeight: '600',

    marginTop: 4,

  },


  text: {

    fontSize: 13,

    color: '#666666',

    marginTop: 4,

  },


  // ===================================================
  // DOTS
  // ===================================================

  dotsContainer: {

    flexDirection: 'row',

    justifyContent: 'center',

    alignItems: 'center',

    marginTop: 4,

    marginBottom: 15,

  },


  dot: {

    width: 7,

    height: 7,

    borderRadius: 4,

    backgroundColor: '#D6C8BE',

    marginHorizontal: 4,

  },


  activeDot: {

    width: 20,

    backgroundColor: DARK_BROWN,

  },


  // ===================================================
  // CARDS
  // ===================================================

  cardContainer: {

    paddingHorizontal: 15,

    marginTop: 5,

  },


  card: {
    margin:7,
    backgroundColor: '#F8F7F6',

    borderRadius: 20,

    marginBottom: 18,
    padding: 15,

    elevation: 5,

    width: '100%',

    shadowColor: '#000000',

    shadowOffset: {

      width: 0,

      height: 3,

    },

    shadowOpacity: 0.12,

    shadowRadius: 6,

  },


  cardImage: {

    width: '100%',

    height: 200,

    borderRadius: 15,

  },


  cardTitle: {

    fontSize: 18,

    fontWeight: '800',

    marginTop: 10,

    color: '#333333',

  },


  cardText: {

    fontSize: 14,

    color: '#555555',

    marginTop: 5,

  },

});