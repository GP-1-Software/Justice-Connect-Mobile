import { useTheme } from '@/contexts/ThemeContext';
import { API_BASE_URL } from '@/utils/apiConfig';
import { Cairo_400Regular, Cairo_700Bold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { supabase } from '../../../lib/supabase';

// API Functions
const getConversationMessages = async (conversationId: string, userId?: number, userType?: string) => {
  try {
    const url = `${API_BASE_URL}/api/messages/messages/${conversationId}?limit=50&offset=0`;
    const response = await fetch(url);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Error fetching messages:', errorText);
      throw new Error('Failed to fetch messages');
    }
    
    const data = await response.json();
    let messages = data.messages || [];
    
    // Filter out messages that were deleted by this user
    if (userId && userType) {
      const userKey = `${userId}_${userType}`;
      messages = messages.filter((msg: any) => {
        const deletedFor = msg.deleted_for || [];
        // Check if this user has deleted this message
        return !deletedFor.includes(userKey);
      });
      // console.log(`Filtered messages: ${data.messages?.length || 0} -> ${messages.length}`);
    }
    
    return messages;
  } catch (error) {
    console.error('💥 Error loading messages:', error);
    return [];
  }
};

const sendMessage = async (conversationId: string, senderId: number, senderType: string, receiverId: number, receiverType: string, content: string) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/messages/messages/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        conversation_id: conversationId, 
        sender_id: senderId, 
        sender_type: senderType,
        receiver_id: receiverId,
        receiver_type: receiverType,
        content 
      }),
    });
    if (!response.ok) throw new Error('Failed to send message');
    const data = await response.json();
    return data.message;
  } catch (error) {
    console.error('Error sending message:', error);
    return null;
  }
};

