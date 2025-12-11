import { useTheme } from '@/contexts/ThemeContext';
import { useCustomAlert } from '@/hooks/useCustomAlert';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface Service {
  service_id: string;
  service_name: string;
  description: string;
  price: number;
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
}

interface ServicesManagerProps {
  lawyerId: string;
}

export const ServicesManager: React.FC<ServicesManagerProps> = ({ lawyerId }) => {
  const { isDark, colors } = useTheme();
  const { showAlert, AlertComponent } = useCustomAlert();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    service_name: '',
    description: '',
    price: '',
    duration_minutes: '',
    is_active: true,
  });

  useEffect(() => {
    loadServices();
  }, [lawyerId]);

  const loadServices = async () => {
    if (!lawyerId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('lawyer_services')
        .select('*')
        .eq('lawyer_id', lawyerId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setServices(data || []);
    } catch (error: any) {
      console.error('Services load error:', error.message);
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      service_name: '',
      description: '',
      price: '',
      duration_minutes: '',
      is_active: true,
    });
    setEditingId(null);
    setShowAddForm(false);
  };

  const handleAdd = async () => {
    if (!lawyerId) return;

    try {
      const { data, error } = await supabase
        .from('lawyer_services')
        .insert([
          {
            lawyer_id: lawyerId,
            service_name: formData.service_name,
            description: formData.description,
            price: parseFloat(formData.price),
            duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
            is_active: formData.is_active,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      setServices((prev) => [data, ...prev]);
      resetForm();
      showAlert({
        title: 'نجاح',
        message: 'تمت إضافة الخدمة بنجاح',
        type: 'success',
      });
    } catch (error: any) {
      console.error('Add service error:', error.message);
      showAlert({
        title: 'خطأ',
        message: 'حدث خطأ أثناء إضافة الخدمة',
        type: 'error',
      });
    }
  };

  const handleEdit = async (serviceId: string) => {
    try {
      const { data, error } = await supabase
        .from('lawyer_services')
        .update({
          service_name: formData.service_name,
          description: formData.description,
          price: parseFloat(formData.price),
          duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
          is_active: formData.is_active,
        })
        .eq('service_id', serviceId)
        .select()
        .single();

      if (error) throw error;

      setServices((prev) => prev.map((s) => (s.service_id === serviceId ? data : s)));
      resetForm();
      showAlert({
        title: 'نجاح',
        message: 'تم تحديث الخدمة بنجاح',
        type: 'success',
      });
    } catch (error: any) {
      console.error('Edit service error:', error.message);
      showAlert({
        title: 'خطأ',
        message: 'حدث خطأ أثناء تحديث الخدمة',
        type: 'error',
      });
    }
  };

  const handleDelete = async (serviceId: string) => {
    showAlert({
      title: 'تأكيد الحذف',
      message: 'هل أنت متأكد من حذف هذه الخدمة؟',
      type: 'confirm',
      confirmText: 'حذف',
      cancelText: 'إلغاء',
      onCancel: () => {},
      onConfirm: async () => {
        try {
          const { error } = await supabase
            .from('lawyer_services')
            .delete()
            .eq('service_id', serviceId);

          if (error) throw error;
          setServices((prev) => prev.filter((s) => s.service_id !== serviceId));
          showAlert({
            title: 'نجاح',
            message: 'تم حذف الخدمة بنجاح',
            type: 'success',
          });
        } catch (error: any) {
          console.error('Delete service error:', error.message);
          showAlert({
            title: 'خطأ',
            message: 'حدث خطأ أثناء حذف الخدمة',
            type: 'error',
          });
        }
      },
    });
  };

  const startEdit = (service: Service) => {
    setFormData({
      service_name: service.service_name,
      description: service.description || '',
      price: service.price.toString(),
      duration_minutes: service.duration_minutes?.toString() || '',
      is_active: service.is_active,
    });
    setEditingId(service.service_id);
    setShowAddForm(false);
  };

  return (
    <View style={styles.container}>
      {/* Add Service Button */}
      {!showAddForm && !editingId && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddForm(true)}
        >
          <Ionicons name="add-circle" size={20} color="#fff" />
          <Text style={styles.addButtonText}>إضافة خدمة جديدة</Text>
        </TouchableOpacity>
      )}

      {/* Add/Edit Form */}
      {(showAddForm || editingId) && (
        <View style={[styles.formContainer, { backgroundColor: isDark ? '#374151' : '#f9fafb' }]}>
          <Text style={[styles.formTitle, { color: colors.text }]}>
            {editingId ? 'تعديل الخدمة' : 'إضافة خدمة جديدة'}
          </Text>

          {/* Service Name */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>اسم الخدمة</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text }]}
              value={formData.service_name}
              onChangeText={(text) => setFormData({ ...formData, service_name: text })}
              placeholder="مثال: صياغة عقود"
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          {/* Price */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>السعر (₪)</Text>
            <View style={styles.priceInputContainer}>
              <Text style={[styles.currencySymbol, { color: colors.textSecondary }]}>₪</Text>
              <TextInput
                style={[styles.priceInput, { backgroundColor: colors.inputBackground, color: colors.text }]}
                value={formData.price}
                onChangeText={(text) => setFormData({ ...formData, price: text })}
                placeholder="100"
                placeholderTextColor={colors.textSecondary}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {/* Duration */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>المدة (دقيقة)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.inputBackground, color: colors.text }]}
              value={formData.duration_minutes}
              onChangeText={(text) => setFormData({ ...formData, duration_minutes: text })}
              placeholder="30"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
            />
          </View>

          {/* Is Active Switch */}
          <View style={styles.switchContainer}>
            <Text style={[styles.label, { color: colors.text }]}>خدمة نشطة</Text>
            <Switch
              value={formData.is_active}
              onValueChange={(value) => setFormData({ ...formData, is_active: value })}
              trackColor={{ false: '#d1d5db', true: '#10b981' }}
              thumbColor={formData.is_active ? '#fff' : '#f3f4f6'}
            />
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>الوصف</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: colors.inputBackground, color: colors.text }]}
              value={formData.description}
              onChangeText={(text) => setFormData({ ...formData, description: text })}
              placeholder="وصف الخدمة..."
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Form Buttons */}
          <View style={styles.formButtons}>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={() => (editingId ? handleEdit(editingId) : handleAdd())}
            >
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.saveButtonText}>{editingId ? 'حفظ' : 'إضافة'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.cancelButton, { backgroundColor: isDark ? '#4b5563' : '#6b7280' }]}
              onPress={resetForm}
            >
              <Ionicons name="close-circle" size={20} color="#fff" />
              <Text style={styles.cancelButtonText}>إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Services List */}
      <ScrollView style={styles.servicesList} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>جاري التحميل...</Text>
          </View>
        ) : services.length === 0 ? (
          <View style={styles.centerContainer}>
            <Ionicons name="briefcase-outline" size={64} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              لا توجد خدمات مضافة بعد
            </Text>
          </View>
        ) : (
          services.map((service) => (
            <View
              key={service.service_id}
              style={[styles.serviceCard, { backgroundColor: colors.card }]}
            >
              <View style={styles.serviceHeader}>
                <View style={styles.serviceTitleContainer}>
                  <Text style={[styles.serviceName, { color: colors.text }]}>
                    {service.service_name}
                  </Text>
                  {service.is_active ? (
                    <View style={styles.activeBadge}>
                      <Text style={styles.activeBadgeText}>نشط</Text>
                    </View>
                  ) : (
                    <View style={styles.inactiveBadge}>
                      <Text style={styles.inactiveBadgeText}>غير نشط</Text>
                    </View>
                  )}
                </View>
                <View style={styles.serviceActions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => startEdit(service)}
                  >
                    <Ionicons name="create" size={18} color="#2563eb" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(service.service_id)}
                  >
                    <Ionicons name="trash" size={18} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </View>

              {service.description && (
                <Text style={[styles.serviceDescription, { color: colors.textSecondary }]}>
                  {service.description}
                </Text>
              )}

              <View style={styles.serviceDetails}>
                <View style={styles.serviceDetail}>
                  <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>السعر:</Text>
                  <Text style={styles.priceText}>{service.price} ₪</Text>
                </View>
                {service.duration_minutes && (
                  <View style={styles.serviceDetail}>
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>المدة:</Text>
                    <Text style={[styles.durationText, { color: colors.text }]}>
                      {service.duration_minutes} دقيقة
                    </Text>
                  </View>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
      {AlertComponent}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  addButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  formContainer: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 16,
    textAlign: 'right',
  },
  inputGroup: {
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
  priceInputContainer: {
    position: 'relative',
  },
  currencySymbol: {
    position: 'absolute',
    right: 16,
    top: 12,
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    zIndex: 1,
  },
  priceInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingRight: 40,
    paddingLeft: 16,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  switchContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
    minHeight: 80,
  },
  formButtons: {
    flexDirection: 'row-reverse',
    gap: 12,
    marginTop: 8,
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  cancelButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  servicesList: {
    flex: 1,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: 'Cairo_400Regular',
    marginTop: 16,
  },
  serviceCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  serviceHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  serviceTitleContainer: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  serviceName: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  activeBadge: {
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadgeText: {
    color: '#10b981',
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
  },
  inactiveBadge: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  inactiveBadgeText: {
    color: '#6b7280',
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
  },
  serviceActions: {
    flexDirection: 'row-reverse',
    gap: 8,
  },
  editButton: {
    padding: 8,
    borderRadius: 8,
  },
  deleteButton: {
    padding: 8,
    borderRadius: 8,
  },
  serviceDescription: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    marginBottom: 12,
    textAlign: 'right',
    lineHeight: 20,
  },
  serviceDetails: {
    flexDirection: 'row-reverse',
    gap: 16,
    flexWrap: 'wrap',
  },
  serviceDetail: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
  },
  detailLabel: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
  },
  priceText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
    color: '#10b981',
  },
  durationText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
});
