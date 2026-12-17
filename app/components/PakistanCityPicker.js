import React, { useMemo, useState } from "react";
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import LocalizedTextInput from "./LocalizedTextInput";
import { Ionicons } from "@expo/vector-icons";
import Text from "../Screens/ThemedText";

export const PAKISTAN_CITIES = [
  "Abbottabad", "Ahmedpur East", "Ali Pur", "Arifwala", "Attock", "Badin", "Bahawalnagar", "Bahawalpur", "Bannu", "Battagram",
  "Bhakkar", "Bhalwal", "Bhimber", "Burewala", "Chakwal", "Charsadda", "Chichawatni", "Chiniot", "Chishtian", "Dadu",
  "Daska", "Dera Ghazi Khan", "Dera Ismail Khan", "Faisalabad", "Ghotki", "Gilgit", "Gojra", "Gujranwala", "Gujrat", "Gwadar",
  "Hafizabad", "Haripur", "Hasilpur", "Hub", "Hyderabad", "Islamabad", "Jacobabad", "Jaranwala", "Jhang", "Jhelum",
  "Kallar Kahar", "Kamalia", "Kamoke", "Karachi", "Kasur", "Khanewal", "Khanpur", "Khairpur", "Khuzdar", "Kohat",
  "Kot Addu", "Kotli", "Lahore", "Lakki Marwat", "Larkana", "Mandi Bahauddin", "Mansehra", "Mardan", "Mingora", "Mirpur",
  "Mirpur Khas", "Multan", "Muridke", "Muzaffarabad", "Nawabshah", "Nowshera", "Okara", "Pakpattan", "Peshawar", "Quetta",
  "Rahim Yar Khan", "Rawalakot", "Rawalpindi", "Sahiwal", "Sargodha", "Shikarpur", "Sheikhupura", "Shorkot", "Sialkot", "Sukkur",
  "Swabi", "Tando Adam", "Tando Allahyar", "Taxila", "Thatta", "Turbat", "Vehari", "Wah Cantonment", "Zhob",
];

export default function PakistanCityPicker({ value, onChange, fieldStyle, placeholder = "Select a city in Pakistan" }) {
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState("");
  const cities = useMemo(() => PAKISTAN_CITIES.filter((city) => city.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  const colors = Array.isArray(fieldStyle) ? Object.assign({}, ...fieldStyle.filter((style) => style && typeof style === "object")) : fieldStyle || {};

  return <>
    <TouchableOpacity accessibilityRole="button" onPress={() => { setQuery(""); setVisible(true); }} style={[styles.trigger, fieldStyle]} activeOpacity={0.8}>
      <Text style={[styles.value, !value && styles.placeholder, colors.color ? { color: value ? colors.color : "#999" } : null]} numberOfLines={1}>{value || placeholder}</Text>
      <Ionicons name="chevron-down" size={18} color={colors.color || "#6D4D35"} />
    </TouchableOpacity>
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => setVisible(false)}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, colors.backgroundColor ? { backgroundColor: colors.backgroundColor } : null]}>
          <View style={styles.heading}>
            <Text style={[styles.title, colors.color ? { color: colors.color } : null]}>Select city</Text>
            <TouchableOpacity onPress={() => setVisible(false)} accessibilityLabel="Close city picker"><Ionicons name="close" size={24} color={colors.color || "#39291E"} /></TouchableOpacity>
          </View>
          <View style={[styles.search, colors.borderColor ? { borderColor: colors.borderColor } : null]}>
            <Ionicons name="search" size={18} color="#8A817B" />
            <LocalizedTextInput value={query} onChangeText={setQuery} placeholder="Search Pakistani cities" placeholderTextColor="#999" style={[styles.searchInput, colors.color ? { color: colors.color } : null]} autoFocus />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {cities.map((city) => <TouchableOpacity key={city} style={styles.option} onPress={() => { onChange(city); setVisible(false); }}>
              <Text style={[styles.optionText, colors.color ? { color: colors.color } : null]}>{city}</Text>
              {value === city && <Ionicons name="checkmark" size={19} color="#6D4D35" />}
            </TouchableOpacity>)}
            {!cities.length && <Text style={styles.empty}>No matching city found.</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  trigger: { minHeight: 46, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  value: { fontSize: 14, flex: 1 }, placeholder: { color: "#999" },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  sheet: { maxHeight: "78%", minHeight: "55%", backgroundColor: "#FFFFFF", borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 22 },
  heading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }, title: { fontSize: 18, fontWeight: "700", color: "#39291E" },
  search: { height: 44, borderWidth: 1, borderColor: "#E4DED9", borderRadius: 10, paddingHorizontal: 11, flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  searchInput: { flex: 1, paddingVertical: 0, fontSize: 14, color: "#39291E" },
  option: { minHeight: 46, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#E8E3DF", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  optionText: { fontSize: 15, color: "#39291E" }, empty: { textAlign: "center", color: "#888", padding: 22 },
});
