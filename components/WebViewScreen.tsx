import { useTheme } from '@/contexts/ThemeContext';
import { API_BASE_URL } from '@/utils/apiConfig';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';

interface WebViewScreenProps {
  url: string;
  title?: string;
  showHeader?: boolean;
  enableWebNavigation?: boolean; // السماح بالتنقل داخل WebView
  customStyles?: any; // custom styles لزر الرجوع
}

export default function WebViewScreen({ 
  url, 
  title, 
  showHeader = true,
  enableWebNavigation = false, // default: رجوع مباشر للـ native
  customStyles
}: WebViewScreenProps) {
  const router = useRouter();
  const webViewRef = useRef<WebView>(null);
  const { isDark, colors } = useTheme();
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        setUserData(JSON.parse(userJson));
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const handleNavigationStateChange = (navState: any) => {
    setCanGoBack(navState.canGoBack);
  };

  const handleGoBack = () => {
    // إذا enableWebNavigation = false، ارجع للـ native مباشرة
    if (!enableWebNavigation) {
      router.back();
      return;
    }
    
    // إذا enableWebNavigation = true، استخدم WebView navigation
    if (canGoBack && webViewRef.current) {
      webViewRef.current.goBack();
    } else {
      router.back();
    }
  };

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      // Handle messages from WebView
      if (data.type === 'NAVIGATE') {
        router.push(data.route);
      } else if (data.type === 'LOGOUT') {
        AsyncStorage.removeItem('user');
        router.replace('/login');
      }
    } catch (error) {
      console.error('Error handling WebView message:', error);
    }
  };

  const handleError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    console.error('WebView error:', nativeEvent);
    setError(`خطأ في تحميل الصفحة: ${nativeEvent.description || 'غير معروف'}`);
    setLoading(false);
  };

  const handleHttpError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    console.error('HTTP error:', nativeEvent);
    
    // تجاهل 404 إذا كانت الصفحة لا تحتاج API
    if (nativeEvent.statusCode === 404 && url.includes('mobile=true')) {
      console.warn('⚠️ Page may not exist on web yet, but trying to load anyway');
      // لا تعرض error للصفحات mobile
      return;
    }
    
    setError(`خطأ HTTP: ${nativeEvent.statusCode} - تأكد من تشغيل الويب`);
    setLoading(false);
  };

  const injectedJavaScript = `
    (function() {
      try {
        // Store user data in localStorage for web app to use
        if (window.ReactNativeWebView) {
          const userData = ${JSON.stringify(userData)};
          localStorage.setItem('user', JSON.stringify(userData));
          localStorage.setItem('isMobileApp', 'true');
          
          // تعيين API URL للويب بشكل dynamic
          localStorage.setItem('API_BASE_URL', '${API_BASE_URL}');
          window.API_BASE_URL = '${API_BASE_URL}';
          
          // تطبيق dark mode
          const isDarkMode = ${isDark};
          localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
          if (isDarkMode) {
            document.documentElement.classList.add('dark');
            document.body.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
            document.body.classList.remove('dark');
          }
          
          console.log('✅ [WebView] Injected user data:', userData);
          console.log('✅ [WebView] Injected API_BASE_URL:', '${API_BASE_URL}');
          console.log('✅ [WebView] Applied dark mode:', isDarkMode);
          
          // Override navigation for mobile
          window.mobileNavigate = function(route) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'NAVIGATE',
              route: route
            }));
          };
          
          // Override logout for mobile
          window.mobileLogout = function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'LOGOUT'
            }));
          };
          
          // إخفاء الـ header/nav من الويب وتطبيق الثيم
          const style = document.createElement('style');
          style.textContent = \`
            /* إخفاء الـ navigation/header */
            header, nav, [role="banner"], .header, .navbar, .nav-header {
              display: none !important;
            }
            /* جعل المحتوى يملأ الشاشة */
            body, html {
              margin: 0 !important;
              padding: 0 !important;
            }
            main, [role="main"], .main-content {
              padding-top: 0 !important;
              margin-top: 0 !important;
            }
            /* تطبيق dark mode colors */
            ${isDark ? `
              html, body {
                background-color: #1f2937 !important;
                color: #f9fafb !important;
              }
              .dark\\:bg-gray-800 {
                background-color: #1f2937 !important;
              }
              .dark\\:text-white {
                color: #f9fafb !important;
              }
            ` : ''}
          \`;
          document.head.appendChild(style);
        } else {
          console.warn('⚠️ [WebView] ReactNativeWebView not found');
        }
      } catch (error) {
        console.error('❌ [WebView] Injection error:', error);
      }
    })();
    true;
  `;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {showHeader && (
        <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          {title && (
            <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
          )}
          <TouchableOpacity 
            onPress={() => webViewRef.current?.reload()} 
            style={styles.reloadButton}
          >
            <Ionicons name="reload" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
      )}

      {/* زر رجوع عائم عند fullscreen */}
      {!showHeader && (
        <TouchableOpacity 
          onPress={handleGoBack}
          style={[styles.floatingBackButton, customStyles, { backgroundColor: colors.card }]}
        >
          <Ionicons name="arrow-back" size={customStyles?.width ? 20 : 24} color={colors.text} />
        </TouchableOpacity>
      )}

      <WebView
        ref={webViewRef}
        source={{ uri: url }}
        style={styles.webview}
        onLoadStart={() => {
          setLoading(true);
          setError(null);
          console.log('WebView loading:', url);
        }}
        onLoadEnd={() => {
          setLoading(false);
          console.log('WebView loaded successfully');
        }}
        onError={handleError}
        onHttpError={handleHttpError}
        onNavigationStateChange={handleNavigationStateChange}
        onMessage={handleMessage}
        injectedJavaScript={injectedJavaScript}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        scalesPageToFit={true}
        mixedContentMode="compatibility"
        allowsBackForwardNavigationGestures={enableWebNavigation}
        // تحسينات الأداء
        cacheEnabled={true}
        cacheMode="LOAD_CACHE_ELSE_NETWORK"
        androidLayerType="hardware"
      />

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={[styles.loadingText, { color: colors.text }]}>جاري التحميل...</Text>
        </View>
      )}

      {error && (
        <View style={[styles.errorContainer, { backgroundColor: colors.background }]}>
          <Ionicons name="alert-circle" size={64} color="#ef4444" />
          <Text style={[styles.errorTitle, { color: colors.text }]}>خطأ في الاتصال</Text>
          <Text style={[styles.errorMessage, { color: colors.textSecondary }]}>{error}</Text>
          <Text style={[styles.errorUrl, { color: colors.textSecondary }]}>URL: {url}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setError(null);
              webViewRef.current?.reload();
            }}
          >
            <Text style={styles.retryButtonText}>إعادة المحاولة</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.backButtonError, { backgroundColor: colors.card }]}
            onPress={() => router.back()}
          >
            <Text style={[styles.backButtonErrorText, { color: colors.text }]}>رجوع</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 30, // إضافة padding لتفادي مشكلة راس الصفحة المخفي
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginHorizontal: 16,
  },
  reloadButton: {
    padding: 8,
  },
  webview: {
    flex: 1,
  },
  floatingBackButton: {
    position: 'absolute',
    top: 40, // رفع الزر لفوق من 50 إلى 40
    left: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
  },
  errorContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 24,
  },
  errorUrl: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 24,
    opacity: 0.7,
  },
  retryButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  backButtonError: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  backButtonErrorText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
