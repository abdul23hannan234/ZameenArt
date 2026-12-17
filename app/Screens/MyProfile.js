import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
} from "react-native";
import Alert from "../utils/LocalizedAlert";
import LocalizedTextInput from "../components/LocalizedTextInput";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import Text from "./ThemedText";
import { useTheme } from "../Theme/ThemeProvider";
import { supabase } from "../../Supabase";
import { readLocalFileBytes, readPickedImageBytes } from '../utils/readLocalFileBytes';
import PakistanCityPicker from "../components/PakistanCityPicker";

const EMPTY_PROFILE = {
  display_name: "",
  headline: "",
  bio: "",
  city: "",
  specialization: [],
  experience_years: "",
  profile_image_url: "",
  is_visible: true,
};

const MAX_PROJECT_IMAGES = 10;
const PROJECT_BUILDING_TYPES = ["Residential house", "Commercial house", "Office building"];
const PROJECT_DESIGN_STYLES = ["Simple", "Modern", "Luxury"];

// Purana data (image_url) aur naya data (images[]) dono ko ek shape mein lao
const normalizeProject = (item) => {
  if (typeof item === "string") return { title: item, building_type: "", design_style: "", description: "", location: "", area_size: "", images: [] };
  const images = Array.isArray(item?.images) && item.images.length
    ? item.images
    : item?.image_url
      ? [item.image_url]
      : [];
  return {
    title: item?.title || "",
    building_type: item?.building_type || "",
    design_style: item?.design_style || "",
    description: item?.description || "",
    location: item?.location || "",
    area_size: item?.area_size || item?.areaSize || "",
    images,
  };
};

const EMPTY_STATUS = {
  profile_completed: false,
  verification_status: "pending",
  verification_note: "",
};

