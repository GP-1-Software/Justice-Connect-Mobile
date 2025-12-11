import { useTheme } from '@/contexts/ThemeContext';
import { Cairo_400Regular, Cairo_700Bold, Cairo_800ExtraBold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function ClientDashboard() {
  const router = useRouter();
  const { isDark, toggleTheme, colors } = useTheme();
  const [userData, setUserData] = useState<any>(null);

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
        setUserData(user);
      } else {
        // No user data, redirect to login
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

  useEffect(() => {
    loadUserData();
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  const quickActions = [
    {
      icon: 'search',
      title: 'ابحث عن محامي',
      description: 'ابحث عن المحامي المناسب لقضيتك',
      color: '#2563eb',
      route: '/client/search-lawyers',
    },
    {
      icon: 'calendar',
      title: 'مواعيدي',
      description: 'عرض وإدارة مواعيدك',
      color: '#10b981',
      route: '/client/appointments',
    },
    {
      icon: 'document-text',
      title: 'قضاياي',
      description: 'تابع قضاياك الحالية',
      color: '#8b5cf6',
      route: '/client/cases',
    },
    {
      icon: 'chatbubbles',
      title: 'المحادثات',
      description: 'تواصل مع محاميك',
      color: '#06b6d4',
      route: '/client/messages',
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={[styles.themeToggle, { backgroundColor: colors.background }]}
              onPress={toggleTheme}
            >
              <Ionicons
                name={isDark ? 'sunny' : 'moon'}
                size={20}
                color={colors.text}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.logoutButton, { backgroundColor: '#ef4444' }]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.headerLeft}>
            <Text style={[styles.welcomeText, { color: colors.textSecondary }]}>
              مرحباً بك
            </Text>
            <Text style={[styles.userName, { color: colors.text }]}>
              {userData?.first_name} {userData?.last_name}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {/* Welcome Card */}
        <View style={[styles.welcomeCard, { backgroundColor: '#2563eb' }]}>
          <View style={styles.welcomeCardContent}>
            <Ionicons name="person-circle" size={60} color="#fff" />
            <View style={styles.welcomeCardText}>
              <Text style={styles.welcomeCardTitle}>لوحة تحكم العميل</Text>
              <Text style={styles.welcomeCardSubtitle}>
                احصل على استشارات قانونية احترافية
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            الإجراءات السريعة
          </Text>
          <View style={styles.actionsGrid}>
            {quickActions.map((action, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.actionCard, { backgroundColor: colors.card }]}
                onPress={() => {
                  // TODO: Navigate to action route
                  console.log('Navigate to:', action.route);
                }}
              >
                <View style={[styles.actionIcon, { backgroundColor: action.color }]}>
                  <Ionicons name={action.icon as any} size={28} color="#fff" />
                </View>
                <Text style={[styles.actionTitle, { color: colors.text }]}>
                  {action.title}
                </Text>
                <Text style={[styles.actionDescription, { color: colors.textSecondary }]}>
                  {action.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Stats */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            إحصائياتي
          </Text>
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <Ionicons name="document-text" size={32} color="#2563eb" />
              <Text style={[styles.statNumber, { color: colors.text }]}>0</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                قضية نشطة
              </Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <Ionicons name="calendar" size={32} color="#10b981" />
              <Text style={[styles.statNumber, { color: colors.text }]}>0</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                موعد قادم
              </Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <Ionicons name="chatbubbles" size={32} color="#06b6d4" />
              <Text style={[styles.statNumber, { color: colors.text }]}>0</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                رسالة جديدة
              </Text>
            </View>
          </View>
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
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  headerContent: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerRight: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  themeToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerLeft: {
    alignItems: 'flex-end',
  },
  welcomeText: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    marginBottom: 4,
  },
  userName: {
    fontSize: 20,
    fontFamily: 'Cairo_700Bold',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  welcomeCard: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  welcomeCardContent: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 16,
  },
  welcomeCardText: {
    flex: 1,
    alignItems: 'flex-end',
  },
  welcomeCardTitle: {
    fontSize: 24,
    fontFamily: 'Cairo_800ExtraBold',
    color: '#fff',
    marginBottom: 8,
  },
  welcomeCardSubtitle: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    color: '#dbeafe',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: 'Cairo_800ExtraBold',
    marginBottom: 16,
    textAlign: 'right',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    width: '48%',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 6,
    textAlign: 'center',
  },
  actionDescription: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    lineHeight: 18,
  },
  statsGrid: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statNumber: {
    fontSize: 28,
    fontFamily: 'Cairo_800ExtraBold',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
  },
});
