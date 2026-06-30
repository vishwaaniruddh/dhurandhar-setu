import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Import Screens
import SalesAssociateHome from './SalesAssociateHome';
import SalesAssociateProfile from './SalesAssociateProfile';
import SalesAssociateSettings from './SalesAssociateSettings';
import SalesAssociateAbout from './SalesAssociateAbout';
import SalesAssociateLeads from './SalesAssociateLeads';
import SalesAssociatePipeline from './SalesAssociatePipeline';
import SalesAssociateSales from './SalesAssociateSales';
import SalesAssociateTasks from './SalesAssociateTasks';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.75;

type ScreenType = 
  | 'SADashboard' 
  | 'Chat' 
  | 'MyLeads' 
  | 'MyPipeline' 
  | 'MySales' 
  | 'MyTasks' 
  | 'Profile' 
  | 'Settings' 
  | 'About';

const COLORS = {
  bg: '#08090E',
  drawerBg: '#0F1017',
  cardBorder: '#222535',
  primary: '#6366F1',
  primaryGlow: 'rgba(99, 102, 241, 0.12)',
  text: '#F3F4F6',
  textSecondary: '#9CA3AF',
  divider: '#1C1D2A',
  success: '#10B981',
};

interface SalesAssociateDashboardProps {
  user: any;
  token: string | null;
  onLogout: () => void;
  onUpdateUser: (updatedUser: any) => void;
}