export default function MyProfile({ navigation }) {
  const { theme, darkMode } = useTheme();
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [status, setStatus] = useState(EMPTY_STATUS);
  const [fullName, setFullName] = useState("");
  const [profession, setProfession] = useState("Architect");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [specializations, setSpecializations] = useState("");
  const [serviceCharges, setServiceCharges] = useState({
    architecture_fee: "",
    interior_design_fee: "",
    exterior_design_fee: "",
  });
  const [tools, setTools] = useState("");
  const [portfolioItems, setPortfolioItems] = useState([]);
  const [imageUri, setImageUri] = useState("");
  const [imageAsset, setImageAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      setLoading(false);
      Alert.alert("Profile unavailable", authError?.message || "Please sign in again.");
      return;
    }

    const id = authData.user.id;
    const [publicResult, userResult, architectResult] = await Promise.all([
      supabase.from("public_profile").select("display_name, headline, bio, city, specialization, experience_years, profile_image_url, is_visible, portfolio, tools, architecture_fee, interior_design_fee, exterior_design_fee").eq("id", id).maybeSingle(),
      supabase.from("users").select("full_name, surname, phone, role").eq("id", id).maybeSingle(),
      supabase.from("architect_profile").select("experience, profile_image_url, profile_completed, architecture_fee, interior_design_fee, exterior_design_fee, commission_rate").eq("id", id).maybeSingle(),
    ]);

    // Ek optional/public table mein missing column ho to doosri saved details
    // (signup ka naam ya onboarding ka experience/photo) phir bhi load hon.
    [publicResult, userResult, architectResult].forEach((result) => {
      if (result.error) console.warn("Could not load part of profile:", result.error.message);
    });

    const user = userResult.data || {};
    const publicData = publicResult.data || {};
    const architect = architectResult.data || {};
    const metadata = authData.user.user_metadata || {};
    const name = [user.full_name || metadata.full_name, user.surname || metadata.surname].filter(Boolean).join(" ");
    const role = String(user.role || metadata.role || "architect").toLowerCase();
    const professionLabel = role === "architect" ? "Architect" : role.charAt(0).toUpperCase() + role.slice(1);
    const next = {
      ...EMPTY_PROFILE,
      ...publicData,
      display_name: publicData.display_name || name || "",
      // Headline onboarding mein collect nahi hota; sirf pehle se saved value dikhayein.
      headline: publicData.headline || "",
      experience_years: publicData.experience_years == null
        ? (String(architect.experience || "").match(/\d+/)?.[0] || "")
        : String(publicData.experience_years),
      profile_image_url: publicData.profile_image_url || architect.profile_image_url || "",
      specialization: Array.isArray(publicData.specialization) ? publicData.specialization : [],
    };
    setProfile(next);
    setStatus({
      profile_completed: !!architect.profile_completed,
      verification_status: architect.verification_status || "pending",
      verification_note: architect.verification_note || "",
    });
    setFullName(name);
    setProfession(professionLabel);
    setPhone(user.phone || "");
    setEmail(authData.user.email || "");
    setSpecializations(next.specialization.join(", "));
    setTools(Array.isArray(publicData.tools) ? publicData.tools.join(", ") : "");
    setPortfolioItems(Array.isArray(publicData.portfolio)
      ? publicData.portfolio.map(normalizeProject)
      : []);
    setImageUri(next.profile_image_url);
    setImageAsset(null);
    setServiceCharges({
      architecture_fee: publicData.architecture_fee == null ? (architect.architecture_fee == null ? "" : String(architect.architecture_fee)) : String(publicData.architecture_fee),
      interior_design_fee: publicData.interior_design_fee == null ? (architect.interior_design_fee == null ? "" : String(architect.interior_design_fee)) : String(publicData.interior_design_fee),
      exterior_design_fee: publicData.exterior_design_fee == null ? (architect.exterior_design_fee == null ? "" : String(architect.exterior_design_fee)) : String(publicData.exterior_design_fee),
      commission_rate: architect.commission_rate == null ? "" : String(architect.commission_rate),
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    Promise.resolve().then(loadProfile);
  }, [loadProfile]);

  const choosePhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Allow photo library access to choose a profile photo.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      setImageUri(result.assets[0].uri);
      setImageAsset(result.assets[0]);
    }
  };

  const uploadPhoto = async (userId) => {
    if (!imageUri || /^https?:\/\//i.test(imageUri)) {
      return imageUri || null;
    }
    const body = imageAsset?.uri === imageUri
      ? await readPickedImageBytes(imageAsset)
      : await readLocalFileBytes(imageUri);
    const path = `${userId}/profile-${Date.now()}.jpg`;
    const { error } = await supabase.storage.from("public-profile").upload(path, body, {
      upsert: true,
      contentType: "image/jpeg",
    });
    if (error) throw error;
    const { data } = supabase.storage.from("public-profile").getPublicUrl(path);
    return data.publicUrl;
  };

  // Kisi bhi image ko public-profile bucket mein upload karke public URL do
  const uploadImageFile = async (userId, uri, folder) => {
    if (/^https?:\/\//i.test(uri)) return uri;
    const ext = (uri.split("?")[0].split(".").pop() || "jpg").toLowerCase();
    const safeExt = ext === "png" || ext === "webp" ? ext : "jpg";
    const contentType = safeExt === "png" ? "image/png" : safeExt === "webp" ? "image/webp" : "image/jpeg";
    const body = await readLocalFileBytes(uri);
    const path = `${userId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
    const { error } = await supabase.storage.from("public-profile").upload(path, body, { contentType });
    if (error) throw error;
    return supabase.storage.from("public-profile").getPublicUrl(path).data.publicUrl;
  };

  const updateProject = (index, patch) =>
    setPortfolioItems((items) => items.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)));

  const pickProjectImages = async (index) => {
    const remaining = MAX_PROJECT_IMAGES - (portfolioItems[index]?.images?.length || 0);
    if (remaining <= 0) {
      Alert.alert("Limit reached", `You can add up to ${MAX_PROJECT_IMAGES} images per project.`);
      return;
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Allow photo library access to choose project images.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.length) return;
    const uris = result.assets.map((asset) => asset.uri).filter(Boolean);
    setPortfolioItems((items) => items.map((entry, i) =>
      i === index
        ? { ...entry, images: [...(entry.images || []), ...uris].slice(0, MAX_PROJECT_IMAGES) }
        : entry
    ));
  };

  const removeProjectImage = (index, imageIndex) =>
    setPortfolioItems((items) => items.map((entry, i) =>
      i === index
        ? { ...entry, images: (entry.images || []).filter((_, n) => n !== imageIndex) }
        : entry
    ));

  const saveProfile = async () => {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      Alert.alert("Could not save", authError?.message || "Please sign in again.");
      return;
    }

    if (!/^03\d{9}$/.test(phone.trim())) {
      Alert.alert("Invalid phone number", "Enter exactly 11 digits starting with 03.");
      return;
    }

    // Validation upload se pehle, taake bekar upload na ho
    const yearValue = profile.experience_years === "" ? null : Number(profile.experience_years);
    if (yearValue !== null && (!Number.isInteger(yearValue) || yearValue < 0)) {
      Alert.alert("Check experience", "Enter a whole number of years, or leave it blank.");
      return;
    }

    const pricingKeys = ["architecture_fee", "interior_design_fee", "exterior_design_fee"];
    const hasAnyPricing = pricingKeys.some((key) => serviceCharges[key].trim() !== "");
    if (hasAnyPricing && pricingKeys.some((key) => serviceCharges[key].trim() === "")) {
      Alert.alert("Incomplete service charges", "Enter all three service fees, or leave all three blank.");
      return;
    }
    const unnamed = portfolioItems.find(
      (item) => !item.title?.trim() && (item.description?.trim() || item.images?.length)
    );
    if (unnamed) {
      Alert.alert("Project name missing", "Add a name for every project that has a description or images.");
      return;
    }

    setSaving(true);
    try {
      const id = authData.user.id;
      const photoUrl = await uploadPhoto(id);

      // Har project ki sab images upload karo (order wahi rahe ga)
      const projects = [];
      for (const item of portfolioItems) {
        if (!item.title?.trim()) continue;
        const urls = await Promise.all(
          (item.images || []).map((uri) => uploadImageFile(id, uri, "portfolio"))
        );
        projects.push({
          title: item.title.trim(),
          building_type: item.building_type || "",
          design_style: item.design_style || "",
          description: item.description?.trim() || "",
          location: item.location?.trim() || "",
          area_size: item.area_size?.trim() || "",
          image_url: urls[0] || "", // purane code ke liye pehli image
          images: urls,
        });
      }

      const nameParts = fullName.trim().split(/\s+/).filter(Boolean);
      const displayName = profile.display_name.trim() || fullName.trim();
      const specialties = specializations.split(",").map((item) => item.trim()).filter(Boolean);
      const toolList = tools.split(",").map((item) => item.trim()).filter(Boolean);

      // Profile "complete" tab maani jaye gi jab ye sab fields bhari hon.
      // Client list mein aane ke liye profile_completed = true + admin approval chahiye.
      const isComplete = !!(
        displayName &&
        profile.headline.trim() &&
        profile.bio.trim() &&
        profile.city.trim() &&
        photoUrl
      );

      const [publicResult, userResult, architectResult] = await Promise.all([
        supabase.from("public_profile").upsert({
          id,
          display_name: displayName,
          headline: profile.headline.trim() || null,
          bio: profile.bio.trim() || null,
          city: profile.city.trim() || null,
          specialization: specialties,
          tools: toolList,
          experience_years: yearValue,
          profile_image_url: photoUrl,
          is_visible: profile.is_visible,
          portfolio: projects,
          ...(hasAnyPricing ? {
            architecture_fee: Number(serviceCharges.architecture_fee),
            interior_design_fee: Number(serviceCharges.interior_design_fee),
            exterior_design_fee: Number(serviceCharges.exterior_design_fee),
          } : {}),
          updated_at: new Date().toISOString(),
        }, { onConflict: "id" }),
        supabase.from("users").update({ full_name: nameParts[0] || null, surname: nameParts.slice(1).join(" ") || null, phone: phone.trim() }).eq("id", id),
        supabase.from("architect_profile").update({
          experience: yearValue == null ? null : String(yearValue),
          profile_image_url: photoUrl,
          profile_completed: isComplete,
          ...(hasAnyPricing ? {
            architecture_fee: Number(serviceCharges.architecture_fee),
            interior_design_fee: Number(serviceCharges.interior_design_fee),
            exterior_design_fee: Number(serviceCharges.exterior_design_fee),
          } : {}),
        }).eq("id", id),
      ]);
      const error = publicResult.error || userResult.error || architectResult.error;
      if (error) throw error;

      setProfile((previous) => ({ ...previous, display_name: displayName, profile_image_url: photoUrl || "", specialization: specialties }));
      setStatus((previous) => ({ ...previous, profile_completed: isComplete }));
      setImageUri(photoUrl || "");
      setImageAsset(null);
      setPortfolioItems(projects.map(normalizeProject));

      if (!isComplete) {
        Alert.alert("Profile saved", "Add your headline, about, city and a photo to appear in the client's freelancer list.");
      } else if (status.verification_status === "approved") {
        Alert.alert("Profile saved", "Your profile is live for clients.");
      } else {
        Alert.alert("Profile saved", "Your profile is complete. Clients will see you once the admin approves it.");
      }
    } catch (error) {
      Alert.alert("Could not save profile", error.message || "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const updateProfile = (field, value) => setProfile((previous) => ({ ...previous, [field]: value }));
  const updateServiceCharge = (field, value) => setServiceCharges((previous) => ({ ...previous, [field]: value.replace(/[^0-9]/g, "") }));
  const fieldStyle = [styles.input, { backgroundColor: darkMode ? theme.cardMuted : "#F8F7F5", borderColor: theme.border, color: theme.text }];

  // Architect ko batao ke client ko wo kyun dikh raha hai ya nahi
  const getBanner = () => {
    if (status.verification_status === "rejected") {
      return {
        icon: "close-circle",
        color: "#C0392B",
        bg: "#FDECEA",
        text: `Your verification was rejected.${status.verification_note ? ` Note: ${status.verification_note}` : ""}`,
      };
    }
    if (!status.profile_completed) {
      return {
        icon: "alert-circle",
        color: "#B7791F",
        bg: "#FFF6E0",
        text: "Complete your name, headline, about, city and photo, then save, to appear in the client's Available Freelancers list.",
      };
    }
    if (status.verification_status !== "approved") {
      return {
        icon: "time",
        color: "#2B6CB0",
        bg: "#E8F1FB",
        text: "Your profile is complete. Waiting for admin approval before clients can see you.",
      };
    }
    if (!profile.is_visible) {
      return {
        icon: "eye-off",
        color: "#B7791F",
        bg: "#FFF6E0",
        text: "You are approved, but your profile is hidden. Turn on Visible to appear for clients.",
      };
    }
    return {
      icon: "checkmark-circle",
      color: "#1C8A4B",
      bg: "#E6F6EC",
      text: "You are live. Clients can see you as an available freelancer.",
    };
  };

  if (loading) {
    return <View style={[styles.loading, { backgroundColor: theme.background }]}><ActivityIndicator color={theme.text} /></View>;
  }

  const banner = getBanner();

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={23} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Profile</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={[styles.hero, { backgroundColor: theme.card }]}>
          <TouchableOpacity style={styles.avatarWrap} onPress={choosePhoto} activeOpacity={0.85}>
            {imageUri ? <Image source={{ uri: imageUri }} style={styles.avatar} /> : (
              <View style={[styles.avatar, styles.avatarPlaceholder, { backgroundColor: theme.cardMuted }]}>
                <Ionicons name="person" size={42} color={theme.subText} />
              </View>
            )}
            <View style={styles.cameraBadge}><Ionicons name="camera" size={16} color="#FFFFFF" /></View>
          </TouchableOpacity>
          <Text style={styles.name}>{profile.display_name || fullName || "Your name"}</Text>
          <Text style={[styles.headlinePreview, { color: theme.subText }]}>{profile.headline || "Add a professional headline"}</Text>
          {!!profile.city && <Text style={[styles.cityPreview, { color: theme.subText }]}><Ionicons name="location-outline" size={14} color={theme.subText} /> {profile.city}</Text>}
          <View style={styles.badges}>
            {!!profile.experience_years && <View style={[styles.badge, { backgroundColor: theme.cardMuted }]}><Text style={styles.badgeText}>{profile.experience_years} years experience</Text></View>}
            <View style={[styles.badge, { backgroundColor: theme.cardMuted }]}><Text style={styles.badgeText}>{profession}</Text></View>
          </View>
        </View>

        <View style={[styles.banner, { backgroundColor: banner.bg }]}>
          <Ionicons name={banner.icon} size={20} color={banner.color} />
          <Text style={[styles.bannerText, { color: banner.color }]}>{banner.text}</Text>
        </View>

        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeading}>
            <View><Text style={styles.sectionTitle}>Public profile</Text><Text style={[styles.sectionHint, { color: theme.subText }]}>Clients see these details</Text></View>
            <View style={styles.visibilityRow}>
              <Text style={[styles.visibilityText, { color: theme.subText }]}>{profile.is_visible ? "Visible" : "Hidden"}</Text>
              <Switch value={profile.is_visible} onValueChange={(value) => updateProfile("is_visible", value)} trackColor={{ true: "#6D4D35" }} />
            </View>
          </View>
          <Field label="Display name" value={profile.display_name} onChangeText={(value) => updateProfile("display_name", value)} fieldStyle={fieldStyle} />
          <Field label="Professional headline" value={profile.headline} onChangeText={(value) => updateProfile("headline", value)} placeholder="e.g. Architect & Interior Designer" fieldStyle={fieldStyle} />
          <Field label="About" value={profile.bio} onChangeText={(value) => updateProfile("bio", value)} multiline fieldStyle={fieldStyle} />
          <CityField label="City" value={profile.city} onChangeText={(value) => updateProfile("city", value)} fieldStyle={fieldStyle} />
          <Field label="Specializations" value={specializations} onChangeText={setSpecializations} placeholder="Residential, Interior Design" hint="Separate specialties with commas" fieldStyle={fieldStyle} />
          <Field label="Tools" value={tools} onChangeText={setTools} placeholder="CAD, Revit, 3Ds Max, SketchUp" hint="Separate tools with commas" fieldStyle={fieldStyle} />
          <Field label="Years of experience" value={String(profile.experience_years ?? "")} onChangeText={(value) => updateProfile("experience_years", value.replace(/[^0-9]/g, ""))} keyboardType="number-pad" fieldStyle={fieldStyle} />
        </View>

        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <Text style={styles.sectionTitle}>Contact details</Text>
          <Text style={[styles.sectionHint, { color: theme.subText }]}>Used for your account and client communication</Text>
          <Field label="Full name" value={fullName} onChangeText={setFullName} fieldStyle={fieldStyle} />
          <Field label="Phone" value={phone} onChangeText={(value) => setPhone(value.replace(/\D/g, "").slice(0, 11))} keyboardType="number-pad" maxLength={11} placeholder="03XXXXXXXXX" fieldStyle={fieldStyle} />
          <Field label="Email" value={email} editable={false} fieldStyle={fieldStyle} />
        </View>

        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeading}>
            <View><Text style={styles.sectionTitle}>Service charges</Text><Text style={[styles.sectionHint, { color: theme.subText }]}>Your rates per marla</Text></View>
            <Ionicons name="create-outline" size={20} color="#6D4D35" />
          </View>
          <PricingField label="Architecture fee (PKR / Marla)" value={serviceCharges.architecture_fee} onChangeText={(value) => updateServiceCharge("architecture_fee", value)} fieldStyle={fieldStyle} />
          <PricingField label="Interior design fee (PKR / Marla)" value={serviceCharges.interior_design_fee} onChangeText={(value) => updateServiceCharge("interior_design_fee", value)} fieldStyle={fieldStyle} />
          <PricingField label="Exterior design fee (PKR / Marla)" value={serviceCharges.exterior_design_fee} onChangeText={(value) => updateServiceCharge("exterior_design_fee", value)} fieldStyle={fieldStyle} />
          <View style={[styles.commissionReadOnly, { backgroundColor: darkMode ? theme.cardMuted : "#F8F7F5", borderColor: theme.border }]}>
            <View style={styles.commissionReadOnlyCopy}>
              <Text style={styles.label}>Admin assigned commission</Text>
              <Text style={[styles.hint, { color: theme.subText }]}>Only you can see this rate. Contact the admin if it needs to change.</Text>
            </View>
            <Text style={styles.commissionValue}>{serviceCharges.commission_rate ? `${serviceCharges.commission_rate}%` : "Pending"}</Text>
          </View>
          <Text style={[styles.hint, { color: theme.subText }]}>You can update service fees anytime. Commission is assigned by the admin and cannot be edited here.</Text>
        </View>

        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <View style={styles.sectionHeading}>
            <View><Text style={styles.sectionTitle}>Portfolio projects</Text><Text style={[styles.sectionHint, { color: theme.subText }]}>Shown on your public profile</Text></View>
            <TouchableOpacity style={styles.addButton} onPress={() => setPortfolioItems((items) => [...items, { title: "", building_type: "", design_style: "", description: "", location: "", area_size: "", images: [] }])}>
              <Ionicons name="add" size={18} color="#FFFFFF" /><Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
          {portfolioItems.map((item, index) => (
            <View key={`portfolio-${index}`} style={[styles.portfolioItem, { borderColor: theme.border }]}>
              <View style={styles.portfolioHeading}>
                <Text style={styles.label}>Project {index + 1}</Text>
                <TouchableOpacity onPress={() => setPortfolioItems((items) => items.filter((_, itemIndex) => itemIndex !== index))} accessibilityLabel={`Remove project ${index + 1}`}>
                  <Ionicons name="trash-outline" size={18} color="#C0392B" />
                </TouchableOpacity>
              </View>
              <Field label="Project name" value={item.title || ""} onChangeText={(value) => updateProject(index, { title: value })} fieldStyle={fieldStyle} />
              <View style={styles.field}>
                <Text style={styles.label}>Building type</Text>
                <View style={styles.choiceRow}>
                  {PROJECT_BUILDING_TYPES.map((type) => {
                    const selected = item.building_type === type;
                    return (
                      <TouchableOpacity
                        key={type}
                        onPress={() => updateProject(index, { building_type: selected ? "" : type })}
                        style={[styles.choiceChip, { borderColor: selected ? "#6D4D35" : theme.border, backgroundColor: selected ? "#6D4D35" : theme.card }]}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.choiceText, { color: selected ? "#FFFFFF" : theme.text }]}>{type}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Design style</Text>
                <View style={styles.choiceRow}>
                  {PROJECT_DESIGN_STYLES.map((style) => {
                    const selected = item.design_style === style;
                    return (
                      <TouchableOpacity
                        key={style}
                        onPress={() => updateProject(index, { design_style: selected ? "" : style })}
                        style={[styles.choiceChip, { borderColor: selected ? "#6D4D35" : theme.border, backgroundColor: selected ? "#6D4D35" : theme.card }]}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.choiceText, { color: selected ? "#FFFFFF" : theme.text }]}>{style}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
              <CityField label="Project city" value={item.location || ""} onChangeText={(value) => updateProject(index, { location: value })} fieldStyle={fieldStyle} />
              <Field label="Area size" value={item.area_size || ""} onChangeText={(value) => updateProject(index, { area_size: value })} placeholder="e.g. 10 Marla or 1,000 sq ft" fieldStyle={fieldStyle} />
              <Field label="Description" value={item.description || ""} onChangeText={(value) => updateProject(index, { description: value })} multiline fieldStyle={fieldStyle} />

              <View style={styles.field}>
                <Text style={styles.label}>Project images ({(item.images || []).length}/{MAX_PROJECT_IMAGES})</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imageRow} keyboardShouldPersistTaps="handled">
                  <TouchableOpacity style={[styles.addImageTile, { borderColor: theme.border }]} onPress={() => pickProjectImages(index)} activeOpacity={0.8}>
                    <Ionicons name="images-outline" size={24} color="#6D4D35" />
                    <Text style={styles.addImageText}>Add images</Text>
                  </TouchableOpacity>
                  {(item.images || []).map((uri, imageIndex) => (
                    <View key={`${uri}-${imageIndex}`} style={styles.thumbWrap}>
                      <Image source={{ uri }} style={styles.thumb} />
                      <TouchableOpacity style={styles.thumbRemove} onPress={() => removeProjectImage(index, imageIndex)} accessibilityLabel="Remove image">
                        <Ionicons name="close" size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
                <Text style={styles.hint}>Choose photos from your phone. You can select several at once.</Text>
              </View>
            </View>
          ))}
          {portfolioItems.length === 0 && <Text style={[styles.emptyPortfolio, { color: theme.subText }]}>Add projects you want clients to see.</Text>}
        </View>

        <TouchableOpacity style={[styles.saveButton, saving && styles.disabledButton]} onPress={saveProfile} disabled={saving} activeOpacity={0.85}>
          {saving ? <ActivityIndicator color="#FFFFFF" /> : <><Ionicons name="save-outline" size={19} color="#FFFFFF" /><Text style={styles.saveText}>Save profile</Text></>}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function Field({ label, value, onChangeText, placeholder, multiline = false, keyboardType, editable = true, hint, fieldStyle }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <LocalizedTextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor="#999999"
        multiline={multiline}
        keyboardType={keyboardType}
        editable={editable}
        textAlignVertical={multiline ? "top" : "center"}
        style={[fieldStyle, multiline && styles.multiline, !editable && styles.readOnly]}
      />
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

function CityField({ label, value, onChangeText, fieldStyle }) {
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <PakistanCityPicker value={value} onChange={onChangeText} fieldStyle={fieldStyle} />
  </View>;
}

function PricingField({ label, value, onChangeText, fieldStyle }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <LocalizedTextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="Enter amount"
        placeholderTextColor="#999999"
        keyboardType="number-pad"
        style={fieldStyle}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  screen: { flex: 1 },
  header: { minHeight: 58, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, borderBottomWidth: 1 },
  backButton: { width: 40, height: 42, alignItems: "flex-start", justifyContent: "center" },
  headerTitle: { flex: 1, textAlign: "center", fontSize: 19, fontWeight: "700" },
  headerSpacer: { width: 40 },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  hero: { borderRadius: 20, padding: 22, alignItems: "center" },
  avatarWrap: { position: "relative", marginBottom: 12 },
  avatar: { width: 98, height: 98, borderRadius: 49 },
  avatarPlaceholder: { alignItems: "center", justifyContent: "center" },
  cameraBadge: { position: "absolute", right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: "#6D4D35", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#FFFFFF" },
  name: { fontSize: 22, fontWeight: "800", textAlign: "center" },
  headlinePreview: { marginTop: 4, fontSize: 14, textAlign: "center" },
  cityPreview: { marginTop: 7, fontSize: 13 },
  badges: { flexDirection: "row", gap: 8, marginTop: 12 },
  badge: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 16 },
  badgeText: { fontSize: 11, fontWeight: "600" },
  banner: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, padding: 14 },
  bannerText: { flex: 1, fontSize: 13, fontWeight: "600" },
  section: { borderRadius: 18, padding: 16 },
  sectionHeading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 15 },
  sectionTitle: { fontSize: 17, fontWeight: "700" },
  sectionHint: { fontSize: 12, marginTop: 3 },
  visibilityRow: { alignItems: "center" },
  visibilityText: { fontSize: 10 },
  field: { marginBottom: 13 },
  label: { fontSize: 13, fontWeight: "600", marginBottom: 6 },
  choiceRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choiceChip: { minHeight: 38, borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, justifyContent: "center", alignItems: "center" },
  choiceText: { fontSize: 12, fontWeight: "600" },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  multiline: { minHeight: 100 },
  readOnly: { opacity: 0.65 },
  commissionReadOnly: { minHeight: 66, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  commissionReadOnlyCopy: { flex: 1, paddingRight: 12 },
  commissionValue: { color: "#6D4D35", fontSize: 18, fontWeight: "800" },
  hint: { fontSize: 11, color: "#888888", marginTop: 4 },
  saveButton: { height: 52, backgroundColor: "#6D4D35", borderRadius: 13, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  disabledButton: { opacity: 0.7 },
  saveText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  addButton: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "#6D4D35", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 },
  addButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  portfolioItem: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 },
  portfolioHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  imageRow: { gap: 10, paddingVertical: 4 },
  addImageTile: { width: 84, height: 84, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", alignItems: "center", justifyContent: "center", gap: 4 },
  addImageText: { fontSize: 11, fontWeight: "600", color: "#6D4D35" },
  thumbWrap: { width: 84, height: 84 },
  thumb: { width: 84, height: 84, borderRadius: 12, backgroundColor: "#E7E5E5" },
  thumbRemove: { position: "absolute", top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.65)", alignItems: "center", justifyContent: "center" },
  emptyPortfolio: { fontSize: 13, paddingVertical: 12 },
});
