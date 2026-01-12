import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import {
  cancelInvoice,
  deleteInvoice,
  formatCurrency,
  getInvoiceStats,
  getLawyerInvoices,
  Invoice,
  InvoiceStats,
} from '@/services/invoiceService';
import { Cairo_400Regular, Cairo_700Bold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function LawyerInvoices() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [stats, setStats] = useState<InvoiceStats>({
    paid: 0,
    pending: 0,
    overdue: 0,
    cancelled: 0,
    paidAmount: 0,
    pendingAmount: 0,
    overdueAmount: 0,
    periodTotal: 0,
    periodPaidAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showErrorMessage, setShowErrorMessage] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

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
        await loadInvoices(user.lawyer_id);
        await loadStats(user.lawyer_id);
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

  const loadInvoices = async (lawyerId: number) => {
    try {
      const filters: any = {};
      if (fromDate) filters.fromDate = fromDate;
      if (toDate) filters.toDate = toDate;

      const { data, error } = await getLawyerInvoices(lawyerId, filters);
      if (error) throw error;
      setInvoices(data || []);
    } catch (error: any) {
      console.error('Error loading invoices:', error);
      showError('فشل تحميل الفواتير');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadStats = async (lawyerId: number) => {
    try {
      const statsData = await getInvoiceStats(lawyerId);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const onRefresh = () => {
    if (userData?.lawyer_id) {
      setRefreshing(true);
      loadInvoices(userData.lawyer_id);
      loadStats(userData.lawyer_id);
    }
  };

  // Real-time subscription
  useEffect(() => {
    if (!userData?.lawyer_id) return;

    const channel = supabase
      .channel('invoices-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'invoices',
          filter: `lawyer_id=eq.${userData.lawyer_id}`,
        },
        async () => {
          await loadInvoices(userData.lawyer_id);
          await loadStats(userData.lawyer_id);
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [userData]);

  const filteredInvoices = useMemo(() => {
    let filtered = invoices;

    // Filter by tab
    if (activeTab !== 'all') {
      if (activeTab === 'overdue') {
        const now = new Date();
        filtered = filtered.filter(
          (inv) => inv.status === 'pending' && new Date(inv.due_date) < now
        );
      } else {
        filtered = filtered.filter((inv) => inv.status === activeTab);
      }
    }

    // Filter by search
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (inv) =>
          inv.invoice_number.toLowerCase().includes(searchLower) ||
          inv.client?.first_name?.toLowerCase().includes(searchLower) ||
          inv.client?.last_name?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [invoices, activeTab, searchQuery]);

  const handleDelete = async (invoice: Invoice) => {
    Alert.alert('تأكيد الحذف', 'هل أنت متأكد من حذف هذه الفاتورة؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: async () => {
          const { error } = await deleteInvoice(invoice.invoice_id);
          if (!error) {
            showSuccess('تم حذف الفاتورة بنجاح ✅');
            loadInvoices(userData.lawyer_id);
            loadStats(userData.lawyer_id);
          } else {
            showError('حدث خطأ أثناء حذف الفاتورة');
          }
        },
      },
    ]);
  };

  const handleCancel = async (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setCancelReason('');
    setShowCancelModal(true);
  };

  const confirmCancel = async () => {
    if (!cancelReason.trim()) {
      showError('يرجى إدخال سبب الإلغاء');
      return;
    }
    if (!selectedInvoice) return;

    const { error } = await cancelInvoice(selectedInvoice.invoice_id, cancelReason);
    if (!error) {
      showSuccess('تم إلغاء الفاتورة بنجاح ✅');
      setShowCancelModal(false);
      setCancelReason('');
      loadInvoices(userData.lawyer_id);
      loadStats(userData.lawyer_id);
    } else {
      showError('حدث خطأ أثناء إلغاء الفاتورة');
    }
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      pending: '#f59e0b',
      paid: '#10b981',
      overdue: '#ef4444',
      cancelled: '#6b7280',
    };
    return colors[status] || '#6b7280';
  };

  const getStatusText = (status: string) => {
    const texts: any = {
      pending: 'معلق',
      paid: 'مدفوع',
      overdue: 'متأخر',
      cancelled: 'ملغي',
    };
    return texts[status] || status;
  };

  const isOverdue = (invoice: Invoice) => {
    return invoice.status === 'pending' && new Date(invoice.due_date) < new Date();
  };

  const statsCards = [
    {
      title: 'الفواتير المدفوعة',
      value: formatCurrency(stats.paidAmount),
      count: stats.paid,
      icon: 'checkmark-circle',
      color: '#10b981',
      bgColor: isDark ? 'rgba(16, 185, 129, 0.1)' : '#d1fae5',
    },
    {
      title: 'الفواتير المعلقة',
      value: formatCurrency(stats.pendingAmount),
      count: stats.pending,
      icon: 'time',
      color: '#f59e0b',
      bgColor: isDark ? 'rgba(245, 158, 11, 0.1)' : '#fef3c7',
    },
    {
      title: 'الفواتير المتأخرة',
      value: formatCurrency(stats.overdueAmount),
      count: stats.overdue,
      icon: 'alert-circle',
      color: '#ef4444',
      bgColor: isDark ? 'rgba(239, 68, 68, 0.1)' : '#fee2e2',
    },
    {
      title: 'الدخل هذا الشهر',
      value: formatCurrency(stats.periodPaidAmount),
      count: stats.periodTotal,
      icon: 'trending-up',
      color: '#3b82f6',
      bgColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#dbeafe',
    },
  ];

  const tabs = [
    { id: 'all', label: 'الكل', count: invoices.length },
    { id: 'pending', label: 'معلق', count: stats.pending },
    { id: 'paid', label: 'مدفوع', count: stats.paid },
    { id: 'overdue', label: 'متأخر', count: stats.overdue },
    { id: 'cancelled', label: 'ملغي', count: stats.cancelled },
  ];

  if (!fontsLoaded || loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={[styles.loadingText, { color: colors.text }]}>جاري تحميل الفواتير...</Text>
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
          <Text style={styles.headerTitle}>الفواتير</Text>
          <Text style={styles.headerSubtitle}>إدارة جميع الفواتير والمدفوعات</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/lawyer/create-invoice')} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563eb']} />}
      >
        {/* Statistics Cards */}
        <View style={styles.statsContainer}>
          {statsCards.map((stat, index) => (
            <View
              key={index}
              style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={[styles.statIconContainer, { backgroundColor: stat.bgColor }]}>
                <Ionicons name={stat.icon as any} size={24} color={stat.color} />
              </View>
              <View style={styles.statContent}>
                <Text style={[styles.statTitle, { color: colors.textSecondary }]}>{stat.title}</Text>
                <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                <Text style={[styles.statCount, { color: colors.textSecondary }]}>
                  {stat.count} فاتورة
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Search and Filters */}
        <View style={[styles.filtersContainer, { backgroundColor: colors.card }]}>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="بحث برقم الفاتورة أو اسم العميل..."
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <View style={styles.dateFilters}>
            <View style={styles.dateFilterItem}>
              <Text style={[styles.dateLabel, { color: colors.textSecondary }]}>من تاريخ</Text>
              <TextInput
                style={[styles.dateInput, { color: colors.text, borderColor: colors.border }]}
                placeholder="mm/dd/yyyy"
                placeholderTextColor={colors.textSecondary}
                value={fromDate}
                onChangeText={setFromDate}
              />
            </View>
            <View style={styles.dateFilterItem}>
              <Text style={[styles.dateLabel, { color: colors.textSecondary }]}>إلى تاريخ</Text>
              <TextInput
                style={[styles.dateInput, { color: colors.text, borderColor: colors.border }]}
                placeholder="mm/dd/yyyy"
                placeholderTextColor={colors.textSecondary}
                value={toDate}
                onChangeText={setToDate}
              />
            </View>
          </View>

          {/* Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsContainer}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[
                  styles.tab,
                  activeTab === tab.id && styles.activeTab,
                  { borderBottomColor: activeTab === tab.id ? '#2563eb' : 'transparent' },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: activeTab === tab.id ? '#2563eb' : colors.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
                {tab.count > 0 && (
                  <View style={[styles.tabBadge, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}>
                    <Text style={[styles.tabBadgeText, { color: colors.text }]}>{tab.count}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Invoices List */}
        {filteredInvoices.length === 0 ? (
          <View style={[styles.emptyContainer, { backgroundColor: colors.card }]}>
            <Ionicons name="document-text-outline" size={64} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>لا توجد فواتير</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              ابدأ بإنشاء فاتورة جديدة لعملائك
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/lawyer/create-invoice')}
              style={styles.emptyButton}
            >
              <Text style={styles.emptyButtonText}>إنشاء فاتورة</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.invoicesList}>
            {filteredInvoices.map((invoice) => (
              <TouchableOpacity
                key={invoice.invoice_id}
                style={[styles.invoiceCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => {
                  setSelectedInvoice(invoice);
                  setShowDetailsModal(true);
                }}
              >
                <View style={styles.invoiceHeader}>
                  <View style={styles.invoiceHeaderLeft}>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: getStatusColor(isOverdue(invoice) ? 'overdue' : invoice.status) },
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {getStatusText(isOverdue(invoice) ? 'overdue' : invoice.status)}
                      </Text>
                    </View>
                    <Text style={[styles.invoiceNumber, { color: colors.text }]}>
                      {invoice.invoice_number}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      Alert.alert('خيارات', 'اختر إجراء', [
                        { text: 'إلغاء', style: 'cancel' },
                        {
                          text: 'عرض',
                          onPress: () => {
                            setSelectedInvoice(invoice);
                            setShowDetailsModal(true);
                          },
                        },
                        {
                          text: 'إلغاء الفاتورة',
                          onPress: () => handleCancel(invoice),
                          style: 'destructive',
                        },
                        {
                          text: 'حذف',
                          onPress: () => handleDelete(invoice),
                          style: 'destructive',
                        },
                      ]);
                    }}
                  >
                    <Ionicons name="ellipsis-vertical" size={20} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.invoiceBody}>
                  <View style={styles.invoiceRow}>
                    <Ionicons name="person" size={16} color={colors.textSecondary} />
                    <Text style={[styles.invoiceLabel, { color: colors.textSecondary }]}>العميل:</Text>
                    <Text style={[styles.invoiceValue, { color: colors.text }]}>
                      {invoice.client?.first_name} {invoice.client?.last_name}
                    </Text>
                  </View>

                  <View style={styles.invoiceRow}>
                    <Ionicons name="calendar" size={16} color={colors.textSecondary} />
                    <Text style={[styles.invoiceLabel, { color: colors.textSecondary }]}>تاريخ الإصدار:</Text>
                    <Text style={[styles.invoiceValue, { color: colors.text }]}>
                      {new Date(invoice.issue_date).toLocaleDateString('ar-EG')}
                    </Text>
                  </View>

                  <View style={styles.invoiceRow}>
                    <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
                    <Text style={[styles.invoiceLabel, { color: colors.textSecondary }]}>تاريخ الاستحقاق:</Text>
                    <Text style={[styles.invoiceValue, { color: colors.text }]}>
                      {new Date(invoice.due_date).toLocaleDateString('ar-EG')}
                    </Text>
                  </View>

                  <View style={[styles.invoiceTotal, { borderTopColor: colors.border }]}>
                    <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>المجموع الإجمالي:</Text>
                    <Text style={[styles.totalValue, { color: '#10b981' }]}>
                      {formatCurrency(invoice.total_amount)}
                    </Text>
                  </View>
                </View>

                <View style={styles.invoiceActions}>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: '#2563eb' }]}
                    onPress={() => {
                      setSelectedInvoice(invoice);
                      setShowDetailsModal(true);
                    }}
                  >
                    <Ionicons name="eye" size={16} color="#fff" />
                    <Text style={styles.actionButtonText}>عرض</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
                    onPress={() => {
                      // TODO: Implement download
                      showSuccess('سيتم تنفيذ التحميل قريباً');
                    }}
                  >
                    <Ionicons name="download" size={16} color={colors.text} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
                    onPress={() => handleDelete(invoice)}
                  >
                    <Ionicons name="trash" size={16} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Invoice Details Modal */}
      <Modal visible={showDetailsModal} animationType="slide" transparent onRequestClose={() => setShowDetailsModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>تفاصيل الفاتورة</Text>
              <TouchableOpacity onPress={() => setShowDetailsModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {selectedInvoice && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.detailSection}>
                  <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>رقم الفاتورة</Text>
                  <Text style={[styles.detailValue, { color: colors.text }]}>
                    {selectedInvoice.invoice_number}
                  </Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>العميل</Text>
                  <Text style={[styles.detailValue, { color: colors.text }]}>
                    {selectedInvoice.client?.first_name} {selectedInvoice.client?.last_name}
                  </Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>تاريخ الإصدار</Text>
                  <Text style={[styles.detailValue, { color: colors.text }]}>
                    {new Date(selectedInvoice.issue_date).toLocaleDateString('ar-EG')}
                  </Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>تاريخ الاستحقاق</Text>
                  <Text style={[styles.detailValue, { color: colors.text }]}>
                    {new Date(selectedInvoice.due_date).toLocaleDateString('ar-EG')}
                  </Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>الحالة</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(isOverdue(selectedInvoice) ? 'overdue' : selectedInvoice.status) },
                    ]}
                  >
                    <Text style={styles.statusText}>
                      {getStatusText(isOverdue(selectedInvoice) ? 'overdue' : selectedInvoice.status)}
                    </Text>
                  </View>
                </View>

                {selectedInvoice.items && selectedInvoice.items.length > 0 && (
                  <View style={styles.itemsSection}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>بنود الفاتورة</Text>
                    {selectedInvoice.items.map((item, index) => (
                      <View key={index} style={[styles.itemRow, { borderBottomColor: colors.border }]}>
                        <Text style={[styles.itemDescription, { color: colors.text }]}>
                          {item.description}
                        </Text>
                        <Text style={[styles.itemQuantity, { color: colors.textSecondary }]}>
                          {item.quantity} × {formatCurrency(item.unit_price)}
                        </Text>
                        <Text style={[styles.itemTotal, { color: colors.text }]}>
                          {formatCurrency(item.total_price)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={[styles.totalsSection, { borderTopColor: colors.border }]}>
                  <View style={styles.totalRow}>
                    <Text style={[styles.totalRowLabel, { color: colors.textSecondary }]}>المجموع الفرعي:</Text>
                    <Text style={[styles.totalRowValue, { color: colors.text }]}>
                      {formatCurrency(selectedInvoice.subtotal)}
                    </Text>
                  </View>
                  <View style={styles.totalRow}>
                    <Text style={[styles.totalRowLabel, { color: colors.textSecondary }]}>
                      الضريبة ({selectedInvoice.tax_rate}%):
                    </Text>
                    <Text style={[styles.totalRowValue, { color: colors.text }]}>
                      {formatCurrency(selectedInvoice.tax_amount)}
                    </Text>
                  </View>
                  {selectedInvoice.discount_amount > 0 && (
                    <View style={styles.totalRow}>
                      <Text style={[styles.totalRowLabel, { color: colors.textSecondary }]}>الخصم:</Text>
                      <Text style={[styles.totalRowValue, { color: colors.text }]}>
                        -{formatCurrency(selectedInvoice.discount_amount)}
                      </Text>
                    </View>
                  )}
                  <View style={[styles.totalRow, styles.grandTotal]}>
                    <Text style={[styles.grandTotalLabel, { color: colors.text }]}>المجموع الإجمالي:</Text>
                    <Text style={[styles.grandTotalValue, { color: '#10b981' }]}>
                      {formatCurrency(selectedInvoice.total_amount)}
                    </Text>
                  </View>
                </View>

                {selectedInvoice.notes && (
                  <View style={styles.notesSection}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>ملاحظات</Text>
                    <Text style={[styles.notesText, { color: colors.textSecondary }]}>
                      {selectedInvoice.notes}
                    </Text>
                  </View>
                )}
              </ScrollView>
            )}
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

      {/* Cancel Invoice Modal */}
      <Modal visible={showCancelModal} animationType="fade" transparent onRequestClose={() => setShowCancelModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.cancelModalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>إلغاء الفاتورة</Text>
            <Text style={[styles.cancelDescription, { color: colors.textSecondary }]}>
              يرجى إدخال سبب إلغاء الفاتورة رقم {selectedInvoice?.invoice_number}
            </Text>
            
            <TextInput
              style={[styles.cancelInput, { 
                color: colors.text, 
                borderColor: colors.border,
                backgroundColor: isDark ? '#374151' : '#f9fafb'
              }]}
              placeholder="أدخل سبب الإلغاء..."
              placeholderTextColor={colors.textSecondary}
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              numberOfLines={4}
              textAlign="right"
            />

            <View style={styles.cancelModalActions}>
              <TouchableOpacity
                style={[styles.cancelModalButton, { backgroundColor: '#ef4444' }]}
                onPress={confirmCancel}
              >
                <Text style={styles.cancelModalButtonText}>تأكيد الإلغاء</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.cancelModalButton, { backgroundColor: colors.border }]}
                onPress={() => {
                  setShowCancelModal(false);
                  setCancelReason('');
                }}
              >
                <Text style={[styles.cancelModalButtonText, { color: colors.text }]}>رجوع</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    backgroundColor: '#1e3a8a',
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
  addButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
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
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    width: '48%',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statContent: {
    gap: 4,
  },
  statTitle: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
  },
  statValue: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  statCount: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
  },
  filtersContainer: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchIcon: {
    position: 'absolute',
    right: 12,
    zIndex: 1,
  },
  searchInput: {
    flex: 1,
    paddingRight: 40,
    paddingLeft: 12,
    paddingVertical: 10,
    borderRadius: 8,
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  dateFilters: {
    flexDirection: 'row-reverse',
    gap: 12,
    marginBottom: 16,
  },
  dateFilterItem: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 12,
    marginBottom: 4,
    fontFamily: 'Cairo_400Regular',
  },
  dateInput: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
  },
  tabsContainer: {
    marginTop: 8,
  },
  tab: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderBottomWidth: 2,
    gap: 6,
  },
  activeTab: {},
  tabText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  tabBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  tabBadgeText: {
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
  },
  emptyContainer: {
    borderRadius: 16,
    padding: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    marginTop: 16,
    fontFamily: 'Cairo_700Bold',
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'Cairo_400Regular',
  },
  emptyButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#2563eb',
    borderRadius: 8,
  },
  emptyButtonText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  invoicesList: {
    gap: 12,
  },
  invoiceCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  invoiceHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  invoiceHeaderLeft: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'Cairo_700Bold',
  },
  invoiceNumber: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  invoiceBody: {
    gap: 8,
    marginBottom: 12,
  },
  invoiceRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  invoiceLabel: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
  },
  invoiceValue: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
  },
  invoiceTotal: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 8,
    borderTopWidth: 1,
  },
  totalLabel: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  totalValue: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  invoiceActions: {
    flexDirection: 'row-reverse',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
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
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  modalBody: {
    padding: 20,
  },
  detailSection: {
    marginBottom: 16,
  },
  detailLabel: {
    fontSize: 12,
    marginBottom: 4,
    fontFamily: 'Cairo_400Regular',
  },
  detailValue: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  itemsSection: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    marginBottom: 12,
    fontFamily: 'Cairo_700Bold',
  },
  itemRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  itemDescription: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  itemQuantity: {
    fontSize: 12,
    marginHorizontal: 8,
    fontFamily: 'Cairo_400Regular',
  },
  itemTotal: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  totalsSection: {
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  totalRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalRowLabel: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  totalRowValue: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  grandTotal: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  grandTotalLabel: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  grandTotalValue: {
    fontSize: 20,
    fontFamily: 'Cairo_700Bold',
  },
  notesSection: {
    marginTop: 24,
  },
  notesText: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'Cairo_400Regular',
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
  cancelModalContent: {
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  cancelDescription: {
    fontSize: 14,
    marginTop: 8,
    marginBottom: 16,
    textAlign: 'right',
    fontFamily: 'Cairo_400Regular',
  },
  cancelInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  cancelModalActions: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  cancelModalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelModalButtonText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
});
