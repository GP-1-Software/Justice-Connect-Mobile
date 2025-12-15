import { useTheme } from '@/contexts/ThemeContext';
import { useCustomAlert } from '@/hooks/useCustomAlert';
import { Cairo_400Regular, Cairo_700Bold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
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
import { supabase } from '../../lib/supabase';

// Simple message service functions
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.10:5000';

const getOrCreateConversation = async (
  participant1_id: number,
  participant1_type: string,
  participant2_id: number,
  participant2_type: string
) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/messages/conversations/get-or-create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participant1_id, participant1_type, participant2_id, participant2_type }),
    });
    if (!response.ok) throw new Error('Failed to create conversation');
    const data = await response.json();
    const conversation = data.conversation;
    
    // Check if this conversation was previously deleted by current user
    const deletedFor = conversation.deleted_for || [];
    const wasDeletedByMe = deletedFor.some((d: any) => 
      d.user_id == participant1_id && d.user_type === participant1_type
    );
    
    if (wasDeletedByMe) {
      console.log('⚠️ Conversation was previously deleted by current user');
      console.log('⚠️ Old messages will still appear until backend implements hard delete');
      console.log('⚠️ Conversation ID:', conversation.conversation_id);
      
      // TODO: Backend should handle this - either:
      // 1. Delete all messages when conversation is deleted
      // 2. Filter out deleted conversations in get-or-create endpoint
      // 3. Provide a restore endpoint that clears old messages
      
      // For now, just remove from deleted_for so it appears in the list
      try {
        await fetch(`${API_BASE_URL}/api/messages/conversations/${conversation.conversation_id}/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: participant1_id,
            user_type: participant1_type,
            restore: true, // Signal to backend to remove from deleted_for instead of adding
          }),
        });
      } catch (err) {
        console.error('Failed to restore conversation:', err);
      }
    }
    
    return conversation;
  } catch (error) {
    console.error('Error creating conversation:', error);
    return null;
  }
};

const searchUsers = async (searchTerm: string, searcherType: string) => {
  try {
    console.log('Searching for:', searchTerm, 'URL:', `${API_BASE_URL}/api/messages/search/${encodeURIComponent(searchTerm)}/${searcherType}`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    
    const response = await fetch(`${API_BASE_URL}/api/messages/search/${encodeURIComponent(searchTerm)}/${searcherType}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    
    console.log('Search response status:', response.status);
    
    const responseText = await response.text();
    console.log('Search raw response:', responseText);
    
    if (!response.ok) {
      console.error('Search failed with status:', response.status);
      console.error('Response text:', responseText);
      throw new Error('Failed to search users');
    }
    
    const data = JSON.parse(responseText);
    console.log('Search parsed data:', data);
    console.log('Number of results:', data.results?.length || 0);
    return data.results || [];
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error('Search request timeout after 10 seconds');
    } else {
      console.error('Error searching users:', error.message, error);
    }
    return [];
  }
};

