import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import {
    getLawyerAppointments,
    getLawyerAppointmentStats,
    updateLawyerAppointmentStatus,
} from '@/services/lawyerAppointmentApi';
import { Cairo_400Regular, Cairo_700Bold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

interface Appointment {
  id: string;
  appointment_date: string;
  appointment_time: string;
  appointment_type: string;
  meeting_method: string;
  status: string;
  price: number;
  duration_minutes: number;
  notes?: string;
  rejection_reason?: string;
  case_id?: number;
  appointment_number?: string;
  clients?: {
    user_id: number;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    profile_image_url?: string;
  };
  cases?: {
    case_id: number;
    case_number: string;
    title: string;
  };
  updated_at?: string;
  created_at?: string;
}

export default function Appointments() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'confirmed'>('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedMethod, setSelectedMethod] = useState('all');
  const [stats, setStats] = useState({
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    today: 0,
  });
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [appointmentToReject, setAppointmentToReject] = useState<Appointment | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showErrorMessage, setShowErrorMessage] = useState(false);
  const [messageText, setMessageText] = useState('');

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
        await fetchAppointments(user.lawyer_id);
        await fetchStats(user.lawyer_id);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const fetchAppointments = async (lawyerId: number) => {
    try {
      const data = await getLawyerAppointments(lawyerId);
      setAppointments(data || []);
      setLoading(false);
      setRefreshing(false);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchStats = async (lawyerId: number) => {
    try {
      const statsData = await getLawyerAppointmentStats(lawyerId);
      setStats(statsData);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const onRefresh = () => {
    if (userData?.lawyer_id) {
      setRefreshing(true);
      fetchAppointments(userData.lawyer_id);
      fetchStats(userData.lawyer_id);
    }
  };

  // Real-time subscriptions
  useEffect(() => {
    if (!userData?.lawyer_id) return;

    const appointmentsChannel = supabase
      .channel('lawyer-appointments-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'appointments',
          filter: `lawyer_id=eq.${userData.lawyer_id}`,
        },
        async () => {
          await fetchAppointments(userData.lawyer_id);
          await fetchStats(userData.lawyer_id);
        }
      )
      .subscribe();

    return () => {
      appointmentsChannel.unsubscribe();
    };
  }, [userData]);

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

  const handleAcceptAppointment = async (appointmentId: string) => {
    setProcessing(appointmentId);
    try {
      await updateLawyerAppointmentStatus(appointmentId, 'confirmed', userData.lawyer_id);
      await fetchAppointments(userData.lawyer_id);
      await fetchStats(userData.lawyer_id);
      showSuccess('تم قبول الموعد بنجاح ✅');
    } catch (error) {
      console.error('Error accepting appointment:', error);
      showError('حدث خطأ في قبول الموعد');
    } finally {
      setProcessing(null);
    }
  };

  const handleRejectAppointment = async () => {
    if (!appointmentToReject || !rejectionReason.trim()) {
      showError('يرجى إدخال سبب الرفض');
      return;
    }

    setProcessing(appointmentToReject.id);
    try {
      await updateLawyerAppointmentStatus(
        appointmentToReject.id,
        'cancelled',
        userData.lawyer_id,
        rejectionReason
      );
      setRejectModalOpen(false);
      setAppointmentToReject(null);
      setRejectionReason('');
      await fetchAppointments(userData.lawyer_id);
      await fetchStats(userData.lawyer_id);
      showSuccess('تم رفض الموعد ✅');
    } catch (error) {
      console.error('Error rejecting appointment:', error);
      showError('حدث خطأ في رفض الموعد');
    } finally {
      setProcessing(null);
    }
  };

  const handleCompleteAppointment = async (appointmentId: string) => {
    setProcessing(appointmentId);
    try {
      await updateLawyerAppointmentStatus(appointmentId, 'completed', userData.lawyer_id);
      await fetchAppointments(userData.lawyer_id);
      await fetchStats(userData.lawyer_id);
      showSuccess('تم تحديد الموعد كمكتمل ✅');
    } catch (error) {
      console.error('Error completing appointment:', error);
      showError('حدث خطأ في تحديث الموعد');
    } finally {
      setProcessing(null);
    }
  };

  const getStatusConfig = (status: string) => {
    const configs: any = {
      pending: {
        label: 'قيد الانتظار',
        color: '#f59e0b',
        bgColor: 'rgba(245, 158, 11, 0.1)',
        icon: 'time',
      },
      confirmed: {
        label: 'مؤكد',
        color: '#10b981',
        bgColor: 'rgba(16, 185, 129, 0.1)',
        icon: 'checkmark-circle',
      },
      completed: {
        label: 'مكتمل',
        color: '#6b7280',
        bgColor: 'rgba(107, 114, 128, 0.1)',
        icon: 'checkmark-done-circle',
      },
      cancelled: {
        label: 'ملغى',
        color: '#ef4444',
        bgColor: 'rgba(239, 68, 68, 0.1)',
        icon: 'close-circle',
      },
    };
    return configs[status] || configs.pending;
  };

  const getMethodConfig = (method: string) => {
    const configs: any = {
      video_call: { label: 'مكالمة فيديو', icon: 'videocam', color: '#3b82f6' },
      in_person: { label: 'حضوري', icon: 'location', color: '#10b981' },
      phone_call: { label: 'مكالمة هاتفية', icon: 'call', color: '#8b5cf6' },
    };
    return configs[method] || configs.video_call;
  };

  const filteredAndSortedAppointments = useMemo(() => {
    const filtered = appointments.filter((appointment) => {
      const clientName = `${appointment.clients?.first_name || ''} ${appointment.clients?.last_name || ''}`.trim();
      const matchesSearch =
        clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        appointment.appointment_type?.toLowerCase().includes(searchTerm.toLowerCase());

      let matchesTab = false;
      if (activeTab === 'pending') {
        matchesTab = appointment.status === 'pending';
      } else if (activeTab === 'confirmed') {
        matchesTab = appointment.status === 'confirmed';
      } else {
        matchesTab = true;
      }

      if (!matchesTab) return false;

      const matchesStatus = selectedStatus === 'all' || appointment.status === selectedStatus;
      const matchesMethod = selectedMethod === 'all' || appointment.meeting_method === selectedMethod;

      return matchesSearch && matchesStatus && matchesMethod;
    });

    const sorted = [...filtered].sort((a, b) => {
      const statusPriority: any = {
        pending: 1,
        confirmed: 2,
        completed: 3,
        cancelled: 4,
      };

      const priorityDiff = (statusPriority[a.status] || 999) - (statusPriority[b.status] || 999);
      if (priorityDiff !== 0) return priorityDiff;

      const getLastActionTime = (apt: Appointment) => {
        if (apt.updated_at) return new Date(apt.updated_at);
        if (apt.created_at) return new Date(apt.created_at);
        return new Date(`${apt.appointment_date} ${apt.appointment_time}`);
      };

      const lastActionA = getLastActionTime(a);
      const lastActionB = getLastActionTime(b);

      return lastActionB.getTime() - lastActionA.getTime();
    });

    return sorted;
  }, [appointments, activeTab, searchTerm, selectedStatus, selectedMethod]);

  if (!fontsLoaded || loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={[styles.loadingText, { color: colors.text }]}>جاري تحميل المواعيد...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: 20 }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-forward" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>إدارة المواعيد</Text>
          <Text style={styles.headerSubtitle}>قم بقبول أو رفض المواعيد وإدارة استشاراتك</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563eb']} />}
      >
        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIcon, { backgroundColor: 'rgba(245, 158, 11, 0.1)' }]}>
              <Ionicons name="time" size={24} color="#f59e0b" />
            </View>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>قيد الانتظار</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.pending}</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIcon, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
              <Ionicons name="checkmark-done" size={24} color="#10b981" />
            </View>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>مؤكدة</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.confirmed}</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIcon, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
              <Ionicons name="checkmark-circle" size={24} color="#3b82f6" />
            </View>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>مكتملة</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.completed}</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIcon, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]}>
              <Ionicons name="close-circle" size={24} color="#ef4444" />
            </View>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>ملغاة</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.cancelled}</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIcon, { backgroundColor: 'rgba(139, 92, 246, 0.1)' }]}>
              <Ionicons name="calendar" size={24} color="#8b5cf6" />
            </View>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>مواعيد اليوم</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.today}</Text>
          </View>
        </View>

        {/* Tabs */}
        <View style={[styles.tabsContainer, { backgroundColor: colors.card }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
            <TouchableOpacity
              onPress={() => setActiveTab('all')}
              style={[
                styles.tab,
                activeTab === 'all' && styles.tabActive,
                { backgroundColor: activeTab === 'all' ? '#2563eb' : 'transparent' },
              ]}
            >
              <Text style={[styles.tabText, { color: activeTab === 'all' ? '#fff' : colors.textSecondary }]}>
                📋 جميع المواعيد
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('confirmed')}
              style={[
                styles.tab,
                activeTab === 'confirmed' && styles.tabActive,
                { backgroundColor: activeTab === 'confirmed' ? '#10b981' : 'transparent' },
              ]}
            >
              <Text style={[styles.tabText, { color: activeTab === 'confirmed' ? '#fff' : colors.textSecondary }]}>
                ✅ مؤكدة ({stats.confirmed})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('pending')}
              style={[
                styles.tab,
                activeTab === 'pending' && styles.tabActive,
                { backgroundColor: activeTab === 'pending' ? '#f59e0b' : 'transparent' },
              ]}
            >
              <Text style={[styles.tabText, { color: activeTab === 'pending' ? '#fff' : colors.textSecondary }]}>
                ⏳ قيد الانتظار ({stats.pending})
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Search and Filter */}
        <View style={[styles.searchContainer, { backgroundColor: colors.card }]}>
          <View style={styles.searchRow}>
            <View style={[styles.searchInputContainer, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}>
              <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
              <TextInput
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder="ابحث بالعميل أو النوع..."
                placeholderTextColor={colors.textSecondary}
                style={[styles.searchInput, { color: colors.text }]}
              />
            </View>
            <TouchableOpacity
              onPress={() => setShowFilters(!showFilters)}
              style={[
                styles.filterButton,
                { backgroundColor: showFilters ? '#3b82f6' : isDark ? '#374151' : '#f3f4f6' },
              ]}
            >
              <Ionicons name="filter" size={20} color={showFilters ? '#fff' : colors.text} />
            </TouchableOpacity>
          </View>

          {showFilters && (
            <View style={styles.filtersRow}>
              <View style={styles.filterItem}>
                <Text style={[styles.filterLabel, { color: colors.text }]}>الحالة:</Text>
                <TouchableOpacity
                  onPress={() => {
                    const statuses = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];
                    const currentIndex = statuses.indexOf(selectedStatus);
                    const nextIndex = (currentIndex + 1) % statuses.length;
                    setSelectedStatus(statuses[nextIndex]);
                  }}
                  style={[styles.filterValue, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
                >
                  <Text style={[styles.filterValueText, { color: colors.text }]}>
                    {selectedStatus === 'all' ? 'الكل' : getStatusConfig(selectedStatus).label}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.filterItem}>
                <Text style={[styles.filterLabel, { color: colors.text }]}>النوع:</Text>
                <TouchableOpacity
                  onPress={() => {
                    const methods = ['all', 'video_call', 'in_person', 'phone_call'];
                    const currentIndex = methods.indexOf(selectedMethod);
                    const nextIndex = (currentIndex + 1) % methods.length;
                    setSelectedMethod(methods[nextIndex]);
                  }}
                  style={[styles.filterValue, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
                >
                  <Text style={[styles.filterValueText, { color: colors.text }]}>
                    {selectedMethod === 'all' ? 'الكل' : getMethodConfig(selectedMethod).label}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Appointments List */}
        {filteredAndSortedAppointments.length === 0 ? (
          <View style={[styles.emptyContainer, { backgroundColor: colors.card }]}>
            <Ionicons name="calendar-outline" size={64} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>لا توجد مواعيد</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {activeTab === 'pending'
                ? 'لا توجد مواعيد قيد الانتظار'
                : activeTab === 'confirmed'
                ? 'لا توجد مواعيد مؤكدة'
                : 'لا توجد مواعيد'}
            </Text>
          </View>
        ) : (
          filteredAndSortedAppointments.map((appointment) => {
            const statusConfig = getStatusConfig(appointment.status);
            const methodConfig = getMethodConfig(appointment.meeting_method);
            const clientName = `${appointment.clients?.first_name || ''} ${appointment.clients?.last_name || ''}`.trim();

            return (
              <View
                key={appointment.id}
                style={[
                  styles.appointmentCard,
                  { backgroundColor: colors.card, borderRightColor: statusConfig.color },
                ]}
              >
                {/* Client Info */}
                <View style={styles.appointmentHeader}>
                  {appointment.clients?.profile_image_url ? (
                    <Image
                      source={{ uri: appointment.clients.profile_image_url }}
                      style={styles.clientImage}
                    />
                  ) : (
                    <View style={styles.clientImagePlaceholder}>
                      <Ionicons name="person" size={32} color="#fff" />
                    </View>
                  )}
                  <View style={styles.clientInfo}>
                    <Text style={[styles.clientName, { color: colors.text }]}>{clientName || 'عميل'}</Text>
                    {appointment.appointment_number && (
                      <Text style={[styles.appointmentNumber, { color: colors.textSecondary }]}>
                        #{appointment.appointment_number}
                      </Text>
                    )}
                  </View>
                </View>

                {/* Appointment Details */}
                <View style={styles.appointmentDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="calendar" size={16} color={colors.textSecondary} />
                    <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                      {appointment.appointment_date}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="time" size={16} color={colors.textSecondary} />
                    <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                      {appointment.appointment_time}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name={methodConfig.icon} size={16} color={methodConfig.color} />
                    <Text style={[styles.detailText, { color: methodConfig.color }]}>{methodConfig.label}</Text>
                  </View>
                </View>

                <View style={styles.appointmentMeta}>
                  <View style={styles.metaRow}>
                    <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>نوع الموعد:</Text>
                    <Text style={[styles.metaValue, { color: colors.text }]}>
                      {appointment.appointment_type || 'استشارة قانونية'}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>الحالة:</Text>
                    <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
                      <Ionicons name={statusConfig.icon} size={14} color={statusConfig.color} />
                      <Text style={[styles.statusText, { color: statusConfig.color }]}>{statusConfig.label}</Text>
                    </View>
                  </View>
                </View>

                {/* Price and Duration */}
                <View style={styles.priceContainer}>
                  <Text style={styles.price}>{appointment.price} ₪</Text>
                  <Text style={[styles.duration, { color: colors.textSecondary }]}>
                    {appointment.duration_minutes} دقيقة
                  </Text>
                </View>

                {/* Rejection Reason */}
                {(appointment.status === 'cancelled' || appointment.status === 'rejected') &&
                  appointment.rejection_reason && (
                    <View style={styles.rejectionBox}>
                      <Ionicons name="alert-circle" size={16} color="#ef4444" />
                      <Text style={styles.rejectionText}>سبب الرفض: {appointment.rejection_reason}</Text>
                    </View>
                  )}

                {/* Actions */}
                <View style={styles.actionsContainer}>
                  {appointment.status === 'pending' && (
                    <>
                      <TouchableOpacity
                        onPress={() => handleAcceptAppointment(appointment.id)}
                        disabled={processing === appointment.id}
                        style={[styles.actionButton, styles.acceptButton, { opacity: processing === appointment.id ? 0.5 : 1 }]}
                      >
                        {processing === appointment.id ? (
                          <ActivityIndicator color="#fff" size="small" />
                        ) : (
                          <>
                            <Ionicons name="checkmark" size={18} color="#fff" />
                            <Text style={styles.actionButtonText}>قبول الموعد</Text>
                          </>
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          setAppointmentToReject(appointment);
                          setRejectModalOpen(true);
                        }}
                        disabled={processing === appointment.id}
                        style={[styles.actionButton, styles.rejectButton, { opacity: processing === appointment.id ? 0.5 : 1 }]}
                      >
                        <Ionicons name="close" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>رفض الموعد</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {appointment.status === 'confirmed' && (
                    <TouchableOpacity
                      onPress={() => handleCompleteAppointment(appointment.id)}
                      disabled={processing === appointment.id}
                      style={[styles.actionButton, styles.completeButton, { opacity: processing === appointment.id ? 0.5 : 1 }]}
                    >
                      {processing === appointment.id ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <>
                          <Ionicons name="checkmark-done" size={18} color="#fff" />
                          <Text style={styles.actionButtonText}>تحديد كمكتمل</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Reject Modal */}
      <Modal visible={rejectModalOpen} animationType="slide" transparent onRequestClose={() => setRejectModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <View style={styles.modalIconContainer}>
                <Ionicons name="alert-circle" size={24} color="#ef4444" />
              </View>
              <Text style={[styles.modalTitle, { color: colors.text }]}>رفض الموعد</Text>
            </View>
            <Text style={[styles.modalDescription, { color: colors.textSecondary }]}>
              يرجى إدخال سبب رفض هذا الموعد:
            </Text>
            <TextInput
              value={rejectionReason}
              onChangeText={setRejectionReason}
              placeholder="أدخل سبب الرفض..."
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
                onPress={handleRejectAppointment}
                disabled={processing === appointmentToReject?.id || !rejectionReason.trim()}
                style={[
                  styles.modalButton,
                  styles.modalRejectButton,
                  { opacity: processing === appointmentToReject?.id || !rejectionReason.trim() ? 0.5 : 1 },
                ]}
              >
                <Text style={styles.modalButtonText}>
                  {processing === appointmentToReject?.id ? 'جاري الرفض...' : 'رفض الموعد'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setRejectModalOpen(false);
                  setAppointmentToReject(null);
                  setRejectionReason('');
                }}
                disabled={processing === appointmentToReject?.id}
                style={[
                  styles.modalButton,
                  styles.modalCancelButton,
                  { backgroundColor: isDark ? '#374151' : '#e5e7eb' },
                ]}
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
    flex: 1,
    minWidth: '45%',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
    fontFamily: 'Cairo_400Regular',
  },
  statValue: {
    fontSize: 24,
    fontFamily: 'Cairo_700Bold',
  },
  tabsContainer: {
    borderRadius: 16,
    padding: 8,
    marginBottom: 16,
  },
  tabsScroll: {
    gap: 8,
  },
  tab: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  tabActive: {},
  tabText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  searchContainer: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  searchRow: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginLeft: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    textAlign: 'right',
    fontFamily: 'Cairo_400Regular',
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filtersRow: {
    flexDirection: 'row-reverse',
    gap: 12,
    marginTop: 12,
  },
  filterItem: {
    flex: 1,
  },
  filterLabel: {
    fontSize: 12,
    marginBottom: 8,
    fontFamily: 'Cairo_700Bold',
  },
  filterValue: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  filterValueText: {
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'Cairo_400Regular',
  },
  emptyContainer: {
    borderRadius: 16,
    padding: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    marginTop: 16,
    marginBottom: 8,
    fontFamily: 'Cairo_700Bold',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'Cairo_400Regular',
  },
  appointmentCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderRightWidth: 4,
  },
  appointmentHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 16,
  },
  clientImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  clientImagePlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clientInfo: {
    flex: 1,
    marginRight: 12,
  },
  clientName: {
    fontSize: 18,
    marginBottom: 4,
    fontFamily: 'Cairo_700Bold',
  },
  appointmentNumber: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
  },
  appointmentDetails: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  appointmentMeta: {
    gap: 8,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  metaValue: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  statusBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Cairo_700Bold',
  },
  priceContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  price: {
    fontSize: 20,
    color: '#3b82f6',
    fontFamily: 'Cairo_700Bold',
  },
  duration: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  rejectionBox: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  rejectionText: {
    flex: 1,
    fontSize: 14,
    color: '#b91c1c',
    textAlign: 'right',
    fontFamily: 'Cairo_400Regular',
  },
  actionsContainer: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  acceptButton: {
    backgroundColor: '#10b981',
  },
  rejectButton: {
    backgroundColor: '#ef4444',
  },
  completeButton: {
    backgroundColor: '#3b82f6',
  },
  actionButtonText: {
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
  modalHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  modalIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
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
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalRejectButton: {
    backgroundColor: '#ef4444',
  },
  modalCancelButton: {},
  modalButtonText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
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
