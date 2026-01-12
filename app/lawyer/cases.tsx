import { useTheme } from '@/contexts/ThemeContext';
import { Cairo_400Regular, Cairo_700Bold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

export default function LawyerCases() {
  const router = useRouter();
  const { isDark, colors } = useTheme();

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-forward" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>قضاياي</Text>
          <Text style={styles.headerSubtitle}>إدارة القضايا</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Empty State */}
      <View style={styles.emptyContainer}>
        <Ionicons name="briefcase-outline" size={80} color={colors.textSecondary} />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          هذه الصفحة قيد التطوير
        </Text>
        <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
          سيتم إضافة إدارة القضايا قريباً
        </Text>
      </View>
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
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: '#1e3a8a',
  },
  backButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    color: '#fff',
    fontFamily: 'Cairo_700Bold',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.9,
    marginTop: 2,
    textAlign: 'center',
    fontFamily: 'Cairo_400Regular',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 24,
    marginTop: 24,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    marginTop: 12,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
  },
});
