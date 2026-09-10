import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  TextInput,
} from "react-native";

import { Feather } from "@expo/vector-icons";
import { Ionicons } from "@expo/vector-icons";

const SearchArchitect = ({ navigation }) => {
  const [architects, setArchitects] = useState([
    {
      id: "1",
      name: "Ar. Sarah Khan",
      rating: "4.8",
      reviews: "128",
      style: "Modern, Minimalist",
      city: "Lahore",
      image:
        "https://randomuser.me/api/portraits/women/44.jpg",
      liked: false,
    },
    {
      id: "2",
      name: "Ar. Hamza Ali",
      rating: "4.7",
      reviews: "96",
      style: "Contemporary",
      city: "Karachi",
      image:
        "https://randomuser.me/api/portraits/men/32.jpg",
      liked: false,
    },
    {
      id: "3",
      name: "Ar. Maria Ahmed",
      rating: "4.9",
      reviews: "156",
      style: "Luxury, Classic",
      city: "Islamabad",
      image:
        "https://randomuser.me/api/portraits/women/68.jpg",
      liked: false,
    },
    {
      id: "4",
      name: "Ar. Usman Tariq",
      rating: "4.6",
      reviews: "78",
      style: "Industrial, Modern",
      city: "Lahore",
      image:
        "https://randomuser.me/api/portraits/men/75.jpg",
      liked: false,
    },
    {
      id: "5",
      name: "Ar. Bilal Nadeem",
      rating: "4.5",
      reviews: "64",
      style: "Minimalist",
      city: "Karachi",
      image:
        "https://randomuser.me/api/portraits/men/55.jpg",
      liked: false,
    },
  ]);

  const toggleHeart = (id) => {
    const updated = architects.map((item) =>
      item.id === id
        ? { ...item, liked: !item.liked }
        : item
    );

    setArchitects(updated);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.8}
      onPress={() =>
        navigation.navigate("FreelancerProfile")
      }
    >
      <Image
        source={{ uri: item.image }}
        style={styles.image}
      />

      <View style={styles.infoContainer}>
        <Text style={styles.name}>
          {item.name}
        </Text>

        <View style={styles.ratingRow}>
          <Ionicons
            name="star"
            size={14}
            color="#F4A100"
          />
          <Text style={styles.rating}>
            {item.rating}
          </Text>
          <Text style={styles.review}>
            ({item.reviews})
          </Text>
        </View>

        <Text style={styles.style}>
          {item.style}
        </Text>

        <Text style={styles.city}>
          {item.city}
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => toggleHeart(item.id)}
      >
        <Ionicons
          name={
            item.liked
              ? "heart"
              : "heart-outline"
          }
          size={24}
          color="#6C4CF1"
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      
      {/* SEARCH BOX */}
      <View style={styles.searchBox}>
        <TextInput
          placeholder="Find Architect.."
          placeholderTextColor="#777"
          style={styles.input}
        />

        <Feather
          name="search"
          size={20}
          color="#3b2e27"
        />
      </View>

      {/* LIST */}
      <FlatList
        data={architects}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

export default SearchArchitect;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingTop: 15,
  },

  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e7e5e5",
    borderRadius: 12,
    marginHorizontal: 20,
    paddingHorizontal: 15,
    height: 55,
    marginBottom: 15,
  },

  input: {
    flex: 1,
    fontSize: 15,
    color: "#222",
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#EAEAEA",
  },

  image: {
    width: 65,
    height: 65,
    borderRadius: 35,
    marginRight: 12,
  },

  infoContainer: {
    flex: 1,
  },

  name: {
    fontSize: 18,
    fontWeight: "700",
    color: "#222",
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },

  rating: {
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 4,
  },

  review: {
    color: "#666",
    marginLeft: 4,
    fontSize: 13,
  },

  style: {
    color: "#555",
    marginTop: 4,
    fontSize: 14,
  },

  city: {
    color: "#444",
    marginTop: 2,
    fontSize: 14,
  },
});