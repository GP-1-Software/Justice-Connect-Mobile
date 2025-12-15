import { useTheme } from '@/contexts/ThemeContext';
import { Cairo_400Regular, Cairo_700Bold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { WebView } from 'react-native-webview';

const { width } = Dimensions.get('window');

interface Legislation {
  id: string;
  title: string;
  category: string;
  downloadDate: string;
  hasPdf: boolean;
  pdfUrl: string;
}

export default function LegislationPage() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [legislations, setLegislations] = useState<Legislation[]>([]);
  const [filteredLegislations, setFilteredLegislations] = useState<Legislation[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [currentPdfUrl, setCurrentPdfUrl] = useState('');
  const [currentPdfTitle, setCurrentPdfTitle] = useState('');
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showErrorMessage, setShowErrorMessage] = useState(false);
  const [messageText, setMessageText] = useState('');
  const scrollY = useRef(new Animated.Value(0)).current;
  const [isFiltersSticky, setIsFiltersSticky] = useState(false);
  const [webViewError, setWebViewError] = useState(false);

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
  });

  useEffect(() => {
    loadLegislations();
  }, []);

  useEffect(() => {
    filterLegislations();
  }, [searchTerm, selectedCategory, legislations]);

  const showSuccess = (text: string) => {
    setMessageText(text);
    setShowSuccessMessage(true);
    setTimeout(() => setShowSuccessMessage(false), 3000);
  };

  const showError = (text: string) => {
    setMessageText(text);
    setShowErrorMessage(true);
    setTimeout(() => setShowErrorMessage(false), 3000);
  };

  const loadLegislations = async () => {
    try {
      // تحميل البيانات من ملف metadata.json
      const metadata = require('../../public/legislation/metadata.json');
      
      // تحويل البيانات إلى الصيغة المطلوبة مع استخدام الروابط الخارجية الأصلية
      const legislationsData: Legislation[] = metadata.map((item: any) => ({
        id: item.id.toString(),
        title: item.title,
        category: item.category,
        downloadDate: item.downloadDate,
        hasPdf: item.hasPdf,
        // استخدام الرابط الخارجي الأصلي من metadata
        pdfUrl: item.pdfUrl,
      }));

      setLegislations(legislationsData);
      setFilteredLegislations(legislationsData);
      setLoading(false);
      setRefreshing(false);
    } catch (error) {
      console.error('Error loading legislations:', error);
      showError('فشل تحميل التشريعات');
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterLegislations = () => {
    let filtered = legislations;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter((leg) => leg.category === selectedCategory);
    }

    if (searchTerm) {
      filtered = filtered.filter((leg) => leg.title.toLowerCase().includes(searchTerm.toLowerCase()));
    }

    setFilteredLegislations(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadLegislations();
  };

  const categories = [...new Set(legislations.map((leg) => leg.category))];

  const openPDF = async (pdfUrl: string) => {
    try {
      const supported = await Linking.canOpenURL(pdfUrl);
      if (supported) {
        await Linking.openURL(pdfUrl);
      } else {
        showError('لا يمكن فتح الرابط');
      }
    } catch (error) {
      showError('حدث خطأ أثناء فتح الملف');
    }
  };

  const viewPDFInModal = (pdfUrl: string, title: string) => {
    setCurrentPdfUrl(pdfUrl);
    setCurrentPdfTitle(title);
    setWebViewError(false);
    setPdfModalOpen(true);
  };

  const closePDFModal = () => {
    setPdfModalOpen(false);
    setCurrentPdfUrl('');
    setCurrentPdfTitle('');
    setWebViewError(false);
  };

  const handleScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    setIsFiltersSticky(offsetY > 80);
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={[styles.loadingText, { color: colors.text }]}>جاري تحميل التشريعات...</Text>
      </View>
    );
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
          <View style={styles.headerIcon}>
            <Ionicons name="document-text" size={24} color="#2563eb" />
          </View>
          <Text style={styles.headerTitle}>التشريعات الفلسطينية</Text>
          <Text style={styles.headerSubtitle}>مكتبة شاملة للقوانين والتشريعات الفلسطينية</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Sticky Filters */}
      {isFiltersSticky && (
        <View
          style={[
            styles.stickyFilters,
            { backgroundColor: colors.background, borderBottomColor: colors.border },
          ]}
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesContainer}>
            <TouchableOpacity
              onPress={() => setSelectedCategory('all')}
              style={[
                styles.categoryButton,
                { backgroundColor: selectedCategory === 'all' ? '#2563eb' : colors.card },
              ]}
            >
              <Text
                style={[
                  styles.categoryButtonText,
                  { color: selectedCategory === 'all' ? '#fff' : colors.text },
                ]}
              >
                الكل ({legislations.length})
              </Text>
            </TouchableOpacity>
            {categories.map((category) => (
              <TouchableOpacity
                key={category}
                onPress={() => setSelectedCategory(category)}
                style={[
                  styles.categoryButton,
                  { backgroundColor: selectedCategory === category ? '#2563eb' : colors.card },
                ]}
              >
                <Text
                  style={[
                    styles.categoryButtonText,
                    { color: selectedCategory === category ? '#fff' : colors.text },
                  ]}
                >
                  {category} ({legislations.filter((leg) => leg.category === category).length})
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563eb']} />}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* Search Bar */}
        <View style={[styles.searchContainer, { backgroundColor: colors.card }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="ابحث عن تشريع..."
            placeholderTextColor={colors.textSecondary}
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
        </View>

        {/* Category Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesContainer}>
          <TouchableOpacity
            onPress={() => setSelectedCategory('all')}
            style={[
              styles.categoryButton,
              { backgroundColor: selectedCategory === 'all' ? '#2563eb' : colors.card },
            ]}
          >
            <Text
              style={[
                styles.categoryButtonText,
                { color: selectedCategory === 'all' ? '#fff' : colors.text },
              ]}
            >
              الكل ({legislations.length})
            </Text>
          </TouchableOpacity>
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              onPress={() => setSelectedCategory(category)}
              style={[
                styles.categoryButton,
                { backgroundColor: selectedCategory === category ? '#2563eb' : colors.card },
              ]}
            >
              <Text
                style={[
                  styles.categoryButtonText,
                  { color: selectedCategory === category ? '#fff' : colors.text },
                ]}
              >
                {category} ({legislations.filter((leg) => leg.category === category).length})
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Results Count */}
        <Text style={[styles.resultsCount, { color: colors.textSecondary }]}>
          عرض {filteredLegislations.length} من {legislations.length} تشريع
        </Text>

        {/* Legislations Grid */}
        {filteredLegislations.length === 0 ? (
          <View style={[styles.emptyContainer, { backgroundColor: colors.card }]}>
            <Ionicons name="document-text-outline" size={64} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>لم يتم العثور على تشريعات</Text>
          </View>
        ) : (
          <View style={styles.legislationsGrid}>
            {filteredLegislations.map((legislation) => (
              <View
                key={legislation.id}
                style={[styles.legislationCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                {/* Icon */}
                <View style={styles.cardIcon}>
                  <Ionicons name="document-text" size={24} color="#2563eb" />
                </View>

                {/* Title */}
                <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={2}>
                  {legislation.title}
                </Text>

                {/* Category */}
                <View style={styles.cardCategory}>
                  <Text style={styles.categoryText}>{legislation.category}</Text>
                </View>

                {/* Date */}
                <View style={styles.cardDate}>
                  <Ionicons name="calendar" size={14} color={colors.textSecondary} />
                  <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                    {new Date(legislation.downloadDate).toLocaleDateString('ar-EG')}
                  </Text>
                </View>

                {/* PDF Buttons */}
                {legislation.hasPdf ? (
                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.viewButton]}
                      onPress={() => openPDF(legislation.pdfUrl)}
                    >
                      <Ionicons name="download-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>تحميل PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.openButton]}
                      onPress={() => openPDF(legislation.pdfUrl)}
                    >
                      <Ionicons name="open-outline" size={16} color="#fff" />
                      <Text style={styles.actionButtonText}>فتح في تبويب</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={[styles.unavailableButton, { backgroundColor: isDark ? '#374151' : '#e5e7eb' }]}>
                    <Text style={[styles.unavailableText, { color: colors.textSecondary }]}>
                      PDF غير متوفر
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* PDF Modal */}
      <Modal visible={pdfModalOpen} animationType="slide" onRequestClose={closePDFModal}>
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          {/* Modal Header */}
          <View style={[styles.modalHeader, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={closePDFModal} style={styles.modalCloseButton}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text }]} numberOfLines={1}>
              {currentPdfTitle}
            </Text>
            <View style={{ width: 40 }} />
          </View>

          {/* PDF Viewer */}
          {webViewError ? (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle-outline" size={64} color="#dc2626" />
              <Text style={[styles.errorTitle, { color: colors.text }]}>
                لا يمكن عرض الملف
              </Text>
              <Text style={[styles.errorDescription, { color: colors.textSecondary }]}>
                هذا الموقع لا يسمح بعرض المحتوى داخل التطبيق
              </Text>
              <TouchableOpacity
                style={styles.openExternalButton}
                onPress={() => {
                  closePDFModal();
                  openPDF(currentPdfUrl);
                }}
              >
                <Ionicons name="open-outline" size={20} color="#fff" />
                <Text style={styles.openExternalText}>فتح في المتصفح</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <WebView
              source={{ uri: currentPdfUrl }}
              style={styles.webView}
              startInLoadingState
              renderLoading={() => (
                <View style={styles.webViewLoading}>
                  <ActivityIndicator size="large" color="#2563eb" />
                  <Text style={[styles.loadingText, { color: colors.text, marginTop: 16 }]}>
                    جاري تحميل الملف...
                  </Text>
                </View>
              )}
              onError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.warn('WebView error: ', nativeEvent);
                setWebViewError(true);
              }}
              onHttpError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.warn('WebView HTTP error: ', nativeEvent);
                setWebViewError(true);
              }}
            />
          )}
        </View>
      </Modal>

      {/* Success Message */}
      {showSuccessMessage && (
        <View style={styles.messageOverlay}>
          <View style={[styles.successMessage, { backgroundColor: isDark ? '#065f46' : '#d1fae5' }]}>
            <Ionicons name="checkmark-circle" size={24} color={isDark ? '#34d399' : '#059669'} />
            <Text style={[styles.messageText, { color: isDark ? '#d1fae5' : '#065f46' }]}>{messageText}</Text>
          </View>
        </View>
      )}

      {/* Error Message */}
      {showErrorMessage && (
        <View style={styles.messageOverlay}>
          <View style={[styles.errorMessage, { backgroundColor: isDark ? '#7f1d1d' : '#fee2e2' }]}>
            <Ionicons name="close-circle" size={24} color={isDark ? '#f87171' : '#dc2626'} />
            <Text style={[styles.messageText, { color: isDark ? '#fee2e2' : '#991b1b' }]}>{messageText}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 24,
    paddingHorizontal: 16,
    backgroundColor: '#1e3a8a',
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    right: 16,
    top: 50,
    padding: 8,
    zIndex: 10,
  },
  headerCenter: {
    alignItems: 'center',
    width: '100%',
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 22,
    color: '#fff',
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#fff',
    opacity: 0.9,
    textAlign: 'center',
    fontFamily: 'Cairo_400Regular',
    paddingHorizontal: 20,
  },
  stickyFilters: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
  },
  searchContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  searchIcon: {
    marginLeft: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  categoriesContainer: {
    marginBottom: 16,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginRight: 8,
  },
  categoryButtonText: {
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
  },
  resultsCount: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
    fontFamily: 'Cairo_400Regular',
  },
  emptyContainer: {
    borderRadius: 16,
    padding: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    marginTop: 16,
    fontFamily: 'Cairo_700Bold',
  },
  legislationsGrid: {
    gap: 12,
  },
  legislationCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 8,
    textAlign: 'right',
    lineHeight: 22,
  },
  cardCategory: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  categoryText: {
    fontSize: 11,
    color: '#2563eb',
    fontFamily: 'Cairo_700Bold',
  },
  cardDate: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
  },
  dateText: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
  },
  cardActions: {
    flexDirection: 'column',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  viewButton: {
    backgroundColor: '#2563eb',
  },
  openButton: {
    backgroundColor: '#dc2626',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
  },
  unavailableButton: {
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  unavailableText: {
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  modalCloseButton: {
    padding: 8,
  },
  modalTitle: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
    marginHorizontal: 8,
  },
  webView: {
    flex: 1,
  },
  webViewLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  errorTitle: {
    fontSize: 20,
    fontFamily: 'Cairo_700Bold',
    marginTop: 16,
    textAlign: 'center',
  },
  errorDescription: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 22,
  },
  openExternalButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 24,
  },
  openExternalText: {
    color: '#fff',
    fontSize: 15,
    fontFamily: 'Cairo_700Bold',
  },
  messageOverlay: {
    position: 'absolute',
    top: 100,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  successMessage: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  errorMessage: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  messageText: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'right',
  },
});
