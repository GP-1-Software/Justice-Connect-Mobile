import { useTheme } from '@/contexts/ThemeContext';
import { API_BASE_URL } from '@/utils/apiConfig';
import { validatePalestinianID } from '@/utils/idValidation';
import { Cairo_400Regular, Cairo_700Bold, Cairo_800ExtraBold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Link, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

export default function LoginScreen() {
  const router = useRouter();
  const { isDark, toggleTheme, colors } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [idError, setIdError] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    idNumber: '',
    password: '',
  });

  const [showRoleSelection, setShowRoleSelection] = useState(false);
  const [availableRoles, setAvailableRoles] = useState<string[]>([]);
  const [tempUserData, setTempUserData] = useState<any>(null);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [successIcon, setSuccessIcon] = useState<'checkmark-circle' | 'person' | 'briefcase' | 'shield-checkmark'>('checkmark-circle');

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
    Cairo_800ExtraBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  const handleLoginSuccess = async (user: any, role: string) => {
    console.log('📝 [handleLoginSuccess] Starting with role:', role);
    console.log('📝 [handleLoginSuccess] User data:', user);
    
    // CRITICAL: For admin/super_admin, preserve the actual role from database
    let actualRole = role;
    if ((role === 'admin' || role === 'super_admin') && user.role) {
      actualRole = user.role; // Use the role from database (super_admin if they are super_admin)
    }

    // IMPORTANT: Ensure role is set in userData for proper dashboard access
    const userData = {
      ...user,
      user_type: actualRole,
      role: actualRole // Always set role, not just for admin
    };

    console.log('💾 Saving user data:', {
      role: userData.role,
      user_type: userData.user_type,
      admin_id: user.admin_id,
      lawyer_id: user.lawyer_id,
      name: user.first_name
    });

    await AsyncStorage.setItem('user', JSON.stringify(userData));

    // Show success message with appropriate icon and text
    let message = '';
    let icon: 'checkmark-circle' | 'person' | 'briefcase' | 'shield-checkmark' = 'checkmark-circle';
    
    if (role === 'client') {
      message = 'مرحباً بك! تم تسجيل الدخول كعميل بنجاح 👤';
      icon = 'person';
    } else if (role === 'lawyer') {
      message = 'مرحباً بك! تم تسجيل الدخول كمحامي بنجاح ⚖️';
      icon = 'briefcase';
    } else if (role === 'admin' || role === 'super_admin') {
      message = actualRole === 'super_admin' 
        ? 'مرحباً بك! تم تسجيل الدخول كمسؤول عام بنجاح 👑'
        : 'مرحباً بك! تم تسجيل الدخول كمسؤول بنجاح 🛡️';
      icon = 'shield-checkmark';
    } else if (role === 'court_clerk') {
      message = 'مرحباً بك! تم تسجيل الدخول كموظف قلم محكمة بنجاح 📋';
      icon = 'checkmark-circle';
    } else {
      message = 'مرحباً بك! تم تسجيل الدخول بنجاح ✅';
      icon = 'checkmark-circle';
    }

    setSuccessMessage(message);
    setSuccessIcon(icon);
    setShowSuccessMessage(true);

    // Navigate after showing message
    setTimeout(() => {
      console.log('🚀 [Navigation] Redirecting to dashboard for role:', role);
      if (role === 'client') {
        console.log('→ Going to /client/dashboard');
        router.replace('/client/dashboard');
      } else if (role === 'lawyer') {
        console.log('→ Going to /lawyer/dashboard');
        router.replace('/lawyer/dashboard');
      } else if (role === 'admin' || role === 'super_admin') {
        console.log('→ Going to /admin/dashboard');
        router.replace('/admin/dashboard');
      } else if (role === 'court_clerk') {
        console.log('→ Going to /court-clerk/dashboard');
        router.replace('/court-clerk/dashboard');
      } else {
        console.log('→ Going to /(tabs)');
        router.replace('/(tabs)');
      }
    }, 2000);
  };

  const handleRoleSelect = async (role: string) => {
    if (!tempUserData) return;
    
    console.log('🔍 [Login] Role selected:', role);
    console.log('🔍 [Login] Temp user data:', tempUserData);
    
    // CRITICAL: Fetch user data from the correct table based on selected role
    // This ensures we get admin_id if selecting admin role, lawyer_id if selecting lawyer role, etc.
    try {
      setLoading(true);
      const cleanIdNumber = formData.idNumber.replace(/[\s-]/g, '');
      
      // Determine which table to query based on selected role
      let endpoint = '';
      if (role === 'admin' || role === 'super_admin') {
        endpoint = `${API_BASE_URL}/api/auth/get-user-by-role`;
      } else if (role === 'lawyer') {
        endpoint = `${API_BASE_URL}/api/auth/get-user-by-role`;
      } else if (role === 'client') {
        endpoint = `${API_BASE_URL}/api/auth/get-user-by-role`;
      } else if (role === 'court_clerk') {
        endpoint = `${API_BASE_URL}/api/auth/get-user-by-role`;
      }
      
      if (endpoint) {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id_number: cleanIdNumber,
            role: role
          })
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('❌ [RoleSelect] API Error:', response.status, errorText);
          setLoginError('فشل في جلب بيانات المستخدم للدور المحدد');
          setShowRoleSelection(false);
          return;
        }
        
        const data = await response.json();
        console.log('✅ [RoleSelect] Fetched user data for role:', role, data);
        
        if (data.user) {
          await handleLoginSuccess(data.user, role);
        } else {
          setLoginError('فشل في جلب بيانات المستخدم للدور المحدد');
          setShowRoleSelection(false);
        }
      } else {
        // Fallback to temp data if no endpoint
        await handleLoginSuccess(tempUserData, role);
      }
      
    } catch (error) {
      console.error('❌ [RoleSelect] Error:', error);
      setLoginError('حدث خطأ أثناء تحديد الدور. يرجى المحاولة مرة أخرى.');
      setShowRoleSelection(false);
    } finally {
      setLoading(false);
    }
  };

  const handleIdBlur = () => {
    if (formData.idNumber.trim()) {
      const validation = validatePalestinianID(formData.idNumber);
      if (!validation.isValid) {
        setIdError(validation.error || '');
      }
    }
  };

  const handleLogin = async () => {
    const idValidation = validatePalestinianID(formData.idNumber);
    if (!idValidation.isValid) {
      setIdError(idValidation.error || 'رقم هوية غير صالح');
      return;
    }

    setLoading(true);
    setLoginError('');

    try {
      // امسح كل البيانات القديمة قبل تسجيل الدخول الجديد
      console.log('🗑️ [Login] Clearing old AsyncStorage data...');
      await AsyncStorage.clear();
      console.log('✅ [Login] AsyncStorage cleared successfully');
      
      const cleanIdNumber = formData.idNumber.replace(/[\s-]/g, '');

      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_number: cleanIdNumber,
          password: formData.password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setLoginError(data.error || 'فشل تسجيل الدخول');
        return;
      }

      console.log('✅ [Login] API Response:', data);
      console.log('✅ [Login] User from API:', data.user);
      console.log('✅ [Login] Role from API:', data.user.role);
      console.log('✅ [Login] Available roles:', data.roles);

      if (data.roles && data.roles.length > 1) {
        setAvailableRoles(data.roles);
        setTempUserData(data.user);
        setShowRoleSelection(true);
      } else if (data.roles && data.roles.length === 1) {
        await handleLoginSuccess(data.user, data.roles[0]);
      } else {
        setLoginError('لم يتم العثور على أدوار لهذا المستخدم');
      }

    } catch (error) {
      console.error('Login error:', error);
      setLoginError('حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  if (showRoleSelection) {
    return (
      <View style={styles.container}>
        <StatusBar style="auto" />
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>اختر نوع الحساب</Text>
            <Text style={styles.modalSubtitle}>
              لديك أكثر من دور، يرجى اختيار الحساب الذي تريد الدخول إليه
            </Text>

            <View style={styles.roleList}>
              {availableRoles.map((role) => (
                <TouchableOpacity
                  key={role}
                  style={styles.roleButton}
                  onPress={() => handleRoleSelect(role)}
                >
                  <View style={styles.roleContent}>
                    <View style={[
                      styles.roleIcon,
                      role === 'client' && styles.roleIconClient,
                      role === 'lawyer' && styles.roleIconLawyer,
                      (role === 'admin' || role === 'super_admin') && styles.roleIconAdmin,
                    ]}>
                      <Ionicons
                        name={
                          role === 'client' ? 'person' :
                          role === 'lawyer' ? 'briefcase' :
                          'shield-checkmark'
                        }
                        size={24}
                        color={
                          role === 'client' ? '#10b981' :
                          role === 'lawyer' ? '#3b82f6' :
                          '#a855f7'
                        }
                      />
                    </View>
                    <View style={styles.roleTextContainer}>
                      <Text style={styles.roleTitle}>
                        {role === 'client' ? 'حساب عميل' :
                         role === 'lawyer' ? 'حساب محامي' :
                         role === 'admin' ? 'مسؤول' : 'مسؤول عام'}
                      </Text>
                      <Text style={styles.roleDescription}>
                        {role === 'client' ? 'تصفح الخدمات وتابع قضاياك' :
                         role === 'lawyer' ? 'أدر قضاياك وتواصل مع العملاء' :
                         'إدارة النظام والمستخدمين'}
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-back" size={20} color="#9ca3af" />
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowRoleSelection(false)}
            >
              <Text style={styles.cancelButtonText}>إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      
      {/* Dark Mode Toggle */}
      <TouchableOpacity 
        style={[styles.themeToggle, { backgroundColor: colors.card }]}
        onPress={toggleTheme}
      >
        <Ionicons 
          name={isDark ? 'sunny' : 'moon'} 
          size={24} 
          color={colors.text} 
        />
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.logoContainer} onPress={() => router.push('/home')}>
            <Ionicons name="scale" size={40} color="#2563eb" />
            <Text style={[styles.logoText, { color: colors.text }]}>المنصة القانونية</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>تسجيل الدخول</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>مرحباً بعودتك! سجل دخولك للمتابعة</Text>
        </View>

        {/* Login Form */}
        <View style={[styles.formContainer, { backgroundColor: colors.card }]}>
          {/* Login Error */}
          {loginError ? (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={20} color="#dc2626" />
              <Text style={styles.errorText}>{loginError}</Text>
            </View>
          ) : null}

          {/* ID Number */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>رقم الهوية</Text>
            <View style={[styles.inputContainer, { 
              backgroundColor: colors.inputBackground,
              borderColor: idError ? '#ef4444' : colors.border 
            }]}>
              <Ionicons name="card" size={20} color={colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholderTextColor={colors.placeholder}
                value={formData.idNumber}
                onChangeText={(text) => {
                  setFormData({ ...formData, idNumber: text });
                  setIdError('');
                  setLoginError('');
                }}
                onBlur={handleIdBlur}
                placeholder="أدخل رقم الهوية (9 أرقام)"
                keyboardType="numeric"
                maxLength={11}
                textAlign="right"
              />
            </View>
            {idError ? (
              <View style={styles.errorRow}>
                <Ionicons name="alert-circle" size={16} color="#dc2626" />
                <Text style={styles.errorTextSmall}>{idError}</Text>
              </View>
            ) : null}
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>كلمة السر</Text>
            <View style={[styles.inputContainer, { 
              backgroundColor: colors.inputBackground,
              borderColor: colors.border 
            }]}>
              <Ionicons name="lock-closed" size={20} color={colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                value={formData.password}
                onChangeText={(text) => {
                  setFormData({ ...formData, password: text });
                  setLoginError('');
                }}
                placeholder="••••••••"
                placeholderTextColor={colors.placeholder}
                secureTextEntry={!showPassword}
                textAlign="right"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={colors.placeholder}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Forgot Password */}
          <View style={styles.forgotContainer}>
            <TouchableOpacity>
              <Text style={styles.forgotText}>نسيت كلمة السر؟</Text>
            </TouchableOpacity>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.submitButtonText}>تسجيل الدخول</Text>
                <Ionicons name="arrow-back" size={20} color="#fff" />
              </>
            )}
          </TouchableOpacity>

          {/* Signup Link */}
          <View style={styles.signupContainer}>
            <Text style={styles.signupText}>ليس لديك حساب؟ </Text>
            <Link href="/signup" asChild>
              <TouchableOpacity>
                <Text style={styles.signupLink}>إنشاء حساب جديد</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>

        {/* Terms */}
        <View style={styles.termsContainer}>
          <Text style={styles.termsText}>
            بتسجيل الدخول، أنت توافق على{' '}
            <Text style={styles.termsLink}>الشروط والأحكام</Text>
            {' '}و{' '}
            <Text style={styles.termsLink}>سياسة الخصوصية</Text>
          </Text>
        </View>
      </ScrollView>

      {/* Success Message Overlay */}
      {showSuccessMessage && (
        <View style={styles.successOverlay}>
          <View style={[styles.successCard, { backgroundColor: isDark ? '#065f46' : '#d1fae5' }]}>
            <View style={[styles.successIconContainer, { 
              backgroundColor: isDark ? '#047857' : '#10b981' 
            }]}>
              <Ionicons 
                name={successIcon} 
                size={40} 
                color="#fff" 
              />
            </View>
            <Text style={[styles.successTitle, { 
              color: isDark ? '#d1fae5' : '#065f46' 
            }]}>
              {successMessage}
            </Text>
            <View style={styles.successLoader}>
              <ActivityIndicator size="small" color={isDark ? '#34d399' : '#059669'} />
            </View>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f9ff',
  },
  themeToggle: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 24,
  },
  logoText: {
    fontSize: 24,
    fontFamily: 'Cairo_800ExtraBold',
    color: '#2563eb',
    marginRight: 12,
  },
  title: {
    fontSize: 32,
    fontFamily: 'Cairo_800ExtraBold',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
    color: '#6b7280',
    textAlign: 'center',
  },
  formContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  errorContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    borderWidth: 2,
    borderColor: '#fca5a5',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#991b1b',
    fontFamily: 'Cairo_700Bold',
    marginRight: 8,
    flex: 1,
    textAlign: 'right',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    color: '#374151',
    marginBottom: 8,
    textAlign: 'right',
  },
  inputContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
  },
  inputError: {
    borderColor: '#ef4444',
  },
  inputIcon: {
    marginLeft: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
    color: '#111827',
  },
  eyeIcon: {
    padding: 4,
  },
  errorRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginTop: 8,
  },
  errorTextSmall: {
    color: '#dc2626',
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    marginRight: 4,
  },
  forgotContainer: {
    alignItems: 'flex-end',
    marginBottom: 24,
  },
  forgotText: {
    color: '#2563eb',
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  submitButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'Cairo_800ExtraBold',
    marginRight: 8,
  },
  signupContainer: {
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    marginTop: 24,
  },
  signupText: {
    color: '#6b7280',
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  signupLink: {
    color: '#2563eb',
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  termsContainer: {
    marginTop: 24,
    alignItems: 'center',
  },
  termsText: {
    color: '#6b7280',
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
  },
  termsLink: {
    color: '#2563eb',
  },
  // Role Selection Modal
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 24,
    fontFamily: 'Cairo_800ExtraBold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  roleList: {
    marginBottom: 16,
  },
  roleButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    marginBottom: 12,
  },
  roleContent: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flex: 1,
  },
  roleIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  roleIconClient: {
    backgroundColor: '#d1fae5',
  },
  roleIconLawyer: {
    backgroundColor: '#dbeafe',
  },
  roleIconAdmin: {
    backgroundColor: '#e9d5ff',
  },
  roleTextContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  roleTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
    color: '#111827',
    marginBottom: 4,
  },
  roleDescription: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    color: '#6b7280',
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  // Success Message Styles
  successOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  successCard: {
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    width: '85%',
    maxWidth: 350,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  successIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  successTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 28,
  },
  successLoader: {
    marginTop: 8,
  },
});
