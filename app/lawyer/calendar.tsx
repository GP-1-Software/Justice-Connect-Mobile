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
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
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
  client_id: number;
}

interface CourtCase {
  case_id: number;
  title: string;
  next_hearing_date: string;
  court_name: string;
  status: string;
}

export default function Calendar() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [cases, setCases] = useState<CourtCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'list'>('month');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showModal, setShowModal] = useState(false);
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
        await loadCalendarData(user.lawyer_id);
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

  const loadCalendarData = async (lawyerId: number) => {
    try {
      // Load appointments
      const { data: appointmentsData, error: appointmentsError } = await supabase
        .from('appointments')
        .select('*')
        .eq('lawyer_id', lawyerId)
        .order('appointment_date', { ascending: true })
        .order('appointment_time', { ascending: true });

      if (appointmentsError) throw appointmentsError;
      setAppointments(appointmentsData || []);

      // Load cases with next hearing dates
      const { data: casesData, error: casesError } = await supabase
        .from('cases')
        .select('case_id, title, next_hearing_date, court_name, status')
        .eq('assigned_lawyer_id', lawyerId)
        .not('next_hearing_date', 'is', null)
        .in('status', ['active', 'in_progress']);

      if (casesError) throw casesError;
      setCases(casesData || []);
    } catch (error: any) {
      console.error('Calendar data load error:', error);
      showError('فشل تحميل بيانات التقويم');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    if (userData?.lawyer_id) {
      setRefreshing(true);
      loadCalendarData(userData.lawyer_id);
    }
  };

  // Real-time subscription
  useEffect(() => {
    if (!userData?.lawyer_id) return;

    const channel = supabase
      .channel('appointments-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'appointments',
          filter: `lawyer_id=eq.${userData.lawyer_id}`,
        },
        async () => {
          await loadCalendarData(userData.lawyer_id);
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [userData]);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = (firstDay.getDay() + 6) % 7; // Monday = 0

    const days: (Date | null)[] = [];
    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    // Add actual days
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    return days;
  };

  const getAppointmentsForDay = (date: Date | null) => {
    if (!date) return [];
    return appointments.filter((apt) => {
      const aptDate = new Date(apt.appointment_date);
      return (
        aptDate.getDate() === date.getDate() &&
        aptDate.getMonth() === date.getMonth() &&
        aptDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const getCourtDatesForDay = (date: Date | null) => {
    if (!date) return [];
    return cases.filter((caseItem) => {
      if (!caseItem.next_hearing_date) return false;
      const hearingDate = new Date(caseItem.next_hearing_date);
      return (
        hearingDate.getDate() === date.getDate() &&
        hearingDate.getMonth() === date.getMonth() &&
        hearingDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const isToday = (date: Date | null) => {
    if (!date) return false;
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      pending: '#f59e0b',
      confirmed: '#3b82f6',
      completed: '#10b981',
      cancelled: '#ef4444',
    };
    return colors[status] || '#10b981';
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleDayClick = (date: Date | null) => {
    if (!date) return;
    setSelectedDate(date);
    setShowModal(true);
  };

  const days = getDaysInMonth(currentDate);
  const weekDays = ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'];

  const selectedDayAppointments = selectedDate ? getAppointmentsForDay(selectedDate) : [];
  const selectedDayCourtDates = selectedDate ? getCourtDatesForDay(selectedDate) : [];

  if (!fontsLoaded || loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={[styles.loadingText, { color: colors.text }]}>جاري تحميل التقويم...</Text>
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
          <Text style={styles.headerTitle}>التقويم والمواعيد</Text>
          <Text style={styles.headerSubtitle}>إدارة مواعيدك واستشاراتك</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563eb']} />}
      >
        {/* Controls */}
        <View style={[styles.controlsContainer, { backgroundColor: colors.card }]}>
          <View style={styles.controlsRow}>
            <TouchableOpacity
              onPress={handleToday}
              style={[
                styles.controlButton,
                { borderColor: colors.border, backgroundColor: isDark ? '#374151' : '#fff' },
              ]}
            >
              <Text style={[styles.controlButtonText, { color: colors.text }]}>اليوم</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setViewMode('month')}
              style={[
                styles.controlButton,
                viewMode === 'month' && styles.controlButtonActive,
                { borderColor: colors.border },
              ]}
            >
              <Text
                style={[
                  styles.controlButtonText,
                  { color: viewMode === 'month' ? '#fff' : colors.text },
                ]}
              >
                شهري
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setViewMode('list')}
              style={[
                styles.controlButton,
                viewMode === 'list' && styles.controlButtonActive,
                { borderColor: colors.border },
              ]}
            >
              <Text
                style={[
                  styles.controlButtonText,
                  { color: viewMode === 'list' ? '#fff' : colors.text },
                ]}
              >
                قائمة
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Month Navigation */}
        <View style={[styles.monthNavigation, { backgroundColor: colors.card }]}>
          <TouchableOpacity onPress={handlePrevMonth} style={styles.navButton}>
            <Ionicons name="chevron-forward" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.monthTitle, { color: colors.text }]}>
            {currentDate.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long' })}
          </Text>
          <TouchableOpacity onPress={handleNextMonth} style={styles.navButton}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Calendar View */}
        {viewMode === 'month' ? (
          <View style={[styles.calendarContainer, { backgroundColor: colors.card }]}>
            {/* Week Days Header */}
            <View style={styles.weekDaysHeader}>
              {weekDays.map((day, index) => (
                <View key={index} style={styles.weekDayCell}>
                  <Text style={[styles.weekDayText, { color: colors.textSecondary }]}>{day}</Text>
                </View>
              ))}
            </View>

            {/* Calendar Grid */}
            <View style={styles.calendarGrid}>
              {days.map((date, index) => {
                const dayAppointments = getAppointmentsForDay(date);
                const courtDates = getCourtDatesForDay(date);
                const isTodayDate = isToday(date);

                return (
                  <TouchableOpacity
                    key={index}
                    onPress={() => handleDayClick(date)}
                    style={[
                      styles.dayCell,
                      {
                        backgroundColor: date
                          ? isTodayDate
                            ? isDark
                              ? 'rgba(59, 130, 246, 0.2)'
                              : '#dbeafe'
                            : isDark
                            ? 'rgba(55, 65, 81, 0.5)'
                            : '#f9fafb'
                          : 'transparent',
                        borderColor: isTodayDate ? '#3b82f6' : colors.border,
                      },
                    ]}
                    disabled={!date}
                  >
                    {date && (
                      <>
                        <Text
                          style={[
                            styles.dayNumber,
                            { color: isTodayDate ? '#3b82f6' : colors.text },
                          ]}
                        >
                          {date.getDate()}
                        </Text>

                        {/* Court Dates */}
                        {courtDates.slice(0, 1).map((courtCase) => (
                          <View key={`court-${courtCase.case_id}`} style={styles.courtDateBadge}>
                            <Ionicons name="briefcase" size={10} color="#fff" />
                          </View>
                        ))}

                        {/* Appointments */}
                        {dayAppointments.slice(0, 2).map((apt) => (
                          <View
                            key={apt.id}
                            style={[styles.appointmentBadge, { backgroundColor: getStatusColor(apt.status) }]}
                          >
                            <Text style={styles.appointmentTime}>{apt.appointment_time?.substring(0, 5)}</Text>
                          </View>
                        ))}

                        {/* More indicator */}
                        {dayAppointments.length + courtDates.length > 2 && (
                          <Text style={[styles.moreIndicator, { color: colors.textSecondary }]}>
                            +{dayAppointments.length + courtDates.length - 2}
                          </Text>
                        )}
                      </>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Legend */}
            <View style={[styles.legend, { borderTopColor: colors.border }]}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]}>
                  <Ionicons name="briefcase" size={8} color="#fff" />
                </View>
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>جلسة محكمة</Text>
              </View>
              <View style={styles.legendItem}>
                <Ionicons name="add-circle" size={12} color="#10b981" />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>موعد خدمة</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>قيد الانتظار</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#3b82f6' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>مؤكد</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>مكتمل</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>ملغي</Text>
              </View>
            </View>
          </View>
        ) : (
          // List View
          <View style={styles.listContainer}>
            {appointments.length === 0 ? (
              <View style={[styles.emptyContainer, { backgroundColor: colors.card }]}>
                <Ionicons name="calendar-outline" size={64} color={colors.textSecondary} />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>لا توجد مواعيد</Text>
              </View>
            ) : (
              appointments.map((apt) => (
                <View key={apt.id} style={[styles.appointmentListItem, { backgroundColor: colors.card }]}>
                  <View style={styles.appointmentListHeader}>
                    <Text style={[styles.appointmentListDate, { color: colors.text }]}>
                      {new Date(apt.appointment_date).toLocaleDateString('ar-EG')}
                    </Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(apt.status) }]}>
                      <Text style={styles.statusText}>
                        {apt.status === 'pending'
                          ? 'قيد الانتظار'
                          : apt.status === 'confirmed'
                          ? 'مؤكد'
                          : apt.status === 'completed'
                          ? 'مكتمل'
                          : 'ملغى'}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.appointmentListTime, { color: colors.textSecondary }]}>
                    {apt.appointment_time?.substring(0, 5)} ({apt.duration_minutes} دقيقة)
                  </Text>
                  <Text style={[styles.appointmentListType, { color: colors.textSecondary }]}>
                    {apt.appointment_type || 'استشارة'}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Day Details Modal */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {selectedDate?.toLocaleDateString('ar-EG', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>
              <TouchableOpacity onPress={() => setShowModal(false)} style={styles.modalCloseButton}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Court Dates */}
              {selectedDayCourtDates.length > 0 && (
                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: colors.text }]}>
                    جلسات المحكمة ({selectedDayCourtDates.length})
                  </Text>
                  {selectedDayCourtDates.map((courtCase) => (
                    <TouchableOpacity
                      key={courtCase.case_id}
                      style={styles.courtCaseCard}
                      onPress={() => {
                        setShowModal(false);
                        router.push('/lawyer/cases');
                      }}
                    >
                      <Text style={styles.courtCaseTitle}>{courtCase.title}</Text>
                      <Text style={styles.courtCaseCourt}>{courtCase.court_name || 'غير محدد'}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Appointments */}
              {selectedDayAppointments.length > 0 && (
                <View style={styles.modalSection}>
                  <Text style={[styles.modalSectionTitle, { color: colors.text }]}>
                    المواعيد ({selectedDayAppointments.length})
                  </Text>
                  {selectedDayAppointments.map((apt) => (
                    <TouchableOpacity
                      key={apt.id}
                      style={[styles.appointmentModalCard, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
                      onPress={() => {
                        setShowModal(false);
                        router.push('/lawyer/appointments');
                      }}
                    >
                      <View style={styles.appointmentModalHeader}>
                        <View style={[styles.appointmentModalBadge, { backgroundColor: getStatusColor(apt.status) }]}>
                          <Text style={styles.appointmentModalBadgeText}>
                            {apt.status === 'pending'
                              ? 'قيد الانتظار'
                              : apt.status === 'confirmed'
                              ? 'مؤكد'
                              : apt.status === 'completed'
                              ? 'مكتمل'
                              : 'ملغى'}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.appointmentModalTime, { color: colors.text }]}>
                        {apt.appointment_time?.substring(0, 5)} ({apt.duration_minutes} دقيقة)
                      </Text>
                      <Text style={[styles.appointmentModalType, { color: colors.textSecondary }]}>
                        {apt.appointment_type || 'استشارة'}
                      </Text>
                      {apt.price && (
                        <Text style={styles.appointmentModalPrice}>{apt.price} ₪</Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Empty State */}
              {selectedDayAppointments.length === 0 && selectedDayCourtDates.length === 0 && (
                <View style={styles.modalEmptyState}>
                  <Ionicons name="calendar-outline" size={48} color={colors.textSecondary} />
                  <Text style={[styles.modalEmptyText, { color: colors.textSecondary }]}>
                    لا توجد مواعيد في هذا اليوم
                  </Text>
                </View>
              )}
            </ScrollView>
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
  controlsContainer: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  controlsRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  controlButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  controlButtonActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  controlButtonText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  monthNavigation: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  navButton: {
    padding: 8,
  },
  monthTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  calendarContainer: {
    borderRadius: 16,
    padding: 16,
  },
  weekDaysHeader: {
    flexDirection: 'row-reverse',
    marginBottom: 8,
  },
  weekDayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  weekDayText: {
    fontSize: 12,
    fontFamily: 'Cairo_700Bold',
  },
  calendarGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    minHeight: 80,
    padding: 4,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 4,
    overflow: 'hidden',
  },
  dayNumber: {
    fontSize: 12,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
    marginBottom: 2,
  },
  courtDateBadge: {
    backgroundColor: '#ef4444',
    borderRadius: 4,
    padding: 2,
    alignItems: 'center',
    marginBottom: 2,
  },
  appointmentBadge: {
    borderRadius: 4,
    padding: 2,
    marginBottom: 2,
  },
  appointmentTime: {
    fontSize: 8,
    color: '#fff',
    textAlign: 'center',
    fontFamily: 'Cairo_700Bold',
  },
  moreIndicator: {
    fontSize: 8,
    textAlign: 'center',
    fontFamily: 'Cairo_400Regular',
  },
  legend: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  legendText: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
  },
  listContainer: {
    gap: 12,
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
  appointmentListItem: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  appointmentListHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  appointmentListDate: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#fff',
    fontFamily: 'Cairo_700Bold',
  },
  appointmentListTime: {
    fontSize: 14,
    marginBottom: 4,
    fontFamily: 'Cairo_400Regular',
  },
  appointmentListType: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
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
    flex: 1,
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  modalCloseButton: {
    padding: 8,
  },
  modalBody: {
    padding: 20,
  },
  modalSection: {
    marginBottom: 24,
  },
  modalSectionTitle: {
    fontSize: 16,
    marginBottom: 12,
    fontFamily: 'Cairo_700Bold',
  },
  courtCaseCard: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  courtCaseTitle: {
    fontSize: 14,
    color: '#991b1b',
    marginBottom: 4,
    fontFamily: 'Cairo_700Bold',
  },
  courtCaseCourt: {
    fontSize: 12,
    color: '#b91c1c',
    fontFamily: 'Cairo_400Regular',
  },
  appointmentModalCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  appointmentModalHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    marginBottom: 8,
  },
  appointmentModalBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  appointmentModalBadgeText: {
    fontSize: 12,
    color: '#fff',
    fontFamily: 'Cairo_700Bold',
  },
  appointmentModalTime: {
    fontSize: 14,
    marginBottom: 4,
    fontFamily: 'Cairo_700Bold',
  },
  appointmentModalType: {
    fontSize: 12,
    marginBottom: 4,
    fontFamily: 'Cairo_400Regular',
  },
  appointmentModalPrice: {
    fontSize: 14,
    color: '#10b981',
    marginTop: 8,
    fontFamily: 'Cairo_700Bold',
  },
  modalEmptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  modalEmptyText: {
    fontSize: 14,
    marginTop: 16,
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
});
