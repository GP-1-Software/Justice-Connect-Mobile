import PalestinianNews from '@/components/PalestinianNews';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Cairo_400Regular, Cairo_700Bold, Cairo_800ExtraBold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
    Animated,
    Dimensions,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const { width } = Dimensions.get('window');

export default function ClientDashboard() {
  const router = useRouter();
  const { isDark, toggleTheme, colors } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [roleDropdownVisible, setRoleDropdownVisible] = useState(false);
  const [sidebarAnim] = useState(new Animated.Value(300));
  const [stats, setStats] = useState({
    activeCases: 0,
    upcomingAppointments: 0,
    unreadMessages: 0,
    unreadNotifications: 0,
  });

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
    Cairo_800ExtraBold,
  });

  const loadStats = async () => {
    if (!userData?.user_id && !userData?.id) {
      console.log('❌ [Stats] No user_id or id found in userData:', userData);
      return;
    }
    
    // استخدام id إذا user_id غير موجود
    const userId = userData?.user_id || userData?.id;
    console.log('🔍 [Stats] Loading stats for user_id:', userId);
    
    try {
      // Fetch active cases
      const { count: activeCases } = await supabase
        .from('cases')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', userId)
        .eq('status', 'active');

      // Fetch upcoming appointments
      const { count: upcomingAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', userId)
        .gte('appointment_date', new Date().toISOString().split('T')[0])
        .in('status', ['pending', 'confirmed']);

      // Fetch unread messages (count where sender is not the client)
      const { count: unreadMessages } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', userId)
        .eq('is_read', false);

      // Fetch unread notifications
      const { count: unreadNotifications, error: notifError } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false);
      
      if (notifError) {
        console.error('❌ [Stats] Error fetching notifications:', notifError);
      }

      setStats({
        activeCases: activeCases || 0,
        upcomingAppointments: upcomingAppointments || 0,
        unreadMessages: unreadMessages || 0,
        unreadNotifications: unreadNotifications || 0,
      });
      
      console.log('📊 [Client Dashboard] Stats loaded:', {
        activeCases: activeCases || 0,
        upcomingAppointments: upcomingAppointments || 0,
        unreadMessages: unreadMessages || 0,
        unreadNotifications: unreadNotifications || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
      setStats({
        activeCases: 0,
        upcomingAppointments: 0,
        unreadMessages: 0,
        unreadNotifications: 0,
      });
    }
  };

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        const user = JSON.parse(userJson);
        
        // Fetch user roles from user_roles table
        const { data: userRoles, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('id_number', user.id_number);
        
        if (!error && userRoles) {
          // Set flags based on roles in user_roles table
          const roles = userRoles.map(r => r.role);
          user.has_lawyer_account = roles.includes('lawyer');
          user.has_client_account = roles.includes('client');
          user.has_court_clerk_account = roles.includes('court_clerk');
          user.has_admin_role = roles.includes('admin');
          user.has_super_admin_role = roles.includes('super_admin');
          
          console.log('👤 [Client Dashboard] User Data:', {
            user_type: user?.user_type,
            role: user?.role,
            has_lawyer_account: user?.has_lawyer_account,
            has_court_clerk_account: user?.has_court_clerk_account,
            has_admin_role: user?.has_admin_role,
            has_super_admin_role: user?.has_super_admin_role,
            all_roles: roles,
          });
        }
        
        setUserData(user);
        console.log('✅ [Client Dashboard] User data loaded successfully');
      } else {
        // No user data, redirect to login
        console.log('❌ [Client Dashboard] No user data found, redirecting to login');
        router.replace('/login');
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      router.replace('/login');
    }
  };

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('user');
      router.replace('/home');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const toggleRoleDropdown = () => {
    setRoleDropdownVisible(!roleDropdownVisible);
  };

  const handleRoleSwitch = (role: string) => {
    setRoleDropdownVisible(false);
    if (role === 'admin') {
      router.push('/admin/dashboard');
    } else if (role === 'lawyer') {
      router.push('/lawyer/dashboard');
    } else if (role === 'court_clerk') {
      router.push('/court-clerk/dashboard');
    }
  };

  const getCurrentDate = () => {
    const date = new Date();
    return date.toLocaleDateString('ar-EG', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    if (userData) {
      loadStats();
      
      // Real-time subscription للإشعارات
      const userId = userData?.user_id || userData?.id;
      console.log('🔔 [Dashboard] Setting up real-time notifications subscription for user:', userId);
      
      const notificationsChannel = supabase
        .channel(`notifications-${userId}-client`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${userId}`,
          },
          (payload: any) => {
            console.log('🔔 [Dashboard] Notification change detected:', payload.eventType);
            // تحديث الإحصائيات فوراً
            loadStats();
          }
        )
        .subscribe((status) => {
          console.log('🔔 [Dashboard] Notifications subscription status:', status);
        });
      
      // Polling كل 3 ثواني كـ backup
      const interval = setInterval(() => {
        loadStats();
      }, 3000);
      
      return () => {
        console.log('🔔 [Dashboard] Cleaning up notifications subscription');
        supabase.removeChannel(notificationsChannel);
        clearInterval(interval);
      };
    }
  }, [userData]);

  useEffect(() => {
    Animated.timing(sidebarAnim, {
      toValue: sidebarVisible ? 0 : 300,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [sidebarVisible]);

  if (!fontsLoaded) {
    return null;
  }

  // Quick Actions من الويب
  const quickActions = [
    {
      icon: 'search',
      title: 'البحث عن محامين',
      gradient: ['#10b981', '#059669'],
      route: '/client/search-lawyers',
    },
    {
      icon: 'calendar',
      title: 'مواعيدي',
      gradient: ['#a855f7', '#9333ea'],
      route: '/client/appointments',
    },
    {
      icon: 'document-text',
      title: 'قضاياي',
      gradient: ['#6366f1', '#4f46e5'],
      route: '/client/cases',
    },
    {
      icon: 'chatbubbles',
      title: 'الرسائل',
      gradient: ['#f97316', '#ea580c'],
      route: '/client/messages',
    },
    {
      icon: 'hardware-chip',
      title: 'المساعد الذكي',
      gradient: ['#06b6d4', '#0891b2'],
      route: '/client/justice-ai',
    },
    {
      icon: 'book',
      title: 'التشريعات',
      gradient: ['#10b981', '#059669'],
      route: '/client/legislation',
    },
  ];

  // Menu items from web ClientSidebar
  const menuItems = [
    { icon: 'home', title: 'لوحة التحكم', route: '/client/dashboard' },
    { icon: 'person', title: 'الملف الشخصي', route: '/client/profile' },
    { icon: 'calendar', title: 'مواعيدي', route: '/client/appointments' },
    { icon: 'briefcase', title: 'قضاياي', route: '/client/cases' },
    { icon: 'document-text', title: 'الفواتير', route: '/client/invoices' },
    { icon: 'receipt', title: 'رسوم المحكمة', route: '/client/court-fees' },
    { icon: 'search', title: 'البحث عن محامين / حجز مواعيد', route: '/client/search-lawyers' },
    { icon: 'chatbubbles', title: 'الرسائل', route: '/client/messages' },
    { icon: 'notifications', title: 'الإشعارات', route: '/client/notifications' },
    { icon: 'hardware-chip', title: 'المساعد الذكي', route: '/client/justice-ai' },
    { icon: 'book', title: 'التشريعات', route: '/client/legislation' },
    { icon: 'help-circle', title: 'الدعم الفني', route: '/client/support' },
    { icon: 'settings', title: 'الإعدادات', route: '/client/settings' },
    { icon: 'log-out', title: 'تسجيل الخروج', route: 'logout', highlight: true },
  ];

  const statsData = [
    {
      icon: 'briefcase',
      label: 'القضايا النشطة',
      value: stats.activeCases,
      bgColor: '#dbeafe',
      iconColor: '#2563eb',
    },
    {
      icon: 'calendar',
      label: 'المواعيد القادمة',
      value: stats.upcomingAppointments,
      bgColor: '#d1fae5',
      iconColor: '#10b981',
    },
    {
      icon: 'chatbubbles',
      label: 'الرسائل غير المقروءة',
      value: stats.unreadMessages,
      bgColor: '#e9d5ff',
      iconColor: '#a855f7',
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <TouchableOpacity style={styles.menuButton} onPress={toggleSidebar}>
          <Ionicons name="menu" size={24} color={colors.text} />
        </TouchableOpacity>
        
        {/* Role Dropdown - Multi-role support */}
        <View style={styles.headerCenter}>
          {(userData?.user_type === 'client' && (userData?.has_lawyer_account || userData?.has_court_clerk_account || userData?.has_admin_role || userData?.has_super_admin_role)) || 
           (userData?.user_type === 'lawyer' && (userData?.has_client_account || userData?.has_court_clerk_account || userData?.has_admin_role || userData?.has_super_admin_role)) ? (
            <TouchableOpacity 
              style={styles.roleDropdownButton} 
              onPress={toggleRoleDropdown}
            >
              <Ionicons name="person" size={16} color={colors.text} style={{ marginLeft: 6 }} />
              <Text style={[styles.roleDropdownText, { color: colors.text }]}>
                {userData?.user_type === 'client' ? 'حساب عميل' : userData?.user_type === 'lawyer' ? 'حساب محامي' : 'موظف قلم محكمة'}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.text} style={{ marginRight: 6 }} />
            </TouchableOpacity>
          ) : (
            <View style={styles.roleFixedButton}>
              <Ionicons name="person" size={16} color={colors.text} style={{ marginLeft: 6 }} />
              <Text style={[styles.roleDropdownText, { color: colors.text }]}>
                {userData?.user_type === 'client' ? 'حساب عميل' : userData?.user_type === 'lawyer' ? 'حساب محامي' : 'موظف قلم محكمة'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[styles.iconButton, { backgroundColor: isDark ? '#374151' : '#f3f4f6', position: 'relative' }]}
            onPress={() => router.push('/client/notifications')}
          >
            <Ionicons name="notifications" size={20} color={colors.text} />
            {/* عدد الإشعارات غير المقروءة */}
            {stats.unreadNotifications > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {stats.unreadNotifications}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconButton, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
            onPress={toggleTheme}
          >
            <Ionicons name={isDark ? 'sunny' : 'moon'} size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Role Dropdown Modal */}
      {roleDropdownVisible && (
        <Modal
          visible={roleDropdownVisible}
          transparent
          animationType="fade"
          onRequestClose={toggleRoleDropdown}
        >
          <Pressable style={styles.dropdownOverlay} onPress={toggleRoleDropdown}>
            <View style={[styles.dropdownMenu, { backgroundColor: colors.card }]}>
              <TouchableOpacity
                style={[styles.dropdownItem, userData?.user_type === 'client' && styles.dropdownItemActive]}
                onPress={() => {
                  setRoleDropdownVisible(false);
                }}
              >
                <Ionicons 
                  name={userData?.user_type === 'client' ? 'checkmark' : 'person'} 
                  size={20} 
                  color={userData?.user_type === 'client' ? '#10b981' : colors.text} 
                />
                <Text style={[styles.dropdownItemText, { color: colors.text }]}>حساب عميل</Text>
              </TouchableOpacity>
              {userData?.has_lawyer_account && (
                <TouchableOpacity
                  style={styles.dropdownItem}
                  onPress={() => handleRoleSwitch('lawyer')}
                >
                  <Ionicons name="briefcase" size={20} color={colors.text} />
                  <Text style={[styles.dropdownItemText, { color: colors.text }]}>حساب محامي</Text>
                </TouchableOpacity>
              )}
              {userData?.has_court_clerk_account && (
                <TouchableOpacity
                  style={styles.dropdownItem}
                  onPress={() => handleRoleSwitch('court_clerk')}
                >
                  <Ionicons name="document" size={20} color={colors.text} />
                  <Text style={[styles.dropdownItemText, { color: colors.text }]}>موظف قلم محكمة</Text>
                </TouchableOpacity>
              )}
              {userData?.role === 'admin' && (
                <TouchableOpacity
                  style={styles.dropdownItem}
                  onPress={() => handleRoleSwitch('admin')}
                >
                  <Ionicons name="shield" size={20} color={colors.text} />
                  <Text style={[styles.dropdownItemText, { color: colors.text }]}>مسؤول</Text>
                </TouchableOpacity>
              )}
            </View>
          </Pressable>
        </Modal>
      )}

      {/* Sidebar */}
      <Modal
        visible={sidebarVisible}
        transparent
        animationType="none"
        onRequestClose={toggleSidebar}
      >
        <Pressable style={styles.overlay} onPress={toggleSidebar}>
          <Animated.View
            style={[
              styles.sidebar,
              {
                backgroundColor: isDark ? '#1f2937' : '#ffffff',
                transform: [{ translateX: sidebarAnim }],
              },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <View style={[styles.sidebarHeader, { borderBottomColor: isDark ? '#374151' : '#e5e7eb' }]}>
              <Text style={[styles.sidebarTitle, { color: colors.text }]}>قائمة العميل</Text>
            </View>
            <ScrollView style={styles.sidebarContent}>
              {menuItems.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.menuItem,
                    item.highlight && styles.menuItemHighlight,
                    { backgroundColor: item.highlight ? '#ef4444' : 'transparent' },
                  ]}
                  onPress={() => {
                    toggleSidebar();
                    if (item.route === 'logout') {
                      handleLogout();
                    } else {
                      router.push(item.route as any);
                    }
                  }}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={20}
                    color={item.highlight ? '#fff' : colors.text}
                  />
                  <Text style={[
                    styles.menuItemText, 
                    { color: item.highlight ? '#fff' : colors.text }
                  ]}>
                    {item.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </Pressable>
      </Modal>

      <ScrollView style={styles.content}>
        {/* Welcome Banner */}
        <LinearGradient
          colors={['#2563eb', '#06b6d4']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.banner}
        >
          <View style={styles.bannerContent}>
            <View style={styles.bannerLeft}>
              <View style={styles.bannerTitleContainer}>
                <Text style={styles.bannerTitle}>
                  مرحباً، {userData?.first_name} {userData?.last_name}
                </Text>
              </View>
              <Text style={styles.bannerSubtitle}>
                إليك ملخص شامل لحسابك القانوني اليوم
              </Text>
            </View>
            <View style={styles.bannerRight}>
              <Text style={styles.dateLabel}>اليوم</Text>
              <Text style={styles.dateText}>{getCurrentDate()}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          {statsData.map((stat, index) => (
            <View
              key={index}
              style={[styles.statCard, { backgroundColor: colors.card }]}
            >
              <View style={styles.statContent}>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                  {stat.label}
                </Text>
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {stat.value}
                </Text>
              </View>
              <View style={[styles.statIcon, { backgroundColor: stat.bgColor }]}>
                <Ionicons name={stat.icon as any} size={24} color={stat.iconColor} />
              </View>
            </View>
          ))}
        </View>

        {/* Quick Actions */}
        <View style={[styles.quickActionsCard, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>الإجراءات السريعة</Text>
            <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
              الوصول السريع إلى الخدمات الأكثر استخداماً
            </Text>
          </View>
          <View style={styles.actionsGrid}>
            {quickActions.map((action, index) => (
              <TouchableOpacity
                key={index}
                style={styles.actionButton}
                onPress={() => action.route && router.push(action.route as any)}
              >
                <LinearGradient
                  colors={action.gradient as any}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionGradient}
                >
                  <Ionicons name={action.icon as any} size={20} color="#fff" />
                  <Text style={styles.actionText}>{action.title}</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Palestinian Judiciary News */}
        <PalestinianNews limit={50} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 50 : 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  menuButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  roleDropdownButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  roleFixedButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  roleDropdownText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 90 : 80,
  },
  dropdownMenu: {
    minWidth: 200,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  dropdownItemActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  dropdownItemText: {
    fontSize: 15,
    fontFamily: 'Cairo_400Regular',
  },
  headerRight: {
    flexDirection: 'row-reverse',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontFamily: 'Cairo_700Bold',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  sidebar: {
    width: 280,
    height: '100%',
    shadowColor: '#000',
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  sidebarHeader: {
    padding: 20,
    borderBottomWidth: 1,
  },
  sidebarTitle: {
    fontSize: 20,
    fontFamily: 'Cairo_800ExtraBold',
    textAlign: 'right',
  },
  sidebarContent: {
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  menuItemHighlight: {
    marginHorizontal: 12,
    marginVertical: 4,
    borderRadius: 8,
  },
  menuItemText: {
    fontSize: 15,
    fontFamily: 'Cairo_400Regular',
  },
  content: {
    flex: 1,
  },
  banner: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 20,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  bannerContent: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerLeft: {
    flex: 1,
    alignItems: 'flex-end',
  },
  bannerTitleContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 8,
  },
  bannerTitle: {
    fontSize: 22,
    fontFamily: 'Cairo_800ExtraBold',
    color: '#fff',
  },
  bannerSubtitle: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'right',
  },
  bannerRight: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginLeft: 12,
  },
  dateLabel: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  dateText: {
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
    color: '#fff',
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    minWidth: (width - 48) / 2,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  statContent: {
    alignItems: 'flex-end',
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontFamily: 'Cairo_800ExtraBold',
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickActionsCard: {
    marginHorizontal: 16,
    marginBottom: 20,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    marginBottom: 16,
    alignItems: 'flex-end',
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_800ExtraBold',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
  },
  actionsGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 8,
  },
  actionGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    padding: 12,
  },
  actionText: {
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
    color: '#fff',
    textAlign: 'center',
  },
});
