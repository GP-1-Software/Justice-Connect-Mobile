import { useTheme } from '@/contexts/ThemeContext';
import { API_BASE_URL } from '@/utils/apiConfig';
import { Cairo_400Regular, Cairo_700Bold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Linking,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface NewsArticle {
  id: number;
  title: string;
  fullContent: string;
  date: string;
  source: string;
  category?: string;
  url?: string;
}

interface PalestinianNewsProps {
  limit?: number;
}

export default function PalestinianNews({ limit = 6 }: PalestinianNewsProps) {
  const { colors, isDark } = useTheme();
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
  });

  useEffect(() => {
    fetchNews();
  }, [limit]);

  const fetchNews = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE_URL}/api/news?limit=${limit}`);
      
      if (!response.ok) {
        setError('فشل في الاتصال بالخادم');
        return;
      }
      
      const data = await response.json();

      if (data.success && (data.news || data.data)) {
        const newsArray = data.news || data.data || [];
        setNews(newsArray);
      } else {
        setError('لا توجد أخبار متاحة');
        setNews([]);
      }
    } catch (err) {
      setError('حدث خطأ في تحميل الأخبار');
      setNews([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchNews();
    setRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const openURL = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      }
    } catch (error) {
      console.error('Error opening URL:', error);
    }
  };

  if (!fontsLoaded) {
    return null;
  }

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.card }]}>
        <View style={styles.header}>
          <Ionicons name="newspaper" size={24} color="#2563eb" />
          <Text style={[styles.title, { color: colors.text }]}>أخبار القضاء الفلسطيني</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={[styles.loadingText, { color: colors.textSecondary, fontFamily: 'Cairo_400Regular' }]}>
            جاري تحميل الأخبار...
          </Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: colors.card }]}>
        <View style={styles.header}>
          <Ionicons name="newspaper" size={24} color="#2563eb" />
          <Text style={[styles.title, { color: colors.text }]}>أخبار القضاء الفلسطيني</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { fontFamily: 'Cairo_400Regular' }]}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
            <Text style={[styles.retryButtonText, { fontFamily: 'Cairo_700Bold' }]}>إعادة المحاولة</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.card }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="newspaper" size={24} color="#2563eb" />
          <Text style={[styles.title, { color: colors.text }]}>أخبار القضاء الفلسطيني</Text>
        </View>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
          disabled={refreshing}
        >
          <Text style={[styles.refreshButtonText, { fontFamily: 'Cairo_700Bold' }]}>تحديث</Text>
          <Ionicons
            name="refresh"
            size={16}
            color="#fff"
            style={refreshing ? styles.rotating : undefined}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.newsList}
        showsVerticalScrollIndicator={true}
        nestedScrollEnabled={true}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={['#2563eb']} />
        }
      >
        {news.map((article) => {
          const isExpanded = expandedId === article.id;
          return (
            <View
              key={article.id}
              style={[
                styles.newsCard,
                { backgroundColor: isDark ? '#1f2937' : '#f9fafb', borderColor: colors.border },
              ]}
            >
              {/* Category Badge */}
              {article.category && (
                <View style={styles.categoryBadge}>
                  <Ionicons name="pricetag" size={12} color="#2563eb" />
                  <Text style={[styles.categoryText, { fontFamily: 'Cairo_700Bold' }]}>
                    {article.category}
                  </Text>
                </View>
              )}

              {/* Title */}
              <Text style={[styles.newsTitle, { color: colors.text }]}>{article.title}</Text>

              {/* Date and Source */}
              <View style={styles.metadata}>
                <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
                <Text style={[styles.metadataText, { color: colors.textSecondary, fontFamily: 'Cairo_400Regular' }]}>
                  {formatDate(article.date)}
                </Text>
                <Text style={[styles.separator, { color: colors.textSecondary }]}>•</Text>
                <Text
                  style={[styles.metadataText, { color: colors.textSecondary, fontFamily: 'Cairo_400Regular' }]}
                  numberOfLines={1}
                >
                  {article.source}
                </Text>
              </View>

              {/* Expanded Content */}
              {isExpanded && (
                <View style={[styles.expandedContent, { borderTopColor: colors.border }]}>
                  <Text style={[styles.fullContent, { color: colors.text, fontFamily: 'Cairo_400Regular' }]}>
                    {article.fullContent}
                  </Text>
                </View>
              )}

              {/* Buttons */}
              <View style={styles.buttonsRow}>
                <TouchableOpacity
                  style={styles.readMoreButton}
                  onPress={() => setExpandedId(isExpanded ? null : article.id)}
                >
                  <Text style={[styles.readMoreButtonText, { fontFamily: 'Cairo_700Bold' }]}>
                    {isExpanded ? 'إخفاء' : 'اقرأ المزيد'}
                  </Text>
                </TouchableOpacity>

                {article.url && (
                  <TouchableOpacity
                    style={[styles.sourceButton, { backgroundColor: isDark ? '#374151' : '#e5e7eb' }]}
                    onPress={() => openURL(article.url!)}
                  >
                    <Text
                      style={[
                        styles.sourceButtonText,
                        { color: colors.text, fontFamily: 'Cairo_700Bold' },
                      ]}
                    >
                      المصدر
                    </Text>
                    <Ionicons name="open-outline" size={14} color={colors.text} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}

        {news.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="newspaper-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary, fontFamily: 'Cairo_400Regular' }]}>
              لا توجد أخبار متاحة حالياً
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  refreshButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  refreshButtonText: {
    color: '#fff',
    fontSize: 12,
  },
  rotating: {
    // Note: Animation would need to be implemented separately
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  newsList: {
    maxHeight: 1000,
  },
  newsCard: {
    borderRadius: 12,
    borderWidth: 2,
    padding: 12,
    marginBottom: 12,
  },
  categoryBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#dbeafe',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  categoryText: {
    color: '#1e40af',
    fontSize: 10,
  },
  newsTitle: {
    fontSize: 15,
    marginBottom: 8,
    lineHeight: 22,
    fontFamily: 'Cairo_700Bold',
  },
  metadata: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  metadataText: {
    fontSize: 11,
  },
  separator: {
    fontSize: 11,
  },
  expandedContent: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginBottom: 12,
  },
  fullContent: {
    fontSize: 13,
    lineHeight: 20,
  },
  buttonsRow: {
    flexDirection: 'row-reverse',
    gap: 8,
    justifyContent: 'center',
  },
  readMoreButton: {
    flex: 1,
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  readMoreButtonText: {
    color: '#fff',
    fontSize: 12,
  },
  sourceButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  sourceButtonText: {
    fontSize: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    textAlign: 'center',
  },
});
