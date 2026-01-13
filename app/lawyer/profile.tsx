import { useTheme } from '@/contexts/ThemeContext';
import { useCustomAlert } from '@/hooks/useCustomAlert';
import { supabase } from '@/lib/supabase';
import { Cairo_400Regular, Cairo_700Bold, Cairo_800ExtraBold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Linking,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { ServicesManager } from '../../components/ServicesManager';
import { WorkingHours } from '../../components/WorkingHours';

export default function LawyerProfile() {
  const router = useRouter();
  const { tab } = useLocalSearchParams();
  const { isDark, toggleTheme, colors } = useTheme();
  const { showAlert, AlertComponent } = useCustomAlert();
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [activeTab, setActiveTab] = useState(tab ? String(tab) : 'personal');
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    city: '',
    specialization: [] as string[],
    bio: '',
    years_of_experience: '',
    license_number: '',
    profile_image_url: '',
    license_url: '',
    license_verification_status: '',
    certificate_url: '',
    certificate_verification_status: '',
    id_card_url: '',
    id_card_verification_status: '',
  });

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
    Cairo_800ExtraBold,
  });

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        const user = JSON.parse(userJson);
        
        // Fetch full lawyer data from Supabase
        const { data: lawyerData, error } = await supabase
          .from('lawyers')
          .select('*')
          .eq('lawyer_id', user.lawyer_id)
          .single();

        if (error) {
          console.error('Error fetching lawyer data:', error);
          setUserData(user);
          setFormData({
            first_name: user.first_name || '',
            last_name: user.last_name || '',
            phone: user.phone || '',
            email: user.email || '',
            city: user.city || '',
            specialization: [],
            bio: '',
            years_of_experience: '',
            license_number: '',
            profile_image_url: '',
            license_url: '',
            license_verification_status: '',
            certificate_url: '',
            certificate_verification_status: '',
            id_card_url: '',
            id_card_verification_status: '',
          });
        } else {
          const fullData = { ...user, ...lawyerData };
          setUserData(fullData);
          setFormData({
            first_name: lawyerData.first_name || '',
            last_name: lawyerData.last_name || '',
            phone: lawyerData.phone || '',
            email: lawyerData.email || '',
            city: lawyerData.city || '',
            specialization: Array.isArray(lawyerData.specialization) 
              ? lawyerData.specialization 
              : (lawyerData.specialization ? [lawyerData.specialization] : []),
            bio: lawyerData.bio || '',
            years_of_experience: lawyerData.years_of_experience?.toString() || '',
            license_number: lawyerData.license_number || '',
            profile_image_url: lawyerData.profile_image_url || '',
            license_url: lawyerData.license_url || '',
            license_verification_status: lawyerData.license_verification_status || '',
            certificate_url: lawyerData.certificate_url || '',
            certificate_verification_status: lawyerData.certificate_verification_status || '',
            id_card_url: lawyerData.id_card_url || '',
            id_card_verification_status: lawyerData.id_card_verification_status || '',
          });
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const handleImageUpload = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setUploadingImage(true);
        const image = result.assets[0];
        
        // Create file extension and name
        const fileExt = image.uri.split('.').pop() || 'jpg';
        const fileName = `lawyer_${userData.lawyer_id}_${Date.now()}.${fileExt}`;
        
        // Create FormData for React Native
        const uploadFormData = new FormData();
        uploadFormData.append('file', {
          uri: image.uri,
          name: fileName,
          type: `image/${fileExt}`,
        } as any);

        // Upload using fetch directly to Supabase Storage API
        const uploadUrl = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/avatars/${fileName}`;
        
        const uploadResponse = await fetch(uploadUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
          },
          body: uploadFormData,
        });

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json();
          throw new Error(errorData.message || 'فشل رفع الصورة');
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);

        // Update lawyer profile
        const { error: updateError } = await supabase
          .from('lawyers')
          .update({ profile_image_url: publicUrl })
          .eq('lawyer_id', userData.lawyer_id);

        if (updateError) throw updateError;

        setFormData({ ...formData, profile_image_url: publicUrl });
        showAlert({
          title: 'نجاح',
          message: 'تم تحديث صورة الملف الشخصي بنجاح',
          type: 'success',
        });
      }
    } catch (error: any) {
      console.error('Error uploading image:', error);
      showAlert({
        title: 'خطأ',
        message: `حدث خطأ في رفع الصورة: ${error.message}`,
        type: 'error',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDocumentUpload = async (docType: string) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets[0]) return;

      setUploadingDoc(true);
      const doc = result.assets[0];
      
      const fileExt = doc.name.split('.').pop() || 'pdf';
      const fileName = `${userData.lawyer_id}/${docType}_${Date.now()}.${fileExt}`;
      
      // Create FormData
      const uploadFormData = new FormData();
      uploadFormData.append('file', {
        uri: doc.uri,
        name: fileName,
        type: doc.mimeType || 'application/pdf',
      } as any);

      // Upload to Supabase Storage
      const uploadUrl = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/lawyer-documents/${fileName}`;
      
      const uploadResponse = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: uploadFormData,
      });

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json();
        throw new Error(errorData.message || 'فشل رفع المستند');
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('lawyer-documents')
        .getPublicUrl(fileName);

      // Update lawyer profile
      const updateField = `${docType}_url`;
      const statusField = `${docType}_verification_status`;
      
      const { error: updateError } = await supabase
        .from('lawyers')
        .update({
          [updateField]: publicUrl,
          [statusField]: 'pending',
        })
        .eq('lawyer_id', userData.lawyer_id);

      if (updateError) throw updateError;

      showAlert({
        title: 'نجاح',
        message: 'تم رفع المستند بنجاح',
        type: 'success',
      });
      await loadUserData();
    } catch (error: any) {
      console.error('Error uploading document:', error);
      showAlert({
        title: 'خطأ',
        message: `حدث خطأ في رفع المستند: ${error.message}`,
        type: 'error',
      });
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDocumentDelete = async (docType: string) => {
    showAlert({
      title: 'تأكيد الحذف',
      message: 'هل أنت متأكد من حذف هذا المستند؟',
      type: 'confirm',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
      onCancel: () => {
        // Just close the alert without doing anything
      },
      onConfirm: async () => {
        try {
          const urlField = `${docType}_url`;
          const statusField = `${docType}_verification_status`;
          
          const { error } = await supabase
            .from('lawyers')
            .update({
              [urlField]: null,
              [statusField]: null,
            })
            .eq('lawyer_id', userData.lawyer_id);

          if (error) throw error;

          showAlert({
            title: 'نجاح',
            message: 'تم حذف المستند بنجاح',
            type: 'success',
          });
          await loadUserData();
        } catch (error: any) {
          console.error('Error deleting document:', error);
          showAlert({
            title: 'خطأ',
            message: 'حدث خطأ أثناء حذف المستند',
            type: 'error',
          });
        }
      },
    });
  };

  const handleSave = async () => {
    if (!userData) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('lawyers')
        .update({
          first_name: formData.first_name,
          last_name: formData.last_name,
          phone: formData.phone,
          city: formData.city,
          specialization: formData.specialization,
          bio: formData.bio,
          years_of_experience: formData.years_of_experience ? parseInt(formData.years_of_experience) : null,
          license_number: formData.license_number,
        })
        .eq('lawyer_id', userData.lawyer_id);

      if (error) throw error;

      showAlert({
        title: 'نجاح',
        message: 'تم حفظ التغييرات بنجاح',
        type: 'success',
      });
      await loadUserData();
    } catch (error: any) {
      console.error('Profile update error:', error);
      showAlert({
        title: 'خطأ',
        message: 'حدث خطأ أثناء حفظ التغييرات',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleViewDocument = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        showAlert({
          title: 'خطأ',
          message: 'لا يمكن فتح هذا المستند',
          type: 'error',
        });
      }
    } catch (error) {
      console.error('Error opening document:', error);
      showAlert({
        title: 'خطأ',
        message: 'حدث خطأ أثناء فتح المستند',
        type: 'error',
      });
    }
  };

  const toggleSpecialization = (spec: string) => {
    const currentSpecs = formData.specialization || [];
    if (currentSpecs.includes(spec)) {
      setFormData({
        ...formData,
        specialization: currentSpecs.filter(s => s !== spec),
      });
    } else {
      setFormData({
        ...formData,
        specialization: [...currentSpecs, spec],
      });
    }
  };

  if (!fontsLoaded) {
    return null;
  }

  const tabs = [
    { id: 'personal', label: 'المعلومات الشخصية', icon: 'person' },
    { id: 'licenses', label: 'التراخيص والشهادات', icon: 'ribbon' },
    { id: 'services', label: 'الخدمات والأسعار', icon: 'briefcase' },
    { id: 'hours', label: 'ساعات العمل', icon: 'time' },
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
          <Text style={[styles.headerTitle, { color: colors.text }]}>الملف الشخصي</Text>
        </View>
        <TouchableOpacity
          style={[styles.iconButton, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
          onPress={toggleTheme}
        >
          <Ionicons name={isDark ? 'sunny' : 'moon'} size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={[styles.tabsContainer, { backgroundColor: colors.card }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tab,
                activeTab === tab.id && styles.activeTab,
                { borderBottomColor: activeTab === tab.id ? '#2563eb' : 'transparent' },
              ]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Ionicons
                name={tab.icon as any}
                size={20}
                color={activeTab === tab.id ? '#2563eb' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === tab.id ? '#2563eb' : colors.textSecondary },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView style={styles.content}>
        {/* Personal Info Tab */}
        {activeTab === 'personal' && (
          <>
            {/* Profile Image Section */}
            <View style={[styles.imageSection, { backgroundColor: isDark ? '#1f4d3d' : '#d1fae5' }]}>
              <View style={styles.imageContainer}>
                <TouchableOpacity onPress={handleImageUpload} style={styles.avatarWrapper}>
                  {formData.profile_image_url ? (
                    <Image source={{ uri: formData.profile_image_url }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: '#10b981' }]}>
                      <Ionicons name="person" size={48} color="#fff" />
                    </View>
                  )}
                  <View style={styles.cameraButton}>
                    {uploadingImage ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Ionicons name="camera" size={20} color="#fff" />
                    )}
                  </View>
                </TouchableOpacity>
                <Text style={[styles.imageHint, { color: isDark ? '#a7f3d0' : '#065f46' }]}>
                  {uploadingImage ? '⏳ جاري رفع الصورة...' : '📸 اضغط على أيقونة الكاميرا لتغيير الصورة'}
                </Text>
                <Text style={[styles.imageSubHint, { color: isDark ? '#6ee7b7' : '#047857' }]}>
                  JPG, PNG أو GIF • حد أقصى 5 ميجابايت
                </Text>
              </View>
            </View>

            {/* Form Fields */}
            <View style={styles.formContainer}>
          {/* First Name & Last Name */}
          <View style={styles.row}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>الاسم الأول</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text }]}
                value={formData.first_name}
                onChangeText={(text) => setFormData({ ...formData, first_name: text })}
                placeholder="Ameed"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>الاسم الأخير</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text }]}
                value={formData.last_name}
                onChangeText={(text) => setFormData({ ...formData, last_name: text })}
                placeholder="Salameh"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
          </View>

          {/* Email & Phone */}
          <View style={styles.row}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>البريد الإلكتروني</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.textSecondary }]}
                value={formData.email}
                editable={false}
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>رقم الهاتف</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text }]}
                value={formData.phone}
                onChangeText={(text) => setFormData({ ...formData, phone: text })}
                placeholder="0595693849"
                keyboardType="phone-pad"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
          </View>

          {/* City */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>المدينة</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text }]}
              value={formData.city}
              onChangeText={(text) => setFormData({ ...formData, city: text })}
              placeholder="نابلس"
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          {/* Specialization Checkboxes */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>التخصص (يمكن اختيار أكثر من تخصص)</Text>
            <View style={styles.checkboxGrid}>
              {['قانون تجاري', 'قانون جنائي', 'قانون مدني', 'قانون الأسرة', 'قانون العمل', 'قانون العقارات'].map((spec) => {
                const isSelected = (formData.specialization || []).includes(spec);
                return (
                  <TouchableOpacity
                    key={spec}
                    style={[
                      styles.checkbox,
                      {
                        backgroundColor: isSelected ? '#dbeafe' : colors.inputBackground,
                        borderColor: isSelected ? '#2563eb' : '#d1d5db',
                      },
                    ]}
                    onPress={() => toggleSpecialization(spec)}
                  >
                    <Ionicons
                      name={isSelected ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={isSelected ? '#2563eb' : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.checkboxLabel,
                        {
                          color: isSelected ? '#2563eb' : colors.text,
                        },
                      ]}
                    >
                      {spec}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Years of Experience */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>سنوات الخبرة</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text }]}
              value={formData.years_of_experience}
              onChangeText={(text) => setFormData({ ...formData, years_of_experience: text })}
              placeholder="12"
              keyboardType="numeric"
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          {/* License Number */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>رقم الترخيص المحامي</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text }]}
              value={formData.license_number}
              onChangeText={(text) => setFormData({ ...formData, license_number: text })}
              placeholder="321321"
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          {/* Bio */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>السيرة الذاتية</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: colors.inputBackground, color: colors.text }]}
              value={formData.bio}
              onChangeText={(text) => setFormData({ ...formData, bio: text })}
              placeholder="حاصل على شهادة محاماة كلير 4 سنوات في جامعة النجاح الوطنية"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={loading}
          >
            {loading ? (
              <>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={styles.saveButtonText}>جاري الحفظ...</Text>
              </>
            ) : (
              <>
                <Ionicons name="save" size={20} color="#fff" />
                <Text style={styles.saveButtonText}>حفظ التغييرات</Text>
              </>
            )}
          </TouchableOpacity>
            </View>
          </>
        )}

        {/* Licenses Tab */}
        {activeTab === 'licenses' && (
          <View style={styles.formContainer}>
            {/* Info Banner */}
            <View style={[styles.infoBanner, { backgroundColor: isDark ? '#1e3a8a' : '#dbeafe' }]}>
              <Text style={[styles.infoBannerText, { color: isDark ? '#93c5fd' : '#1e40af' }]}>
                يرجى رفع المستندات المطلوبة للتحقق من هويتك المهنية. ستتم مراجعة المستندات من قبل الإدارة.
              </Text>
            </View>

            {/* License Document */}
            <View style={[styles.docSection, { backgroundColor: isDark ? '#374151' : '#f9fafb' }]}>
              <Text style={[styles.docTitle, { color: colors.text }]}>رخصة مزاولة المهنة</Text>
              <Text style={[styles.docDescription, { color: colors.textSecondary }]}>
                رخصة مزاولة مهنة المحاماة الصادرة من نقابة المحامين
              </Text>

              <TouchableOpacity
                style={[styles.uploadButton, { borderColor: isDark ? '#4b5563' : '#d1d5db' }]}
                onPress={() => handleDocumentUpload('license')}
                disabled={uploadingDoc}
              >
                {uploadingDoc ? (
                  <>
                    <ActivityIndicator size="small" color="#2563eb" />
                    <Text style={[styles.uploadButtonText, { color: colors.textSecondary }]}>جاري الرفع...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="cloud-upload" size={20} color="#2563eb" />
                    <Text style={[styles.uploadButtonText, { color: colors.textSecondary }]}>
                      {formData.license_url ? 'استبدال المستند' : 'رفع مستند'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {formData.license_url ? (
                <View style={[styles.docCard, { backgroundColor: colors.card }]}>
                  <View style={styles.docInfo}>
                    <Ionicons name="document" size={16} color={colors.textSecondary} />
                    <View style={styles.docStatus}>
                      {formData.license_verification_status === 'verified' && (
                        <View style={styles.statusBadgeVerified}>
                          <Ionicons name="checkmark-circle" size={12} color="#10b981" />
                          <Text style={styles.statusTextVerified}>موثق</Text>
                        </View>
                      )}
                      {formData.license_verification_status === 'pending' && (
                        <View style={styles.statusBadgePending}>
                          <Ionicons name="time" size={12} color="#f59e0b" />
                          <Text style={styles.statusTextPending}>قيد المراجعة</Text>
                        </View>
                      )}
                      <TouchableOpacity onPress={() => handleViewDocument(formData.license_url)}>
                        <Text style={styles.viewDocText}>عرض المستند</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => handleDocumentDelete('license')}>
                    <Ionicons name="trash" size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={[styles.noDocText, { color: colors.textSecondary }]}>
                  لا توجد مستندات مرفوعة
                </Text>
              )}
            </View>

            {/* Certificate Document */}
            <View style={[styles.docSection, { backgroundColor: isDark ? '#374151' : '#f9fafb' }]}>
              <Text style={[styles.docTitle, { color: colors.text }]}>الشهادات الأكاديمية</Text>
              <Text style={[styles.docDescription, { color: colors.textSecondary }]}>
                شهادة البكالوريوس في القانون أو الشهادات العليا
              </Text>

              <TouchableOpacity
                style={[styles.uploadButton, { borderColor: isDark ? '#4b5563' : '#d1d5db' }]}
                onPress={() => handleDocumentUpload('certificate')}
                disabled={uploadingDoc}
              >
                {uploadingDoc ? (
                  <>
                    <ActivityIndicator size="small" color="#2563eb" />
                    <Text style={[styles.uploadButtonText, { color: colors.textSecondary }]}>جاري الرفع...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="cloud-upload" size={20} color="#2563eb" />
                    <Text style={[styles.uploadButtonText, { color: colors.textSecondary }]}>
                      {formData.certificate_url ? 'استبدال المستند' : 'رفع مستند'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {formData.certificate_url ? (
                <View style={[styles.docCard, { backgroundColor: colors.card }]}>
                  <View style={styles.docInfo}>
                    <Ionicons name="document" size={16} color={colors.textSecondary} />
                    <View style={styles.docStatus}>
                      {formData.certificate_verification_status === 'verified' && (
                        <View style={styles.statusBadgeVerified}>
                          <Ionicons name="checkmark-circle" size={12} color="#10b981" />
                          <Text style={styles.statusTextVerified}>موثق</Text>
                        </View>
                      )}
                      {formData.certificate_verification_status === 'pending' && (
                        <View style={styles.statusBadgePending}>
                          <Ionicons name="time" size={12} color="#f59e0b" />
                          <Text style={styles.statusTextPending}>قيد المراجعة</Text>
                        </View>
                      )}
                      <TouchableOpacity onPress={() => handleViewDocument(formData.certificate_url)}>
                        <Text style={styles.viewDocText}>عرض المستند</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => handleDocumentDelete('certificate')}>
                    <Ionicons name="trash" size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={[styles.noDocText, { color: colors.textSecondary }]}>
                  لا توجد مستندات مرفوعة
                </Text>
              )}
            </View>

            {/* ID Card Document */}
            <View style={[styles.docSection, { backgroundColor: isDark ? '#374151' : '#f9fafb' }]}>
              <Text style={[styles.docTitle, { color: colors.text }]}>بطاقة الهوية الوطنية</Text>
              <Text style={[styles.docDescription, { color: colors.textSecondary }]}>
                بطاقة الهوية الوطنية سارية المفعول
              </Text>

              <TouchableOpacity
                style={[styles.uploadButton, { borderColor: isDark ? '#4b5563' : '#d1d5db' }]}
                onPress={() => handleDocumentUpload('id_card')}
                disabled={uploadingDoc}
              >
                {uploadingDoc ? (
                  <>
                    <ActivityIndicator size="small" color="#2563eb" />
                    <Text style={[styles.uploadButtonText, { color: colors.textSecondary }]}>جاري الرفع...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="cloud-upload" size={20} color="#2563eb" />
                    <Text style={[styles.uploadButtonText, { color: colors.textSecondary }]}>
                      {formData.id_card_url ? 'استبدال المستند' : 'رفع مستند'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {formData.id_card_url ? (
                <View style={[styles.docCard, { backgroundColor: colors.card }]}>
                  <View style={styles.docInfo}>
                    <Ionicons name="document" size={16} color={colors.textSecondary} />
                    <View style={styles.docStatus}>
                      {formData.id_card_verification_status === 'verified' && (
                        <View style={styles.statusBadgeVerified}>
                          <Ionicons name="checkmark-circle" size={12} color="#10b981" />
                          <Text style={styles.statusTextVerified}>موثق</Text>
                        </View>
                      )}
                      {formData.id_card_verification_status === 'pending' && (
                        <View style={styles.statusBadgePending}>
                          <Ionicons name="time" size={12} color="#f59e0b" />
                          <Text style={styles.statusTextPending}>قيد المراجعة</Text>
                        </View>
                      )}
                      <TouchableOpacity onPress={() => handleViewDocument(formData.id_card_url)}>
                        <Text style={styles.viewDocText}>عرض المستند</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => handleDocumentDelete('id_card')}>
                    <Ionicons name="trash" size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={[styles.noDocText, { color: colors.textSecondary }]}>
                  لا توجد مستندات مرفوعة
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Services Tab */}
        {activeTab === 'services' && userData && (
          <ServicesManager lawyerId={userData.lawyer_id} />
        )}

        {/* Hours Tab */}
        {activeTab === 'hours' && userData && (
          <WorkingHours lawyerId={userData.lawyer_id} />
        )}
      </ScrollView>
      {AlertComponent}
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
  content: {
    flex: 1,
  },
  imageSection: {
    padding: 24,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#10b981',
  },
  imageContainer: {
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: '#fff',
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#fff',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#10b981',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  imageHint: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  imageSubHint: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
  },
  formContainer: {
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  inputGroup: {
    flex: 1,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 8,
    textAlign: 'right',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
    minHeight: 100,
  },
  checkboxGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  checkbox: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    width: '48%',
  },
  checkboxLabel: {
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
  },
  saveButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  tabsContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2,
  },
  activeTab: {
    borderBottomColor: '#2563eb',
  },
  tabText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  infoBanner: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  infoBannerText: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  docSection: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  docTitle: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 4,
    textAlign: 'right',
  },
  docDescription: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    marginBottom: 12,
    textAlign: 'right',
  },
  uploadButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 8,
    marginBottom: 12,
  },
  uploadButtonText: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
  },
  docCard: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
  },
  docInfo: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  docStatus: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  statusBadgeVerified: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#d1fae5',
    borderRadius: 12,
  },
  statusTextVerified: {
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
    color: '#10b981',
  },
  statusBadgePending: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#fef3c7',
    borderRadius: 12,
  },
  statusTextPending: {
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
    color: '#f59e0b',
  },
  viewDocText: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
  noDocText: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    paddingVertical: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    margin: 16,
    borderRadius: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    marginTop: 16,
  },
});