const markMessagesAsRead = async (conversationId: string, userId: number, userType: string) => {
  try {
    await fetch(`${API_BASE_URL}/api/messages/messages/mark-read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation_id: conversationId, user_id: userId, user_type: userType }),
    });
  } catch (error) {
    console.error('Error marking messages as read:', error);
  }
};

export default function ChatScreen() {
  const router = useRouter();
  const { conversationId, otherUserName, otherUserImage, otherUserId, otherUserType } = useLocalSearchParams();
  const { isDark, colors } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [receiverInfo, setReceiverInfo] = useState<{ id: number; type: string } | null>(null);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockedByMe, setBlockedByMe] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const pollInterval = useRef<any>(null);

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
  });

  useEffect(() => {
    // console.log('Fonts loaded:', fontsLoaded);
  }, [fontsLoaded]);

  useEffect(() => {
    loadUserData();
    return () => {
      if (pollInterval.current) clearInterval(pollInterval.current);
    };
  }, []);

  useEffect(() => {
    if (userData && conversationId) {
      loadMessages(true); // Scroll on initial load
      startPolling();
    }
  }, [userData, conversationId]);

  // Check block status when receiver info is available
  useEffect(() => {
    const checkBlockStatus = async () => {
      if (!receiverInfo || !userData) return;
      
      try {
        console.log('Checking block status for:', receiverInfo);
        const response = await fetch(
          `${API_BASE_URL}/api/messages/check-blocked/${userData.lawyer_id}/lawyer/${receiverInfo.id}/${receiverInfo.type}`
        );
        console.log('Check block response:', response.status);
        if (response.ok) {
          const result = await response.json();
          // console.log('Block status result:', result);
          setIsBlocked(result.isBlocked);
          setBlockedByMe(result.blockedByMe);
        }
      } catch (error) {
        console.error('Error checking block status:', error);
      }
    };
    
    checkBlockStatus();
  }, [receiverInfo, userData]);

  // Real-time subscription for block status changes
  useEffect(() => {
    if (!userData || !receiverInfo) return;

    // console.log('Setting up block status real-time subscription');

    const blockChannel = supabase
      .channel(`block-status-user-${userData.lawyer_id}-lawyer`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'blocked_users',
        },
        async (payload: any) => {
          // console.log('Block table changed:', payload);
          
          const record = payload.new || payload.old || {};
          const involvesCurrentUser = 
            (record.blocker_id == userData.lawyer_id && record.blocker_type === 'lawyer') ||
            (record.blocked_id == userData.lawyer_id && record.blocked_type === 'lawyer');
          
          if (involvesCurrentUser) {
            // Refresh block status
            try {
              const response = await fetch(
                `${API_BASE_URL}/api/messages/check-blocked/${userData.lawyer_id}/lawyer/${receiverInfo.id}/${receiverInfo.type}`
              );
              if (response.ok) {
                const result = await response.json();
                // console.log('Updated block status:', result);
                setIsBlocked(result.isBlocked);
                setBlockedByMe(result.blockedByMe);
              }
            } catch (error) {
              console.error('Error updating block status:', error);
            }
          }
        }
      )
      .subscribe();

    return () => {
      // console.log('Cleaning up block status subscription');
      supabase.removeChannel(blockChannel);
    };
  }, [userData, receiverInfo]);

  useEffect(() => {
    // Get receiver info from params or from first message
    if (otherUserId && otherUserType) {
      setReceiverInfo({ id: Number(otherUserId), type: otherUserType as string });
    } else if (messages.length > 0 && userData) {
      // Get receiver from first message
      const firstMsg = messages[0];
      if (firstMsg.sender_id === userData.lawyer_id && firstMsg.sender_type === 'lawyer') {
        setReceiverInfo({ id: firstMsg.receiver_id, type: firstMsg.receiver_type });
      } else {
        setReceiverInfo({ id: firstMsg.sender_id, type: firstMsg.sender_type });
      }
    }
  }, [messages, userData, otherUserId, otherUserType]);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        setUserData(JSON.parse(userJson));
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (shouldScroll = false) => {
    if (!conversationId) return;
    try {
      const msgs = await getConversationMessages(
        conversationId as string,
        userData?.lawyer_id,
        'lawyer'
      );
      setMessages(msgs);
      if (userData) {
        await markMessagesAsRead(conversationId as string, userData.lawyer_id, 'lawyer');
      }
      if (shouldScroll) {
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const startPolling = () => {
    if (pollInterval.current) clearInterval(pollInterval.current);
    pollInterval.current = setInterval(() => {
      loadMessages(false); // Don't auto-scroll on polling
    }, 5000); // Increased to 5 seconds
  };

  const handleSendMessage = async () => {
    if (!messageText.trim() || !userData || !conversationId || sending || !receiverInfo) return;

    const tempMessage = {
      message_id: `temp-${Date.now()}`,
      conversation_id: conversationId,
      sender_id: userData.lawyer_id,
      sender_type: 'lawyer',
      receiver_id: receiverInfo.id,
      receiver_type: receiverInfo.type,
      content: messageText.trim(),
      created_at: new Date().toISOString(),
      is_read: false,
    };

    setMessages((prev) => [...prev, tempMessage]);
    setMessageText('');
    setSending(true);

    try {
      const sentMessage = await sendMessage(
        conversationId as string,
        userData.lawyer_id,
        'lawyer',
        receiverInfo.id,
        receiverInfo.type,
        messageText.trim()
      );

      if (sentMessage) {
        setMessages((prev) => prev.map((msg) => (msg.message_id === tempMessage.message_id ? sentMessage : msg)));
      }
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages((prev) => prev.filter((msg) => msg.message_id !== tempMessage.message_id));
    } finally {
      setSending(false);
    }
  };

  const formatTime = (date: string) => {
    const messageDate = new Date(date);
    return messageDate.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (date: string) => {
    const messageDate = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (messageDate.toDateString() === today.toDateString()) {
      return 'اليوم';
    } else if (messageDate.toDateString() === yesterday.toDateString()) {
      return 'أمس';
    } else {
      return messageDate.toLocaleDateString('ar-EG');
    }
  };

  const renderMessage = ({ item: message, index }: { item: any; index: number }) => {
    const isMyMessage = message.sender_id === userData?.lawyer_id && message.sender_type === 'lawyer';
    const showDate = index === 0 || formatDate(messages[index - 1].created_at) !== formatDate(message.created_at);

    return (
      <View>
        {showDate && (
          <View style={styles.dateSeparator}>
            <Text style={[styles.dateText, { color: colors.textSecondary }]}>{formatDate(message.created_at)}</Text>
          </View>
        )}
        <View style={[styles.messageContainer, isMyMessage ? styles.myMessageContainer : styles.otherMessageContainer]}>
          <View
            style={[
              styles.messageBubble,
              isMyMessage
                ? { backgroundColor: '#2563eb' }
                : { backgroundColor: isDark ? '#374151' : '#f3f4f6' },
            ]}
          >
            <Text style={[styles.messageText, { color: isMyMessage ? '#fff' : colors.text }]}>
              {message.content}
            </Text>
            <View style={styles.messageFooter}>
              <Text style={[styles.messageTime, { color: isMyMessage ? '#e0e7ff' : colors.textSecondary }]}>
                {formatTime(message.created_at)}
              </Text>
              {isMyMessage && (
                <Text style={styles.messageStatus}>{message.is_read ? '✓✓' : '✓'}</Text>
              )}
            </View>
          </View>
        </View>
      </View>
    );
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: '#2563eb' }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-forward" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          {otherUserImage && typeof otherUserImage === 'string' ? (
            <Image source={{ uri: otherUserImage }} style={styles.headerAvatar} />
          ) : (
            <View style={styles.headerAvatarPlaceholder}>
              <Ionicons name="person" size={20} color="#fff" />
            </View>
          )}
          <Text style={styles.headerTitle}>{otherUserName || 'محادثة'}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={() => setShowOptionsMenu(!showOptionsMenu)}
          >
            <Ionicons name="ellipsis-vertical" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Messages List */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.message_id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.emptyMessages}>
            <Ionicons name="chatbubbles-outline" size={64} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>لا توجد رسائل بعد</Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>ابدأ المحادثة الآن</Text>
          </View>
        }
      />

      {/* Options Menu Modal */}
      {showOptionsMenu && (
        <>
          <TouchableOpacity 
            style={styles.menuOverlay}
            activeOpacity={1}
            onPress={() => setShowOptionsMenu(false)}
          />
          <View style={[styles.optionsMenu, { backgroundColor: colors.card }]}>
            <TouchableOpacity
              style={[styles.menuItem, { borderBottomColor: isDark ? '#374151' : '#e5e7eb' }]}
              onPress={async () => {
                if (!receiverInfo) return;
                try {
                  if (blockedByMe) {
                    // console.log('Unblocking user:', receiverInfo);
                    const response = await fetch(`${API_BASE_URL}/api/messages/unblock`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        blocker_id: userData.lawyer_id,
                        blocker_type: 'lawyer',
                        blocked_id: receiverInfo.id,
                        blocked_type: receiverInfo.type,
                      }),
                    });
                    // console.log('Unblock response:', response.status);
                    if (response.ok) {
                      const result = await response.json();
                      // console.log('Unblock result:', result);
                      setIsBlocked(false);
                      setBlockedByMe(false);
                    }
                  } else {
                    // console.log('Blocking user:', receiverInfo);
                    const response = await fetch(`${API_BASE_URL}/api/messages/block`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        blocker_id: userData.lawyer_id,
                        blocker_type: 'lawyer',
                        blocked_id: receiverInfo.id,
                        blocked_type: receiverInfo.type,
                      }),
                    });
                    // console.log('Block response:', response.status);
                    if (response.ok) {
                      const result = await response.json();
                      // console.log('Block result:', result);
                      setIsBlocked(true);
                      setBlockedByMe(true);
                    }
                  }
                  setShowOptionsMenu(false);
                } catch (error) {
                  console.error('Error toggling block:', error);
                }
              }}
            >
              <Text style={[styles.menuItemText, { color: colors.text }]}>
                {blockedByMe ? 'إلغاء الحظر' : 'حظر'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setShowOptionsMenu(false);
                setShowDeleteModal(true);
              }}
            >
              <Text style={[styles.menuItemText, { color: '#ef4444' }]}>حذف المحادثة</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <>
          <TouchableOpacity 
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowDeleteModal(false)}
          />
          <View style={[styles.deleteModal, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Ionicons name="trash-outline" size={48} color="#ef4444" />
              <Text style={[styles.modalTitle, { color: colors.text }]}>حذف المحادثة</Text>
              <Text style={[styles.modalMessage, { color: colors.textSecondary }]}>
                هل أنت متأكد من حذف هذه المحادثة؟ لن تتمكن من استرجاعها.
              </Text>
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>إلغاء</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.deleteButton]}
                onPress={async () => {
                  try {
                    console.log('Deleting conversation:', conversationId);
                    const response = await fetch(`${API_BASE_URL}/api/messages/conversations/${conversationId}/delete`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        user_id: userData.lawyer_id,
                        user_type: 'lawyer',
                      }),
                    });
                    // console.log('Delete response:', response.status);
                    if (response.ok) {
                      const result = await response.json();
                      // console.log('Delete result:', result);
                      setShowDeleteModal(false);
                      // Navigate back immediately - the messages screen will reload
                      router.replace('/lawyer/messages');
                    }
                  } catch (error) {
                    console.error('Error deleting conversation:', error);
                  }
                }}
              >
                <Text style={styles.deleteButtonText}>حذف</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      {/* Blocked Message Banner */}
      {isBlocked && (
        <View style={[styles.blockedBanner, { backgroundColor: '#7f1d1d' }]}>
          <Ionicons name="ban" size={20} color="#fca5a5" />
          <Text style={styles.blockedText}>
            لا يمكن إرسال الرسائل. قم بإلغاء الحظر أولاً
          </Text>
        </View>
      )}

      {/* Input Area */}
      {!isBlocked && (
        <View style={[styles.inputContainer, { backgroundColor: colors.card, borderTopColor: isDark ? '#374151' : '#e5e7eb' }]}>
          <View style={[styles.inputWrapper, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}>
            <TextInput
              value={messageText}
              onChangeText={setMessageText}
              placeholder="اكتب رسالة..."
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input, 
                { 
                  color: colors.text,
                  fontFamily: 'Cairo_400Regular'
                }
              ]}
              multiline
              maxLength={1000}
            />
          </View>
          <TouchableOpacity
            onPress={handleSendMessage}
            disabled={!messageText.trim() || sending}
            style={[styles.sendButton, { opacity: messageText.trim() && !sending ? 1 : 0.5 }]}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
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
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  backButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  headerAvatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    color: '#fff',
  },
  headerActions: {
    flexDirection: 'row-reverse',
    gap: 8,
  },
  headerButton: {
    padding: 8,
  },
  messagesList: {
    padding: 16,
    flexGrow: 1,
  },
  dateSeparator: {
    alignItems: 'center',
    marginVertical: 16,
  },
  dateText: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 12,
  },
  messageContainer: {
    marginBottom: 8,
    maxWidth: '80%',
  },
  myMessageContainer: {
    alignSelf: 'flex-start',
  },
  otherMessageContainer: {
    alignSelf: 'flex-end',
  },
  messageBubble: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  messageText: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    lineHeight: 22,
    textAlign: 'right',
  },
  messageFooter: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  messageTime: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
  },
  messageStatus: {
    fontSize: 11,
    color: '#e0e7ff',
  },
  emptyMessages: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    marginTop: 4,
  },
  inputContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    borderTopWidth: 1,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxHeight: 100,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
    maxHeight: 80,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    zIndex: 40,
  },
  optionsMenu: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 90 : 80,
    left: 16,
    width: 200,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 50,
  },
  menuItem: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  menuItemText: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 60,
  },
  deleteModal: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -150 }, { translateY: -120 }],
    width: 300,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
    zIndex: 70,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
    marginTop: 12,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 14,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    // backgroundColor set dynamically
  },
  deleteButton: {
    backgroundColor: '#ef4444',
  },
  modalButtonText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  deleteButtonText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
    color: '#fff',
  },
  blockedBanner: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#991b1b',
  },
  blockedText: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
    color: '#fca5a5',
    textAlign: 'center',
  },
});
