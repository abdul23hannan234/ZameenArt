import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, StatusBar, Modal, Image, Dimensions } from 'react-native';
import Text from './ThemedText';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../Theme/ThemeProvider";

const { width } = Dimensions.get('window');

const History = ({ navigation }) => {
  const { theme, darkMode } = useTheme();
  const [timeFilter, setTimeFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedDesign, setSelectedDesign] = useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // Demo AI Generated Design History
  // Har design mein 3 images hain:
  // 1 = 2D Architecture / 3D Exterior / 3D Interior according to design
  // User left/right buttons se manually images change kar sakta hai.
  const designHistory = [
    {
      id: '1',
      type: 'Modern',
      designType: '3D Exterior',
      date: '2026-10-06',
      time: '10:25 AM',
      images: [
        'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1000',
        'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=1000',
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000',
      ],
      description:
        'Modern house exterior generated according to client requirements and selected budget.',
      plotSize: '5 Marla',
      rooms: '4 Bedrooms',
      budget: 'PKR 1.25 Crore',
    },
    {
      id: '2',
      type: 'Luxury',
      designType: '3D Interior',
      date: '2026-10-05',
      time: '04:40 PM',
      images: [
        'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1000',
        'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1000',
        'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1000',
      ],
      description:
        'Luxury interior design with elegant furniture, lighting and modern finishing.',
      plotSize: '10 Marla',
      rooms: '5 Bedrooms',
      budget: 'PKR 2.80 Crore',
    },
    {
      id: '3',
      type: 'Simple',
      designType: '2D Architecture',
      date: '2026-10-04',
      time: '12:15 PM',
      images: [
        'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1000',
        'https://images.unsplash.com/photo-1600607688969-a5bfcd646154?w=1000',
        'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1000',
      ],
      description:
        'Simple 2D architectural floor plan prepared according to plot size and room requirements.',
      plotSize: '5 Marla',
      rooms: '3 Bedrooms',
      budget: 'PKR 85 Lakh',
    },
    {
      id: '4',
      type: 'Modern',
      designType: '3D Interior',
      date: '2026-10-03',
      time: '06:30 PM',
      images: [
        'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1000',
        'https://images.unsplash.com/photo-1600210491892-03d54c0aaf87?w=1000',
        'https://images.unsplash.com/photo-1617104678098-de229db51175?w=1000',
      ],
      description:
        'Modern interior concept with clean design, comfortable furniture and warm lighting.',
      plotSize: '7 Marla',
      rooms: '4 Bedrooms',
      budget: 'PKR 1.65 Crore',
    },
    {
      id: '5',
      type: 'Luxury',
      designType: '3D Exterior',
      date: '2026-10-02',
      time: '11:10 AM',
      images: [
        'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=1000',
        'https://images.unsplash.com/photo-1600607688960-e095ff83135c?w=1000',
        'https://images.unsplash.com/photo-1600566753051-3c0b6b1a1d2f?w=1000',
      ],
      description:
        'Luxury exterior with premium elevation, large windows and modern architectural elements.',
      plotSize: '1 Kanal',
      rooms: '6 Bedrooms',
      budget: 'PKR 4.50 Crore',
    },
    {
      id: '6',
      type: 'Simple',
      designType: '3D Exterior',
      date: '2026-09-30',
      time: '03:20 PM',
      images: [
        'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=1000',
        'https://images.unsplash.com/photo-1600566753191-2a0b0b2e0a4e?w=1000',
        'https://images.unsplash.com/photo-1600585154202-9a7c7c7c7c7c?w=1000',
      ],
      description:
        'Simple and affordable exterior design generated for a residential property.',
      plotSize: '5 Marla',
      rooms: '3 Bedrooms',
      budget: 'PKR 90 Lakh',
    },
    {
      id: '7',
      type: 'Modern',
      designType: '2D Architecture',
      date: '2026-09-28',
      time: '01:45 PM',
      images: [
        'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1000',
        'https://images.unsplash.com/photo-1600607688969-a5bfcd646154?w=1000',
        'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1000',
      ],
      description:
        'Modern 2D architectural plan including room placement, kitchen, bathrooms and circulation.',
      plotSize: '8 Marla',
      rooms: '4 Bedrooms',
      budget: 'PKR 1.75 Crore',
    },
    {
      id: '8',
      type: 'Luxury',
      designType: '3D Interior',
      date: '2026-09-26',
      time: '05:15 PM',
      images: [
        'https://images.unsplash.com/photo-1618220179428-22790b461013?w=1000',
        'https://images.unsplash.com/photo-1615529162924-f8605388461d?w=1000',
        'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1000',
      ],
      description:
        'Premium luxury interior concept with sophisticated colors and high-end furniture.',
      plotSize: '10 Marla',
      rooms: '5 Bedrooms',
      budget: 'PKR 3.10 Crore',
    },
    {
      id: '9',
      type: 'Simple',
      designType: '2D Architecture',
      date: '2026-09-24',
      time: '09:35 AM',
      images: [
        'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1000',
        'https://images.unsplash.com/photo-1600607688969-a5bfcd646154?w=1000',
        'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1000',
      ],
      description:
        'Simple floor plan designed for practical use and efficient space management.',
      plotSize: '4 Marla',
      rooms: '3 Bedrooms',
      budget: 'PKR 70 Lakh',
    },
    {
      id: '10',
      type: 'Modern',
      designType: '3D Exterior',
      date: '2026-09-20',
      time: '02:50 PM',
      images: [
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000',
        'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1000',
        'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=1000',
      ],
      description:
        'Contemporary exterior design with modern elevation and attractive front facade.',
      plotSize: '7 Marla',
      rooms: '4 Bedrooms',
      budget: 'PKR 1.50 Crore',
    },
  ];

  const getDate = (dateString) => {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  const today = new Date(2026, 9, 6);

  const startOfWeek = new Date(today);
  const day = startOfWeek.getDay();
  const difference = day === 0 ? 6 : day - 1;
  startOfWeek.setDate(startOfWeek.getDate() - difference);
  startOfWeek.setHours(0, 0, 0, 0);

  const startOfMonth = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  );
  startOfMonth.setHours(0, 0, 0, 0);

  const filteredHistory = useMemo(() => {
    return designHistory.filter((item) => {
      const itemDate = getDate(item.date);
      let matchesTime = true;
      let matchesType = true;

      if (timeFilter === 'Today') {
        matchesTime =
          item.date === '2026-10-06';
      }

      if (timeFilter === 'This Week') {
        matchesTime = itemDate >= startOfWeek && itemDate <= today;
      }

      if (timeFilter === 'This Month') {
        matchesTime = itemDate >= startOfMonth && itemDate <= today;
      }

      if (typeFilter !== 'All') {
        matchesType = item.type === typeFilter;
      }

      return matchesTime && matchesType;
    });
  }, [timeFilter, typeFilter]);

  const totalDesigns = designHistory.length;

  const simpleCount = designHistory.filter(
    (item) => item.type === 'Simple'
  ).length;

  const modernCount = designHistory.filter(
    (item) => item.type === 'Modern'
  ).length;

  const luxuryCount = designHistory.filter(
    (item) => item.type === 'Luxury'
  ).length;

  const todayCount = designHistory.filter(
    (item) => item.date === '2026-10-06'
  ).length;

  const weekCount = designHistory.filter((item) => {
    const itemDate = getDate(item.date);
    return itemDate >= startOfWeek && itemDate <= today;
  }).length;

  const monthCount = designHistory.filter((item) => {
    const itemDate = getDate(item.date);
    return itemDate >= startOfMonth && itemDate <= today;
  }).length;

  const formatDate = (date) => {
    const [year, month, day] = date.split('-');
    return `${day}-${month}-${year}`;
  };

  const getTypeIcon = (designType) => {
    if (designType === '2D Architecture') {
      return 'map-outline';
    }

    if (designType === '3D Exterior') {
      return 'business-outline';
    }

    return 'home-outline';
  };

  const openDesign = (item) => {
    setSelectedDesign(item);
    setSelectedImageIndex(0);
  };

  const changeSelectedImage = (direction) => {
    if (!selectedDesign || !selectedDesign.images) return;

    const totalImages = selectedDesign.images.length;

    setSelectedImageIndex((currentIndex) => {
      if (direction === 'right') {
        return (currentIndex + 1) % totalImages;
      }

      return (currentIndex - 1 + totalImages) % totalImages;
    });
  };

  const changeCardImage = (itemId, direction) => {
    // Demo cards mein first image se next image automatically show karne ke liye
    // browser/app state use kiya gaya hai.
    const item = designHistory.find((design) => design.id === itemId);

    if (!item) return;

    const currentIndex = item._currentIndex || 0;

    let newIndex;

    if (direction === 'right') {
      newIndex = (currentIndex + 1) % item.images.length;
    } else {
      newIndex =
        (currentIndex - 1 + item.images.length) % item.images.length;
    }

    item._currentIndex = newIndex;

    // Force component update
    setSelectedDesign((currentSelected) =>
      currentSelected ? { ...currentSelected } : null
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, darkMode && { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={darkMode ? "light-content" : "dark-content"}
        backgroundColor={darkMode ? theme.background : "#FFFCFA"}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backButton, darkMode && { backgroundColor: theme.card }]}
            onPress={() => navigation.goBack()}
          >
            <Ionicons
              name="arrow-back"
              size={23}
              color={darkMode ? theme.text : "#6D4D35"}
            />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Design History</Text>

          <View style={styles.headerSpace} />
        </View>

        {/* Intro */}
        <View style={styles.introSection}>
          <Text style={styles.mainTitle}>AI Generated Designs</Text>

          <Text style={styles.subTitle}>
            View and manage your previously generated architectural designs.
          </Text>
        </View>

        {/* Total Designs */}
        <View style={[styles.totalCard, darkMode && { backgroundColor: theme.card }]}>
          <View style={[styles.totalIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
            <Ionicons
              name="sparkles-outline"
              size={27}
              color="#FFFFFF"
            />
          </View>

          <View style={styles.totalTextContainer}>
            <Text style={styles.totalLabel}>Total AI Designs</Text>
            <Text style={styles.totalNumber}>{totalDesigns}</Text>
          </View>

          <View style={styles.totalRight}>
            <Text style={styles.totalSmall}>Generated</Text>
            <Text style={styles.totalSmall}>Designs</Text>
          </View>
        </View>

        {/* Design Type Summary */}
        <Text style={styles.sectionTitle}>Design Types</Text>

        <View style={styles.typeCardsRow}>
          <View style={[styles.typeCard, darkMode && { backgroundColor: theme.card }]}>
            <View
              style={[
                styles.typeIconCircle,
                { backgroundColor: darkMode ? theme.cardMuted : '#F4E8DE' },
              ]}
            >
              <Ionicons
                name="layers-outline"
                size={22}
                color="#6D4D35"
              />
            </View>

            <Text style={styles.typeCardNumber}>{simpleCount}</Text>
            <Text style={styles.typeCardTitle}>Simple</Text>
          </View>

          <View style={[styles.typeCard, darkMode && { backgroundColor: theme.card }]}>
            <View
              style={[
                styles.typeIconCircle,
                { backgroundColor: darkMode ? theme.cardMuted : '#EADDD3' },
              ]}
            >
              <Ionicons
                name="cube-outline"
                size={22}
                color="#6D4D35"
              />
            </View>

            <Text style={styles.typeCardNumber}>{modernCount}</Text>
            <Text style={styles.typeCardTitle}>Modern</Text>
          </View>

          <View style={[styles.typeCard, darkMode && { backgroundColor: theme.card }]}>
            <View
              style={[
                styles.typeIconCircle,
                { backgroundColor: darkMode ? theme.cardMuted : '#F0E2D7' },
              ]}
            >
              <Ionicons
                name="diamond-outline"
                size={22}
                color="#6D4D35"
              />
            </View>

            <Text style={styles.typeCardNumber}>{luxuryCount}</Text>
            <Text style={styles.typeCardTitle}>Luxury</Text>
          </View>
        </View>

        {/* Activity */}
        <Text style={styles.sectionTitle}>Activity Overview</Text>

        <View style={[styles.activityCard, darkMode && { backgroundColor: theme.card }]}>
          <View style={styles.activityItem}>
            <View style={[styles.activityIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Ionicons
                name="today-outline"
                size={20}
                color="#6D4D35"
              />
            </View>

            <View>
              <Text style={styles.activityNumber}>{todayCount}</Text>
              <Text style={styles.activityLabel}>Today</Text>
            </View>
          </View>

          <View style={styles.verticalLine} />

          <View style={styles.activityItem}>
            <View style={[styles.activityIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Ionicons
                name="calendar-outline"
                size={20}
                color="#6D4D35"
              />
            </View>

            <View>
              <Text style={styles.activityNumber}>{weekCount}</Text>
              <Text style={styles.activityLabel}>This Week</Text>
            </View>
          </View>

          <View style={styles.verticalLine} />

          <View style={styles.activityItem}>
            <View style={[styles.activityIcon, darkMode && { backgroundColor: theme.cardMuted }]}>
              <Ionicons
                name="calendar-number-outline"
                size={20}
                color="#6D4D35"
              />
            </View>

            <View>
              <Text style={styles.activityNumber}>{monthCount}</Text>
              <Text style={styles.activityLabel}>This Month</Text>
            </View>
          </View>
        </View>

        {/* Time Filter */}
        <Text style={styles.sectionTitle}>Filter by Time</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContainer}
        >
          {['All', 'Today', 'This Week', 'This Month'].map(
            (filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterButton,
                  darkMode && timeFilter !== filter && { backgroundColor: theme.card, borderColor: theme.border },
                  timeFilter === filter &&
                    styles.activeFilterButton,
                ]}
                onPress={() => setTimeFilter(filter)}
              >
                <Text
                  style={[
                    styles.filterText,
                    darkMode && { color: theme.text },
                    timeFilter === filter &&
                      styles.activeFilterText,
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            )
          )}
        </ScrollView>

        {/* Design Type Filter */}
        <Text style={styles.sectionTitle}>Filter by Design Style</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContainer}
        >
          {['All', 'Simple', 'Modern', 'Luxury'].map(
            (filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterButton,
                  darkMode && typeFilter !== filter && { backgroundColor: theme.card, borderColor: theme.border },
                  typeFilter === filter &&
                    styles.activeFilterButton,
                ]}
                onPress={() => setTypeFilter(filter)}
              >
                <Text
                  style={[
                    styles.filterText,
                    darkMode && { color: theme.text },
                    typeFilter === filter &&
                      styles.activeFilterText,
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            )
          )}
        </ScrollView>

        {/* Designs */}
        <View style={styles.designHeader}>
          <Text style={styles.sectionTitle}>Generated Designs</Text>

          <Text style={styles.resultCount}>
            {filteredHistory.length} Results
          </Text>
        </View>

        {filteredHistory.length === 0 ? (
          <View style={[styles.emptyCard, darkMode && { backgroundColor: theme.card }]}>
            <Ionicons
              name="images-outline"
              size={48}
              color="#A26E4F"
            />

            <Text style={styles.emptyTitle}>
              No Designs Found
            </Text>

            <Text style={styles.emptyText}>
              No AI generated designs match your selected filters.
            </Text>
          </View>
        ) : (
          filteredHistory.map((item) => {
            const currentCardImage =
              item._currentIndex || 0;

            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.designCard, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}
                activeOpacity={0.9}
                onPress={() => openDesign(item)}
              >
                {/* Image Carousel */}
                <View style={styles.cardImageContainer}>
                  <Image
                    source={{
                      uri: item.images[currentCardImage],
                    }}
                    style={styles.designThumbnail}
                  />

                  {/* Left Button */}
                  <TouchableOpacity
                    style={[
                      styles.smallArrowButton,
                      styles.leftArrow,
                    ]}
                    onPress={(event) => {
                      event.stopPropagation();
                      changeCardImage(item.id, 'left');
                    }}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={14}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>

                  {/* Right Button */}
                  <TouchableOpacity
                    style={[
                      styles.smallArrowButton,
                      styles.rightArrow,
                    ]}
                    onPress={(event) => {
                      event.stopPropagation();
                      changeCardImage(item.id, 'right');
                    }}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={14}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>

                  {/* Image Number */}
                  <View style={styles.imageNumberBadge}>
                    <Text style={styles.imageNumberText}>
                      {currentCardImage + 1}/3
                    </Text>
                  </View>
                </View>

                {/* Card Content */}
                <View style={styles.designContent}>
                  <View style={styles.designTopRow}>
                    <View style={styles.designTitleArea}>
                      <Text
                        style={styles.designTitle}
                        numberOfLines={1}
                      >
                        {item.designType}
                      </Text>

                      <View style={styles.designTypeRow}>
                        <Ionicons
                          name={getTypeIcon(item.designType)}
                          size={14}
                          color="#A26E4F"
                        />

                        <Text style={styles.designTypeText}>
                          {item.type}
                        </Text>
                      </View>
                    </View>

                  <View style={[styles.arrowCircle, darkMode && { backgroundColor: theme.cardMuted }]}>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#6D4D35"
                      />
                    </View>
                  </View>

                  <View style={styles.dateRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color="#8A8A8A"
                    />

                    <Text style={styles.dateText}>
                      {formatDate(item.date)}
                    </Text>

                    <Ionicons
                      name="time-outline"
                      size={14}
                      color="#8A8A8A"
                      style={{ marginLeft: 10 }}
                    />

                    <Text style={styles.dateText}>
                      {item.time}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Detail Modal */}
      <Modal
        visible={selectedDesign !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedDesign(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, darkMode && { backgroundColor: theme.background }]}>
            {selectedDesign && (
              <>
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>
                    Design Details
                  </Text>

                  <TouchableOpacity
                    style={[styles.closeIcon, darkMode && { backgroundColor: theme.card }]}
                    onPress={() => setSelectedDesign(null)}
                  >
                    <Ionicons
                      name="close"
                      size={23}
                      color="#6D4D35"
                    />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.modalScrollContent}
                >
                  {/* Main Image Carousel */}
                  <View style={styles.detailImageContainer}>
                    <Image
                      source={{
                        uri: selectedDesign.images[
                          selectedImageIndex
                        ],
                      }}
                      style={styles.detailImage}
                    />

                    {/* Left Arrow */}
                    <TouchableOpacity
                      style={[
                        styles.largeArrowButton,
                        styles.detailLeftArrow,
                      ]}
                      onPress={() =>
                        changeSelectedImage('left')
                      }
                    >
                      <Ionicons
                        name="chevron-back"
                        size={25}
                        color="#FFFFFF"
                      />
                    </TouchableOpacity>

                    {/* Right Arrow */}
                    <TouchableOpacity
                      style={[
                        styles.largeArrowButton,
                        styles.detailRightArrow,
                      ]}
                      onPress={() =>
                        changeSelectedImage('right')
                      }
                    >
                      <Ionicons
                        name="chevron-forward"
                        size={25}
                        color="#FFFFFF"
                      />
                    </TouchableOpacity>

                    {/* Image Count */}
                    <View style={styles.detailImageCounter}>
                      <Text style={styles.detailImageCounterText}>
                        {selectedImageIndex + 1} / 3
                      </Text>
                    </View>
                  </View>

                  {/* Dots */}
                  <View style={styles.dotsContainer}>
                    {selectedDesign.images.map(
                      (_, index) => (
                        <TouchableOpacity
                          key={index}
                          onPress={() =>
                            setSelectedImageIndex(index)
                          }
                          style={[
                            styles.dot,
                            selectedImageIndex === index &&
                              styles.activeDot,
                          ]}
                        />
                      )
                    )}
                  </View>

                  {/* Title */}
                  <Text style={styles.detailTitle}>
                    {selectedDesign.designType}
                  </Text>

                  {/* Badge */}
                  <View style={[styles.detailBadge, darkMode && { backgroundColor: theme.cardMuted }]}>
                    <Ionicons
                      name={getTypeIcon(
                        selectedDesign.designType
                      )}
                      size={17}
                      color="#6D4D35"
                    />

                    <Text style={styles.detailBadgeText}>
                      {selectedDesign.type} Design
                    </Text>
                  </View>

                  {/* Description */}
                  <Text style={styles.detailDescription}>
                    {selectedDesign.description}
                  </Text>

                  {/* Information Grid */}
                  <View style={styles.infoGrid}>
                    <View style={[styles.infoBox, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
                      <Ionicons
                        name="color-palette-outline"
                        size={21}
                        color="#A26E4F"
                      />

                      <Text style={styles.infoLabel}>
                        Style
                      </Text>

                      <Text style={styles.infoValue}>
                        {selectedDesign.type}
                      </Text>
                    </View>

                    <View style={[styles.infoBox, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
                      <Ionicons
                        name="layers-outline"
                        size={21}
                        color="#A26E4F"
                      />

                      <Text style={styles.infoLabel}>
                        Design
                      </Text>

                      <Text style={styles.infoValue}>
                        {selectedDesign.designType}
                      </Text>
                    </View>

                    <View style={[styles.infoBox, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
                      <Ionicons
                        name="resize-outline"
                        size={21}
                        color="#A26E4F"
                      />

                      <Text style={styles.infoLabel}>
                        Plot Size
                      </Text>

                      <Text style={styles.infoValue}>
                        {selectedDesign.plotSize}
                      </Text>
                    </View>

                    <View style={[styles.infoBox, darkMode && { backgroundColor: theme.card, borderColor: theme.border }]}>
                      <Ionicons
                        name="bed-outline"
                        size={21}
                        color="#A26E4F"
                      />

                      <Text style={styles.infoLabel}>
                        Rooms
                      </Text>

                      <Text style={styles.infoValue}>
                        {selectedDesign.rooms}
                      </Text>
                    </View>
                  </View>

                  {/* Budget */}
                  <View style={styles.budgetBox}>
                    <View style={styles.budgetIcon}>
                      <Ionicons
                        name="wallet-outline"
                        size={23}
                        color="#FFFFFF"
                      />
                    </View>

                    <View>
                      <Text style={styles.budgetLabel}>
                        Estimated Budget
                      </Text>

                      <Text style={styles.budgetValue}>
                        {selectedDesign.budget}
                      </Text>
                    </View>
                  </View>

                  {/* Generated Date */}
                  <View style={styles.generatedInfo}>
                    <View style={[styles.generatedItem, darkMode && { backgroundColor: theme.card }]}>
                      <Ionicons
                        name="calendar-outline"
                        size={18}
                        color="#6D4D35"
                      />

                      <View>
                        <Text style={styles.generatedLabel}>
                          Generated Date
                        </Text>

                        <Text style={styles.generatedValue}>
                          {formatDate(selectedDesign.date)}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.generatedItem, darkMode && { backgroundColor: theme.card }]}>
                      <Ionicons
                        name="time-outline"
                        size={18}
                        color="#6D4D35"
                      />

                      <View>
                        <Text style={styles.generatedLabel}>
                          Generated Time
                        </Text>

                        <Text style={styles.generatedValue}>
                          {selectedDesign.time}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Close */}
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={() => setSelectedDesign(null)}
                  >
                    <Text style={styles.closeButtonText}>
                      Close
                    </Text>
                  </TouchableOpacity>
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFCFA',
  },

  container: {
    paddingHorizontal: 18,
    paddingBottom: 35,
  },

  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F3E9E1',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#6D4D35',
  },

  headerSpace: {
    width: 42,
  },

  introSection: {
    marginTop: 8,
    marginBottom: 18,
  },

  mainTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#3F3027',
  },

  subTitle: {
    marginTop: 7,
    fontSize: 14,
    lineHeight: 21,
    color: '#858585',
  },

  totalCard: {
    backgroundColor: '#6D4D35',
    borderRadius: 20,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },

  totalIcon: {
    width: 53,
    height: 53,
    borderRadius: 16,
    backgroundColor: '#A26E4F',
    alignItems: 'center',
    justifyContent: 'center',
  },

  totalTextContainer: {
    marginLeft: 14,
    flex: 1,
  },

  totalLabel: {
    color: '#EBDDD3',
    fontSize: 13,
  },

  totalNumber: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 2,
  },

  totalRight: {
    alignItems: 'flex-end',
  },

  totalSmall: {
    color: '#EBDDD3',
    fontSize: 12,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#3F3027',
    marginBottom: 12,
    marginTop: 4,
  },

  typeCardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },

  typeCard: {
    width: '31.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    paddingVertical: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEE5DF',
  },

  typeIconCircle: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },

  typeCardNumber: {
    fontSize: 21,
    fontWeight: '800',
    color: '#3F3027',
  },

  typeCardTitle: {
    marginTop: 2,
    fontSize: 12,
    color: '#888888',
  },

  activityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: '#EEE5DF',
    marginBottom: 24,
  },

  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  activityIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F3E9E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },

  activityNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#3F3027',
  },

  activityLabel: {
    fontSize: 10,
    color: '#8A8A8A',
    marginTop: 1,
  },

  verticalLine: {
    width: 1,
    height: 35,
    backgroundColor: '#E7DED8',
  },

  filterContainer: {
    paddingBottom: 8,
    paddingRight: 10,
  },

  filterButton: {
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: '#F4EFEB',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E8DED6',
  },

  activeFilterButton: {
    backgroundColor: '#6D4D35',
    borderColor: '#6D4D35',
  },

  filterText: {
    fontSize: 13,
    color: '#6D4D35',
    fontWeight: '600',
  },

  activeFilterText: {
    color: '#FFFFFF',
  },

  designHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 17,
  },

  resultCount: {
    fontSize: 12,
    color: '#969696',
    marginBottom: 12,
  },

  designCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 11,
    marginBottom: 13,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#EEE5DF',
  },

  cardImageContainer: {
    width: 92,
    height: 92,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#EDE8E4',
  },

  designThumbnail: {
    width: '100%',
    height: '100%',
  },

  smallArrowButton: {
    position: 'absolute',
    top: '50%',
    marginTop: -12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(61, 43, 32, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  leftArrow: {
    left: 4,
  },

  rightArrow: {
    right: 4,
  },

  imageNumberBadge: {
    position: 'absolute',
    bottom: 5,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 9,
  },

  imageNumberText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },

  designContent: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },

  designTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  designTitleArea: {
    flex: 1,
    paddingRight: 5,
  },

  designTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3F3027',
  },

  designTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 7,
  },

  designTypeText: {
    fontSize: 12,
    color: '#A26E4F',
    marginLeft: 4,
    fontWeight: '600',
  },

  arrowCircle: {
    width: 31,
    height: 31,
    borderRadius: 16,
    backgroundColor: '#F4ECE6',
    alignItems: 'center',
    justifyContent: 'center',
  },

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  dateText: {
    fontSize: 10.5,
    color: '#888888',
    marginLeft: 4,
  },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 35,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEE5DF',
    marginTop: 5,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3F3027',
    marginTop: 12,
  },

  emptyText: {
    textAlign: 'center',
    color: '#888888',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },

  /* Modal */

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },

  modalContainer: {
    backgroundColor: '#FFFCFA',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '92%',
    paddingTop: 8,
  },

  modalHeader: {
    height: 55,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },

  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#3F3027',
  },

  closeIcon: {
    width: 37,
    height: 37,
    borderRadius: 19,
    backgroundColor: '#F3E9E1',
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalScrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 35,
  },

  detailImageContainer: {
    width: '100%',
    height: width * 0.55,
    borderRadius: 19,
    overflow: 'hidden',
    backgroundColor: '#EDE8E4',
    position: 'relative',
  },

  detailImage: {
    width: '100%',
    height: '100%',
  },

  largeArrowButton: {
    position: 'absolute',
    top: '50%',
    marginTop: -23,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(54, 38, 28, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  detailLeftArrow: {
    left: 12,
  },

  detailRightArrow: {
    right: 12,
  },

  detailImageCounter: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 13,
  },

  detailImageCounterText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 8,
  },

  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#D6C9C0',
    marginHorizontal: 4,
  },

  activeDot: {
    width: 20,
    backgroundColor: '#6D4D35',
  },

  detailTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#3F3027',
    marginTop: 5,
  },

  detailBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E9E1',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 15,
    marginTop: 9,
  },

  detailBadgeText: {
    fontSize: 12,
    color: '#6D4D35',
    fontWeight: '700',
    marginLeft: 5,
  },

  detailDescription: {
    color: '#777777',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 13,
  },

  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 17,
  },

  infoBox: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 13,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: '#EEE5DF',
  },

  infoLabel: {
    fontSize: 10,
    color: '#969696',
    marginTop: 6,
  },

  infoValue: {
    fontSize: 13,
    color: '#3F3027',
    fontWeight: '700',
    marginTop: 2,
  },

  budgetBox: {
    backgroundColor: '#6D4D35',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 7,
  },

  budgetIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#A26E4F',
    alignItems: 'center',
    justifyContent: 'center',
  },

  budgetLabel: {
    color: '#EBDDD3',
    fontSize: 11,
    marginLeft: 11,
  },

  budgetValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginLeft: 11,
    marginTop: 2,
  },

  generatedInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
  },

  generatedItem: {
    width: '48%',
    backgroundColor: '#F8F4F1',
    borderRadius: 13,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
  },

  generatedLabel: {
    fontSize: 9,
    color: '#969696',
    marginLeft: 7,
  },

  generatedValue: {
    fontSize: 11,
    color: '#3F3027',
    fontWeight: '700',
    marginLeft: 7,
    marginTop: 2,
  },

  closeButton: {
    height: 48,
    borderRadius: 15,
    backgroundColor: '#6D4D35',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },

  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default History;
