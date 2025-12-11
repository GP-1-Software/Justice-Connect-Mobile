import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Cairo_400Regular, Cairo_700Bold, Cairo_800ExtraBold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function LawyerCases() {
  const router = useRouter();
  const { isDark, toggleTheme, colors } = useTheme();
  const [activeFilter, setActiveFilter] = useState('all');
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null);

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
    Cairo_800ExtraBold,
  });

  useEffect(() => {
    loadUserAndCases();
  }, []);

  const loadUserAndCases = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        const user = JSON.parse(userJson);
        setUserData(user);
        await loadCases(user.lawyer_id);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setLoading(false);
    }
  };

  const loadCases = async (lawyerId: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('cases')
        .select('*')
        .eq('assigned_lawyer_id', lawyerId)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setCases(data || []);
    } catch (error) {
      console.error('Error loading cases:', error);
      setCases([]);
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) {
    return null;
  }

  const filteredCases = activeFilter === 'all' 
    ? cases 
    : cases.filter(c => c.status === activeFilter);

  const filters = [
    { id: 'all', label: 'الكل', count: cases.length },
    { id: 'active', label: 'نشطة', count: cases.filter(c => c.status === 'active').length },
    { id: 'pending', label: 'قيد الانتظار', count: cases.filter(c => c.status === 'pending').length },
    { id: 'completed', label: 'مكتملة', count: cases.filter(c => c.status === 'completed').length },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-forward" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>قضاياي</Text>
        </View>
        <TouchableOpacity
          style={[styles.iconButton, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
          onPress={toggleTheme}
        >
          <Ionicons name={isDark ? 'sunny' : 'moon'} size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.filtersContainer, { backgroundColor: colors.card }]}
        contentContainerStyle={styles.filtersContent}
      >
        {filters.map((filter) => (
          <TouchableOpacity
            key={filter.id}
            style={[
              styles.filterButton,
              activeFilter === filter.id && { backgroundColor: '#2563eb' },
              activeFilter !== filter.id && { backgroundColor: colors.inputBackground },
            ]}
            onPress={() => setActiveFilter(filter.id)}
          >
            <Text
              style={[
                styles.filterText,
                { color: activeFilter === filter.id ? '#fff' : colors.text },
              ]}
            >
              {filter.label}
            </Text>
            <View
              style={[
                styles.badge,
                { backgroundColor: activeFilter === filter.id ? '#fff' : '#2563eb' },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: activeFilter === filter.id ? '#2563eb' : '#fff' },
                ]}
              >
                {filter.count}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>جاري التحميل...</Text>
          </View>
        ) : filteredCases.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Ionicons name="briefcase-outline" size={64} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>لا توجد قضايا</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              ستظهر قضاياك هنا بمجرد إضافتها
            </Text>
          </View>
        ) : (
          <View style={styles.casesList}>
            {filteredCases.map((caseItem) => (
              <TouchableOpacity
                key={caseItem.case_id}
                style={[styles.caseCard, { backgroundColor: colors.card }]}
                onPress={() => console.log('Open case:', caseItem.case_id)}
              >
                <View style={styles.caseHeader}>
                  <Text style={[styles.caseTitle, { color: colors.text }]}>
                    {caseItem.title || 'قضية بدون عنوان'}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          caseItem.status === 'active'
                            ? '#d1fae5'
                            : caseItem.status === 'pending'
                            ? '#fef3c7'
                            : '#dbeafe',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color:
                            caseItem.status === 'active'
                              ? '#10b981'
                              : caseItem.status === 'pending'
                              ? '#f59e0b'
                              : '#2563eb',
                        },
                      ]}
                    >
                      {caseItem.status === 'active'
                        ? 'نشطة'
                        : caseItem.status === 'pending'
                        ? 'قيد الانتظار'
                        : 'مكتملة'}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.caseNumber, { color: colors.textSecondary }]}>
                  رقم القضية: {caseItem.case_number || 'غير محدد'}
                </Text>
                {caseItem.client_name && (
                  <Text style={[styles.clientName, { color: colors.textSecondary }]}>
                    العميل: {caseItem.client_name}
                  </Text>
                )}
                <Text style={[styles.caseDate, { color: colors.textSecondary }]}>
                  آخر تحديث: {new Date(caseItem.updated_at).toLocaleDateString('ar-EG')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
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
  backButton: {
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
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filtersContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filtersContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  filterText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  badge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  badgeText: {
    fontSize: 12,
    fontFamily: 'Cairo_700Bold',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    flex: 1,
    justifyContent: 'center',
  },
  emptyState: {
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: 'Cairo_800ExtraBold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
  },
  casesList: {
    padding: 16,
  },
  caseCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  caseHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  caseTitle: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    flex: 1,
    marginLeft: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Cairo_700Bold',
  },
  caseNumber: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    marginBottom: 4,
  },
  clientName: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    marginBottom: 4,
  },
  caseDate: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
  },
});
