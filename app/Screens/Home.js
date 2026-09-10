import React from "react";
import {View,Text,StyleSheet,SafeAreaView,TextInput,ScrollView,ImageBackground,
  Image,TouchableOpacity,} from "react-native";

export default function Home({
  navigation,
}) {
  return (
    <SafeAreaView
      style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={
          false} >
        {/* Hero Section */}
        <ImageBackground
          source={require("../../assets/images/Construction.jpg")}
          resizeMode="cover"
          style={styles.heroSection}
          imageStyle={
            styles.heroImage} >
          <View
            style={styles.overlay}>
            <Text
              style={ styles.heroTitle } >
             Build your dream
            </Text>
            <Text  style={ styles.heroText} >
              “Find creative designs,
              plan your budget and grow
                your property business 
                easily.”
            </Text>
          </View>
        </ImageBackground>
        {/* Search Bar */}
        <View
          style={
            styles.searchContainer}>
          <TextInput
            placeholder="Search..."
            placeholderTextColor="#777"
            style={
              styles.searchInput}  />
          <Text
            style={styles.searchIcon}>
            ⌕
          </Text>
        </View>
        {/* Why Choose Us */}
        <View style={styles.section}>
          <View
            style={styles.cardsRow}>
            {/* Card 1 */}
            <TouchableOpacity
              style={styles.card}
              onPress={() =>
                navigation.navigate(
                  "Architecture")} >
              <Image
                source={require("../../assets/images/Archi.jpg")}
                style={
                  styles.cardImage}
                resizeMode="cover"/>
              <Text
                style={
                  styles.cardTitle} >
                2D Architecture
              </Text>
            </TouchableOpacity>
            {/* Card 2 */}
            <TouchableOpacity
              style={styles.card}
              onPress={() =>
                navigation.navigate(
                  "Interior")} >
              <Image
                source={require("../../assets/images/exterior.jpg")}
                style={
                  styles.cardImage}
                resizeMode="cover"/>
              <Text
                style={ styles.cardTitle} >
                3D Interior
              </Text>
            </TouchableOpacity>

            {/* Card 3 */}
            <TouchableOpacity
              style={styles.card}
              onPress={() =>
                navigation.navigate(
                  "Exterior")} >
              <Image
                source={require("../../assets/images/interior.png")}
                style={
                  styles.cardImage}
                resizeMode="cover"/>

              <Text
                style={ styles.cardTitle} >
                3D Exterior
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* AI Card */}
        <TouchableOpacity
          style={styles.aiCard}
          onPress={() =>
            navigation.navigate(
              "AISearch")} >
          <Image
            source={require("../../assets/images/AI logo.jpg")}
            style={styles.aiIcon}
            resizeMode="cover"/>
          <View
            style={{
              marginLeft: 12,}}>
            <Text
              style={styles.aiTitle} >
              Generate AI
            </Text>
            <Text
              style={
                styles.aiSubtitle}>
              Create smart AI
              designs instantly
            </Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        "#ffffff",
    },

   searchContainer: {
  flexDirection: "row",
  alignItems: "center",
  backgroundColor: "#fff",
  marginHorizontal: 15,
  marginTop: 15,
  borderRadius: 14,
  paddingHorizontal: 15,
  height: 52,
  elevation: 3,
  borderWidth: 1.5,
  borderColor: "#6B4A35",
},

    searchInput: {
      flex: 1,
      fontSize: 16,
      color: "#333",
    },

    searchIcon: {
      fontSize: 30,
      color: "#777",
    },

    heroSection: {
      height: 250,
      marginHorizontal: 15,
      marginTop: 15,
      justifyContent:
        "flex-end",
      borderRadius: 20,
      overflow: "hidden",
    },

    heroImage: {
      borderRadius: 20,
      width: 400,
      height: 300,
    },

    overlay: {
      backgroundColor:
        "rgba(0,0,0,0.30)",
      borderRadius: 20,
      padding: 18,
      height: "100%",
      justifyContent:
        "center",
    },

    heroTitle: {
      paddingTop:95,
      color: "#fff",
      fontSize: 25,
      fontWeight: "600",
      lineHeight: 38,
      width: "75%",
    },
    heroText: {
      color: "#fff",
      fontSize: 13,
      fontWeight: "600",
      lineHeight: 18,
      width: "75%",
    },
    section: {
      marginTop: 25,
      paddingHorizontal: 15,
    },

    cardsRow: {
      flexDirection: "row",
      justifyContent:
        "space-between",
    },
card: {
  width: "31%",
  backgroundColor: "#f8f8f8",
  borderRadius: 18,
  overflow: "hidden",
  paddingBottom: 15,
  elevation: 3,
  borderWidth: 1.5,
  borderColor: "#6B4A35",
},
    cardImage: {
      width: "100%",
      height: 120,
      borderTopLeftRadius: 18,
      borderTopRightRadius: 18,
    },
    cardTitle: {
      textAlign: "center",
      marginTop: 10,
      fontSize: 16,
      fontWeight: "700",
      color: "#6B4A35",
      paddingHorizontal: 5,
    },
aiCard: {
  backgroundColor: "#ffffff",
  marginHorizontal: 15,
  marginTop: 30,
  marginBottom: 30,
  borderRadius: 20,
  padding: 18,
  flexDirection: "row",
  alignItems: "center",
  elevation: 3,

  borderWidth: 1.5,
  borderColor: "#6B4A35",
},
    aiIcon: {
      width: 75,
      height: 75,
      borderRadius: 12,
    },
    aiTitle: {
      fontSize: 20,
      fontWeight: "700",
      color: "#333",
    },
    aiSubtitle: {
      color: "#777",
      marginTop: 4,
      width: 180,
    },
  });
