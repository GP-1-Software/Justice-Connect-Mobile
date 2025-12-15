import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import {
  addReplyToTicket,
  createSupportTicket,
  getSupportTickets,
} from '@/services/supportApi';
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
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface Ticket {
  ticket_id: number;
  subject: string;
  description: string;
  status: string;
  priority: string;
  created_at: string;
  replies?: Reply[];
}

interface Reply {
  sender_type: string;
  sender_id: number;
  sender_name: string;
  message: string;
  created_at: string;
}

export default function SupportTickets() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTicket, setNewTicket] = useState({ subject: '', description: '', priority: 'medium' });
  const [submitting, setSubmitting] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [replyText, setReplyText] = useState('');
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
        fetchTickets(user);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const fetchTickets = async (currentUser: any) => {
    try {
      const userId = currentUser.user_type === 'client' ? currentUser.user_id : currentUser.lawyer_id;
      const data = await getSupportTickets(currentUser.user_type, userId);
      setTickets(data || []);
    } catch (error) {
      console.error('Error fetching tickets:', error);
      showError('فشل تحميل التذاكر');
    } finally {
      setLoading(false);
      setRefreshing(false);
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

  const onRefresh = async () => {
    setRefreshing(true);
    if (userData) {
      await fetchTickets(userData);
    }
  };

  // Realtime subscription
  useEffect(() => {
    if (!userData) return;

    const channel = supabase
      .channel('user_support_tickets')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'support_tickets',
          filter: userData.user_type === 'client'
            ? `user_id=eq.${userData.user_id}`
            : `lawyer_id=eq.${userData.lawyer_id}`
        },
        (payload: any) => {
          console.log('Ticket updated:', payload);
          fetchTickets(userData);
          if (selectedTicket && payload.new && (payload.new as Ticket).ticket_id === selectedTicket.ticket_id) {
            setSelectedTicket(payload.new as Ticket);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userData, selectedTicket]);

  const handleSubmit = async () => {
    if (!newTicket.subject || !newTicket.description) {
      showError('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    setSubmitting(true);
    try {
      const ticketData = {
        user_id: userData.user_type === 'client' ? userData.user_id : null,
        lawyer_id: userData.user_type === 'lawyer' ? userData.lawyer_id : null,
        submitter_type: userData.user_type,
        subject: newTicket.subject,
        description: newTicket.description,
        priority: newTicket.priority,
        status: 'open'
      };

      await createSupportTicket(ticketData);
      showSuccess('تم إنشاء التذكرة بنجاح ✅');
      setIsModalOpen(false);
      setNewTicket({ subject: '', description: '', priority: 'medium' });
      fetchTickets(userData);
    } catch (error) {
      console.error('Error creating ticket:', error);
      showError('حدث خطأ أثناء إنشاء التذكرة');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddReply = async () => {
    if (!replyText.trim()) {
      showError('يرجى كتابة الرد');
      return;
    }
    try {
      const userName = `${userData.first_name} ${userData.last_name}`;
      const userId = userData.user_type === 'client' ? userData.user_id : userData.lawyer_id;
      await addReplyToTicket(selectedTicket!.ticket_id, userData.user_type, userId, userName, replyText);
      showSuccess('تم إرسال الرد بنجاح ✅');
      setReplyText('');
      fetchTickets(userData);
    } catch (error) {
      console.error('Error adding reply:', error);
      showError('حدث خطأ أثناء إرسال الرد');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return '#f59e0b';
      case 'in_progress': return '#3b82f6';
      case 'resolved': return '#10b981';
      case 'closed': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case 'open': return isDark ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.1)';
      case 'in_progress': return isDark ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.1)';
      case 'resolved': return isDark ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.1)';
      case 'closed': return isDark ? 'rgba(107, 114, 128, 0.1)' : 'rgba(107, 114, 128, 0.1)';
      default: return isDark ? 'rgba(107, 114, 128, 0.1)' : 'rgba(107, 114, 128, 0.1)';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'open': return 'مفتوحة';
      case 'in_progress': return 'قيد المعالجة';
      case 'resolved': return 'تم الحل';
      case 'closed': return 'مغلقة';
      default: return status;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#ef4444';
      case 'medium': return '#f59e0b';
      case 'low': return '#10b981';
      default: return '#6b7280';
    }
  };

  const getPriorityText = (priority: string) => {
    switch (priority) {
      case 'high': return 'عالية الأهمية';
      case 'medium': return 'متوسطة';
      case 'low': return 'منخفضة';
      default: return priority;
    }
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
          <Text style={styles.headerTitle}>الدعم الفني والشكاوى</Text>
          <Text style={styles.headerSubtitle}>تابع حالة طلبات الدعم الخاصة بك</Text>
        </View>
        <TouchableOpacity onPress={() => setIsModalOpen(true)} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Tickets List */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563eb']} />
        }
      >
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
          </View>
        ) : tickets.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubbles-outline" size={64} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>لا توجد تذاكر</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              لم تقم بإنشاء أي تذاكر دعم فني بعد
            </Text>
          </View>
        ) : (
          tickets.map((ticket) => (
            <TouchableOpacity
              key={ticket.ticket_id}
              onPress={() => setSelectedTicket(ticket)}
              style={[styles.ticketCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={styles.ticketHeader}>
                <View style={styles.ticketTitleRow}>
                  <Text style={[styles.ticketTitle, { color: colors.text }]} numberOfLines={1}>
                    {ticket.subject}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusBgColor(ticket.status) }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(ticket.status) }]}>
                      {getStatusText(ticket.status)}
                    </Text>
                  </View>
                </View>
                <View style={styles.ticketMeta}>
                  <View style={styles.metaItem}>
                    <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
                    <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                      {new Date(ticket.created_at).toLocaleDateString('ar-EG')}
                    </Text>
                  </View>
                  <Text style={[styles.priorityText, { color: getPriorityColor(ticket.priority) }]}>
                    {getPriorityText(ticket.priority)}
                  </Text>
                </View>
              </View>

              <View style={[styles.ticketDescription, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}>
                <Text style={[styles.descriptionText, { color: colors.text }]} numberOfLines={2}>
                  {ticket.description}
                </Text>
              </View>

              {ticket.replies && ticket.replies.length > 0 && (
                <View style={[styles.repliesInfo, { borderTopColor: colors.border }]}>
                  <Ionicons name="chatbubble-outline" size={16} color="#2563eb" />
                  <Text style={[styles.repliesText, { color: colors.text }]}>
                    {ticket.replies.length} {ticket.replies.length === 1 ? 'رد' : 'ردود'}
                  </Text>
                  <Text style={[styles.viewButton, { color: '#2563eb' }]}>عرض المحادثة</Text>
                </View>
              )}

              {(!ticket.replies || ticket.replies.length === 0) && (
                <View style={[styles.waitingInfo, { borderTopColor: colors.border }]}>
                  <Text style={[styles.waitingText, { color: colors.textSecondary }]}>
                    في انتظار الرد من الإدارة
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* New Ticket Modal */}
      <Modal
        visible={isModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>تذكرة جديدة</Text>
              <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.text }]}>الموضوع</Text>
                <TextInput
                  value={newTicket.subject}
                  onChangeText={(text) => setNewTicket({ ...newTicket, subject: text })}
                  placeholder="عنوان المشكلة..."
                  placeholderTextColor={colors.textSecondary}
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
                <Text style={[styles.label, { color: colors.text }]}>الأهمية</Text>
                <View style={styles.priorityButtons}>
                  {['low', 'medium', 'high'].map((priority) => (
                    <TouchableOpacity
                      key={priority}
                      onPress={() => setNewTicket({ ...newTicket, priority })}
                      style={[
                        styles.priorityButton,
                        {
                          backgroundColor: newTicket.priority === priority ? '#2563eb' : colors.background,
                          borderColor: newTicket.priority === priority ? '#2563eb' : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.priorityButtonText,
                          {
                            color: newTicket.priority === priority ? '#fff' : colors.text,
                          },
                        ]}
                      >
                        {priority === 'low' ? 'منخفضة' : priority === 'medium' ? 'متوسطة' : 'عالية'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={[styles.label, { color: colors.text }]}>التفاصيل</Text>
                <TextInput
                  value={newTicket.description}
                  onChangeText={(text) => setNewTicket({ ...newTicket, description: text })}
                  placeholder="اشرح المشكلة بالتفصيل..."
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.textArea,
                    {
                      color: colors.text,
                      backgroundColor: isDark ? '#374151' : '#f3f4f6',
                      borderColor: colors.border,
                    },
                  ]}
                  multiline
                  numberOfLines={6}
                />
              </View>
            </ScrollView>

            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                onPress={() => setIsModalOpen(false)}
                style={[styles.cancelButton, { borderColor: colors.border }]}
              >
                <Text style={[styles.cancelButtonText, { color: colors.text }]}>إلغاء</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={submitting}
                style={[styles.submitButton, { opacity: submitting ? 0.5 : 1 }]}
              >
                <Text style={styles.submitButtonText}>
                  {submitting ? 'جاري الإرسال...' : 'إرسال التذكرة'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Ticket Conversation Modal */}
      {selectedTicket && (
        <Modal
          visible={!!selectedTicket}
          animationType="slide"
          transparent
          onRequestClose={() => {
            setSelectedTicket(null);
            setReplyText('');
          }}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.conversationModal, { backgroundColor: colors.card }]}>
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <View>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>{selectedTicket.subject}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusBgColor(selectedTicket.status), marginTop: 8 }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(selectedTicket.status) }]}>
                      {getStatusText(selectedTicket.status)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedTicket(null);
                    setReplyText('');
                  }}
                >
                  <Ionicons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.conversationArea}>
                {/* Original Message */}
                <View style={styles.messageContainer}>
                  <View style={styles.messageAvatar}>
                    <Ionicons name="person" size={20} color="#2563eb" />
                  </View>
                  <View style={styles.messageContent}>
                    <View style={[styles.messageBubble, { backgroundColor: isDark ? '#1e3a8a' : '#dbeafe' }]}>
                      <View style={styles.messageHeader}>
                        <Text style={[styles.senderName, { color: colors.text }]}>أنت</Text>
                        <Text style={[styles.messageTime, { color: colors.textSecondary }]}>
                          {new Date(selectedTicket.created_at).toLocaleString('ar-EG')}
                        </Text>
                      </View>
                      <Text style={[styles.replyMessageText, { color: colors.text }]}>
                        {selectedTicket.description}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Replies */}
                {selectedTicket.replies && selectedTicket.replies.length > 0 ? (
                  selectedTicket.replies.map((reply, index) => (
                    <View
                      key={index}
                      style={[
                        styles.messageContainer,
                        reply.sender_type === 'admin' && styles.messageContainerReverse,
                      ]}
                    >
                      <View style={styles.messageAvatar}>
                        <Ionicons
                          name={reply.sender_type === 'admin' ? 'shield-checkmark' : 'person'}
                          size={20}
                          color={reply.sender_type === 'admin' ? '#10b981' : '#2563eb'}
                        />
                      </View>
                      <View style={styles.messageContent}>
                        <View
                          style={[
                            styles.messageBubble,
                            {
                              backgroundColor:
                                reply.sender_type === 'admin'
                                  ? isDark
                                    ? '#064e3b'
                                    : '#d1fae5'
                                  : isDark
                                  ? '#1e3a8a'
                                  : '#dbeafe',
                            },
                          ]}
                        >
                          <View style={styles.messageHeader}>
                            <View style={styles.senderInfo}>
                              <Text style={[styles.senderName, { color: colors.text }]}>
                                {reply.sender_type === 'admin' ? reply.sender_name : 'أنت'}
                              </Text>
                              <View
                                style={[
                                  styles.senderBadge,
                                  {
                                    backgroundColor:
                                      reply.sender_type === 'admin'
                                        ? isDark
                                          ? '#065f46'
                                          : '#a7f3d0'
                                        : isDark
                                        ? '#1e40af'
                                        : '#93c5fd',
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.senderBadgeText,
                                    {
                                      color:
                                        reply.sender_type === 'admin'
                                          ? isDark
                                            ? '#d1fae5'
                                            : '#065f46'
                                          : isDark
                                          ? '#dbeafe'
                                          : '#1e40af',
                                    },
                                  ]}
                                >
                                  {reply.sender_type === 'admin'
                                    ? 'إدارة'
                                    : userData.user_type === 'client'
                                    ? 'عميل'
                                    : 'محامي'}
                                </Text>
                              </View>
                            </View>
                            <Text style={[styles.messageTime, { color: colors.textSecondary }]}>
                              {new Date(reply.created_at).toLocaleString('ar-EG')}
                            </Text>
                          </View>
                          <Text style={[styles.replyMessageText, { color: colors.text }]}>
                            {reply.message}
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))
                ) : (
                  <View style={styles.noRepliesContainer}>
                    <Ionicons name="time-outline" size={48} color={colors.textSecondary} />
                    <Text style={[styles.noRepliesText, { color: colors.textSecondary }]}>
                      في انتظار رد الإدارة
                    </Text>
                  </View>
                )}
              </ScrollView>

              <View style={[styles.replyArea, { borderTopColor: colors.border }]}>
                <Text style={[styles.replyLabel, { color: colors.text }]}>إضافة رد</Text>
                <TextInput
                  value={replyText}
                  onChangeText={setReplyText}
                  placeholder="اكتب ردك هنا..."
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.replyInput,
                    {
                      color: colors.text,
                      backgroundColor: isDark ? '#374151' : '#f3f4f6',
                      borderColor: colors.border,
                    },
                  ]}
                  multiline
                  numberOfLines={3}
                />
                <View style={styles.replyButtons}>
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedTicket(null);
                      setReplyText('');
                    }}
                    style={[styles.replyCloseButton, { borderColor: colors.border }]}
                  >
                    <Text style={[styles.replyCloseButtonText, { color: colors.text }]}>إغلاق</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleAddReply}
                    disabled={!replyText.trim()}
                    style={[styles.replySendButton, { opacity: !replyText.trim() ? 0.5 : 1 }]}
                  >
                    <Text style={styles.replySendButtonText}>إرسال الرد</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </Modal>
      )}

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
    fontSize: 18,
    color: '#fff',
    fontFamily: 'Cairo_700Bold',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.9,
    marginTop: 2,
    fontFamily: 'Cairo_400Regular',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 48,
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
  ticketCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  ticketHeader: {
    marginBottom: 12,
  },
  ticketTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  ticketTitle: {
    fontSize: 16,
    flex: 1,
    marginLeft: 8,
    fontFamily: 'Cairo_700Bold',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Cairo_700Bold',
  },
  ticketMeta: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
  },
  priorityText: {
    fontSize: 12,
    fontFamily: 'Cairo_700Bold',
  },
  ticketDescription: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'Cairo_400Regular',
  },
  repliesInfo: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  repliesText: {
    fontSize: 14,
    flex: 1,
    marginRight: 8,
    fontFamily: 'Cairo_700Bold',
  },
  viewButton: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  waitingInfo: {
    paddingTop: 12,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  waitingText: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    height: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  modalBody: {
    flex: 1,
    padding: 16,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'Cairo_700Bold',
  },
  input: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 14,
    textAlign: 'right',
    fontFamily: 'Cairo_400Regular',
  },
  priorityButtons: {
    flexDirection: 'row-reverse',
    gap: 8,
  },
  priorityButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  priorityButtonText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  textArea: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 14,
    textAlign: 'right',
    minHeight: 120,
    textAlignVertical: 'top',
    fontFamily: 'Cairo_400Regular',
  },
  modalFooter: {
    flexDirection: 'row-reverse',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  submitButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 14,
    color: '#fff',
    fontFamily: 'Cairo_700Bold',
  },
  conversationModal: {
    height: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  conversationArea: {
    flex: 1,
    padding: 16,
  },
  messageContainer: {
    flexDirection: 'row-reverse',
    marginBottom: 16,
    gap: 12,
  },
  messageContainerReverse: {
    flexDirection: 'row',
  },
  messageAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageContent: {
    flex: 1,
  },
  messageBubble: {
    padding: 12,
    borderRadius: 12,
  },
  messageHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  senderInfo: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  senderName: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  senderBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  senderBadgeText: {
    fontSize: 10,
    fontFamily: 'Cairo_700Bold',
  },
  messageTime: {
    fontSize: 10,
    fontFamily: 'Cairo_400Regular',
  },
  replyMessageText: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'Cairo_400Regular',
  },
  noRepliesContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  noRepliesText: {
    fontSize: 14,
    marginTop: 12,
    fontFamily: 'Cairo_400Regular',
  },
  replyArea: {
    padding: 16,
    borderTopWidth: 1,
  },
  replyLabel: {
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'Cairo_700Bold',
  },
  replyInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 14,
    textAlign: 'right',
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 12,
    fontFamily: 'Cairo_400Regular',
  },
  replyButtons: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  replyCloseButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  replyCloseButtonText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  replySendButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    alignItems: 'center',
  },
  replySendButtonText: {
    fontSize: 14,
    color: '#fff',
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
