import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import LocalizedTextInput from "../components/LocalizedTextInput";
import { useFocusEffect } from "@react-navigation/native";
import Text from "./ThemedText";

import { Feather } from "@expo/vector-icons";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../Theme/ThemeProvider";
import { supabase } from "../../Supabase";

const SearchArchitect = ({ navigation }) => {
  const { theme, darkMode } = useTheme();
  const [architects, setArchitects] = useState([]);
  const [likedIds, setLikedIds] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // View "available_architects" sirf complete + approved + visible architects deti hai
  const loadArchitects = useCallback(async () => {
    const { data, error: queryError } = await supabase
      .from("available_architects")
      .select("id, display_name, city, profile_image_url, is_available")
      .order("display_name", { ascending: true });

    if (queryError) {
      setError(queryError.message);
    } else {
      setError("");
      const rows = data || [];
      const ids = rows.map((item) => item.id).filter(Boolean);
      let publicProfiles = {};
      let accountProfiles = {};

      if (ids.length) {
        const [publicResult, accountResult] = await Promise.all([
          supabase
            .from("public_profile")
            .select("id, display_name, headline, bio, city, specialization, experience_years, profile_image_url, portfolio, tools")
            .in("id", ids),
          supabase
            .from("users")
            .select("id, full_name, surname")
            .in("id", ids),
        ]);

        publicProfiles = Object.fromEntries((publicResult.data || []).map((item) => [item.id, item]));
        accountProfiles = Object.fromEntries((accountResult.data || []).map((item) => [item.id, item]));
      }

      const enrichedRows = rows.map((item) => {
        const publicProfile = publicProfiles[item.id] || {};
        const accountProfile = accountProfiles[item.id] || {};
        const accountName = [accountProfile.full_name, accountProfile.surname].filter(Boolean).join(" ");
        return {
          ...item,
          ...publicProfile,
          display_name: publicProfile.display_name || item.display_name || accountName || "Freelancer",
          city: publicProfile.city || item.city || "",
          profile_image_url: publicProfile.profile_image_url || item.profile_image_url || "",
          portfolio: publicProfile.portfolio || item.portfolio || [],
        };
      });
      enrichedRows.sort((a, b) => a.display_name.localeCompare(b.display_name));
      setArchitects(enrichedRows);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  // Jab bhi screen par wapas aayen, list refresh ho
  useFocusEffect(
    useCallback(() => {
      loadArchitects();
    }, [loadArchitects])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadArchitects();
  };

  const toggleHeart = (id) => {
    setLikedIds((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id]
    );
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return architects;
    return architects.filter((item) =>
      [
        item.display_name,
        item.headline,
        item.city,
        ...(Array.isArray(item.portfolio) ? item.portfolio.flatMap((project) => [project.title, project.description]) : []),
        ...(Array.isArray(item.specialization) ? item.specialization : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [architects, query]);

  const renderItem = ({ item }) => {
    const liked = likedIds.includes(item.id);
    const specialties = Array.isArray(item.specialization)
      ? item.specialization.join(", ")
      : "";

    return (
      <TouchableOpacity
        style={[
          styles.card,
          darkMode && { backgroundColor: theme.card, borderColor: theme.border },
        ]}
        activeOpacity={0.8}
        onPress={() =>
          navigation.navigate("FreelancerProfile", {
            architectId: item.id,
            architect: item,
          })
        }
      >
        {item.profile_image_url ? (
          <Image source={{ uri: item.profile_image_url }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Ionicons name="person" size={30} color="#999" />
          </View>
        )}

        <View style={styles.infoContainer}>
          <Text style={[styles.name, darkMode && { color: theme.text }]}>
            {item.display_name || "Freelancer"}
          </Text>

          {!!item.headline && (
            <Text style={[styles.style, darkMode && { color: theme.subText }]}>
              {item.headline}
            </Text>
          )}

          {!!specialties && (
            <Text
              numberOfLines={1}
              style={[styles.style, darkMode && { color: theme.subText }]}
            >
              {specialties}
            </Text>
          )}

          {!!item.portfolio?.[0]?.title && (
            <Text numberOfLines={1} style={[styles.postPreview, darkMode && { color: theme.subText }]}>
              Project: {item.portfolio[0].title}{item.portfolio.length > 1 ? `  •  +${item.portfolio.length - 1} more` : ""}
            </Text>
          )}

          <View style={styles.metaRow}>
            {!!item.city && (
              <Text style={[styles.city, darkMode && { color: theme.subText }]}>
                {item.city}
              </Text>
            )}
            {item.experience_years != null && (
              <Text style={[styles.city, darkMode && { color: theme.subText }]}>
                {item.city ? "  •  " : ""}
                {item.experience_years} yrs exp
              </Text>
            )}
          </View>

          {item.is_available && (
            <View style={styles.availableBadge}>
              <View style={styles.availableDot} />
              <Text style={styles.availableText}>Available</Text>
            </View>
          )}
        </View>

        <TouchableOpacity onPress={() => toggleHeart(item.id)}>
          <Ionicons
            name={liked ? "heart" : "heart-outline"}
            size={24}
            color="#6C4CF1"
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyWrap}>
        <Text style={[styles.emptyText, darkMode && { color: theme.subText }]}>
          {error
            ? `Could not load freelancers.\n${error}`
            : query
            ? "No freelancer matches your search."
            : "No freelancers are available right now."}
        </Text>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        darkMode && { backgroundColor: theme.background },
      ]}
    >
      <Text style={[styles.heading, darkMode && { color: theme.text }]}>Architects</Text>
      {/* SEARCH BOX */}
      <View style={styles.searchBox}>
        <LocalizedTextInput
          placeholder="Find Freelancer.."
          placeholderTextColor="#777"
          style={styles.input}
          value={query}
          onChangeText={setQuery}
        />

        <Feather name="search" size={20} color="#3b2e27" />
      </View>

      {/* LIST */}
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={darkMode ? theme.text : "#6C4CF1"} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}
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

  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  heading: {
    marginTop: 30,
    fontSize: 30,
    fontWeight: "700",
    color: "#6D4D35",
    marginHorizontal: 20,
    marginBottom: 14,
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
    outlineStyle: "none",
    outlineWidth: 0,
    borderWidth: 0,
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

  imagePlaceholder: {
    backgroundColor: "#E7E5E5",
    alignItems: "center",
    justifyContent: "center",
  },

  infoContainer: {
    flex: 1,
  },

  name: {
    fontSize: 18,
    fontWeight: "700",
    color: "#222",
  },

  style: {
    color: "#555",
    marginTop: 3,
    fontSize: 14,
  },

  postPreview: {
    color: "#6D4D35",
    fontSize: 12,
    marginTop: 4,
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 3,
  },

  city: {
    color: "#444",
    fontSize: 13,
  },

  availableBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#E6F6EC",
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginTop: 6,
  },

  availableDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#22A55B",
    marginRight: 5,
  },

  availableText: {
    color: "#1C8A4B",
    fontSize: 11,
    fontWeight: "700",
  },

  emptyWrap: {
    paddingTop: 60,
    paddingHorizontal: 30,
    alignItems: "center",
  },

  emptyText: {
    color: "#666",
    textAlign: "center",
    fontSize: 14,
  },
});
