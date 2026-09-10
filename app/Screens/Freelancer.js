import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Image,
  StatusBar,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const Freelancer = ({ navigation }) => {

  // =====================================================
  // PROJECT REQUESTS
  // =====================================================

  const requests = [
    {
      id: '1',
      title: '5 Marla House',
      clientName: 'Ali Raza',
      location: 'Lahore',
      budget: 'PKR 2.5 Lakh',
      time: '10m ago',
      icon: 'home-outline',

      projectType: 'Residential House',
      plotSize: '5 Marla',
      floors: '2 Floors',
      bedrooms: '4 Bedrooms',
      bathrooms: '5 Bathrooms',
      deadline: '25 Days',

      description:
        'Client requires a modern 5 Marla double-storey house design with proper ventilation, parking space, living room, kitchen and modern exterior elevation.',

      requirements:
        'Modern architecture, open kitchen, car porch, drawing room, attached bathrooms and rooftop sitting area.',
    },

    {
      id: '2',
      title: 'Interior Design',
      clientName: 'Sarah Ahmed',
      location: 'DHA, Karachi',
      budget: 'PKR 1.2 Lakh',
      time: '30m ago',
      icon: 'business-outline',

      projectType: 'Interior Design',
      plotSize: '10 Marla House',
      floors: 'Ground Floor',
      bedrooms: '3 Rooms',
      bathrooms: '3 Bathrooms',
      deadline: '15 Days',

      description:
        'Client wants complete interior designing for living room, bedrooms and kitchen with a modern and elegant theme.',

      requirements:
        'Modern furniture placement, ceiling design, wall colors, lighting arrangement and space optimization.',
    },

    {
      id: '3',
      title: 'Modern Villa',
      clientName: 'Usman Khan',
      location: 'Islamabad',
      budget: 'PKR 4.5 Lakh',
      time: '1h ago',
      icon: 'home-outline',

      projectType: 'Luxury Villa',
      plotSize: '1 Kanal',
      floors: '2 Floors',
      bedrooms: '6 Bedrooms',
      bathrooms: '7 Bathrooms',
      deadline: '40 Days',

      description:
        'Client requires a premium modern villa design including exterior elevation, floor planning and landscape concept.',

      requirements:
        'Luxury elevation, swimming pool, lawn, large parking area, servant room, open terrace and modern interior concept.',
    },

    {
      id: '4',
      title: 'Commercial Plaza',
      clientName: 'Hamza Shah',
      location: 'Faisalabad',
      budget: 'PKR 6 Lakh',
      time: '2h ago',
      icon: 'business-outline',

      projectType: 'Commercial',
      plotSize: '2 Kanal',
      floors: '4 Floors',
      bedrooms: 'N/A',
      bathrooms: 'Multiple',
      deadline: '60 Days',

      description:
        'Client needs architectural planning for a commercial plaza including shops, offices, parking and modern front elevation.',

      requirements:
        'Basement parking, shops, office spaces, elevators, emergency exits and modern commercial elevation.',
    },

    {
      id: '5',
      title: 'Landscape Design',
      clientName: 'Ayesha Malik',
      location: 'Rawalpindi',
      budget: 'PKR 90,000',
      time: '3h ago',
      icon: 'leaf-outline',

      projectType: 'Landscape Design',
      plotSize: '1 Kanal',
      floors: 'Outdoor',
      bedrooms: 'N/A',
      bathrooms: 'N/A',
      deadline: '12 Days',

      description:
        'Client requires landscape planning for the front and backyard area of a residential property.',

      requirements:
        'Green lawn, sitting area, pathway, plants, outdoor lights, water feature and modern landscape theme.',
    },
  ];

  // =====================================================
  // STATES
  // =====================================================

  const [showAllRequests, setShowAllRequests] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  // =====================================================
  // VISIBLE REQUESTS
  // =====================================================

  const visibleRequests = showAllRequests
    ? requests
    : requests.slice(0, 3);

  // =====================================================
  // OPEN REQUEST DETAILS
  // =====================================================

  const openRequestDetails = (item) => {
    setSelectedRequest(item);
    setDetailModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>

      <StatusBar
        barStyle="light-content"
        backgroundColor="#3E2723"
      />

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >

        {/* =================================================
                            HEADER
        ================================================= */}

        <View style={styles.header}>

          <View style={styles.headerLeft}>

            <Text style={styles.welcomeText}>
              Good Morning
            </Text>

            <Text style={styles.userName}>
              Mr. Ahmed Khan
            </Text>

            <View style={styles.locationRow}>

              <Ionicons
                name="location-outline"
                size={14}
                color="#D7C9C3"
              />

              <Text style={styles.locationText}>
                Lahore, Pakistan
              </Text>

            </View>

          </View>

          <View style={styles.headerRight}>

            {/* NOTIFICATION */}

            <TouchableOpacity
              style={styles.notificationButton}
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('Notifications')
              }
            >

              <Ionicons
                name="notifications-outline"
                size={22}
                color="#FFFFFF"
              />

              <View style={styles.notificationBadge}>

                <Text style={styles.badgeText}>
                  3
                </Text>

              </View>

            </TouchableOpacity>

            {/* PROFILE */}

            <TouchableOpacity
              style={styles.profileButton}
              activeOpacity={0.7}
            >

              <Image
                source={{
                  uri: 'https://i.pravatar.cc/150?img=12',
                }}
                style={styles.profileImage}
              />

            </TouchableOpacity>

          </View>

        </View>

        {/* =================================================
                        EARNING CARD
        ================================================= */}

        <View style={styles.earningCard}>

          <View>

            <Text style={styles.earningTitle}>
              Earnings This Month
            </Text>

            <Text style={styles.earningAmount}>
              PKR 125,000
            </Text>

            <View style={styles.growthRow}>

              <Ionicons
                name="trending-up"
                size={14}
                color="#438A5E"
              />

              <Text style={styles.growthText}>
                12% from last month
              </Text>

            </View>

          </View>

          {/* VIEW DETAILS */}

          <TouchableOpacity
            style={styles.detailsButton}
            activeOpacity={0.7}
            onPress={() =>
              navigation.navigate('Earning')
            }
          >

            <Text style={styles.detailsText}>
              View Details
            </Text>

            <Ionicons
              name="chevron-forward"
              size={14}
              color="#6D4D35"
            />

          </TouchableOpacity>

        </View>

        {/* =================================================
                            STATS
        ================================================= */}

        <View style={styles.statsContainer}>

          {/* REQUESTS */}

          <View style={styles.statBox}>

            <View style={styles.statIconCircle}>

              <Ionicons
                name="mail-unread-outline"
                size={18}
                color="#6D4D35"
              />

            </View>

            <Text style={styles.statNumber}>
              {requests.length}
            </Text>

            <Text style={styles.statTitle}>
              Requests
            </Text>

          </View>

          <View style={styles.statDivider} />

          {/* ONGOING */}

          <View style={styles.statBox}>

            <View style={styles.statIconCircle}>

              <Ionicons
                name="time-outline"
                size={18}
                color="#6D4D35"
              />

            </View>

            <Text style={styles.statNumber}>
              5
            </Text>

            <Text style={styles.statTitle}>
              Ongoing
            </Text>

          </View>

          <View style={styles.statDivider} />

          {/* COMPLETED */}

          <View style={styles.statBox}>

            <View style={styles.statIconCircle}>

              <Ionicons
                name="checkmark-done-outline"
                size={18}
                color="#6D4D35"
              />

            </View>

            <Text style={styles.statNumber}>
              8
            </Text>

            <Text style={styles.statTitle}>
              Completed
            </Text>

          </View>

        </View>

        {/* =================================================
                        REQUEST SECTION
        ================================================= */}

        <View style={styles.sectionHeader}>

          <View>

            <Text style={styles.sectionTitle}>
              {showAllRequests
                ? 'All Requests'
                : 'Recent Requests'}
            </Text>

            <Text style={styles.sectionSubtitle}>
              Latest project requests from clients
            </Text>

          </View>

          {/* SEE ALL */}

          {requests.length > 3 && (

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() =>
                setShowAllRequests(!showAllRequests)
              }
            >

              <Text style={styles.seeAll}>
                {showAllRequests
                  ? 'Show Less'
                  : 'See All'}
              </Text>

            </TouchableOpacity>

          )}

        </View>

        {/* =================================================
                        REQUEST LIST
        ================================================= */}

        {requests.length > 0 ? (

          visibleRequests.map((item) => (

            <TouchableOpacity
              key={item.id}
              style={styles.requestCard}
              activeOpacity={0.7}
              onPress={() =>
                openRequestDetails(item)
              }
            >

              {/* PROJECT ICON */}

              <View style={styles.projectIcon}>

                <Ionicons
                  name={item.icon}
                  size={24}
                  color="#6D4D35"
                />

              </View>

              {/* REQUEST INFO */}

              <View style={styles.requestInfo}>

                <Text style={styles.projectTitle}>
                  {item.title}
                </Text>

                <Text style={styles.requestClient}>
                  {item.clientName}
                </Text>

                <View style={styles.smallInfoRow}>

                  <Ionicons
                    name="location-outline"
                    size={12}
                    color="#8E817C"
                  />

                  <Text style={styles.clientName}>
                    {item.location}
                  </Text>

                </View>

                <Text style={styles.budget}>
                  {item.budget}
                </Text>

              </View>

              {/* RIGHT SIDE */}

              <View style={styles.requestRight}>

                <Text style={styles.timeText}>
                  {item.time}
                </Text>

                <View style={styles.arrowCircle}>

                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color="#6D4D35"
                  />

                </View>

              </View>

            </TouchableOpacity>

          ))

        ) : (

          // =================================================
          // NO REQUESTS
          // =================================================

          <View style={styles.emptyContainer}>

            <View style={styles.emptyIcon}>

              <Ionicons
                name="file-tray-outline"
                size={33}
                color="#6D4D35"
              />

            </View>

            <Text style={styles.emptyTitle}>
              No Requests Available
            </Text>

            <Text style={styles.emptyText}>
              New project requests will appear here
              when clients send them.
            </Text>

          </View>

        )}

      </ScrollView>

      {/* =====================================================
                      REQUEST DETAIL MODAL
      ===================================================== */}

      <Modal
        visible={detailModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() =>
          setDetailModalVisible(false)
        }
      >

        <View style={styles.modalOverlay}>

          <View style={styles.modalContainer}>

            {/* MODAL HEADER */}

            <View style={styles.modalHeader}>

              <View style={styles.modalHeaderText}>

                <Text style={styles.modalSmallTitle}>
                  PROJECT REQUEST
                </Text>

                <Text style={styles.modalTitle}>
                  {selectedRequest?.title}
                </Text>

              </View>

              <TouchableOpacity
                style={styles.closeButton}
                activeOpacity={0.7}
                onPress={() =>
                  setDetailModalVisible(false)
                }
              >

                <Ionicons
                  name="close"
                  size={21}
                  color="#6D4D35"
                />

              </TouchableOpacity>

            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
            >

              {/* =================================================
                              CLIENT
              ================================================= */}

              <View style={styles.clientBox}>

                <View style={styles.clientAvatar}>

                  <Ionicons
                    name="person-outline"
                    size={22}
                    color="#FFFFFF"
                  />

                </View>

                <View>

                  <Text style={styles.modalClientName}>
                    {selectedRequest?.clientName}
                  </Text>

                  <Text style={styles.modalLocation}>
                    {selectedRequest?.location}
                  </Text>

                </View>

              </View>

              {/* =================================================
                          PROJECT INFORMATION
              ================================================= */}

              <View style={styles.infoGrid}>

                <DetailBox
                  icon="business-outline"
                  title="Project Type"
                  value={selectedRequest?.projectType}
                />

                <DetailBox
                  icon="resize-outline"
                  title="Plot Size"
                  value={selectedRequest?.plotSize}
                />

                <DetailBox
                  icon="layers-outline"
                  title="Floors"
                  value={selectedRequest?.floors}
                />

                <DetailBox
                  icon="bed-outline"
                  title="Bedrooms"
                  value={selectedRequest?.bedrooms}
                />

                <DetailBox
                  icon="water-outline"
                  title="Bathrooms"
                  value={selectedRequest?.bathrooms}
                />

                <DetailBox
                  icon="calendar-outline"
                  title="Deadline"
                  value={selectedRequest?.deadline}
                />

              </View>

              {/* =================================================
                              BUDGET
              ================================================= */}

              <View style={styles.budgetBox}>

                <View>

                  <Text style={styles.modalBudgetLabel}>
                    Client Budget
                  </Text>

                  <Text style={styles.modalBudget}>
                    {selectedRequest?.budget}
                  </Text>

                </View>

                <View style={styles.walletCircle}>

                  <Ionicons
                    name="wallet-outline"
                    size={22}
                    color="#6D4D35"
                  />

                </View>

              </View>

              {/* =================================================
                          DESCRIPTION
              ================================================= */}

              <Text style={styles.detailHeading}>
                Project Description
              </Text>

              <View style={styles.descriptionBox}>

                <Text style={styles.descriptionText}>
                  {selectedRequest?.description}
                </Text>

              </View>

              {/* =================================================
                          REQUIREMENTS
              ================================================= */}

              <Text style={styles.detailHeading}>
                Client Requirements
              </Text>

              <View style={styles.descriptionBox}>

                <Text style={styles.descriptionText}>
                  {selectedRequest?.requirements}
                </Text>

              </View>

              {/* =================================================
                            BUTTONS
              ================================================= */}

              <View style={styles.modalButtons}>

                <TouchableOpacity
                  style={styles.rejectButton}
                  activeOpacity={0.7}
                  onPress={() =>
                    setDetailModalVisible(false)
                  }
                >

                  <Text style={styles.rejectText}>
                    Reject
                  </Text>

                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.acceptButton}
                  activeOpacity={0.7}
                  onPress={() =>
                    setDetailModalVisible(false)
                  }
                >

                  <Ionicons
                    name="checkmark"
                    size={17}
                    color="#FFFFFF"
                  />

                  <Text style={styles.acceptText}>
                    Accept Request
                  </Text>

                </TouchableOpacity>

              </View>

            </ScrollView>

          </View>

        </View>

      </Modal>

    </SafeAreaView>
  );
};


