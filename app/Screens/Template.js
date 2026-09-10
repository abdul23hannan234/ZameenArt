import React, { useEffect, useRef, useState } from 'react';
import {View,Text,Image,StyleSheet,Dimensions,FlatList,
  ScrollView,} from 'react-native';

const { width } = Dimensions.get('window');

const sliderImages = [
  {
    img: require('../../assets/images/ex 1.jpg'),
    title: '2D Architecture Design',
    tag: 'For Modern House',
    text: 'Required Area: 10 Marla',
  },
  {
    img: require('../../assets/images/int 1.jpg'),
    title: 'Modern Building Design',
    tag: 'Luxury View',
    text: 'Required Area: 8 Marla',
  },
  {
    img: require('../../assets/images/2D 3.jpg'),
    title: 'Beautiful Structure',
    tag: 'Premium Style',
    text: 'Required Area: 5 Marla',
  },
  {
    img: require('../../assets/images/int 3.jpg'),
    title: 'Beautiful Structure',
    tag: 'Premium Style',
    text: 'Required Area: 5 Marla',
  },
  {
    img: require('../../assets/images/ex 3.jpg'),
    title: 'Beautiful Structure',
    tag: 'Premium Style',
    text: 'Required Area: 5 Marla',
  },
];

const cardData = [
  {
    img: require('../../assets/images/int 6.jpg'),
    title: 'Modern Home Design',
    text: 'Required Area: 10 Marla',
  },
  {
    img: require('../../assets/images/int 5.jpg'),
    title: 'Luxury House',
    text: 'Required Area: 8 Marla',
  },
  {
    img: require('../../assets/images/2D 1.jpg'),
    title: 'Classic Design',
    text: 'Required Area: 2 Marla',
  },
  {
    img: require('../../assets/images/int 1.jpg'),
    title: 'Beautiful House',
    text: 'Required Area: 2 Marla',
  },
  {
    img: require('../../assets/images/2D 2.jpg'),
    title: 'Simple House',
    text: 'Required Area: 2 Marla',
  },
];

const Template = () => {
  const flatListRef = useRef();
  const [activeIndex, setActiveIndex] = useState(0);

  // ONLY TOP SLIDER AUTO MOVE
  useEffect(() => {
    const interval = setInterval(() => {
      const nextIndex =
        activeIndex === sliderImages.length - 1
          ? 0
          : activeIndex + 1;

      flatListRef.current?.scrollToIndex({
        index: nextIndex,
        animated: true,
      });

      setActiveIndex(nextIndex);
    }, 3000);

    return () => clearInterval(interval);
  }, [activeIndex]);

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      
      {/* TOP SLIDER ONLY */}
      <FlatList
        ref={flatListRef}
        data={sliderImages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item, index) => index.toString()}
        renderItem={({ item }) => (
          <View style={styles.sliderCard}>
            <Image source={item.img} style={styles.image} />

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
        )}
      />

      {/* MULTIPLE CARDS BELOW */}
      <View style={styles.cardContainer}>
        {cardData.map((item, index) => (
          <View key={index} style={styles.card}>
            <Image source={item.img} style={styles.cardImage} />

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
  );
};

export default Template;

const styles = StyleSheet.create({
  sliderCard: {
    width: width,
    alignItems: 'center',
    padding: 15,
  },

  image: {
    width: width * 0.9,
    height: 250,
    borderRadius: 20,
  },

  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 10,
    color: '#333',
  },

  tag: {
    fontSize: 15,
    color: '#6D4D35',
    marginTop: 5,
  },

  text: {
    fontSize: 14,
    color: '#555',
    marginTop: 5,
  },

  cardContainer: {
    paddingHorizontal: 10,
    marginTop: 10,
  },

  card: {
    backgroundColor: '#f8e9cd',
    borderRadius: 20,
    marginBottom: 15,
    padding: 10,
    elevation: 5,
  },

  cardImage: {
    width: '100%',
    height: 220,
    borderRadius: 15,
  },

  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 8,
    color: '#333',
  },

  cardText: {
    fontSize: 14,
    color: '#555',
    marginTop: 5,
  },
});