import { useTheme } from '@/contexts/ThemeContext';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';

interface WebViewScreenProps {
  url: string;
  title?: string;
  showHeader?: boolean;
  enableWebNavigation?: boolean; // السماح بالتنقل داخل WebView
  customStyles?: any; // custom styles لزر الرجوع
  customHeader?: React.ReactNode; // Custom header component
  showFloatingLogout?: boolean; // إظهار زر logout العائم (admin/court-clerk فقط)
}

export default function WebViewScreen({ 
  url, 
  title, 
  showHeader = true,
  enableWebNavigation = false, // default: رجوع مباشر للـ native
  customStyles,
  customHeader,
  showFloatingLogout = false // default: مخفي إلا في admin/court-clerk
}: WebViewScreenProps) {
  const router = useRouter();
  const webViewRef = useRef<WebView>(null);
  const { isDark, colors } = useTheme();
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(url);
  const [userData, setUserData] = useState<any>(null);
  const [userDataLoaded, setUserDataLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingTimeout, setLoadingTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    // Cleanup timeout on unmount
    return () => {
      if (loadingTimeout) {
        clearTimeout(loadingTimeout);
      }
    };
  }, [loadingTimeout]);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      // console.log('📱 [WebViewScreen] Loading user data from AsyncStorage...');
      if (userJson) {
        const user = JSON.parse(userJson);
        // Normalize user data - support all ID types
        // CRITICAL: Preserve role and user_type as-is from AsyncStorage
        const normalizedUser = {
          ...user, // Keep ALL original data
          // For admin/super_admin, use admin_id as primary ID
          // For court_clerk, use user_id
          // For lawyer, use lawyer_id
          // For client, use user_id
          id: user.admin_id || user.lawyer_id || user.user_id || user.id,
          user_id: user.user_id || user.admin_id || user.lawyer_id || user.id,
          admin_id: user.admin_id,
          lawyer_id: user.lawyer_id,
          // Ensure role is preserved for admin/super_admin distinction
          role: user.role || user.user_type,
          user_type: user.user_type || user.role,
        };
        setUserData(normalizedUser);
        console.log('✅ [WebViewScreen] User data loaded (summary):', {
          id: normalizedUser.id,
          user_id: normalizedUser.user_id,
          admin_id: normalizedUser.admin_id,
          lawyer_id: normalizedUser.lawyer_id,
          user_type: normalizedUser.user_type,
          role: normalizedUser.role,
          name: normalizedUser.name || `${normalizedUser.first_name} ${normalizedUser.last_name}`
        });
        console.log('📋 [WebViewScreen] Full user data keys:', Object.keys(normalizedUser));
      } else {
        console.warn('⚠️ [WebViewScreen] No user data in AsyncStorage');
      }
    } catch (error) {
      console.error('❌ [WebViewScreen] Error loading user data:', error);
    } finally {
      setUserDataLoaded(true);
      console.log('📱 [WebViewScreen] User data loading complete');
    }
  };

  const handleNavigationStateChange = (navState: any) => {
    setCanGoBack(navState.canGoBack);
    setCurrentUrl(navState.url); // Track current URL
    
    console.log('🌐 [Navigation State]', {
      url: navState.url,
      loading: navState.loading,
      canGoBack: navState.canGoBack,
      canGoForward: navState.canGoForward
    });
    
    // Update loading state based on navigation
    if (navState.loading) {
      setLoading(true);
      setError(null);
      console.log('📱 [Navigation] Page loading...');
    } else {
      setLoading(false);
      console.log('📱 [Navigation] Page loaded!');
    }
    
    // Log navigation changes to detect redirects
    if (navState.url !== url) {
      console.log('🔄 [WebView Navigation] Redirect detected!');
      console.log('   From:', url);
      console.log('   To:', navState.url);
    }
    
    // CRITICAL: حقن userData فوراً لما loading يصير false
    // هذا بيصير قبل ما الـ web app يعمل auth check
    if (!navState.loading && webViewRef.current && userData?.id) {
      console.log('📱 [Navigation] Injecting user data immediately (loading complete)...');
      const immediateInjectionScript = `
        (function() {
          try {
            const mobileUserData = ${JSON.stringify(userData)};
            localStorage.setItem('user', JSON.stringify(mobileUserData));
            localStorage.setItem('isMobileApp', 'true');
            localStorage.setItem('API_BASE_URL', '${API_BASE_URL}');
            localStorage.setItem('theme', ${isDark} ? 'dark' : 'light');
            
            // Apply dark mode
            const isDarkMode = ${isDark};
            if (isDarkMode) {
              document.documentElement.classList.add('dark');
              document.body.classList.add('dark');
            }
            
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'LOG',
                level: 'info',
                message: '✅ [Immediate Inject] User ready: ' + window.location.pathname + ' | ID: ' + mobileUserData.id
              }));
            }
          } catch (e) {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'LOG',
                level: 'error',
                message: '❌ [Immediate Inject] Error: ' + e.message
              }));
            }
          }
        })();
      `;
      webViewRef.current.injectJavaScript(immediateInjectionScript);
    }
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

  const handleLogout = async () => {
    try {
      console.log('🚪 [Logout] Clearing user data...');
      await AsyncStorage.removeItem('user');
      console.log('✅ [Logout] User data cleared');
      router.replace('/home');
    } catch (error) {
      console.error('❌ [Logout] Error:', error);
    }
  };

  // Check if current page is a main dashboard (should show logout instead of back)
  // Use currentUrl instead of url to check the actual current page
  const isMainDashboard = currentUrl.includes('/dashboard') && 
    (currentUrl.includes('admin') || currentUrl.includes('court-clerk'));

  // Handle Android hardware back button
  useEffect(() => {
    const backAction = () => {
      // If on main dashboard, prevent going back (stay on page)
      if (isMainDashboard && enableWebNavigation) {
        console.log('🚫 [Back Handler] Prevented: Main dashboard - use logout button');
        return true; // Prevent default back action
      }
      
      // If can go back in WebView, do that
      if (enableWebNavigation && canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true; // Prevent default back action
      }
      
      // Otherwise, allow default back (navigate to previous route)
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, [isMainDashboard, enableWebNavigation, canGoBack]);


  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      // Handle LOG messages from WebView
      if (data.type === 'LOG') {
        const logPrefix = '🌐 [WebView]';
        
        // تجاهل أخطاء معينة
        if (data.message && (
          data.message.includes('Error loading appeal') ||
          // Only skip "Error sending notifications" for ERROR level (not warnings/info)
          (data.level === 'error' && data.message.includes('Error sending notifications')) ||
          (data.message.includes('Failed to fetch') && 
           !data.message.includes('notification') && 
           !data.message.includes('appointment') &&
           !data.message.includes('Supabase'))
        )) {
          return; // Skip logging these errors
        }
        
        if (data.level === 'error') {
          console.error(logPrefix, data.message);
        } else if (data.level === 'warn') {
          console.warn(logPrefix, data.message);
        } else {
          console.log(logPrefix, data.message);
        }
        return;
      }
      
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

  const injectedJavaScriptBeforeContentLoaded = `
    (function() {
      try {
        // Send log to mobile
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'LOG',
            level: 'info',
            message: '🌐 [Pre-Load] Starting injection... URL: ' + window.location.href
          }));
        }
        
        // حقن userData في localStorage قبل تحميل المحتوى - CRITICAL للـ auth
        const mobileUserData = ${JSON.stringify(userData || {})};
        
        if (mobileUserData && mobileUserData.id) {
          localStorage.setItem('user', JSON.stringify(mobileUserData));
          localStorage.setItem('isMobileApp', 'true');
          localStorage.setItem('API_BASE_URL', '${API_BASE_URL}');
          localStorage.setItem('theme', ${isDark} ? 'dark' : 'light');
          
          // Setup API_BASE_URL and fetch override
          window.API_BASE_URL = '${API_BASE_URL}';
          
          // Override fetch EARLY to replace localhost with mobile API URL
          const originalFetch = window.fetch;
          window.fetch = function(url, options) {
            if (typeof url === 'string' && url.includes('localhost:5000')) {
              url = url.replace('http://localhost:5000', window.API_BASE_URL);
            }
            return originalFetch(url, options);
          };
          
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'LOG',
              level: 'info',
              message: '✅ [Pre-Load] User injected: ' + mobileUserData.id + ' | Keys: ' + Object.keys(mobileUserData).length
            }));
          }
        } else {
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'LOG',
              level: 'warn',
              message: '⚠️ [Pre-Load] No valid user data'
            }));
          }
        }
      } catch (error) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'LOG',
            level: 'error',
            message: '❌ [Pre-Load] Error: ' + error.message
          }));
        }
      }
    })();
    true;
  `;

  const injectedJavaScript = `
    (function() {
      try {
        // Send log to mobile
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'LOG',
            level: 'info',
            message: '🌐 [Post-Load] Starting injection...'
          }));
        }
        
        // Double-check: Store user data في localStorage
        const mobileUserData = ${JSON.stringify(userData)};
        
        if (mobileUserData && mobileUserData.id) {
          localStorage.setItem('user', JSON.stringify(mobileUserData));
          localStorage.setItem('isMobileApp', 'true');
          localStorage.setItem('API_BASE_URL', '${API_BASE_URL}');
          localStorage.setItem('theme', ${isDark} ? 'dark' : 'light');
          
          // Verify localStorage
          const storedUser = localStorage.getItem('user');
          
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'LOG',
              level: 'info',
              message: '✅ [Post-Load] User saved: ' + mobileUserData.id + ' (' + mobileUserData.user_type + ')'
            }));
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'LOG',
              level: 'info',
              message: '🌐 localStorage.user: ' + (storedUser ? 'EXISTS' : 'NULL')
            }));
          }
        } else {
          // Log only if truly invalid (no IDs at all)
          const hasAnyId = mobileUserData && (
            mobileUserData.id || 
            mobileUserData.user_id || 
            mobileUserData.admin_id || 
            mobileUserData.lawyer_id
          );
          
          if (!hasAnyId && window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'LOG',
              level: 'warn',
              message: '⚠️ [Post-Load] Invalid userData - missing all ID fields'
            }));
          }
        }
        
        // Setup React Native WebView bridge
        if (window.ReactNativeWebView) {
          window.API_BASE_URL = '${API_BASE_URL}';
          
          // Override fetch to replace localhost:5000 with API_BASE_URL
          const originalFetch = window.fetch;
          window.fetch = function(url, options) {
            // If URL contains localhost:5000 or localhost:3000, replace with API_BASE_URL
            if (typeof url === 'string') {
              if (url.includes('localhost:5000')) {
                url = url.replace('http://localhost:5000', window.API_BASE_URL);
                console.log('🔄 [Fetch Override] Replaced localhost:5000 with:', window.API_BASE_URL);
              } else if (url.includes('localhost:3000')) {
                // Keep localhost:3000 for web app itself
              }
            }
            return originalFetch(url, options);
          };
          
          // Capture console errors and send to mobile
          const originalError = console.error;
          console.error = function(...args) {
            originalError.apply(console, args);
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'LOG',
              level: 'error',
              message: '🌐 [Console Error] ' + args.join(' ')
            }));
          };
          
          // Capture console.log and send to mobile (only once per session)
          if (!window._consoleOverridden) {
            window._consoleOverridden = true;
            const originalLog = console.log;
            console.log = function(...args) {
              originalLog.apply(console, args);
              // Send important logs to mobile
              const message = args.join(' ');
              if (message.includes('📤') || message.includes('✅') || message.includes('❌') || 
                  message.includes('⚠️') || message.includes('notification') || 
                  message.includes('Unread count') || message.includes('appointment')) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'LOG',
                  level: 'info',
                  message: '🌐 [Console] ' + message
                }));
              }
            };
          }
          
          // Capture console.warn
          const originalWarn = console.warn;
          console.warn = function(...args) {
            originalWarn.apply(console, args);
            const message = args.join(' ');
            // Always send warnings to mobile
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'LOG',
              level: 'warn',
              message: '🌐 [Warn] ' + message
            }));
          };
          
          // Capture unhandled errors
          window.addEventListener('error', function(e) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'LOG',
              level: 'error',
              message: '🌐 [Runtime Error] ' + e.message + ' at ' + e.filename + ':' + e.lineno
            }));
          });
          
          // تطبيق dark mode على DOM
          const isDarkMode = ${isDark};
          if (isDarkMode) {
            document.documentElement.classList.add('dark');
            document.body.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
            document.body.classList.remove('dark');
          }
          
          console.log('✅ [WebView Bridge] Setup complete');
          console.log('🌐 API_BASE_URL:', window.API_BASE_URL);
          console.log('🌐 Dark mode:', isDarkMode);
          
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

  // عرض loading حتى يتم تحميل userData
  if (!userDataLoaded) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={[styles.loadingText, { color: colors.text }]}>جاري التحضير...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Custom Header (for admin/court-clerk) */}
      {customHeader && customHeader}
      
      {/* Default Header */}
      {showHeader && !customHeader && (
        <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          {title && (
            <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
          )}
          <TouchableOpacity 
            onPress={handleLogout} 
            style={styles.logoutButton}
          >
            <Ionicons name="log-out-outline" size={24} color="#ef4444" />
          </TouchableOpacity>
        </View>
      )}

      {/* زر رجوع عائم عند fullscreen - دائماً للرجوع */}
      {!showHeader && !customHeader && (
        <>
          <TouchableOpacity 
            onPress={handleGoBack}
            style={[styles.floatingBackButton, customStyles, { backgroundColor: colors.card }]}
          >
            <Ionicons 
              name="arrow-back" 
              size={customStyles?.width ? 20 : 24} 
              color={colors.text} 
            />
          </TouchableOpacity>
          
          {/* زر Logout عائم في الزاوية اليمنى - فقط admin/court-clerk */}
          {showFloatingLogout && (
            <TouchableOpacity 
              onPress={handleLogout}
              style={[styles.floatingLogoutButton, { backgroundColor: '#ef4444' }]}
            >
              <Ionicons 
                name="log-out-outline" 
                size={24} 
                color="white" 
              />
            </TouchableOpacity>
          )}
        </>
      )}

      <WebView
        ref={webViewRef}
        source={{ uri: url }}
        style={styles.webview}
        onLoadStart={() => {
          // onLoadStart بس للـ initial load
          // onNavigationStateChange بيدير كل loading states بعد هيك
          console.log('📱 [WebViewScreen] Initial load:', url);
          if (userData?.id) {
            console.log('📱 [WebViewScreen] User:', userData.id, userData.user_type);
          }
        }}
        onLoadEnd={(event) => {
          if (loadingTimeout) {
            clearTimeout(loadingTimeout);
            setLoadingTimeout(null);
          }
          setLoading(false);
          
          const currentUrl = event.nativeEvent.url;
          console.log('✅ [WebView LoadEnd] Page loaded:', currentUrl);
          
          // CRITICAL: حقن userData بعد كل تحميل صفحة (بما فيها الصفحات الجديدة بعد navigation)
          if (webViewRef.current && userData?.id) {
            // Delay قصير جداً عشان DOM يكون جاهز
            setTimeout(() => {
              if (webViewRef.current) {
                console.log('📱 [LoadEnd] Injecting user data with delay...');
                const fullInjectionScript = `
                  (function() {
                    try {
                      // Inject user data
                      const mobileUserData = ${JSON.stringify(userData)};
                      localStorage.setItem('user', JSON.stringify(mobileUserData));
                      localStorage.setItem('isMobileApp', 'true');
                      localStorage.setItem('API_BASE_URL', '${API_BASE_URL}');
                      localStorage.setItem('theme', ${isDark} ? 'dark' : 'light');
                      
                      // Apply dark mode
                      const isDarkMode = ${isDark};
                      if (isDarkMode) {
                        document.documentElement.classList.add('dark');
                        document.body.classList.add('dark');
                      }
                      
                      // Setup error capturing (only once)
                      if (window.ReactNativeWebView && !window._errorHandlerSetup) {
                        window._errorHandlerSetup = true;
                        
                        const originalError = console.error;
                        console.error = function(...args) {
                          originalError.apply(console, args);
                          window.ReactNativeWebView.postMessage(JSON.stringify({
                            type: 'LOG',
                            level: 'error',
                            message: '🌐 [Error] ' + args.join(' ')
                          }));
                        };
                        
                        // Capture console.log
                        const originalLog = console.log;
                        console.log = function(...args) {
                          originalLog.apply(console, args);
                          const message = args.join(' ');
                          if (message.includes('📤') || message.includes('✅') || message.includes('❌') || 
                              message.includes('⚠️') || message.includes('notification') || 
                              message.includes('Unread count') || message.includes('appointment')) {
                            window.ReactNativeWebView.postMessage(JSON.stringify({
                              type: 'LOG',
                              level: 'info',
                              message: '🌐 ' + message
                            }));
                          }
                        };
                        
                        // Capture console.warn
                        const originalWarn = console.warn;
                        console.warn = function(...args) {
                          originalWarn.apply(console, args);
                          const message = args.join(' ');
                          // Always send warnings
                          window.ReactNativeWebView.postMessage(JSON.stringify({
                            type: 'LOG',
                            level: 'warn',
                            message: '🌐 [Warn] ' + message
                          }));
                        };
                        
                        window.addEventListener('error', function(e) {
                          window.ReactNativeWebView.postMessage(JSON.stringify({
                            type: 'LOG',
                            level: 'error',
                            message: '🌐 [Runtime Error] ' + e.message
                          }));
                        });
                      }
                      
                      if (window.ReactNativeWebView) {
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                          type: 'LOG',
                          level: 'info',
                          message: '✅ [LoadEnd Delayed] Page fully ready: ' + window.location.pathname + ' | User: ' + mobileUserData.id
                        }));
                      }
                    } catch (e) {
                      if (window.ReactNativeWebView) {
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                          type: 'LOG',
                          level: 'error',
                          message: '❌ [LoadEnd Injection] Error: ' + e.message
                        }));
                      }
                    }
                  })();
                `;
                webViewRef.current.injectJavaScript(fullInjectionScript);
              }
            }, 500); // 500ms delay - أطول عشان نتأكد إن DOM جاهز فعلاً
          }
        }}
        onError={handleError}
        onHttpError={handleHttpError}
        onNavigationStateChange={handleNavigationStateChange}
        // عرض error إذا فشل التحميل
        renderError={(errorName) => (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={64} color="#ef4444" />
            <Text style={[styles.errorTitle, { color: colors.text }]}>خطأ في تحميل الصفحة</Text>
            <Text style={[styles.errorMessage, { color: colors.textSecondary }]}>
              تعذر تحميل المحتوى. يرجى التحقق من الاتصال بالإنترنت.
            </Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => webViewRef.current?.reload()}
            >
              <Text style={styles.retryButtonText}>إعادة المحاولة</Text>
            </TouchableOpacity>
          </View>
        )}
        onMessage={handleMessage}
        injectedJavaScriptBeforeContentLoaded={injectedJavaScriptBeforeContentLoaded}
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
  floatingLogoutButton: {
    position: 'absolute',
    bottom: 80, // في الأسفل بدلاً من الأعلى
    right: 16, // في الجهة اليمين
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
  logoutButton: {
    padding: 8,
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
