import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Cairo_400Regular, Cairo_700Bold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface InvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  item_order: number;
}

export default function CreateInvoice() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const lawyerId = userData?.lawyer_id;

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
  });

  // Form state
  const [formData, setFormData] = useState({
    client_id: '',
    case_id: '',
    appointment_id: '',
    issue_date: new Date().toISOString().split('T')[0],
    due_date: '',
    tax_percentage: 0,
    discount_amount: 0,
    currency: 'ILS',
    notes: '',
    terms_conditions: 'يرجى الدفع خلال المدة المحددة. في حالة التأخير، قد تطبق رسوم إضافية.',
  });

  // Search fields
  const [searchCaseNumber, setSearchCaseNumber] = useState('');
  const [searchAppointmentNumber, setSearchAppointmentNumber] = useState('');
  const [isValidSearch, setIsValidSearch] = useState(false);
  const [searchPerformed, setSearchPerformed] = useState(false);

  // Items
  const [items, setItems] = useState<InvoiceItem[]>([
    { description: '', quantity: 1, unit_price: 0, total_price: 0, item_order: 0 },
  ]);

  // Loading states
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  // Calculated totals
  const [totals, setTotals] = useState({
    subtotal: 0,
    taxAmount: 0,
    totalAmount: 0,
  });

  // Success/Error messages
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showErrorMessage, setShowErrorMessage] = useState(false);
  const [messageText, setMessageText] = useState('');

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

  // Load user data
  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        const user = JSON.parse(userJson);
        setUserData(user);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoadingData(false);
    }
  };

  // Calculate totals
  useEffect(() => {
    const subtotal = items.reduce((sum, item) => sum + item.total_price, 0);
    const taxAmount = (subtotal * formData.tax_percentage) / 100;
    const totalAmount = subtotal + taxAmount - formData.discount_amount;
    
    setTotals({
      subtotal,
      taxAmount,
      totalAmount: Math.max(0, totalAmount),
    });
  }, [items, formData.tax_percentage, formData.discount_amount]);

  // Search by case number
  const handleCaseNumberSearch = async () => {
    if (!searchCaseNumber.trim()) {
      showError('يرجى إدخال رقم القضية');
      return;
    }

    if (!lawyerId) {
      showError('جارٍ تحميل بيانات المحامي...');
      return;
    }

    try {
      const cleanCaseNumber = searchCaseNumber.replace(/^#/, '').trim();

      const { data: caseData, error } = await supabase
        .from('cases')
        .select('case_id, title, case_number, client_id')
        .eq('case_number', cleanCaseNumber)
        .eq('assigned_lawyer_id', lawyerId)
        .single();

      if (error || !caseData) {
        setIsValidSearch(false);
        setSearchPerformed(true);
        showError(`لم يتم العثور على القضية "${cleanCaseNumber}"`);
        return;
      }

      setFormData((prev) => ({
        ...prev,
        case_id: caseData.case_id,
        client_id: caseData.client_id,
        appointment_id: '',
      }));
      setSearchAppointmentNumber('');
      setIsValidSearch(true);
      setSearchPerformed(true);
      showSuccess(`تم العثور على القضية: ${caseData.title}`);
    } catch (error) {
      console.error('Error searching case:', error);
      showError('حدث خطأ أثناء البحث');
    }
  };

  // Search by appointment number
  const handleAppointmentNumberSearch = async () => {
    if (!searchAppointmentNumber.trim()) {
      showError('يرجى إدخال رقم الموعد');
      return;
    }

    if (!lawyerId) {
      showError('جارٍ تحميل بيانات المحامي...');
      return;
    }

    try {
      const cleanAppointmentNumber = searchAppointmentNumber.replace(/^#/, '').trim();

      const { data: appointmentData, error } = await supabase
        .from('appointments')
        .select('id, appointment_number, appointment_date, client_id, case_id, price')
        .eq('appointment_number', cleanAppointmentNumber)
        .eq('lawyer_id', lawyerId)
        .single();

      if (error || !appointmentData) {
        setIsValidSearch(false);
        setSearchPerformed(true);
        showError(`لم يتم العثور على الموعد "${cleanAppointmentNumber}"`);
        return;
      }

      setFormData((prev) => ({
        ...prev,
        appointment_id: appointmentData.id,
        client_id: appointmentData.client_id,
        case_id: appointmentData.case_id || '',
      }));

      if (appointmentData.price) {
        setItems([
          {
            description: `موعد - ${appointmentData.appointment_number}`,
            quantity: 1,
            unit_price: parseFloat(appointmentData.price),
            total_price: parseFloat(appointmentData.price),
            item_order: 0,
          },
        ]);
      }

      setSearchCaseNumber('');
      setIsValidSearch(true);
      setSearchPerformed(true);
      showSuccess(`تم العثور على الموعد: ${appointmentData.appointment_number}`);
    } catch (error) {
      console.error('Error searching appointment:', error);
      showError('حدث خطأ أثناء البحث');
    }
  };

  // Handle item change
  const handleItemChange = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };

    if (field === 'quantity' || field === 'unit_price') {
      const quantity = parseFloat(String(newItems[index].quantity)) || 0;
      const unitPrice = parseFloat(String(newItems[index].unit_price)) || 0;
      newItems[index].total_price = quantity * unitPrice;
    }

    setItems(newItems);
  };

  // Add item
  const addItem = () => {
    setItems([
      ...items,
      {
        description: '',
        quantity: 1,
        unit_price: 0,
        total_price: 0,
        item_order: items.length,
      },
    ]);
  };

  // Remove item
  const removeItem = (index: number) => {
    if (items.length === 1) {
      showError('يجب أن تحتوي الفاتورة على بند واحد على الأقل');
      return;
    }
    setItems(items.filter((_, i) => i !== index));
  };

  // Handle submit
  const handleSubmit = async () => {
    if (!isValidSearch) {
      showError('يجب البحث عن رقم قضية أو موعد صحيح أولاً!');
      return;
    }

    if (!formData.client_id) {
      showError('يرجى اختيار العميل');
      return;
    }

    if (!formData.due_date) {
      showError('يرجى تحديد تاريخ الاستحقاق');
      return;
    }

    if (items.some((item) => !item.description || item.unit_price <= 0)) {
      showError('يرجى ملء جميع بنود الفاتورة بشكل صحيح');
      return;
    }

    setLoading(true);

    try {
      // Generate invoice number
      const { data: invoiceNumberData } = await supabase.rpc('generate_invoice_number');
      const invoiceNumber = invoiceNumberData || `INV-${Date.now()}`;

      // Create invoice
      const { data: invoiceData, error: invoiceError } = await supabase
        .from('invoices')
        .insert({
          lawyer_id: lawyerId,
          client_id: parseInt(formData.client_id),
          case_id: formData.case_id ? parseInt(formData.case_id) : null,
          appointment_id: formData.appointment_id || null,
          invoice_number: invoiceNumber,
          subtotal: totals.subtotal,
          tax_percentage: parseFloat(String(formData.tax_percentage)) || 0,
          tax_amount: totals.taxAmount,
          discount_amount: parseFloat(String(formData.discount_amount)) || 0,
          total_amount: totals.totalAmount,
          currency: formData.currency,
          status: 'pending',
          issue_date: formData.issue_date,
          due_date: formData.due_date,
          notes: formData.notes,
          terms_conditions: formData.terms_conditions,
        })
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      // Create invoice items
      const itemsToInsert = items.map((item, index) => ({
        invoice_id: invoiceData.invoice_id,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
        item_order: index,
      }));

      const { error: itemsError } = await supabase.from('invoice_items').insert(itemsToInsert);

      if (itemsError) throw itemsError;

      showSuccess('تم إنشاء الفاتورة بنجاح');
      setTimeout(() => {
        router.back();
      }, 1500);
    } catch (error) {
      console.error('Error creating invoice:', error);
      showError('حدث خطأ أثناء إنشاء الفاتورة');
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded || loadingData) {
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
          <Text style={styles.headerTitle}>إنشاء فاتورة جديدة</Text>
          <Text style={styles.headerSubtitle}>قم بإنشاء فاتورة جديدة لعملائك</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Basic Information */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>معلومات أساسية</Text>

          {/* Search Section */}
          <View style={[styles.searchSection, { backgroundColor: isDark ? '#1e3a8a20' : '#dbeafe' }]}>
            <Text style={[styles.searchTitle, { color: isDark ? '#93c5fd' : '#1e40af' }]}>
              بحث برقم القضية أو الموعد
            </Text>

            {/* Case Number Search */}
            <View style={styles.searchRow}>
              <View style={styles.searchInputContainer}>
                <Text style={[styles.label, { color: colors.text }]}>رقم القضية</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                  value={searchCaseNumber}
                  onChangeText={setSearchCaseNumber}
                  placeholder="أدخل رقم القضية"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
              <TouchableOpacity style={styles.searchButton} onPress={handleCaseNumberSearch}>
                <Ionicons name="search" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Appointment Number Search */}
            <View style={styles.searchRow}>
              <View style={styles.searchInputContainer}>
                <Text style={[styles.label, { color: colors.text }]}>رقم الموعد</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                  value={searchAppointmentNumber}
                  onChangeText={setSearchAppointmentNumber}
                  placeholder="أدخل رقم الموعد"
                  placeholderTextColor={colors.textSecondary}
                />
              </View>
              <TouchableOpacity style={styles.searchButton} onPress={handleAppointmentNumberSearch}>
                <Ionicons name="search" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Search Status */}
            {searchPerformed && (
              <View
                style={[
                  styles.searchStatus,
                  {
                    backgroundColor: isValidSearch
                      ? isDark
                        ? '#06543020'
                        : '#d1fae5'
                      : isDark
                      ? '#7f1d1d20'
                      : '#fee2e2',
                    borderColor: isValidSearch
                      ? isDark
                        ? '#059669'
                        : '#10b981'
                      : isDark
                      ? '#dc2626'
                      : '#ef4444',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.searchStatusText,
                    {
                      color: isValidSearch
                        ? isDark
                          ? '#34d399'
                          : '#065f46'
                        : isDark
                        ? '#f87171'
                        : '#991b1b',
                    },
                  ]}
                >
                  {isValidSearch ? '✅ تم العثور على البيانات بنجاح!' : '❌ لم يتم العثور على بيانات'}
                </Text>
              </View>
            )}
          </View>

          {/* Currency and Dates */}
          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Text style={[styles.label, { color: colors.text }]}>العملة</Text>
              <View style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <Text style={[styles.inputText, { color: colors.text }]}>شيكل (₪ ILS)</Text>
              </View>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Text style={[styles.label, { color: colors.text }]}>
                تاريخ الإصدار <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                value={formData.issue_date}
                onChangeText={(text) => setFormData({ ...formData, issue_date: text })}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <View style={styles.halfWidth}>
              <Text style={[styles.label, { color: colors.text }]}>
                تاريخ الاستحقاق <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                value={formData.due_date}
                onChangeText={(text) => setFormData({ ...formData, due_date: text })}
                placeholder="mm/dd/yyyy"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
          </View>
        </View>

        {/* Invoice Items */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>بنود الفاتورة</Text>
            <TouchableOpacity style={styles.addButton} onPress={addItem}>
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.addButtonText}>إضافة بند</Text>
            </TouchableOpacity>
          </View>

          {items.map((item, index) => (
            <View key={index} style={[styles.itemCard, { backgroundColor: isDark ? '#1f293720' : '#f9fafb' }]}>
              <View style={styles.itemRow}>
                <Text style={[styles.label, { color: colors.text }]}>الوصف</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                  value={item.description}
                  onChangeText={(text) => handleItemChange(index, 'description', text)}
                  placeholder="وصف الخدمة..."
                  placeholderTextColor={colors.textSecondary}
                />
              </View>

              <View style={styles.row}>
                <View style={styles.thirdWidth}>
                  <Text style={[styles.label, { color: colors.text }]}>الكمية</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                    value={String(item.quantity)}
                    onChangeText={(text) => handleItemChange(index, 'quantity', parseFloat(text) || 0)}
                    keyboardType="numeric"
                    placeholder="1"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
                <View style={styles.thirdWidth}>
                  <Text style={[styles.label, { color: colors.text }]}>السعر</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                    value={String(item.unit_price)}
                    onChangeText={(text) => handleItemChange(index, 'unit_price', parseFloat(text) || 0)}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
                <View style={styles.thirdWidth}>
                  <Text style={[styles.label, { color: colors.text }]}>المجموع</Text>
                  <View style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border }]}>
                    <Text style={[styles.inputText, { color: colors.text }]}>
                      {item.total_price.toFixed(2)} ILS
                    </Text>
                  </View>
                </View>
              </View>

              {items.length > 1 && (
                <TouchableOpacity style={styles.removeButton} onPress={() => removeItem(index)}>
                  <Ionicons name="trash-outline" size={18} color="#dc2626" />
                  <Text style={styles.removeButtonText}>حذف</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>

        {/* Calculations */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>الحسابات</Text>

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Text style={[styles.label, { color: colors.text }]}>نسبة الضريبة (%)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                value={String(formData.tax_percentage)}
                onChangeText={(text) => setFormData({ ...formData, tax_percentage: parseFloat(text) || 0 })}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <View style={styles.halfWidth}>
              <Text style={[styles.label, { color: colors.text }]}>الخصم (ILS)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                value={String(formData.discount_amount)}
                onChangeText={(text) => setFormData({ ...formData, discount_amount: parseFloat(text) || 0 })}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
          </View>

          {/* Totals */}
          <View style={[styles.totalsContainer, { borderTopColor: colors.border }]}>
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: colors.text }]}>المجموع الفرعي:</Text>
              <Text style={[styles.totalValue, { color: colors.text }]}>
                ILS {totals.subtotal.toFixed(2)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: colors.text }]}>
                الضريبة ({formData.tax_percentage}%):
              </Text>
              <Text style={[styles.totalValue, { color: colors.text }]}>
                ILS {totals.taxAmount.toFixed(2)}
              </Text>
            </View>
            {formData.discount_amount > 0 && (
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: colors.text }]}>الخصم:</Text>
                <Text style={[styles.totalValue, { color: '#dc2626' }]}>
                  -ILS {parseFloat(String(formData.discount_amount)).toFixed(2)}
                </Text>
              </View>
            )}
            <View style={[styles.totalRow, styles.grandTotal, { borderTopColor: colors.border }]}>
              <Text style={styles.grandTotalLabel}>المجموع الإجمالي:</Text>
              <Text style={styles.grandTotalValue}>ILS {totals.totalAmount.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* Notes and Terms */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>ملاحظات وشروط</Text>

          <View style={styles.itemRow}>
            <Text style={[styles.label, { color: colors.text }]}>ملاحظات للعميل</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              value={formData.notes}
              onChangeText={(text) => setFormData({ ...formData, notes: text })}
              placeholder="أي ملاحظات إضافية..."
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.itemRow}>
            <Text style={[styles.label, { color: colors.text }]}>الشروط والأحكام</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
              value={formData.terms_conditions}
              onChangeText={(text) => setFormData({ ...formData, terms_conditions: text })}
              placeholder="الشروط والأحكام..."
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={4}
            />
          </View>
        </View>

        {/* Submit Buttons */}
        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[styles.submitButton, (!isValidSearch || loading) && styles.disabledButton]}
            onPress={handleSubmit}
            disabled={!isValidSearch || loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
                <Text style={styles.submitButtonText}>
                  {isValidSearch ? 'إنشاء الفاتورة' : '🔒 ابحث عن قضية أو موعد أولاً'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.cancelButton, { backgroundColor: isDark ? '#374151' : '#e5e7eb' }]}
            onPress={() => router.back()}
          >
            <Text style={[styles.cancelButtonText, { color: colors.text }]}>إلغاء</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    fontFamily: 'Cairo_700Bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    color: '#93c5fd',
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  searchSection: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  searchTitle: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 12,
  },
  searchRow: {
    flexDirection: 'row-reverse',
    gap: 8,
    marginBottom: 12,
  },
  searchInputContainer: {
    flex: 1,
  },
  searchButton: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  searchStatus: {
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    marginTop: 8,
  },
  searchStatusText: {
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
  },
  label: {
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 6,
  },
  required: {
    color: '#dc2626',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  inputText: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row-reverse',
    gap: 12,
    marginBottom: 12,
  },
  halfWidth: {
    flex: 1,
  },
  thirdWidth: {
    flex: 1,
  },
  itemCard: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  itemRow: {
    marginBottom: 12,
  },
  addButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563eb',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
  },
  removeButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  removeButtonText: {
    color: '#dc2626',
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
  },
  totalsContainer: {
    borderTopWidth: 1,
    paddingTop: 16,
    marginTop: 16,
  },
  totalRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  totalValue: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  grandTotal: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 8,
  },
  grandTotalLabel: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
    color: '#2563eb',
  },
  grandTotalValue: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
    color: '#2563eb',
  },
  buttonsContainer: {
    gap: 12,
    marginBottom: 24,
  },
  submitButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 8,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 15,
    fontFamily: 'Cairo_700Bold',
  },
  disabledButton: {
    opacity: 0.5,
  },
  cancelButton: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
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
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  errorMessage: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  messageText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
});