export default function SalesAssociateDashboard({ user, token, onLogout, onUpdateUser }: SalesAssociateDashboardProps) {
  const insets = useSafeAreaInsets();
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('SADashboard');
  const [drawerMounted, setDrawerMounted] = useState(false);

  // Animations
  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  const toggleDrawer = (open: boolean) => {
    if (open) {
      setDrawerMounted(true);
      Animated.parallel([
        Animated.timing(drawerAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0.6,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(drawerAnim, {
          toValue: -DRAWER_WIDTH,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setDrawerMounted(false);
      });
    }
  };

  const handleMenuSelect = (screen: ScreenType) => {
    setCurrentScreen(screen);
    toggleDrawer(false);
  };

  // Get Initials for Avatar
  const userInitials = (() => {
    const first = user?.first_name?.[0] || 'V';
    const last = user?.last_name?.[0] || 'Y';
    return (first + last).toUpperCase();
  })();

  // Map Screen Names for Header Title
  const getHeaderTitle = () => {
    switch (currentScreen) {
      case 'SADashboard':
        return 'Sales Associate Dashboard';
      case 'Chat':
        return 'Chat Room';
      case 'MyLeads':
        return 'My Leads';
      case 'MyPipeline':
        return 'My Pipeline';
      case 'MySales':
        return 'My Sales';
      case 'MyTasks':
        return 'My Tasks';
      case 'Profile':
        return 'My Profile';
      case 'Settings':
        return 'Settings';
      case 'About':
        return 'About SAR';
      default:
        return 'Dashboard';
    }
  };

  return (
    <View style={styles.root}>
      {/* Main Screen Content */}
      <View style={[styles.mainContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        {/* Header Bar */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.hamburgerButton}
            onPress={() => toggleDrawer(true)}
            activeOpacity={0.7}
          >
            <View style={styles.hamburgerLine} />
            <View style={[styles.hamburgerLine, { width: 16 }]} />
            <View style={styles.hamburgerLine} />
          </TouchableOpacity>

          <Text style={styles.headerTitle} numberOfLines={1}>{getHeaderTitle()}</Text>

          <TouchableOpacity style={styles.profileAvatar} onPress={() => handleMenuSelect('Profile')}>
            <Text style={styles.avatarText}>{userInitials}</Text>
          </TouchableOpacity>
        </View>

        {/* Dynamic Screen Area */}
        <View style={styles.contentArea}>
          {currentScreen === 'SADashboard' && (
            <SalesAssociateHome onNavigate={handleMenuSelect} user={user} token={token} />
          )}
          {currentScreen === 'Chat' && (
            <PlaceholderScreen 
              title="Chat Workspace" 
              icon="💬" 
              description="Connect with leads, teammates, and managers in real-time."
            />
          )}
          {currentScreen === 'MyLeads' && (
            <SalesAssociateLeads user={user} token={token} />
          )}
          {currentScreen === 'MyPipeline' && (
            <SalesAssociatePipeline user={user} token={token} />
          )}
          {currentScreen === 'MySales' && (
            <SalesAssociateSales user={user} token={token} />
          )}
           {currentScreen === 'MyTasks' && (
             <SalesAssociateTasks user={user} token={token} />
           )}
           {currentScreen === 'Profile' && <SalesAssociateProfile user={user} />}
           {currentScreen === 'Settings' && (
             <SalesAssociateSettings user={user} token={token} onUpdateUser={onUpdateUser} />
           )}
          {currentScreen === 'About' && <SalesAssociateAbout />}
        </View>
      </View>

      {/* Backdrop Drawer Overlay */}
      {drawerMounted && (
        <Animated.View
          style={[
            styles.backdrop,
            {
              opacity: backdropAnim,
            },
          ]}
        >
          <Pressable style={styles.backdropPressable} onPress={() => toggleDrawer(false)} />
        </Animated.View>
      )}

      {/* Sliding Sidebar Drawer */}
      {drawerMounted && (
        <Animated.View
          style={[
            styles.drawer,
            {
              paddingTop: insets.top + 20,
              paddingBottom: insets.bottom + 20,
              transform: [{ translateX: drawerAnim }],
            },
          ]}
        >
          {/* Drawer Header (Tenant and Brand) */}
          <View style={styles.drawerHeader}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoText}>⚡</Text>
            </View>
            <View style={styles.drawerHeaderInfo}>
              <Text style={styles.drawerBrand} numberOfLines={1}>SAR Software Solutions</Text>
              <Text style={styles.drawerSub} numberOfLines={1}>{user?.tenant_name || 'Multitenant System'}</Text>
            </View>
          </View>

          <View style={styles.drawerDivider} />

          {/* Drawer Menu Items */}
          <ScrollView style={styles.drawerMenu} showsVerticalScrollIndicator={false}>
            {/* OVERVIEW Section */}
            <Text style={styles.menuSectionHeader}>OVERVIEW</Text>
            <DrawerItem
              label="SA Dashboard"
              icon="📊"
              active={currentScreen === 'SADashboard'}
              onPress={() => handleMenuSelect('SADashboard')}
            />
            <DrawerItem
              label="Chat"
              icon="💬"
              active={currentScreen === 'Chat'}
              onPress={() => handleMenuSelect('Chat')}
            />

            <View style={styles.menuSpacer} />

            {/* MY WORKSPACE Section */}
            <Text style={styles.menuSectionHeader}>MY WORKSPACE</Text>
            <DrawerItem
              label="My Leads"
              icon="👥"
              active={currentScreen === 'MyLeads'}
              onPress={() => handleMenuSelect('MyLeads')}
            />
            <DrawerItem
              label="My Pipeline"
              icon="📈"
              active={currentScreen === 'MyPipeline'}
              onPress={() => handleMenuSelect('MyPipeline')}
            />
            <DrawerItem
              label="My Sales"
              icon="💰"
              active={currentScreen === 'MySales'}
              onPress={() => handleMenuSelect('MySales')}
            />
            <DrawerItem
              label="My Tasks"
              icon="✅"
              active={currentScreen === 'MyTasks'}
              onPress={() => handleMenuSelect('MyTasks')}
            />
            
            <View style={styles.drawerDivider} />

            {/* Utility Pages */}
            <DrawerItem
              label="Settings"
              icon="⚙️"
              active={currentScreen === 'Settings'}
              onPress={() => handleMenuSelect('Settings')}
            />
            
            <View style={styles.drawerDivider} />
            
            <DrawerItem
              label="Log Out"
              icon="🚪"
              active={false}
              onPress={() => {
                toggleDrawer(false);
                onLogout();
              }}
            />
          </ScrollView>

          <View style={styles.drawerFooter}>
            <Text style={styles.footerText}>User: {user?.first_name} {user?.last_name}</Text>
            <Text style={styles.footerVersion}>v1.0.0 (Beta)</Text>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

// Drawer MenuItem Component
function DrawerItem({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.drawerItem, active && styles.drawerItemActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={styles.drawerItemIcon}>{icon}</Text>
      <Text style={[styles.drawerItemLabel, active && styles.drawerItemLabelActive]}>
        {label}
      </Text>
      {active && <View style={styles.activeDot} />}
    </TouchableOpacity>
  );
}

// Beautiful Premium Placeholder Screen Component
function PlaceholderScreen({
  title,
  icon,
  description,
}: {
  title: string;
  icon: string;
  description: string;
}) {
  return (
    <ScrollView style={styles.placeholderContainer} contentContainerStyle={styles.placeholderContent}>
      <View style={styles.placeholderIconBg}>
        <Text style={styles.placeholderIcon}>{icon}</Text>
      </View>
      <Text style={styles.placeholderTitle}>{title}</Text>
      <Text style={styles.placeholderDesc}>{description}</Text>
      
      {/* Decorative Mock Data Cards */}
      <View style={styles.placeholderGrid}>
        <View style={styles.placeholderCard}>
          <Text style={styles.placeholderCardVal}>Active</Text>
          <Text style={styles.placeholderCardLabel}>Module Status</Text>
        </View>
        <View style={styles.placeholderCard}>
          <Text style={styles.placeholderCardVal}>0</Text>
          <Text style={styles.placeholderCardLabel}>Pending Actions</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  mainContainer: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    backgroundColor: COLORS.bg,
  },
  hamburgerButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  hamburgerLine: {
    width: 22,
    height: 2.5,
    backgroundColor: COLORS.text,
    borderRadius: 2,
    marginVertical: 2.5,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: 0.3,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 10,
  },
  profileAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primaryGlow,
    borderWidth: 1,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  contentArea: {
    flex: 1,
  },
  
  // Drawer Overlay Backdrop
  backdrop: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
    zIndex: 99,
  },
  backdropPressable: {
    flex: 1,
  },
  
  // Slide out Drawer
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: COLORS.drawerBg,
    zIndex: 100,
    borderRightWidth: 1,
    borderRightColor: COLORS.cardBorder,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 16,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  drawerHeaderInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryGlow,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  logoText: {
    fontSize: 18,
  },
  drawerBrand: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  drawerSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  drawerDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 10,
    marginHorizontal: 20,
  },
  drawerMenu: {
    flex: 1,
    paddingHorizontal: 12,
  },
  menuSectionHeader: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
    paddingHorizontal: 12,
    marginTop: 10,
    marginBottom: 6,
  },
  menuSpacer: {
    height: 10,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginVertical: 2,
    position: 'relative',
  },
  drawerItemActive: {
    backgroundColor: COLORS.primaryGlow,
  },
  drawerItemIcon: {
    fontSize: 16,
    marginRight: 12,
  },
  drawerItemLabel: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  drawerItemLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  activeDot: {
    position: 'absolute',
    right: 12,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  drawerFooter: {
    paddingHorizontal: 20,
    marginTop: 10,
  },
  footerText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  footerVersion: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
    fontStyle: 'italic',
  },

  // Placeholder Screen Styling
  placeholderContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  placeholderContent: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    paddingTop: 80,
  },
  placeholderIconBg: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primaryGlow,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  placeholderIcon: {
    fontSize: 32,
  },
  placeholderTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
    textAlign: 'center',
  },
  placeholderDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 32,
  },
  placeholderGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  placeholderCard: {
    width: '47%',
    backgroundColor: COLORS.drawerBg,
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
  },
  placeholderCardVal: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  placeholderCardLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