const getUserConversations = async (userId: number, userType: string) => {
  try {
    console.log('Loading conversations for:', userId, userType, 'URL:', `${API_BASE_URL}/api/messages/conversations/${userId}/${userType}`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
    
    const response = await fetch(`${API_BASE_URL}/api/messages/conversations/${userId}/${userType}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    
    console.log('Conversations response status:', response.status);
    console.log('Conversations response headers:', response.headers);
    
    const responseText = await response.text();
    console.log('Conversations raw response:', responseText);
    
    if (!response.ok) {
      console.error('Conversations failed with status:', response.status);
      console.error('Response text:', responseText);
      throw new Error('Failed to fetch conversations');
    }
    
    const data = JSON.parse(responseText);
    console.log('Conversations parsed data:', data);
    console.log('Number of conversations:', data.conversations?.length || 0);
    
    // Filter out deleted messages from last_message
    const userKey = `${userId}_${userType}`;
    const conversations = (data.conversations || []).map((conv: any) => {
      if (conv.last_message) {
        const deletedFor = conv.last_message.deleted_for || [];
        if (deletedFor.includes(userKey)) {
          // This message was deleted by current user, remove it
          return { ...conv, last_message: null };
        }
      }
      return conv;
    });
    
    return conversations;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error('Conversations request timeout after 10 seconds');
    } else {
      console.error('Error loading conversations:', error.message, error);
    }
    return [];
  }
};

export default function LawyerMessages() {
  const router = useRouter();
  const { isDark, toggleTheme, colors } = useTheme();
  const { showAlert, AlertComponent } = useCustomAlert();
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [conversations, setConversations] = useState<any[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
  });

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    if (userData) {
      console.log('Loading conversations, refreshKey:', refreshKey);
      loadConversations();
    }
  }, [userData, refreshKey]);

  // Listen for app state changes to reload conversations
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: any) => {
      if (nextAppState === 'active' && userData) {
        console.log('App became active, refreshing conversations');
        setRefreshKey(prev => prev + 1);
      }
    });

    return () => {
      subscription?.remove();
    };
  }, [userData]);


  // Real-time subscription for new messages and conversation changes
  useEffect(() => {
    if (!userData) return;

    console.log('🔔 Setting up real-time subscriptions for user:', userData.lawyer_id);

    const conversationsChannel = supabase
      .channel(`conversations-messages-${userData.lawyer_id}-lawyer`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        async (payload: any) => {
          console.log('🔔 New message received, reloading conversations');
          loadConversations();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'deleted_conversations',
        },
        async (payload: any) => {
          console.log('🔔 Conversation restored, reloading conversations');
          loadConversations();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'conversations',
        },
        async (payload: any) => {
          console.log('🔔 Conversation updated event received:', payload);
          console.log('🔔 Payload new:', JSON.stringify(payload.new, null, 2));
          console.log('🔔 Payload old:', JSON.stringify(payload.old, null, 2));
          
          const updatedConversation = payload.new;
          const oldConversation = payload.old;
          
          // Check if this conversation involves the current user
          const involvesCurrentUser = 
            (updatedConversation.participant1_id == userData.lawyer_id && updatedConversation.participant1_type === 'lawyer') ||
            (updatedConversation.participant2_id == userData.lawyer_id && updatedConversation.participant2_type === 'lawyer');
          
          console.log('🔔 Involves current user:', involvesCurrentUser);
          
          if (involvesCurrentUser) {
            // Check if conversation was deleted for this user
            const deletedFor = updatedConversation.deleted_for || [];
            console.log('🔔 Deleted for array:', JSON.stringify(deletedFor, null, 2));
            
            const isDeletedForMe = deletedFor.some((d: any) => 
              d.user_id == userData.lawyer_id && d.user_type === 'lawyer'
            );
            
            console.log('🔔 Is deleted for me:', isDeletedForMe);
            
            if (isDeletedForMe) {
              console.log('🔔 Removing conversation from list:', updatedConversation.conversation_id);
              setConversations(prev => {
                const filtered = prev.filter(c => c.conversation_id !== updatedConversation.conversation_id);
                console.log('🔔 Conversations after filter:', filtered.length);
                return filtered;
              });
            } else {
              console.log('🔔 Not deleted for current user, reloading conversations');
              loadConversations();
            }
          }
        }
      )
      .subscribe((status) => {
        console.log('🔔 Subscription status:', status);
      });

    return () => {
      console.log('🔔 Cleaning up conversations subscription');
      supabase.removeChannel(conversationsChannel);
    };
  }, [userData]);

  // Search users instantly as they type
  useEffect(() => {
    const searchInstantly = async () => {
      if (!searchTerm.trim()) {
        setSearchResults([]);
        return;
      }

      try {
        setSearchLoading(true);
        const results = await searchUsers(searchTerm, 'lawyer');
        setSearchResults(results);
      } catch (err) {
        console.error('Error searching users:', err);
      } finally {
        setSearchLoading(false);
      }
    };

    const delaySearch = setTimeout(() => {
      searchInstantly();
    }, 300);

    return () => clearTimeout(delaySearch);
  }, [searchTerm]);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      console.log('User JSON:', userJson);
      if (userJson) {
        const user = JSON.parse(userJson);
        console.log('User data loaded:', user);
        setUserData(user);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadConversations = async () => {
    if (!userData) {
      console.log('No userData, skipping conversations load');
      return;
    }
    console.log('Loading conversations for user:', userData);
    try {
      const convs = await getUserConversations(userData.lawyer_id, 'lawyer');
      console.log('Conversations loaded:', convs.length);
      setConversations(convs);
    } catch (error) {
      console.error('Error loading conversations:', error);
    }
  };

  const formatTime = (date: string) => {
    const messageDate = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (messageDate.toDateString() === today.toDateString()) {
      return messageDate.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    } else if (messageDate.toDateString() === yesterday.toDateString()) {
      return 'أمس';
    } else {
      return messageDate.toLocaleDateString('ar-EG');
    }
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
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: '#2563eb' }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-forward" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>الرسائل</Text>
        </View>
        <TouchableOpacity style={styles.themeButton} onPress={toggleTheme}>
          <Ionicons name={isDark ? 'sunny' : 'moon'} size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* New Chat Button */}
      <TouchableOpacity
        onPress={() => setShowSearch(!showSearch)}
        style={[styles.newChatButton, { backgroundColor: '#2563eb' }]}
      >
        <Ionicons name="chatbubble-ellipses" size={18} color="#fff" />
        <Text style={styles.newChatText}>محادثة جديدة</Text>
      </TouchableOpacity>

      {/* Search Section */}
      {showSearch && (
        <View style={[styles.searchSection, { backgroundColor: colors.card, borderBottomColor: isDark ? '#374151' : '#e5e7eb' }]}>
          <View style={styles.searchInputContainer}>
            <View style={[styles.searchInput, { backgroundColor: isDark ? '#374151' : '#f3f4f6' }]}>
              <Ionicons name="search" size={16} color={colors.textSecondary} style={styles.searchIcon} />
              <TextInput
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder="ابحث..."
                placeholderTextColor={colors.textSecondary}
                style={[styles.searchTextInput, { color: colors.text }]}
                autoFocus
              />
            </View>
            <TouchableOpacity
              onPress={() => {
                setShowSearch(false);
                setSearchResults([]);
                setSearchTerm('');
              }}
              style={styles.closeSearchButton}
            >
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Search Results */}
          {searchLoading && (
            <Text style={[styles.searchLoadingText, { color: colors.textSecondary }]}>
              جاري البحث...
            </Text>
          )}
          {searchResults.length > 0 && (
            <FlatList
              data={searchResults}
              keyExtractor={(item) => `${item.role}-${item.id}`}
              style={styles.searchResults}
              renderItem={({ item: user }) => (
                <TouchableOpacity
                  onPress={async () => {
                    if (!userData) return;
                    
                    setSearchLoading(true);
                    try {
                      const conversation = await getOrCreateConversation(
                        userData.lawyer_id,
                        'lawyer',
                        user.id,
                        user.role
                      );
                      
                      if (conversation) {
                        setShowSearch(false);
                        setSearchTerm('');
                        setSearchResults([]);
                        
                        router.push({
                          pathname: '/lawyer/chat/[conversationId]',
                          params: {
                            conversationId: conversation.conversation_id,
                            otherUserName: user.full_name,
                            otherUserImage: user.profile_image_url || '',
                            otherUserId: user.id.toString(),
                            otherUserType: user.role,
                          },
                        });
                      } else {
                        showAlert({
                          title: 'خطأ',
                          message: 'فشل في إنشاء المحادثة',
                          type: 'error',
                        });
                      }
                    } catch (error) {
                      console.error('Error creating conversation:', error);
                      showAlert({
                        title: 'خطأ',
                        message: 'حدث خطأ أثناء إنشاء المحادثة',
                        type: 'error',
                      });
                    } finally {
                      setSearchLoading(false);
                    }
                  }}
                  style={[styles.searchResultItem, { backgroundColor: isDark ? '#374151' : '#f9fafb' }]}
                >
                  {user.profile_image_url ? (
                    <Image source={{ uri: user.profile_image_url }} style={styles.searchResultAvatar} />
                  ) : (
                    <View style={[styles.searchResultAvatarPlaceholder, { backgroundColor: isDark ? '#4b5563' : '#d1d5db' }]}>
                      <Ionicons name="person" size={24} color={colors.textSecondary} />
                    </View>
                  )}
                  <View style={styles.searchResultInfo}>
                    <Text style={[styles.searchResultName, { color: colors.text }]}>
                      {user.full_name}
                    </Text>
                    <View style={styles.searchResultMeta}>
                      <View
                        style={[
                          styles.searchResultBadge,
                          {
                            backgroundColor:
                              user.role === 'lawyer'
                                ? isDark ? '#1e3a8a' : '#dbeafe'
                                : isDark ? '#065f46' : '#d1fae5',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.searchResultBadgeText,
                            {
                              color:
                                user.role === 'lawyer'
                                  ? isDark ? '#93c5fd' : '#1e40af'
                                  : isDark ? '#6ee7b7' : '#047857',
                            },
                          ]}
                        >
                          {user.role === 'lawyer' ? 'محامي' : 'عميل'}
                        </Text>
                      </View>
                      {user.city && (
                        <Text style={[styles.searchResultCity, { color: colors.textSecondary }]}>
                          {user.city}
                        </Text>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              )}
            />
          )}
          {!searchLoading && searchResults.length === 0 && searchTerm && (
            <Text style={[styles.noResultsText, { color: colors.textSecondary }]}>
              لا توجد نتائج
            </Text>
          )}
        </View>
      )}

      {/* Conversations List */}
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.conversation_id}
        style={styles.conversationsList}
        contentContainerStyle={conversations.length === 0 ? styles.emptyListContainer : undefined}
        renderItem={({ item: conv }) => (
          <TouchableOpacity
            onPress={() => {
              const otherParticipant = conv.other_participant;
              const otherUserId = conv.other_participant_type === 'client' 
                ? otherParticipant?.user_id 
                : otherParticipant?.lawyer_id;
              
              router.push({
                pathname: '/lawyer/chat/[conversationId]',
                params: {
                  conversationId: conv.conversation_id,
                  otherUserName: `${otherParticipant?.first_name} ${otherParticipant?.last_name}`,
                  otherUserImage: otherParticipant?.profile_image_url || '',
                  otherUserId: otherUserId?.toString() || '',
                  otherUserType: conv.other_participant_type || '',
                },
              });
            }}
            style={[styles.conversationItem, { backgroundColor: colors.card, borderBottomColor: isDark ? '#374151' : '#e5e7eb' }]}
          >
            {conv.other_participant?.profile_image_url ? (
              <Image
                source={{ uri: conv.other_participant.profile_image_url }}
                style={styles.conversationAvatar}
              />
            ) : (
              <View style={[styles.conversationAvatarPlaceholder, { backgroundColor: isDark ? '#4b5563' : '#d1d5db' }]}>
                <Ionicons name="person" size={24} color={colors.textSecondary} />
              </View>
            )}
            <View style={styles.conversationContent}>
              <View style={styles.conversationHeader}>
                <View>
                  <Text style={[styles.conversationName, { color: colors.text }]}>
                    {conv.other_participant?.first_name} {conv.other_participant?.last_name}
                  </Text>
                  <Text style={[styles.conversationRole, { color: colors.textSecondary }]}>
                    {conv.other_participant_type === 'lawyer' ? 'محامي' : 'عميل'}
                  </Text>
                </View>
                <View style={styles.conversationMeta}>
                  {conv.last_message && (
                    <Text style={[styles.conversationTime, { color: colors.textSecondary }]}>
                      {formatTime(conv.last_message.created_at)}
                    </Text>
                  )}
                  {conv.last_message &&
                    conv.last_message.sender_id === userData.lawyer_id &&
                    conv.last_message.sender_type === 'lawyer' &&
                    (conv.last_message.is_read ? (
                      <Text style={styles.readCheck}>✓✓</Text>
                    ) : (
                      <Text style={styles.unreadCheck}>✓</Text>
                    ))}
                </View>
              </View>
              <View style={styles.conversationFooter}>
                <Text
                  style={[styles.lastMessage, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {conv.last_message?.content || 'لا توجد رسائل بعد'}
                </Text>
                {conv.unread_count > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>{conv.unread_count}</Text>
                  </View>
                )}
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={[styles.emptyIcon, { backgroundColor: isDark ? '#1e3a8a' : '#dbeafe' }]}>
              <Ionicons name="chatbubbles" size={64} color={isDark ? '#93c5fd' : '#2563eb'} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>اختر محادثة للبدء</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              لم تختر محادثة من القائمة أو ابدأ محادثة جديدة
            </Text>
            {userData && (
              <Text style={[styles.userInfo, { color: colors.textSecondary }]}>
                المستخدم: {userData.first_name} {userData.last_name}
              </Text>
            )}
          </View>
        }
      />

      {AlertComponent}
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
    paddingBottom: 16,
    paddingHorizontal: 16,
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
  themeButton: {
    padding: 8,
  },
  newChatButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 8,
  },
  newChatText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  searchSection: {
    padding: 12,
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 8,
    borderBottomWidth: 1,
  },
  searchInputContainer: {
    flexDirection: 'row-reverse',
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  searchIcon: {
    marginLeft: 8,
  },
  searchTextInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  closeSearchButton: {
    padding: 8,
  },
  searchLoadingText: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    paddingVertical: 12,
  },
  searchResults: {
    maxHeight: 320,
  },
  searchResultItem: {
    flexDirection: 'row-reverse',
    padding: 12,
    gap: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  searchResultAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  searchResultAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchResultInfo: {
    flex: 1,
  },
  searchResultName: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
    marginBottom: 4,
    textAlign: 'right',
  },
  searchResultMeta: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  searchResultBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  searchResultBadgeText: {
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
  },
  searchResultCity: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
  },
  noResultsText: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    paddingVertical: 24,
  },
  conversationsList: {
    flex: 1,
    marginTop: 16,
  },
  emptyListContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  conversationItem: {
    flexDirection: 'row-reverse',
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
  },
  conversationAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  conversationAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  conversationName: {
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'right',
  },
  conversationRole: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  conversationMeta: {
    alignItems: 'flex-end',
    gap: 2,
  },
  conversationTime: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
  },
  readCheck: {
    fontSize: 11,
    color: '#3b82f6',
  },
  unreadCheck: {
    fontSize: 11,
    color: '#9ca3af',
  },
  conversationFooter: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  lastMessage: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  unreadBadge: {
    backgroundColor: '#2563eb',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: '#fff',
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    gap: 16,
  },
  emptyIcon: {
    width: 128,
    height: 128,
    borderRadius: 64,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
  },
  userInfo: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'center',
    marginTop: 8,
  },
});
