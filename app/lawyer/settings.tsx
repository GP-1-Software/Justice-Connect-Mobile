import { useTheme } from '@/contexts/ThemeContext';
import { createDeletionRequest, getUserDeletionRequest } from '@/services/deletionRequestApi';
import { API_BASE_URL } from '@/utils/apiConfig';
import { Cairo_400Regular, Cairo_700Bold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

export default function Settings() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'security' | 'notifications' | 'account'>('security');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showErrorMessage, setShowErrorMessage] = useState(false);
  const [messageText, setMessageText] = useState('');

  // Account Deletion States
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [deletionRequestStatus, setDeletionRequestStatus] = useState<any>(null);

  // Password Change Form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Notification Settings
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    appointmentReminders: true,
    caseUpdates: true,
    marketingEmails: false,
  });

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
  });

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        const user = JSON.parse(userJson);
        setUserData(user);
        checkDeletionRequestStatus(user);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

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

  const checkDeletionRequestStatus = async (user: any) => {
    if (!user?.lawyer_id) return;

    const result = await getUserDeletionRequest(user.lawyer_id, 'lawyer');
    if (result.success && result.data) {
      setDeletionRequestStatus(result.data);
    }
  };

  const handlePasswordChange = async () => {
    setLoading(true);
    setMessage('');
    setError('');

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setError('يرجى ملء جميع الحقول');
      showError('يرجى ملء جميع الحقول');
      setLoading(false);
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('كلمات المرور الجديدة غير متطابقة');
      showError('كلمات المرور الجديدة غير متطابقة');
      setLoading(false);
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      showError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      setLoading(false);
      return;
    }

    try {
      // Use backend API instead of Supabase auth
      const response = await fetch(`${API_BASE_URL}/api/auth/change-password-lawyer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lawyer_id: userData?.lawyer_id,
          current_password: passwordForm.currentPassword,
          new_password: passwordForm.newPassword
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'فشل تغيير كلمة المرور');
      }

      setMessage('تم تغيير كلمة المرور بنجاح');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showSuccess('تم تغيير كلمة المرور بنجاح ✅');
    } catch (error: any) {
      setError(error.message || 'فشل تغيير كلمة المرور');
      showError(error.message || 'فشل تغيير كلمة المرور');
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationUpdate = () => {
    setLoading(true);
    setMessage('');
    setError('');

    setTimeout(() => {
      setMessage('تم حفظ إعدادات الإشعارات بنجاح');
      showSuccess('تم حفظ إعدادات الإشعارات بنجاح ✅');
      setLoading(false);
    }, 500);
  };

  const handleDeleteRequest = async () => {
    if (!deleteReason.trim()) {
      showError('يرجى إدخال سبب حذف الحساب');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    const result = await createDeletionRequest(userData.lawyer_id, 'lawyer', deleteReason);

    if (result.success) {
      showSuccess('تم إرسال طلب حذف الحساب بنجاح ✅');
      setShowDeleteModal(false);
      setDeleteReason('');
      await checkDeletionRequestStatus(userData);
    } else {
      showError(result.message || 'فشل إرسال طلب حذف الحساب');
    }

    setLoading(false);
  };

  if (!fontsLoaded || !userData) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#2563eb" />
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
          <Text style={styles.headerTitle}>الإعدادات</Text>
          <Text style={styles.headerSubtitle}>إدارة إعدادات الأمان والإشعارات والحساب</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Tabs */}
      <View style={[styles.tabsContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          <TouchableOpacity
            onPress={() => setActiveTab('security')}
            style={[
              styles.tab,
              activeTab === 'security' && styles.tabActive,
              { borderBottomColor: activeTab === 'security' ? '#8b5cf6' : 'transparent' },
            ]}
          >
            <Ionicons name="shield-checkmark" size={18} color={activeTab === 'security' ? '#8b5cf6' : colors.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === 'security' ? '#8b5cf6' : colors.textSecondary }]}>
              الأمان
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('notifications')}
            style={[
              styles.tab,
              activeTab === 'notifications' && styles.tabActive,
              { borderBottomColor: activeTab === 'notifications' ? '#8b5cf6' : 'transparent' },
            ]}
          >
            <Ionicons name="notifications" size={18} color={activeTab === 'notifications' ? '#8b5cf6' : colors.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === 'notifications' ? '#8b5cf6' : colors.textSecondary }]}>
              الإشعارات
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('account')}
            style={[
              styles.tab,
              activeTab === 'account' && styles.tabActive,
              { borderBottomColor: activeTab === 'account' ? '#8b5cf6' : 'transparent' },
            ]}
          >
            <Ionicons name="trash" size={18} color={activeTab === 'account' ? '#8b5cf6' : colors.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === 'account' ? '#8b5cf6' : colors.textSecondary }]}>
              إدارة الحساب
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Messages - Now using custom toast messages instead */}

        {/* Security Tab */}
        {activeTab === 'security' && (
          <View style={[styles.tabContent, { backgroundColor: colors.card }]}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons name="shield-checkmark" size={24} color="#8b5cf6" />
              </View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>تغيير كلمة المرور</Text>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>
                كلمة المرور الحالية <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                value={passwordForm.currentPassword}
                onChangeText={(text) => setPasswordForm({ ...passwordForm, currentPassword: text })}
                placeholder="أدخل كلمة المرور الحالية"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: isDark ? '#374151' : '#f3f4f6',
                    borderColor: colors.border,
                  },
                ]}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>
                كلمة المرور الجديدة <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                value={passwordForm.newPassword}
                onChangeText={(text) => setPasswordForm({ ...passwordForm, newPassword: text })}
                placeholder="أدخل كلمة المرور الجديدة"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: isDark ? '#374151' : '#f3f4f6',
                    borderColor: colors.border,
                  },
                ]}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>
                تأكيد كلمة المرور الجديدة <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                value={passwordForm.confirmPassword}
                onChangeText={(text) => setPasswordForm({ ...passwordForm, confirmPassword: text })}
                placeholder="أعد إدخال كلمة المرور"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: isDark ? '#374151' : '#f3f4f6',
                    borderColor: colors.border,
                  },
                ]}
              />
            </View>

            <TouchableOpacity
              onPress={handlePasswordChange}
              disabled={loading}
              style={[styles.submitButton, { opacity: loading ? 0.5 : 1 }]}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="key" size={20} color="#fff" />
                  <Text style={styles.submitButtonText}>تغيير كلمة المرور</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <View style={[styles.tabContent, { backgroundColor: colors.card }]}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons name="notifications" size={24} color="#2563eb" />
              </View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>إعدادات الإشعارات</Text>
            </View>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>إشعارات البريد الإلكتروني</Text>
                <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                  تلقي الإشعارات عبر البريد الإلكتروني
                </Text>
              </View>
              <Switch
                value={notificationSettings.emailNotifications}
                onValueChange={(value) =>
                  setNotificationSettings({ ...notificationSettings, emailNotifications: value })
                }
                trackColor={{ false: '#d1d5db', true: '#3b82f6' }}
                thumbColor="#fff"
              />
            </View>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>إشعارات الرسائل النصية</Text>
                <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                  تلقي الإشعارات عبر الرسائل النصية
                </Text>
              </View>
              <Switch
                value={notificationSettings.smsNotifications}
                onValueChange={(value) =>
                  setNotificationSettings({ ...notificationSettings, smsNotifications: value })
                }
                trackColor={{ false: '#d1d5db', true: '#3b82f6' }}
                thumbColor="#fff"
              />
            </View>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>تذكير بالمواعيد</Text>
                <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                  تلقي تذكير قبل المواعيد
                </Text>
              </View>
              <Switch
                value={notificationSettings.appointmentReminders}
                onValueChange={(value) =>
                  setNotificationSettings({ ...notificationSettings, appointmentReminders: value })
                }
                trackColor={{ false: '#d1d5db', true: '#3b82f6' }}
                thumbColor="#fff"
              />
            </View>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>تحديثات القضايا</Text>
                <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                  تلقي إشعارات عن تحديثات القضايا
                </Text>
              </View>
              <Switch
                value={notificationSettings.caseUpdates}
                onValueChange={(value) =>
                  setNotificationSettings({ ...notificationSettings, caseUpdates: value })
                }
                trackColor={{ false: '#d1d5db', true: '#3b82f6' }}
                thumbColor="#fff"
              />
            </View>

            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>رسائل تسويقية</Text>
                <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                  تلقي عروض وأخبار المنصة
                </Text>
              </View>
              <Switch
                value={notificationSettings.marketingEmails}
                onValueChange={(value) =>
                  setNotificationSettings({ ...notificationSettings, marketingEmails: value })
                }
                trackColor={{ false: '#d1d5db', true: '#3b82f6' }}
                thumbColor="#fff"
              />
            </View>

            <TouchableOpacity
              onPress={handleNotificationUpdate}
              disabled={loading}
              style={[styles.submitButton, { opacity: loading ? 0.5 : 1 }]}
            >
              <Text style={styles.submitButtonText}>
                {loading ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Account Management Tab */}
        {activeTab === 'account' && (
          <View style={[styles.tabContent, { backgroundColor: colors.card }]}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Ionicons name="trash" size={24} color="#ef4444" />
              </View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>إدارة الحساب</Text>
            </View>

            <View style={styles.dangerZone}>
              <View style={styles.dangerHeader}>
                <Ionicons name="alert-circle" size={24} color="#ef4444" />
                <Text style={styles.dangerTitle}>حذف الحساب</Text>
              </View>
              <Text style={styles.dangerDescription}>
                حذف حسابك سيؤدي إلى إزالة جميع بياناتك بشكل دائم. هذا الإجراء لا يمكن التراجع عنه.
              </Text>

              {deletionRequestStatus ? (
                <View style={styles.statusBox}>
                  <Text style={styles.statusText}>
                    <Text style={styles.statusLabel}>حالة الطلب: </Text>
                    {deletionRequestStatus.status === 'pending' ? 'قيد المراجعة' : deletionRequestStatus.status}
                  </Text>
                  <Text style={styles.statusDate}>
                    تاريخ الطلب: {new Date(deletionRequestStatus.created_at).toLocaleDateString('ar-EG')}
                  </Text>
                </View>
              ) : (
                <TouchableOpacity onPress={() => setShowDeleteModal(true)} style={styles.deleteButton}>
                  <Text style={styles.deleteButtonText}>طلب حذف الحساب</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Delete Account Modal */}
      <Modal visible={showDeleteModal} animationType="slide" transparent onRequestClose={() => setShowDeleteModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>تأكيد حذف الحساب</Text>
            <Text style={[styles.modalDescription, { color: colors.textSecondary }]}>
              يرجى إدخال سبب حذف الحساب. سيتم مراجعة طلبك من قبل الإدارة.
            </Text>
            <TextInput
              value={deleteReason}
              onChangeText={setDeleteReason}
              placeholder="سبب حذف الحساب..."
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={4}
              style={[
                styles.modalTextArea,
                {
                  color: colors.text,
                  backgroundColor: isDark ? '#374151' : '#f3f4f6',
                  borderColor: colors.border,
                },
              ]}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                onPress={handleDeleteRequest}
                disabled={loading}
                style={[styles.modalDeleteButton, { opacity: loading ? 0.5 : 1 }]}
              >
                <Text style={styles.modalDeleteButtonText}>
                  {loading ? 'جاري الإرسال...' : 'إرسال الطلب'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setShowDeleteModal(false);
                  setDeleteReason('');
                }}
                style={[styles.modalCancelButton, { backgroundColor: isDark ? '#374151' : '#e5e7eb' }]}
              >
                <Text style={[styles.modalCancelButtonText, { color: colors.text }]}>إلغاء</Text>
              </TouchableOpacity>
            </View>
          </View>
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
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: '#2563eb',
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
  tabsContainer: {
    borderBottomWidth: 1,
  },
  tabsScroll: {
    paddingHorizontal: 16,
  },
  tab: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
  },
  tabActive: {},
  tabText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  tabContent: {
    borderRadius: 12,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'Cairo_700Bold',
  },
  required: {
    color: '#ef4444',
  },
  input: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    fontSize: 14,
    textAlign: 'right',
    fontFamily: 'Cairo_400Regular',
  },
  submitButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 24,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  settingItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  settingInfo: {
    flex: 1,
    marginLeft: 16,
  },
  settingTitle: {
    fontSize: 16,
    marginBottom: 4,
    fontFamily: 'Cairo_700Bold',
  },
  settingDescription: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
  },
  dangerZone: {
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  dangerHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  dangerTitle: {
    fontSize: 18,
    color: '#991b1b',
    fontFamily: 'Cairo_700Bold',
  },
  dangerDescription: {
    fontSize: 14,
    color: '#b91c1c',
    marginBottom: 16,
    textAlign: 'right',
    fontFamily: 'Cairo_400Regular',
  },
  statusBox: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderColor: '#fcd34d',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  statusText: {
    fontSize: 14,
    color: '#92400e',
    marginBottom: 4,
    textAlign: 'right',
    fontFamily: 'Cairo_400Regular',
  },
  statusLabel: {
    fontFamily: 'Cairo_700Bold',
  },
  statusDate: {
    fontSize: 12,
    color: '#b45309',
    textAlign: 'right',
    fontFamily: 'Cairo_400Regular',
  },
  deleteButton: {
    backgroundColor: '#ef4444',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    marginBottom: 12,
    textAlign: 'right',
    fontFamily: 'Cairo_700Bold',
  },
  modalDescription: {
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'right',
    fontFamily: 'Cairo_400Regular',
  },
  modalTextArea: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 14,
    textAlign: 'right',
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 16,
    fontFamily: 'Cairo_400Regular',
  },
  modalButtons: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  modalDeleteButton: {
    flex: 1,
    backgroundColor: '#ef4444',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalDeleteButtonText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCancelButtonText: {
    fontSize: 14,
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
