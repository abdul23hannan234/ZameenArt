import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, SafeAreaView, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Text from './ThemedText';
import { supabase } from '@/Supabase';

const INITIAL_IMAGES = (images) => Array.isArray(images) ? images.filter((item) => item?.uri) : [];

export default function GeneratedDesign({ navigation, route }) {
  const designId = route?.params?.designId;
  const budgetContext = route?.params?.budgetContext;
  const revisionImagePath = route?.params?.revisionImage?.path;
  const [images, setImages] = useState(() => INITIAL_IMAGES(route?.params?.images));
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(!INITIAL_IMAGES(route?.params?.images).length && Boolean(designId));

  useEffect(() => {
    if (images.length || !designId) return;
    let active = true;
    const loadSavedImages = async () => {
      const { data, error } = await supabase.from('ai_generated_designs')
        .select('generated_design_url, generated_design_urls').eq('id', designId).single();
      if (!active) return;
      if (!error && data) {
        const saved = data.generated_design_urls?.length
          ? data.generated_design_urls
          : data.generated_design_url ? [{ type: 'floor_plan', path: data.generated_design_url }] : [];
        const signedImages = await Promise.all(saved.map(async (entry) => {
          const { data: signed } = await supabase.storage.from('ai-designs').createSignedUrl(entry.path, 3600);
          return { type: entry.type, path: entry.path, revision: Boolean(entry.revision), uri: signed?.signedUrl || '' };
        }));
        if (active) {
          const availableImages = signedImages.filter((item) => item.uri);
          setImages(availableImages);
          const revisionIndex = availableImages.findIndex((item) => item.path === revisionImagePath);
          if (revisionIndex >= 0) setIndex(revisionIndex);
        }
      }
      if (active) setLoading(false);
    };
    loadSavedImages();
    return () => { active = false; };
  }, [designId, images.length, revisionImagePath]);

  useEffect(() => {
    const revision = route?.params?.revisionImage;
    if (!revision?.path || !revision?.uri) return;
    const existingIndex = images.findIndex((item) => item.path === revision.path);
    if (existingIndex >= 0) {
      setIndex(existingIndex);
    } else {
      setImages((previous) => [...previous, revision]);
      setIndex(images.length);
    }
    navigation.setParams({ revisionImage: null });
  }, [route?.params?.revisionImage, images, navigation]);

  const current = images[index];
  const budgetSummary = getBudgetSummary(budgetContext);
  const move = (direction) => setIndex((value) => (value + direction + images.length) % images.length);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={23} color="#3E2723" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Your AI Design</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {current ? <>
          <Image source={{ uri: current.uri }} style={styles.image} resizeMode="contain" />
          {!!budgetSummary && <View style={styles.budgetCard}>
            <Text style={styles.budgetTitle}>Area & Budget Check</Text>
            <Text style={styles.budgetText}>{budgetSummary}</Text>
          </View>}
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => navigation.navigate('AIChat', { designId, imageType: current.type, designContext: route?.params?.designChatContext || { budgetContext } })}
            style={styles.chatButton}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={20} color="#FFFFFF" />
            <Text style={styles.chatButtonText}>Discuss or improve this design with AI</Text>
          </TouchableOpacity>
          <View style={styles.controls}>
            <TouchableOpacity onPress={() => move(-1)} style={styles.arrow}><Ionicons name="chevron-back" size={22} color="#FFF" /></TouchableOpacity>
            <View style={styles.captionBlock}>
              <Text style={styles.imageTitle}>{({ floor_plan: 'Floor Plan', interior: 'Interior Design', exterior: 'Exterior Design' })[current.type] || current.type}</Text>
              <Text style={styles.counter}>{index + 1} / {images.length}</Text>
            </View>
            <TouchableOpacity onPress={() => move(1)} style={styles.arrow}><Ionicons name="chevron-forward" size={22} color="#FFF" /></TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>
            {images.map((item, itemIndex) => <TouchableOpacity key={item.path || `${item.type}-${itemIndex}`} onPress={() => setIndex(itemIndex)} style={[styles.thumbWrap, index === itemIndex && styles.selectedThumb]}>
              <Image source={{ uri: item.uri }} style={styles.thumb} />
              <Text numberOfLines={1} style={styles.thumbLabel}>{({ floor_plan: 'Plan', interior: 'Interior', exterior: 'Exterior' })[item.type] || item.type}</Text>
            </TouchableOpacity>)}
          </ScrollView>
        </> : loading ? <ActivityIndicator color="#795548" size="large" style={styles.loader} /> : (
          <View style={styles.errorCard}><Ionicons name="image-outline" size={42} color="#795548" /><Text style={styles.errorText}>Generated images nahi milin. Wapas ja kar dobara try karein.</Text></View>
        )}
        <Text style={styles.caption}>Aapke plan, interior aur exterior designs ek hi request mein generate huay hain.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function getBudgetSummary(context) {
  if (!context) return '';
  const plotAreaSqFt = Number(context.areaSize);
  const budget = Number(context.estimatedBudget);
  const floors = Number(context.floors) || 1;
  const marlaSqFt = 272.25;
  const plotMarla = plotAreaSqFt > 0 ? plotAreaSqFt / marlaSqFt : null;
  const plotText = plotMarla == null
    ? 'Plot area was not available.'
    : `Entered plot area: ${plotAreaSqFt.toLocaleString('en-PK')} sq ft (about ${plotMarla.toFixed(1)} marla).`;
  if (!(budget > 0)) {
    return `${plotText} No budget was entered, so the design cannot be checked against a construction budget. Add a budget to receive a feasibility estimate.`;
  }

  // Approximate Punjab planning rates used by the image-generation prompt, per marla of covered area.
  const isLuxury = String(context.designStyle || '').toLowerCase().includes('luxury');
  const lowRate = floors > 1 ? 2400000 : isLuxury ? 1400000 : 1200000;
  const highRate = floors > 1 ? 2400000 : isLuxury ? 1500000 : 1300000;
  const minAffordableMarla = budget / highRate;
  const maxAffordableMarla = budget / lowRate;
  const affordableArea = `${(minAffordableMarla * marlaSqFt).toFixed(0)}–${(maxAffordableMarla * marlaSqFt).toFixed(0)} sq ft (${minAffordableMarla.toFixed(1)}–${maxAffordableMarla.toFixed(1)} marla)`;
  const greyStructureMinMarla = budget / 800000;
  const greyStructureMaxMarla = budget / 700000;
  const greyStructureArea = `${(greyStructureMinMarla * marlaSqFt).toFixed(0)}–${(greyStructureMaxMarla * marlaSqFt).toFixed(0)} sq ft (${greyStructureMinMarla.toFixed(1)}–${greyStructureMaxMarla.toFixed(1)} marla)`;
  const rateLabel = floors > 1
    ? 'about PKR 2.4 million per marla for a double-storey house'
    : isLuxury
      ? 'about PKR 1.4–1.5 million per marla for a completed luxury single-storey house'
      : 'about PKR 1.2–1.3 million per marla for a completed simple/modern single-storey house';
  const fitText = plotMarla != null && maxAffordableMarla >= plotMarla
    ? 'At these assumptions, the budget may cover the full plot area if it were all covered, though actual usable covered area depends on the plan and local rules.'
    : 'At these assumptions, the budget is unlikely to finish construction across the full plot area. The design should keep the covered area compact; open plot area can remain uncovered.';
  return `${plotText} Entered budget: PKR ${budget.toLocaleString('en-PK')}. Using the app’s approximate Punjab planning rates, this budget corresponds to about ${affordableArea} of completed covered area (${rateLabel}), or about ${greyStructureArea} at grey-structure stage. ${fitText} The generated concept should use the affordable construction stage and covered area. If the required rooms do not fit, reduce the room requirements or increase the budget. This is a planning estimate, not a contractor quote; city, materials, labor, and site conditions change costs.`;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { minHeight: 58, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3ECE8', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#3E2723', fontSize: 18, fontWeight: '700' }, headerSpacer: { width: 40 },
  content: { flexGrow: 1, padding: 16, justifyContent: 'center' },
  image: { width: '100%', aspectRatio: 3 / 4, backgroundColor: '#F5F1EE', borderRadius: 16 },
  budgetCard: { marginTop: 14, padding: 14, borderRadius: 12, backgroundColor: '#F5F1EE', borderWidth: 1, borderColor: '#E5D9D0' },
  chatButton: { marginTop: 14, minHeight: 50, paddingHorizontal: 16, borderRadius: 12, backgroundColor: '#6D4D35', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  chatButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  budgetTitle: { color: '#3E2723', fontSize: 15, fontWeight: '700', marginBottom: 6 },
  budgetText: { color: '#5D4037', fontSize: 13, lineHeight: 19 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }, arrow: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#6D4D35', alignItems: 'center', justifyContent: 'center' },
  captionBlock: { alignItems: 'center' }, imageTitle: { color: '#3E2723', fontSize: 16, fontWeight: '700' }, counter: { color: '#795548', marginTop: 3, fontSize: 13 },
  thumbnails: { gap: 10, paddingVertical: 16 }, thumbWrap: { width: 90, padding: 4, borderRadius: 10, borderWidth: 1, borderColor: '#E5D9D0', alignItems: 'center' }, selectedThumb: { borderColor: '#6D4D35', borderWidth: 2 }, thumb: { width: 78, height: 78, borderRadius: 7, backgroundColor: '#F5F1EE' }, thumbLabel: { color: '#5D4037', fontSize: 11, paddingTop: 4 },
  loader: { minHeight: 280 }, errorCard: { minHeight: 280, borderRadius: 16, backgroundColor: '#F5F1EE', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }, errorText: { color: '#5D4037', textAlign: 'center', fontSize: 15 },
  caption: { marginTop: 16, color: '#795548', fontSize: 14, lineHeight: 21, textAlign: 'center' },
});
