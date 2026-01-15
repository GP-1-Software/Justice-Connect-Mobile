import PalestinianNews from '@/components/PalestinianNews';
import { useTheme } from '@/contexts/ThemeContext';
import { useUnreadCount } from '@/hooks/useNotifications';
import { supabase } from '@/lib/supabase';
import { Cairo_400Regular, Cairo_700Bold, Cairo_800ExtraBold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Dimensions,
    Modal,
    PanResponder,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const { width } = Dimensions.get('window');

export default function LawyerDashboard() {
  const router = useRouter();
  const { isDark, toggleTheme, colors } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [roleDropdownVisible, setRoleDropdownVisible] = useState(false);
  const [sidebarAnim] = useState(new Animated.Value(300));
  const [stats, setStats] = useState({
    totalCases: 0,
    activeCases: 0,
    upcomingAppointments: 0,
    completedCases: 0,
  });

  // PanResponder for swipe gestures
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        // Only activate if horizontal swipe
        return Math.abs(gestureState.dx) > 10 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
      },
      onPanResponderMove: (evt, gestureState) => {
        // Swipe from right to left to open (dx < 0)
        if (!sidebarVisible && gestureState.dx < -50 && evt.nativeEvent.pageX > width - 50) {
          setSidebarVisible(true);
        }
        // Swipe from left to right to close (dx > 0)
        else if (sidebarVisible && gestureState.dx > 50 && evt.nativeEvent.pageX < 280) {
          setSidebarVisible(false);
        }
      },
      onPanResponderRelease: () => {},
    })
  ).current;

  // Get unread notifications count
  const unreadCount = useUnreadCount(userData?.lawyer_id, 'lawyer');

  const loadStats = async () => {
    if (!userData?.lawyer_id) return;
    
    try {
      // Fetch total cases
      const { count: totalCases } = await supabase
        .from('cases')
        .select('*', { count: 'exact', head: true })
        .eq('assigned_lawyer_id', userData.lawyer_id);

      // Fetch active cases
      const { count: activeCases } = await supabase
        .from('cases')
        .select('*', { count: 'exact', head: true })
        .eq('assigned_lawyer_id', userData.lawyer_id)
        .eq('status', 'active');

      // Fetch upcoming appointments
      const { count: upcomingAppointments } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('lawyer_id', userData.lawyer_id)
        .gte('appointment_date', new Date().toISOString().split('T')[0])
        .in('status', ['pending', 'confirmed']);

      // Fetch completed cases (fully executed - based on case_stage)
      const { count: completedCases } = await supabase
        .from('cases')
        .select('*', { count: 'exact', head: true })
        .eq('assigned_lawyer_id', userData.lawyer_id)
        .eq('case_stage', 'fully_executed');

      setStats({
        totalCases: totalCases || 0,
        activeCases: activeCases || 0,
        upcomingAppointments: upcomingAppointments || 0,
        completedCases: completedCases || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
      setStats({
        totalCases: 0,
        activeCases: 0,
        upcomingAppointments: 0,
        completedCases: 0,
      });
    }
  };
  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
    Cairo_800ExtraBold,
  });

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
          
          console.log('👤 [Lawyer Dashboard] User Data:', {
            user_type: user?.user_type,
            role: user?.role,
            has_lawyer_account: user?.has_lawyer_account,
            has_client_account: user?.has_client_account,
            has_court_clerk_account: user?.has_court_clerk_account,
            has_admin_role: user?.has_admin_role,
            has_super_admin_role: user?.has_super_admin_role,
            all_roles: roles,
          });
        }
        
        setUserData(user);
      } else {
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
    } else if (role === 'client') {
      router.push('/client/dashboard');
    } else if (role === 'court_clerk') {
      router.push('/court-clerk/dashboard');
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'صباح الخير';
    if (hour < 18) return 'مساء الخير';
    return 'مساء الخير';
  };

  const getCurrentDate = () => {
    const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const date = new Date();
    return `${days[date.getDay()]}، ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    if (userData) {
      loadStats();
      
      // Real-time subscription للإشعارات
      console.log('🔔 [Lawyer Dashboard] Setting up real-time notifications subscription for user:', userData.lawyer_id);
      
      const notificationsChannel = supabase
        .channel(`notifications-${userData.lawyer_id}-lawyer`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${userData.lawyer_id}`,
          },
          (payload: any) => {
            console.log('🔔 [Lawyer Dashboard] Notification change detected:', payload.eventType);
            // تحديث الإحصائيات فوراً
            loadStats();
          }
        )
        .subscribe((status) => {
          console.log('🔔 [Lawyer Dashboard] Notifications subscription status:', status);
        });
      
      // Polling كل 3 ثواني كـ backup
      const interval = setInterval(() => {
        loadStats();
      }, 3000);
      
      return () => {
        console.log('🔔 [Lawyer Dashboard] Cleaning up notifications subscription');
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

  const quickActions = [
    // الصف الأول
    {
      icon: 'calendar',
      title: 'البحث عن مواعيد',
      gradient: ['#10b981', '#059669'],
      route: '/lawyer/calendar',
    },
    {
      icon: 'document-text',
      title: 'إضافة قضية جديدة',
      gradient: ['#a855f7', '#9333ea'],
      route: '/lawyer/file-case',
    },
    {
      icon: 'person-add',
      title: 'إضافة استشارات',
      gradient: ['#a855f7', '#ec4899'],
      route: '/lawyer/profile?tab=services',
    },
    // الصف الثاني
    {
      icon: 'briefcase',
      title: 'إدارة الاستشارات',
      gradient: ['#3b82f6', '#06b6d4'],
      route: '/lawyer/cases',
    },
    {
      icon: 'book',
      title: 'التشريعات',
      gradient: ['#10b981', '#059669'],
      route: '/lawyer/legislation',
    },
    {
      icon: 'chatbubble-ellipses',
      title: 'الرسائل',
      gradient: ['#f97316', '#ea580c'],
      route: '/lawyer/messages',
    },
  ];

  const menuItems = [
    { icon: 'home', title: 'لوحة التحكم', route: '/lawyer/dashboard' },
    { icon: 'person', title: 'الملف الشخصي', route: '/lawyer/profile' },
    { icon: 'briefcase', title: 'قضاياي', route: '/lawyer/cases' },
    { icon: 'add-circle', title: 'تقديم دعوى جديدة', route: '/lawyer/file-case', highlight: true },
    { icon: 'calendar', title: 'التقويم', route: '/lawyer/calendar' },
    { icon: 'checkmark-done', title: 'إدارة المواعيد', route: '/lawyer/appointments' },
    { icon: 'document-text', title: 'الفواتير', route: '/lawyer/invoices' },
    { icon: 'chatbubbles', title: 'الرسائل', route: '/lawyer/messages' },
    { icon: 'notifications', title: 'الإشعارات', route: '/lawyer/notifications' },
    { icon: 'hardware-chip', title: 'الذكاء القانوني', route: '/lawyer/justice-ai' },
    { icon: 'help-circle', title: 'الدعم الفني', route: '/lawyer/support' },
    { icon: 'settings', title: 'الإعدادات', route: '/lawyer/settings' },
  ];

  const statsData = [
    {
      icon: 'briefcase',
      label: 'إجمالي القضايا',
      value: stats.totalCases,
      bgColor: '#dbeafe',
      iconColor: '#2563eb',
    },
    {
      icon: 'document-text',
      label: 'القضايا النشطة',
      value: stats.activeCases,
      bgColor: '#d1fae5',
      iconColor: '#10b981',
    },
    {
      icon: 'calendar',
      label: 'المواعيد القادمة',
      value: stats.upcomingAppointments,
      bgColor: '#e9d5ff',
      iconColor: '#a855f7',
    },
    {
      icon: 'cash',
      label: 'القضايا المنجزة',
      value: stats.completedCases,
      bgColor: '#fed7aa',
      iconColor: '#f97316',
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]} {...panResponder.panHandlers}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <TouchableOpacity style={styles.menuButton} onPress={toggleSidebar}>
          <Ionicons name="menu" size={24} color={colors.text} />
        </TouchableOpacity>
        
        {/* Role Dropdown - Multi-role support */}
        <View style={styles.headerCenter}>
          {(userData?.user_type === 'lawyer' && (userData?.has_client_account || userData?.has_court_clerk_account || userData?.has_admin_role || userData?.has_super_admin_role)) ||
           (userData?.user_type === 'client' && (userData?.has_lawyer_account || userData?.has_court_clerk_account || userData?.has_admin_role || userData?.has_super_admin_role)) ? (
            <TouchableOpacity 
              style={styles.roleDropdownButton} 
              onPress={toggleRoleDropdown}
            >
              <Ionicons name="person" size={16} color={colors.text} style={{ marginLeft: 6 }} />
              <Text style={[styles.roleDropdownText, { color: colors.text }]}>
                {userData?.user_type === 'lawyer' ? 'حساب محامي' : userData?.user_type === 'client' ? 'حساب عميل' : 'موظف قلم محكمة'}
              </Text>
              <Ionicons name="chevron-down" size={16} color={colors.text} style={{ marginRight: 6 }} />
            </TouchableOpacity>
          ) : (
            <View style={styles.roleFixedButton}>
              <Ionicons name="person" size={16} color={colors.text} style={{ marginLeft: 6 }} />
              <Text style={[styles.roleDropdownText, { color: colors.text }]}>
                {userData?.user_type === 'lawyer' ? 'حساب محامي' : userData?.user_type === 'client' ? 'حساب عميل' : 'موظف قلم محكمة'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[styles.iconButton, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
            onPress={() => router.push('/lawyer/notifications')}
          >
            <Ionicons name="notifications" size={20} color={colors.text} />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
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
                style={[styles.dropdownItem, userData?.user_type === 'lawyer' && styles.dropdownItemActive]}
                onPress={() => {
                  setRoleDropdownVisible(false);
                }}
              >
                <Ionicons 
                  name={userData?.user_type === 'lawyer' ? 'checkmark' : 'briefcase'} 
                  size={20} 
                  color={userData?.user_type === 'lawyer' ? '#10b981' : colors.text} 
                />
                <Text style={[styles.dropdownItemText, { color: colors.text }]}>حساب محامي</Text>
              </TouchableOpacity>
              {userData?.has_client_account && (
                <TouchableOpacity
                  style={styles.dropdownItem}
                  onPress={() => handleRoleSwitch('client')}
                >
                  <Ionicons name="person" size={20} color={colors.text} />
                  <Text style={[styles.dropdownItemText, { color: colors.text }]}>حساب عميل</Text>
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
              {userData?.has_admin_role && (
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
              <Text style={[styles.sidebarTitle, { color: colors.text }]}>قائمة المحامي</Text>
            </View>
            <ScrollView style={styles.sidebarContent}>
              {menuItems.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.menuItem,
                    item.highlight && styles.menuItemHighlight,
                    { backgroundColor: item.highlight ? '#10b981' : 'transparent' },
                  ]}
                  onPress={() => {
                    toggleSidebar();
                    router.push(item.route as any);
                  }}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={20}
                    color={item.highlight ? '#fff' : colors.text}
                  />
                  <Text
                    style={[
                      styles.menuItemText,
                      { color: item.highlight ? '#fff' : colors.text },
                    ]}
                  >
                    {item.title}
                  </Text>
                  {item.highlight && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>جديد</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={[styles.menuItem, styles.logoutItem]} onPress={handleLogout}>
                <Ionicons name="log-out" size={20} color="#ef4444" />
                <Text style={[styles.menuItemText, { color: '#ef4444' }]}>تسجيل الخروج</Text>
              </TouchableOpacity>
            </ScrollView>
          </Animated.View>
        </Pressable>
      </Modal>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {/* Welcome Banner */}
        <LinearGradient
          colors={['#3b82f6', '#2563eb', '#06b6d4'] as any}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.welcomeBanner}
        >
          <View style={styles.bannerContent}>
            <View style={styles.bannerLeft}>
              <View style={styles.greetingRow}>
                <Ionicons name="sparkles" size={20} color="#fff" />
                <Text style={styles.greetingText}>
                  {getGreeting()}, {userData?.first_name || 'محامي'}
                </Text>
              </View>
              <Text style={styles.bannerSubtitle}>
                مرحباً بك في لوحة المحامي. إليك نظرة عامة على أنشطتك اليوم.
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
              اختصارات للوصول السريع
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
        <View style={{ marginTop: 20 }}>
          <PalestinianNews limit={50} />
        </View>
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
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: '#fff',
  },
  notificationBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sidebar: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 280,
    shadowColor: '#000',
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  sidebarHeader: {
    padding: 20,
    borderBottomWidth: 1,
    paddingTop: Platform.OS === 'ios' ? 60 : 50,
  },
  sidebarTitle: {
    fontSize: 20,
    fontFamily: 'Cairo_800ExtraBold',
    textAlign: 'right',
  },
  sidebarContent: {
    flex: 1,
    padding: 8,
  },
  menuItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 4,
    gap: 12,
  },
  menuItemHighlight: {
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  menuItemText: {
    fontSize: 15,
    fontFamily: 'Cairo_700Bold',
    flex: 1,
    textAlign: 'right',
  },
  badge: {
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    color: '#10b981',
    fontSize: 10,
    fontFamily: 'Cairo_700Bold',
  },
  logoutItem: {
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 20,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  welcomeBanner: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  bannerContent: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    gap: 16,
  },
  bannerLeft: {
    flex: 1,
  },
  greetingRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  greetingText: {
    fontSize: 20,
    fontFamily: 'Cairo_800ExtraBold',
    color: '#fff',
  },
  bannerSubtitle: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    color: '#dbeafe',
    lineHeight: 20,
  },
  bannerRight: {
    alignItems: 'flex-end',
  },
  dateLabel: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
    color: '#dbeafe',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
    color: '#fff',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    width: (width - 44) / 2,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statContent: {
    flex: 1,
    alignItems: 'flex-end',
  },
  statLabel: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 26,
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
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_800ExtraBold',
    marginBottom: 4,
    textAlign: 'right',
  },
  cardSubtitle: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionButton: {
    width: '31%',
    height: 80,
    marginBottom: 8,
  },
  actionGradient: {
    flex: 1,
    borderRadius: 8,
    padding: 5,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  actionText: {
    color: '#fff',
    fontSize: 8,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
    lineHeight: 10,
  },
});