// =========================================================
// DETAIL BOX COMPONENT
// =========================================================

const DetailBox = ({
  icon,
  title,
  value,
}) => {

  return (

    <View style={styles.detailBox}>

      <View style={styles.detailIcon}>

        <Ionicons
          name={icon}
          size={17}
          color="#6D4D35"
        />

      </View>

      <Text style={styles.detailLabel}>
        {title}
      </Text>

      <Text style={styles.detailValue}>
        {value}
      </Text>

    </View>

  );
};


export default Freelancer;


// =========================================================
// STYLES
// =========================================================

const styles = StyleSheet.create({

  safeArea: {
    flex: 1,
    backgroundColor: '#F8F5F3',
  },

  container: {
    flex: 1,
    backgroundColor: '#F8F5F3',
  },

  contentContainer: {
    paddingBottom: 20,
  },


  // =====================================================
  // HEADER
  // =====================================================

  header: {
    backgroundColor: '#3E2723',

    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 36,

    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,

    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  headerLeft: {
    flex: 1,
  },

  welcomeText: {
    color: '#CDBDB7',
    fontSize: 13,
    marginBottom: 3,
  },

  userName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 7,
  },

  locationText: {
    color: '#D7C9C3',
    fontSize: 11,
    marginLeft: 4,
  },

  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },


  // =====================================================
  // NOTIFICATION
  // =====================================================

  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,

    backgroundColor: 'rgba(255,255,255,0.12)',

    justifyContent: 'center',
    alignItems: 'center',

    position: 'relative',
  },

  notificationBadge: {
    position: 'absolute',

    top: -2,
    right: -1,

    minWidth: 17,
    height: 17,

    borderRadius: 9,

    paddingHorizontal: 4,

    backgroundColor: '#6D4D35',

    justifyContent: 'center',
    alignItems: 'center',

    borderWidth: 2,
    borderColor: '#3E2723',
  },

  badgeText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '700',
  },


  // =====================================================
  // PROFILE
  // =====================================================

  profileButton: {
    width: 46,
    height: 46,
    borderRadius: 23,

    padding: 2,

    backgroundColor: '#FFFFFF',

    justifyContent: 'center',
    alignItems: 'center',
  },

  profileImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },


  // =====================================================
  // EARNING CARD
  // =====================================================

  earningCard: {
    backgroundColor: '#FFFFFF',

    marginHorizontal: 18,
    marginTop: -18,

    borderRadius: 18,

    paddingHorizontal: 18,
    paddingVertical: 18,

    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 4,
    },

    shadowOpacity: 0.08,
    shadowRadius: 8,

    elevation: 4,
  },

  earningTitle: {
    color: '#867772',
    fontSize: 11,
    marginBottom: 4,
  },

  earningAmount: {
    color: '#3E2723',
    fontSize: 21,
    fontWeight: '800',
  },

  growthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },

  growthText: {
    color: '#438A5E',
    fontSize: 9,
    marginLeft: 4,
  },

  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',

    paddingHorizontal: 12,
    paddingVertical: 8,

    borderRadius: 10,

    backgroundColor: '#F5EFEC',
  },

  detailsText: {
    color: '#6D4D35',
    fontSize: 10,
    fontWeight: '700',
    marginRight: 3,
  },


  // =====================================================
  // STATS
  // =====================================================

  statsContainer: {
    flexDirection: 'row',

    marginHorizontal: 18,
    marginTop: 17,

    backgroundColor: '#FFFFFF',

    borderRadius: 18,

    paddingVertical: 16,

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 2,
    },

    shadowOpacity: 0.05,
    shadowRadius: 5,

    elevation: 2,
  },

  statBox: {
    flex: 1,
    alignItems: 'center',
  },

  statDivider: {
    width: 1,

    backgroundColor: '#EEE7E4',

    marginVertical: 7,
  },

  statIconCircle: {
    width: 34,
    height: 34,

    borderRadius: 17,

    backgroundColor: '#F3EAE6',

    justifyContent: 'center',
    alignItems: 'center',

    marginBottom: 6,
  },

  statNumber: {
    color: '#3E2723',
    fontSize: 18,
    fontWeight: '800',
  },

  statTitle: {
    color: '#81736E',
    fontSize: 9,
    marginTop: 2,
  },


  // =====================================================
  // SECTION
  // =====================================================

  sectionHeader: {
    marginHorizontal: 20,

    marginTop: 25,
    marginBottom: 12,

    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  sectionTitle: {
    color: '#3E2723',
    fontSize: 16,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: '#968A85',
    fontSize: 9,
    marginTop: 3,
  },

  seeAll: {
    color: '#6D4D35',
    fontSize: 11,
    fontWeight: '800',
  },


  // =====================================================
  // REQUEST CARD
  // =====================================================

  requestCard: {
    backgroundColor: '#FFFFFF',

    marginHorizontal: 18,
    marginBottom: 10,

    padding: 13,

    borderRadius: 16,

    flexDirection: 'row',
    alignItems: 'center',

    shadowColor: '#000',

    shadowOffset: {
      width: 0,
      height: 2,
    },

    shadowOpacity: 0.04,
    shadowRadius: 5,

    elevation: 2,
  },

  projectIcon: {
    width: 50,
    height: 50,

    borderRadius: 14,

    backgroundColor: '#F2E8E4',

    justifyContent: 'center',
    alignItems: 'center',
  },

  requestInfo: {
    flex: 1,
    marginLeft: 12,
  },

  projectTitle: {
    color: '#3E2723',

    fontSize: 13,
    fontWeight: '700',

    marginBottom: 2,
  },

  requestClient: {
    color: '#6D4D35',

    fontSize: 9,
    fontWeight: '600',

    marginBottom: 4,
  },

  smallInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  clientName: {
    color: '#8E817C',

    fontSize: 9,

    marginLeft: 3,
  },
  budget: {
    color: '#6D4D35',
    fontSize: 9,
    fontWeight: '700',
    marginTop: 5,
  },
  requestRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 48,
  },
  timeText: {
    color: '#AAA09C',
    fontSize: 8,
  },
  arrowCircle: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#F6F0ED',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // =====================================================
  // EMPTY REQUESTS
  // =====================================================
  emptyContainer: {
    marginHorizontal: 18,
    backgroundColor: '#FFFFFF',
    paddingVertical: 35,
    paddingHorizontal: 25,
    borderRadius: 18,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: '#F3EAE6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 13,  },
  emptyTitle: {
    color: '#3E2723',
    fontSize: 15,
    fontWeight: '800',
  },
  emptyText: {
    color: '#958984',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 16,
  },
  // =====================================================
  // MODAL
  // ====================================================

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(30,20,17,0.60)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  modalHeaderText: {
    flex: 1,
    paddingRight: 10,
  },
  modalSmallTitle: {
    color: '#A3948E',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  modalTitle: {
    color: '#3E2723',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 3,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3EAE6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // =====================================================
  // CLIENT BOX
  // =====================================================

  clientBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F4F2',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  clientAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#6D4D35',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },
  modalClientName: {
    color: '#3E2723',
    fontSize: 13,
  fontWeight: '800',
  },
  modalLocation: {
    color: '#948680',
    fontSize: 9,
    marginTop: 3,
  },
  // =====================================================
  // DETAIL GRID
  // =====================================================
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  detailBox: {
    width: '48%',
    backgroundColor: '#FAF7F5',
    borderRadius: 13,
    padding: 11,
    marginBottom: 9,
  },
  detailIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EFE4DF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 7,
  },
  detailLabel: {
    color: '#9B8D87',
    fontSize: 8,
  },
  detailValue: {
    color: '#3E2723',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
  },
  // =====================================================
  // BUDGET
  // =====================================================
  budgetBox: {
    backgroundColor: '#6D4D35',
    borderRadius: 15,
    padding: 15,
    marginTop: 5,
    marginBottom: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalBudgetLabel: {
    color: '#DDCFCA',
    fontSize: 9,
  },

  modalBudget: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 3,
  },

  walletCircle: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // =====================================================
  // DESCRIPTION
  // =====================================================

  detailHeading: {
    color: '#3E2723',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 7,
  },

  descriptionBox: {
    backgroundColor: '#F9F6F4',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#6D4D35',
  },
  descriptionText: {
    color: '#71645F',
    fontSize: 9,
    lineHeight: 16,
  },
  // =====================================================
  // MODAL BUTTONS
  // =====================================================
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 3,
   marginBottom: 5,
  },
  rejectButton: {
    flex: 1,
    height: 45,
    borderRadius: 12,

    borderWidth: 1,

    borderColor: '#6D4D35',

    justifyContent: 'center',
    alignItems: 'center',
  },

  rejectText: {
    color: '#6D4D35',

    fontSize: 11,

    fontWeight: '800',
  },

  acceptButton: {
    flex: 1.6,

    height: 45,

    borderRadius: 12,

    backgroundColor: '#6D4D35',

    flexDirection: 'row',

    justifyContent: 'center',
    alignItems: 'center',

    gap: 5,
  },

  acceptText: {
    color: '#FFFFFF',

    fontSize: 11,

    fontWeight: '800',
  },

});