import React, { useEffect, useRef, useState } from 'react';

import {
  View,
  Text,
  Image,
  StyleSheet,
  Dimensions,
  FlatList,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');


// =====================================================
// COLORS
// =====================================================

const DARK_BROWN = '#4B2615';
const LIGHT_BROWN = '#F3EDE8';


// =====================================================
// SLIDER DATA
// INTERNET IMAGES
// =====================================================

const sliderImages = [

  // ===================================================
  // SIMPLE INTERIOR
  // ===================================================

  {
    category: 'simple',

    img: {
      uri: 'https://www.terrabkk.com/images/project/0000036727/The_Master_%E0%B8%A3%E0%B8%B2%E0%B8%8A%E0%B8%9E%E0%B8%A4%E0%B8%81%E0%B8%A9%E0%B9%8C-%E0%B8%9B%E0%B8%B4%E0%B9%88%E0%B8%99%E0%B9%80%E0%B8%81%E0%B8%A5%E0%B9%89%E0%B8%B2_%28108%29-project.jpg',
    },

    title: 'Simple Interior Design',

    tag: 'Clean & Comfortable',

    text: 'Required Area: 5 Marla',
  },


  {
    category: 'simple',

    img: {
      uri: 'https://hips.hearstapps.com/hmg-prod/images/casa-de-campo-moderna3-1639244955.jpg',
    },

    title: 'Minimal Interior',

    tag: 'Simple Style',

    text: 'Required Area: 7 Marla',
  },


  {
    category: 'simple',

    img: {
      uri: 'https://camerondesignhouse.com/cdn/shop/articles/02_Reception_02.jpg?v=1550510354',
    },

    title: 'Elegant Simple Interior',

    tag: 'Natural Look',

    text: 'Required Area: 8 Marla',
  },


  // ===================================================
  // MODERN INTERIOR
  // ===================================================

  {
    category: 'modern',

    img: {
      uri: 'https://jcation.com/fetch-image/expedia/lodging/73000000/72330000/72328900/72328844/57434a67_z.jpg',
    },

    title: 'Modern Interior Design',

    tag: 'Modern Wood Style',

    text: 'Required Area: 8 Marla',
  },


  {
    category: 'modern',

    img: {
      uri: 'https://www.gettyimages.com/',
    },

    title: 'Modern Living Space',

    tag: 'Premium Modern Style',

    text: 'Required Area: 10 Marla',
  },


  {
    category: 'modern',

    img: {
      uri: 'https://images.homify.com/v1439837892/p/photo/image/536199/CALA1.jpg',
    },

    title: 'Contemporary Interior',

    tag: 'Modern Look',

    text: 'Required Area: 12 Marla',
  },


  // ===================================================
  // LUXURY INTERIOR
  // ===================================================

  {
    category: 'luxury',

    img: {
      uri: 'https://www.prcdesignstudio.com/images/slides/Interior-Design-Service.jpg',
    },

    title: 'Luxury Interior Design',

    tag: 'Luxury View',

    text: 'Required Area: 10 Marla',
  },


  {
    category: 'luxury',

    img: {
      uri: 'https://modassic.com/uploads/services/65dc6e6c28cf9_service_1.webp',
    },

    title: 'Royal Luxury Interior',

    tag: 'Premium Design',

    text: 'Required Area: 15 Marla',
  },


  {
    category: 'luxury',

    img: {
      uri: 'https://www.terrabkk.com/images/project/0000036727/The_Master_%E0%B8%A3%E0%B8%B2%E0%B8%8A%E0%B8%9E%E0%B8%A4%E0%B8%81%E0%B8%A9%E0%B9%8C-%E0%B8%9B%E0%B8%B4%E0%B9%88%E0%B8%99%E0%B9%80%E0%B8%81%E0%B8%A5%E0%B9%89%E0%B8%B2_%28108%29-project.jpg',
    },

    title: 'Luxury Modern Lounge',

    tag: 'Elegant Style',

    text: 'Required Area: 12 Marla',
  },

];


// =====================================================
// CARD DATA
// =====================================================

const cardData = [

  {
    img: {
      uri: 'https://www.terrabkk.com/images/project/0000036727/The_Master_%E0%B8%A3%E0%B8%B2%E0%B8%8A%E0%B8%9E%E0%B8%A4%E0%B8%81%E0%B8%A9%E0%B9%8C-%E0%B8%9B%E0%B8%B4%E0%B9%88%E0%B8%99%E0%B9%80%E0%B8%81%E0%B8%A5%E0%B9%89%E0%B8%B2_%28108%29-project.jpg',
    },

    title: 'Modern Home Interior',

    text: 'Required Area: 10 Marla',
  },


  {
    img: {
      uri: 'https://www.prcdesignstudio.com/images/slides/Interior-Design-Service.jpg',
    },

    title: 'Luxury Living Room',

    text: 'Required Area: 12 Marla',
  },


  {
    img: {
      uri: 'https://jcation.com/fetch-image/expedia/lodging/73000000/72330000/72328900/72328844/57434a67_z.jpg',
    },

    title: 'Modern Wood Interior',

    text: 'Required Area: 8 Marla',
  },


  {
    img: {
      uri: 'https://hips.hearstapps.com/hmg-prod/images/casa-de-campo-moderna3-1639244955.jpg',
    },

    title: 'Minimal Home Design',

    text: 'Required Area: 5 Marla',
  },


  {
    img: {
      uri: 'https://modassic.com/uploads/services/65dc6e6c28cf9_service_1.webp',
    },

    title: 'Premium Luxury Interior',

    text: 'Required Area: 15 Marla',
  },


  {
    img: {
      uri: 'https://images.homify.com/v1439837892/p/photo/image/536199/CALA1.jpg',
    },

    title: 'Contemporary Home',

    text: 'Required Area: 10 Marla',
  },

];


// =====================================================
// INTERIOR SCREEN
// =====================================================

const Interior = () => {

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
  // RESET SLIDER
  // ===================================================

  useEffect(() => {

    setActiveIndex(0);

    flatListRef.current?.scrollToIndex({
      index: 0,
      animated: false,
    });

  }, [selectedCategory]);


  // ===================================================
  // AUTO SLIDER
  // ===================================================

  useEffect(() => {

    const interval = setInterval(() => {

      if (filteredSliderImages.length === 0) {
        return;
      }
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

      </TouchableOpacity> );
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


      {/* =================================================
          MAIN SCROLL
      ================================================= */}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.mainContainer}>


        {/* =================================================
            PAGE HEADER
        ================================================= */}

        <View style={styles.header}>

          <Text style={styles.heading}>
            Interior Designs
          </Text>

          <Text style={styles.subHeading}>
            Explore our latest interior designs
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
            value="luxury"/>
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
                resizeMode="cover"/>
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
            </View>)}/>
        {/* =================================================
            SLIDER DOTS
        ================================================= */}
        <View style={styles.dotsContainer}>

          {filteredSliderImages.map(
            (_, index) => (
              <View
                key={index}
                style={[styles.dot,
                  activeIndex === index &&
                    styles.activeDot,
                ]}/>))}

        </View>


        {/* =================================================
            MULTIPLE CARDS
        ================================================= */}
        <View style={styles.cardContainer}>
          {cardData.map((item, index) => (
            <View
              key={index}
              style={styles.card}>
              <Image
                source={item.img}
                style={styles.cardImage}
                resizeMode="cover"/>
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
);};
export default Interior;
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
    paddingTop: 90,
    marginBottom: 20,
  },
  heading: {
    fontSize: 30,
    fontWeight: '800',
    color: DARK_BROWN,
    paddingLeft:20,
  },
  subHeading: {
    fontSize: 14,
     paddingLeft:20,
    color: '#777777',
    marginTop: 5,
  },
  // ===================================================
  // BUTTONS
  // ===================================================
  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 18,
    gap: 10,
  },
  categoryButton: {
    flex: 1,
    height: 45,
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
  // SLIDER
  // ================================================
  sliderCard: {
    width: width,
    paddingHorizontal: 18,
    paddingBottom: 10,
    alignItems: 'center',
  },
  image: {
    width: width - 36,
    height: 235,
    borderRadius: 20,
  },
  // ===================================================
  // SLIDER INFO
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
    color: '#333333',},
  cardText: {
    fontSize: 14,
    color: '#555555',
    marginTop: 5,
  },
});