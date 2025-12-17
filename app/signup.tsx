import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { formatPalestinianID, validatePalestinianID } from '@/utils/idValidation';
import { Cairo_400Regular, Cairo_700Bold, Cairo_800ExtraBold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { Link, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type UserType = 'client' | 'lawyer';

export default function SignupScreen() {
  const router = useRouter();
  const { isDark, toggleTheme, colors } = useTheme();
  const [userType, setUserType] = useState<UserType>('client');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [certificateFile, setCertificateFile] = useState<any>(null);
  const [idError, setIdError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [successSubMessage, setSuccessSubMessage] = useState('');

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    city: '',
    password: '',
    confirmPassword: '',
    idNumber: '',
  });

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
    Cairo_800ExtraBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  const validatePasswordSecurity = (password: string, idNumber: string) => {
    if (!password || !idNumber) return { isValid: true, error: '' };

    const cleanId = idNumber.replace(/[\s-]/g, '');
    const cleanPassword = password.toLowerCase();

    if (cleanPassword.includes(cleanId)) {
      return {
        isValid: false,
        error: 'كلمة المرور لا يجب أن تحتوي على رقم الهوية'
      };
    }

    if (cleanPassword === cleanId) {
      return {
        isValid: false,
        error: 'كلمة المرور لا يجب أن تكون مطابقة لرقم الهوية'
      };
    }

    for (let i = 0; i <= cleanId.length - 4; i++) {
      const idPortion = cleanId.substring(i, i + 4);
      if (cleanPassword.includes(idPortion)) {
        return {
          isValid: false,
          error: 'كلمة المرور لا يجب أن تحتوي على أجزاء من رقم الهوية'
        };
      }
    }

    return { isValid: true, error: '' };
  };

  const handleInputChange = (name: string, value: string) => {
    const updatedFormData = {
      ...formData,
      [name]: value
    };

    if (name === 'idNumber') {
      setIdError('');
      if (updatedFormData.password) {
        const passwordValidation = validatePasswordSecurity(updatedFormData.password, value);
        setPasswordError(passwordValidation.isValid ? '' : passwordValidation.error);
      }
    }

    if (name === 'password' || name === 'confirmPassword') {
      if (name === 'password' && updatedFormData.idNumber) {
        const passwordValidation = validatePasswordSecurity(value, updatedFormData.idNumber);
        setPasswordError(passwordValidation.isValid ? '' : passwordValidation.error);
      } else if (name === 'password') {
        setPasswordError('');
      }

      if (name === 'password') {
        if (updatedFormData.confirmPassword && value !== updatedFormData.confirmPassword) {
          setConfirmPasswordError('كلمات المرور غير متطابقة');
        } else {
          setConfirmPasswordError('');
        }
      } else if (name === 'confirmPassword') {
        if (updatedFormData.password && value !== updatedFormData.password) {
          setConfirmPasswordError('كلمات المرور غير متطابقة');
        } else {
          setConfirmPasswordError('');
        }
      }
    }

    setFormData(updatedFormData);
  };

  const handleIdBlur = () => {
    if (formData.idNumber.trim()) {
      const validation = validatePalestinianID(formData.idNumber);
      if (!validation.isValid) {
        setIdError(validation.error || '');
      } else {
        setIdError('');
        setFormData({
          ...formData,
          idNumber: formatPalestinianID(formData.idNumber)
        });
      }
    }
  };

  const handleFileSelect = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (result.canceled === false && result.assets && result.assets.length > 0) {
        setCertificateFile(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('خطأ', 'فشل اختيار الملف');
    }
  };

  const handleRemoveFile = () => {
    setCertificateFile(null);
  };

  const handleSubmit = async () => {
    // Validate ID number
    const idValidation = validatePalestinianID(formData.idNumber);
    if (!idValidation.isValid) {
      setIdError(idValidation.error || '');
      Alert.alert('خطأ', idValidation.error || '');
      return;
    }

    // Validate password match
    if (formData.password !== formData.confirmPassword) {
      setConfirmPasswordError('كلمات المرور غير متطابقة');
      Alert.alert('خطأ', 'كلمات المرور غير متطابقة');
      return;
    }

    // Validate password security
    const passwordValidation = validatePasswordSecurity(formData.password, formData.idNumber);
    if (!passwordValidation.isValid) {
      setPasswordError(passwordValidation.error);
      Alert.alert('خطأ', passwordValidation.error);
      return;
    }

    // Check terms acceptance
    if (!termsAccepted) {
      Alert.alert('تنبيه', 'يجب الموافقة على الشروط والأحكام');
      return;
    }

    setLoading(true);

    try {
      if (userType === 'lawyer') {
        let certificateUrl = null;
        if (certificateFile) {
          const cleanId = formData.idNumber.replace(/[\s-]/g, '');
          const objectPath = `lawyers/${cleanId}-${Date.now()}.pdf`;
          
          // Convert file to blob for upload
          const response = await fetch(certificateFile.uri);
          const blob = await response.blob();
          
          const { error: uploadError } = await supabase.storage
            .from('lawyer-certificates')
            .upload(objectPath, blob, {
              cacheControl: '3600',
              upsert: false,
              contentType: 'application/pdf'
            });

          if (uploadError) {
            console.warn('Certificate upload skipped:', uploadError);
          } else {
            const { data: publicData } = supabase.storage
              .from('lawyer-certificates')
              .getPublicUrl(objectPath);
            certificateUrl = publicData?.publicUrl || null;
          }
        }

        const { data, error } = await supabase
          .from('lawyers')
          .insert([
            {
              user_type: 'lawyer',
              first_name: formData.firstName,
              last_name: formData.lastName,
              email: formData.email,
              phone: formData.phone,
              city: formData.city,
              id_number: formData.idNumber.replace(/[\s-]/g, ''),
              password_hash: formData.password,
              certificate_url: certificateUrl,
              account_status: 'pending'
            }
          ])
          .select();

        if (error) {
          console.error('Supabase error (lawyers):', error);
          Alert.alert('خطأ', 'حدث خطأ أثناء إنشاء حساب المحامي: ' + error.message);
          return;
        }

        // Show success message for lawyer
        setSuccessMessage('🎉 تم إنشاء حسابك كمحامي بنجاح!');
        setSuccessSubMessage('⏳ سيتم مراجعة حسابك من قبل الإدارة قريباً. سنرسل لك إشعاراً عند الموافقة.');
        setShowSuccessMessage(true);
        
        setTimeout(() => {
          router.replace('/login');
        }, 4000);
        return;
      }

      // Client signup
      const { data, error } = await supabase
        .from('users')
        .insert([
          {
            user_type: userType,
            first_name: formData.firstName,
            last_name: formData.lastName,
            email: formData.email,
            phone: formData.phone,
            city: formData.city,
            id_number: formData.idNumber.replace(/[\s-]/g, ''),
            password_hash: formData.password,
            account_status: 'pending'
          }
        ])
        .select();

      if (error) {
        console.error('Supabase error:', error);
        Alert.alert('خطأ', 'حدث خطأ أثناء إنشاء الحساب: ' + error.message);
        return;
      }

      // Show success message for client
      setSuccessMessage('🎉 تم إنشاء حسابك كعميل بنجاح!');
      setSuccessSubMessage('⏳ سيتم مراجعة حسابك من قبل الإدارة قريباً. سنرسل لك إشعاراً عند الموافقة.');
      setShowSuccessMessage(true);
      
      setTimeout(() => {
        router.replace('/login');
      }, 4000);

    } catch (error) {
      console.error('Error:', error);
      Alert.alert('خطأ', 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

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
          <Text style={[styles.title, { color: colors.text }]}>إنشاء حساب جديد</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>انضم إلينا وابدأ رحلتك القانونية</Text>
        </View>

        {/* User Type Toggle */}
        <View style={[styles.userTypeContainer, { backgroundColor: colors.card }]}>
          <TouchableOpacity
            style={[
              styles.userTypeButton,
              { backgroundColor: userType === 'client' ? '#2563eb' : colors.inputBackground },
              userType === 'client' && styles.userTypeButtonActive
            ]}
            onPress={() => setUserType('client')}
          >
            <Ionicons name="person" size={20} color={userType === 'client' ? '#fff' : colors.text} />
            <Text style={[
              styles.userTypeText,
              { color: userType === 'client' ? '#fff' : colors.text },
              userType === 'client' && styles.userTypeTextActive
            ]}>
              عميل
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.userTypeButton,
              { backgroundColor: userType === 'lawyer' ? '#2563eb' : colors.inputBackground },
              userType === 'lawyer' && styles.userTypeButtonActive
            ]}
            onPress={() => setUserType('lawyer')}
          >
            <Ionicons name="briefcase" size={20} color={userType === 'lawyer' ? '#fff' : colors.text} />
            <Text style={[
              styles.userTypeText,
              { color: userType === 'lawyer' ? '#fff' : colors.text },
              userType === 'lawyer' && styles.userTypeTextActive
            ]}>
              محامي
            </Text>
          </TouchableOpacity>
        </View>

        {/* Signup Form */}
        <View style={[styles.formContainer, { backgroundColor: colors.card }]}>
          {/* Name Fields */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={[styles.label, { color: colors.text }]}>الاسم الأول</Text>
              <TextInput
                style={[styles.inputSimple, { 
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text 
                }]}
                value={formData.firstName}
                onChangeText={(text) => handleInputChange('firstName', text)}
                placeholder="أدخل الاسم الأول"
                placeholderTextColor={colors.placeholder}
                textAlign="right"
              />
            </View>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={[styles.label, { color: colors.text }]}>الاسم الأخير</Text>
              <TextInput
                style={[styles.inputSimple, { 
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  color: colors.text 
                }]}
                value={formData.lastName}
                onChangeText={(text) => handleInputChange('lastName', text)}
                placeholder="أدخل الاسم الأخير"
                placeholderTextColor={colors.placeholder}
                textAlign="right"
              />
            </View>
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>البريد الإلكتروني</Text>
            <View style={[styles.inputContainer, { 
              backgroundColor: colors.inputBackground,
              borderColor: colors.border 
            }]}>
              <Ionicons name="mail" size={20} color={colors.placeholder} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                value={formData.email}
                onChangeText={(text) => handleInputChange('email', text)}
                placeholder="example@gmail.com"
                placeholderTextColor={colors.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                textAlign="right"
              />
            </View>
          </View>

          {/* Phone and City */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={[styles.label, { color: colors.text }]}>رقم الهاتف</Text>
              <View style={[styles.inputContainer, { 
                backgroundColor: colors.inputBackground,
                borderColor: colors.border 
              }]}>
                <Ionicons name="call" size={20} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholderTextColor={colors.placeholder}
                  value={formData.phone}
                  onChangeText={(text) => handleInputChange('phone', text)}
                  placeholder="+97X XX XXX XXXX"
                  keyboardType="phone-pad"
                  textAlign="right"
                />
              </View>
            </View>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={[styles.label, { color: colors.text }]}>المدينة</Text>
              <View style={[styles.inputContainer, { 
                backgroundColor: colors.inputBackground,
                borderColor: colors.border 
              }]}>
                <Ionicons name="location" size={20} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholderTextColor={colors.placeholder}
                  value={formData.city}
                  onChangeText={(text) => handleInputChange('city', text)}
                  placeholder="طولكرم، نابلس..."
                  textAlign="right"
                />
              </View>
            </View>
          </View>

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
                onChangeText={(text) => handleInputChange('idNumber', text)}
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

          {/* Lawyer Certificate Upload */}
          {userType === 'lawyer' && (
            <View style={styles.lawyerSection}>
              <View style={styles.lawyerNotice}>
                <Ionicons name="briefcase" size={16} color="#1e40af" />
                <Text style={styles.lawyerNoticeText}>
                  معلومات إضافية للمحامين (مطلوبة للتحقق من الهوية)
                </Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>شهادة المحاماة (PDF)</Text>
                {certificateFile ? (
                  <View style={styles.fileSelected}>
                    <View style={styles.fileInfo}>
                      <Ionicons name="document" size={24} color="#10b981" />
                      <Text style={styles.fileName}>{certificateFile.name}</Text>
                    </View>
                    <TouchableOpacity onPress={handleRemoveFile} style={styles.removeButton}>
                      <Ionicons name="close-circle" size={24} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.fileUpload} onPress={handleFileSelect}>
                    <Ionicons name="cloud-upload" size={32} color="#9ca3af" />
                    <Text style={styles.fileUploadText}>اضغط لرفع الشهادة</Text>
                    <Text style={styles.fileUploadSubtext}>PDF فقط، حجم أقصى 5MB</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Password Fields */}
          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={[styles.label, { color: colors.text }]}>كلمة السر</Text>
              <View style={[styles.inputContainer, { 
                backgroundColor: colors.inputBackground,
                borderColor: passwordError ? '#ef4444' : colors.border 
              }]}>
                <Ionicons name="lock-closed" size={20} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={formData.password}
                  onChangeText={(text) => handleInputChange('password', text)}
                  placeholder="••••••••"
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry={!showPassword}
                  textAlign="right"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeIcon}
                >
                  <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={20} color={colors.placeholder} />
                </TouchableOpacity>
              </View>
              {passwordError ? (
                <View style={styles.errorRow}>
                  <Ionicons name="alert-circle" size={16} color="#dc2626" />
                  <Text style={styles.errorTextSmall}>{passwordError}</Text>
                </View>
              ) : null}
            </View>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={[styles.label, { color: colors.text }]}>تأكيد كلمة السر</Text>
              <View style={[styles.inputContainer, { 
                backgroundColor: colors.inputBackground,
                borderColor: confirmPasswordError ? '#ef4444' : colors.border 
              }]}>
                <Ionicons name="lock-closed" size={20} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={formData.confirmPassword}
                  onChangeText={(text) => handleInputChange('confirmPassword', text)}
                  placeholder="••••••••"
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry={!showConfirmPassword}
                  textAlign="right"
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.eyeIcon}
                >
                  <Ionicons name={showConfirmPassword ? 'eye-off' : 'eye'} size={20} color={colors.placeholder} />
                </TouchableOpacity>
              </View>
              {confirmPasswordError ? (
                <View style={styles.errorRow}>
                  <Ionicons name="alert-circle" size={16} color="#dc2626" />
                  <Text style={styles.errorTextSmall}>{confirmPasswordError}</Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* Terms Checkbox */}
          <TouchableOpacity
            style={styles.termsCheckbox}
            onPress={() => setTermsAccepted(!termsAccepted)}
          >
            <View style={[styles.checkbox, termsAccepted && styles.checkboxChecked]}>
              {termsAccepted && <Ionicons name="checkmark" size={16} color="#fff" />}
            </View>
            <Text style={styles.termsCheckboxText}>
              أوافق على{' '}
              <Text style={styles.termsLink} onPress={() => setShowTermsModal(true)}>
                الشروط والأحكام
              </Text>
              {' '}و{' '}
              <Text style={styles.termsLink} onPress={() => setShowPrivacyModal(true)}>
                سياسة الخصوصية
              </Text>
            </Text>
          </TouchableOpacity>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.submitButtonText}>إنشاء الحساب</Text>
                <Ionicons name="arrow-back" size={20} color="#fff" />
              </>
            )}
          </TouchableOpacity>

          {/* Login Link */}
          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>لديك حساب بالفعل؟ </Text>
            <Link href="/login" asChild>
              <TouchableOpacity>
                <Text style={styles.loginLink}>تسجيل الدخول</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>

      {/* Terms Modal */}
      <Modal
        visible={showTermsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowTermsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>الشروط والأحكام</Text>
              <TouchableOpacity onPress={() => setShowTermsModal(false)}>
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody}>
              <Text style={styles.modalText}>
                مرحباً بك في المنصة القانونية{'\n\n'}
                بموجب استخدامك لهذه المنصة، فإنك توافق على الالتزام بهذه الشروط والأحكام.
                {'\n\n'}
                المنصة القانونية هي منصة رقمية تربط بين العملاء والمحامين المرخصين لتقديم الاستشارات القانونية.
              </Text>
            </ScrollView>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setShowTermsModal(false)}
            >
              <Text style={styles.modalButtonText}>موافق</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Privacy Modal */}
      <Modal
        visible={showPrivacyModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPrivacyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>سياسة الخصوصية</Text>
              <TouchableOpacity onPress={() => setShowPrivacyModal(false)}>
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody}>
              <Text style={styles.modalText}>
                حماية خصوصيتك أولويتنا{'\n\n'}
                نحن نجمع المعلومات التالية لتقديم خدماتنا: الاسم، رقم الهوية، البريد الإلكتروني، رقم الهاتف.
                {'\n\n'}
                نطبق تدابير أمنية متقدمة لحماية معلوماتك.
              </Text>
            </ScrollView>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setShowPrivacyModal(false)}
            >
              <Text style={styles.modalButtonText}>موافق</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Success Message Overlay */}
      {showSuccessMessage && (
        <View style={styles.successOverlay}>
          <View style={[styles.successCard, { backgroundColor: isDark ? '#065f46' : '#d1fae5' }]}>
            <View style={[styles.successIconContainer, { 
              backgroundColor: isDark ? '#047857' : '#10b981' 
            }]}>
              <Ionicons 
                name={userType === 'lawyer' ? 'briefcase' : 'person'} 
                size={40} 
                color="#fff" 
              />
            </View>
            <Text style={[styles.successTitle, { 
              color: isDark ? '#d1fae5' : '#065f46' 
            }]}>
              {successMessage}
            </Text>
            <Text style={[styles.successSubtitle, { 
              color: isDark ? '#a7f3d0' : '#047857' 
            }]}>
              {successSubMessage}
            </Text>
            <View style={styles.successLoader}>
              <ActivityIndicator size="small" color={isDark ? '#34d399' : '#059669'} />
              <Text style={[styles.successLoaderText, { 
                color: isDark ? '#a7f3d0' : '#047857' 
              }]}>
                جارٍ التوجيه لصفحة تسجيل الدخول...
              </Text>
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
    marginBottom: 24,
  },
  logoContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 16,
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
  userTypeContainer: {
    flexDirection: 'row-reverse',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  userTypeButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  userTypeButtonActive: {
    backgroundColor: '#2563eb',
  },
  userTypeText: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    color: '#6b7280',
    marginRight: 8,
  },
  userTypeTextActive: {
    color: '#fff',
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
  row: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  inputGroup: {
    marginBottom: 20,
  },
  halfWidth: {
    flex: 1,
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
  inputSimple: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
    color: '#111827',
    textAlign: 'right',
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
  lawyerSection: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 20,
    marginTop: 8,
  },
  lawyerNotice: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  lawyerNoticeText: {
    color: '#1e40af',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
    flex: 1,
    textAlign: 'right',
  },
  fileUpload: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#d1d5db',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  fileUploadText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 8,
  },
  fileUploadSubtext: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  fileSelected: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#d1fae5',
    borderWidth: 2,
    borderColor: '#6ee7b7',
    borderRadius: 12,
    padding: 16,
  },
  fileInfo: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flex: 1,
  },
  fileName: {
    color: '#065f46',
    fontWeight: '600',
    marginRight: 12,
    flex: 1,
  },
  removeButton: {
    padding: 4,
  },
  termsCheckbox: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 4,
    marginLeft: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  termsCheckboxText: {
    flex: 1,
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'right',
  },
  termsLink: {
    color: '#2563eb',
    fontWeight: '600',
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
  loginContainer: {
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    marginTop: 24,
  },
  loginText: {
    color: '#6b7280',
    fontSize: 14,
  },
  loginLink: {
    color: '#2563eb',
    fontSize: 14,
    fontWeight: '600',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '100%',
    maxHeight: '80%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  modalBody: {
    padding: 20,
    maxHeight: 400,
  },
  modalText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 24,
    textAlign: 'right',
  },
  modalButton: {
    backgroundColor: '#2563eb',
    margin: 20,
    marginTop: 0,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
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
    width: '90%',
    maxWidth: 400,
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
    fontSize: 20,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 32,
  },
  successSubtitle: {
    fontSize: 15,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  successLoader: {
    alignItems: 'center',
    marginTop: 8,
  },
  successLoaderText: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    marginTop: 8,
  },
});
