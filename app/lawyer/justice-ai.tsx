import { useTheme } from '@/contexts/ThemeContext';
import {
    addMessage,
    createConversation,
    deleteConversation,
    getConversationMessages,
    listConversations,
    updateConversationTitle,
} from '@/services/aiChatStorage';
import { Cairo_400Regular, Cairo_700Bold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.10:5000';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface Conversation {
  id: string;
  title: string;
  last_message_at?: string;
}

export default function JusticeAIChat() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'مرحبًا 👋، أنا JusticeAI. كيف يمكنني مساعدتك قانونيًا اليوم؟',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [showPanel, setShowPanel] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [panelLoading, setPanelLoading] = useState(false);
  const [pendingFile, setPendingFile] = useState<any>(null);

  const scrollViewRef = useRef<ScrollView>(null);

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
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  // Auto scroll when messages update
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages, loading]);

  // Load conversation ID from AsyncStorage
  useEffect(() => {
    const loadConversationId = async () => {
      try {
        const id = await AsyncStorage.getItem('justice_ai_lawyer_conversation_id');
        if (id) setConversationId(id);
      } catch (error) {
        console.error('Error loading conversation ID:', error);
      }
    };
    loadConversationId();
  }, []);

  // Restore cached messages
  useEffect(() => {
    const restoreMessages = async () => {
      try {
        const cached = await AsyncStorage.getItem(`justice_ai_lawyer_messages_${conversationId || 'temp'}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length) {
            setMessages(parsed);
          }
        }
      } catch (error) {
        console.error('Error restoring messages:', error);
      }
    };
    if (conversationId) {
      restoreMessages();
    }
  }, [conversationId]);

  // Persist messages to AsyncStorage
  useEffect(() => {
    const persistMessages = async () => {
      try {
        await AsyncStorage.setItem(
          `justice_ai_lawyer_messages_${conversationId || 'temp'}`,
          JSON.stringify(messages)
        );
      } catch (error) {
        console.error('Error persisting messages:', error);
      }
    };
    persistMessages();
  }, [messages, conversationId]);

  // Initialize or restore conversation
  useEffect(() => {
    const init = async () => {
      try {
        if (!userData?.lawyer_id) return;

        // Try to get latest conversation from Supabase
        try {
          const convs = await listConversations(userData.lawyer_id, 'lawyer');
          if (convs && convs.length) {
            const latest = convs[0];
            setConversationId(latest.id);
            await AsyncStorage.setItem('justice_ai_lawyer_conversation_id', latest.id);

            const existing = await getConversationMessages(latest.id);
            if (existing && existing.length) {
              setMessages(existing.map((m: any) => ({ role: m.role, content: m.content })));
              await AsyncStorage.setItem(
                `justice_ai_lawyer_messages_${latest.id}`,
                JSON.stringify(existing.map((m: any) => ({ role: m.role, content: m.content })))
              );
            } else {
              const greeting = { role: 'assistant' as const, content: messages[0].content };
              setMessages([greeting]);
              await addMessage(latest.id, greeting);
              await AsyncStorage.setItem(`justice_ai_lawyer_messages_${latest.id}`, JSON.stringify([greeting]));
            }
            return;
          }
        } catch (err) {
          console.warn('listConversations failed, will try local fallback', err);
        }

        // Fallback: check local storage
        const storedId = await AsyncStorage.getItem('justice_ai_lawyer_conversation_id');
        if (storedId) {
          setConversationId(storedId);
          const existing = await getConversationMessages(storedId);
          if (existing && existing.length) {
            setMessages(existing.map((m: any) => ({ role: m.role, content: m.content })));
            await AsyncStorage.setItem(
              `justice_ai_lawyer_messages_${storedId}`,
              JSON.stringify(existing.map((m: any) => ({ role: m.role, content: m.content })))
            );
            return;
          }
        }

        // Create new conversation
        const conv = await createConversation({ lawyerUserId: userData.lawyer_id, title: 'محادثة جديدة' });
        setConversationId(conv.id);
        await AsyncStorage.setItem('justice_ai_lawyer_conversation_id', conv.id);
        await addMessage(conv.id, { role: 'assistant', content: messages[0].content });
        await AsyncStorage.setItem(`justice_ai_lawyer_messages_${conv.id}`, JSON.stringify([{ role: 'assistant', content: messages[0].content }]));
      } catch (e) {
        console.warn('AI chat init warning:', e);
      }
    };
    init();
  }, [userData?.lawyer_id]);

  // Load conversations list when panel opens
  useEffect(() => {
    const loadList = async () => {
      if (!showPanel || !userData?.lawyer_id) return;
      setPanelLoading(true);
      try {
        const list = await listConversations(userData.lawyer_id, 'lawyer');
        setConversations(list);
      } catch (e) {
        console.warn('Failed to load conversations list', e);
      } finally {
        setPanelLoading(false);
      }
    };
    loadList();
  }, [showPanel, userData?.lawyer_id]);

  const openConversation = async (id: string) => {
    if (!id || id === conversationId) return;
    try {
      const msgs = await getConversationMessages(id);
      setConversationId(id);
      await AsyncStorage.setItem('justice_ai_lawyer_conversation_id', id);
      const mapped = msgs.length ? msgs.map((m: any) => ({ role: m.role, content: m.content })) : [{ role: 'assistant' as const, content: messages[0].content }];
      setMessages(mapped);
      await AsyncStorage.setItem(`justice_ai_lawyer_messages_${id}`, JSON.stringify(mapped));
      setShowPanel(false);
    } catch (e) {
      console.warn('Open conversation failed', e);
    }
  };

  const startNewConversation = async () => {
    if (!userData?.lawyer_id) return;
    try {
      const conv = await createConversation({ lawyerUserId: userData.lawyer_id, title: 'محادثة جديدة' });
      setConversationId(conv.id);
      await AsyncStorage.setItem('justice_ai_lawyer_conversation_id', conv.id);
      const greeting = { role: 'assistant' as const, content: messages[0].content };
      setMessages([greeting]);
      await addMessage(conv.id, greeting);
      await AsyncStorage.setItem(`justice_ai_lawyer_messages_${conv.id}`, JSON.stringify([greeting]));
      if (showPanel) {
        try {
          setConversations(await listConversations(userData.lawyer_id, 'lawyer'));
        } catch {}
      }
    } catch (e) {
      console.warn('Create new conversation failed', e);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    Alert.alert(
      'حذف المحادثة',
      'سيتم حذف هذه المحادثة بالكامل. هل أنت متأكد؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteConversation(id);
              await AsyncStorage.removeItem(`justice_ai_lawyer_messages_${id}`);

              const updatedList = await listConversations(userData.lawyer_id, 'lawyer');
              setConversations(updatedList);

              if (id === conversationId) {
                if (updatedList.length > 0) {
                  await openConversation(updatedList[0].id);
                } else {
                  await startNewConversation();
                }
              }
            } catch (e) {
              console.warn('Delete conversation failed', e);
            }
          },
        },
      ]
    );
  };

  const streamReply = async (fullText: string) => {
    let currentText = '';
    const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

    for (let i = 0; i < fullText.length; i++) {
      currentText += fullText[i];
      setMessages((prev) => [
        ...prev.slice(0, -1),
        { role: 'assistant', content: currentText },
      ]);
      await delay(5);
    }

    try {
      if (conversationId) {
        await addMessage(conversationId, { role: 'assistant', content: fullText });
      }
    } catch {}
  };

  const handleFileSelect = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      if (file.size && file.size > 20 * 1024 * 1024) {
        Alert.alert('خطأ', 'حجم الملف يجب أن يكون أقل من 20MB');
        return;
      }

      setPendingFile(file);
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('خطأ', 'فشل في اختيار الملف');
    }
  };

  const removePendingFile = () => setPendingFile(null);

  const sendMessage = async () => {
    if ((!input.trim() && !pendingFile) || loading) return;

    const question = input.trim() || 'لخص هذا المستند القانوني بالتفصيل';
    const file = pendingFile;

    setInput('');
    setPendingFile(null);

    const userContent = file ? `📄 ${file.name}${input.trim() ? `\n\n${input.trim()}` : ''}` : input.trim();
    const userMessage: Message = { role: 'user', content: userContent };
    setMessages((prev) => [...prev, userMessage]);

    // Auto title if still default
    try {
      if (conversationId && conversations.find((c) => c.id === conversationId)?.title === 'محادثة جديدة') {
        await updateConversationTitle(conversationId, userContent.slice(0, 50));
        if (showPanel && userData?.lawyer_id) {
          try {
            setConversations(await listConversations(userData.lawyer_id, 'lawyer'));
          } catch {}
        }
      }
    } catch {}

    // Persist user message
    try {
      if (conversationId) {
        await addMessage(conversationId, userMessage);
      }
    } catch {}

    // Temporary empty message for streaming
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);
    setLoading(true);

    try {
      let reply;
      if (file) {
        // Upload and analyze document
        const formData = new FormData();
        formData.append('file', {
          uri: file.uri,
          type: 'application/pdf',
          name: file.name,
        } as any);
        formData.append('question', question);

        const res = await fetch(`${API_BASE_URL}/api/document-analysis/analyze`, {
          method: 'POST',
          body: formData,
        });

        const data = await res.json();
        if (data.error) throw new Error(data.error);
        reply = data.answer || '⚠️ لم أستطع تحليل المستند.';
      } else {
        // Regular text chat
        const res = await fetch(`${API_BASE_URL}/api/justice-chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ message: question }),
        });

        const data = await res.json();
        reply = data.reply || '⚠️ لم أستطع توليد إجابة.';
      }

      await streamReply(reply);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev.slice(0, -1),
        {
          role: 'assistant',
          content: `⚠️ ${err.message || 'حدث خطأ أثناء الاتصال بالذكاء القانوني.'}`,
        },
      ]);
    } finally {
      setLoading(false);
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
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-forward" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={styles.headerTitleRow}>
            <Text style={styles.headerEmoji}>⚖️</Text>
            <Text style={styles.headerTitle}>JusticeAI – الذكاء القانوني</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => setShowPanel(true)}
          style={styles.conversationsButton}
        >
          <Ionicons name="chatbubbles" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Messages Area */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
      >
        {messages.map((msg, idx) => (
          <MessageBubble key={idx} message={msg} colors={colors} isDark={isDark} />
        ))}

        {loading && (
          <View style={styles.loadingDots}>
            <View style={[styles.dot, styles.dot1]} />
            <View style={[styles.dot, styles.dot2]} />
            <View style={[styles.dot, styles.dot3]} />
          </View>
        )}
      </ScrollView>

      {/* Input Area */}
      <View style={[styles.inputContainer, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
        {/* Pending File Indicator */}
        {pendingFile && (
          <View style={[styles.fileIndicator, { backgroundColor: isDark ? '#065f46' : '#d1fae5', borderColor: isDark ? '#10b981' : '#6ee7b7' }]}>
            <Ionicons name="document-text" size={20} color={isDark ? '#6ee7b7' : '#059669'} />
            <Text style={[styles.fileName, { color: isDark ? '#d1fae5' : '#065f46', fontFamily: 'Cairo_400Regular' }]} numberOfLines={1}>
              {pendingFile.name}
            </Text>
            <TouchableOpacity onPress={removePendingFile} style={styles.removeFileButton}>
              <Ionicons name="close-circle" size={20} color="#ef4444" />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputRow}>
          {/* PDF Upload Button */}
          <TouchableOpacity
            onPress={handleFileSelect}
            disabled={loading}
            style={[
              styles.attachButton,
              {
                backgroundColor: pendingFile
                  ? isDark ? '#1e3a8a' : '#dbeafe'
                  : isDark ? '#374151' : '#f3f4f6',
                opacity: loading ? 0.5 : 1,
              },
            ]}
          >
            <Ionicons
              name="attach"
              size={20}
              color={pendingFile ? '#2563eb' : colors.textSecondary}
            />
          </TouchableOpacity>

          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={pendingFile ? 'اكتب سؤالك عن الملف أو اضغط إرسال...' : 'اكتب سؤالك القانوني…'}
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.text, backgroundColor: isDark ? '#374151' : '#f3f4f6', fontFamily: 'Cairo_400Regular' }]}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity
            onPress={sendMessage}
            disabled={loading || (!input.trim() && !pendingFile)}
            style={[styles.sendButton, { opacity: loading || (!input.trim() && !pendingFile) ? 0.5 : 1 }]}
          >
            <Text style={styles.sendButtonText}>إرسال</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Conversations Panel */}
      <Modal
        visible={showPanel}
        animationType="slide"
        transparent
        onRequestClose={() => setShowPanel(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.panel, { backgroundColor: colors.card }]}>
            <View style={[styles.panelHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.panelTitle, { color: colors.text }]}>محادثاتي</Text>
              <TouchableOpacity onPress={() => setShowPanel(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={startNewConversation}
              style={[styles.newConversationButton, { borderColor: colors.border }]}
            >
              <Ionicons name="add-circle-outline" size={20} color="#2563eb" />
              <Text style={[styles.newConversationText, { fontFamily: 'Cairo_700Bold' }]}>محادثة جديدة</Text>
            </TouchableOpacity>

            <ScrollView style={styles.conversationsList}>
              {panelLoading && (
                <ActivityIndicator size="small" color="#2563eb" style={{ marginTop: 20 }} />
              )}
              {!panelLoading && conversations.length === 0 && (
                <Text style={[styles.emptyText, { color: colors.textSecondary, fontFamily: 'Cairo_400Regular' }]}>
                  لا توجد محادثات
                </Text>
              )}
              {conversations.map((c) => {
                const active = c.id === conversationId;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => openConversation(c.id)}
                    style={[
                      styles.conversationItem,
                      active && styles.conversationItemActive,
                      { backgroundColor: active ? '#dbeafe' : 'transparent' },
                    ]}
                  >
                    <View style={styles.conversationItemContent}>
                      <Ionicons name="chatbubble-outline" size={16} color="#2563eb" />
                      <View style={styles.conversationItemText}>
                        <Text
                          style={[
                            styles.conversationTitle,
                            { color: active ? '#1e40af' : colors.text, fontFamily: 'Cairo_700Bold' },
                          ]}
                          numberOfLines={1}
                        >
                          {c.title || 'محادثة جديدة'}
                        </Text>
                        {c.last_message_at && (
                          <Text style={[styles.conversationDate, { color: colors.textSecondary, fontFamily: 'Cairo_400Regular' }]}>
                            {new Date(c.last_message_at).toLocaleDateString('ar', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </Text>
                        )}
                      </View>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeleteConversation(c.id)}
                      style={styles.deleteButton}
                    >
                      <Ionicons name="trash-outline" size={16} color="#ef4444" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function MessageBubble({ message, colors, isDark }: { message: Message; colors: any; isDark: boolean }) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  };

  return (
    <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.assistantBubble]}>
      <View style={[styles.avatar, isUser ? styles.userAvatar : styles.assistantAvatar]}>
        {isUser ? (
          <Text style={styles.avatarEmoji}>👤</Text>
        ) : (
          <Ionicons name="hardware-chip" size={20} color="#2563eb" />
        )}
      </View>

      <View
        style={[
          styles.messageContent,
          isUser
            ? { backgroundColor: '#3b82f6' }
            : { backgroundColor: isDark ? '#1f2937' : '#fff', borderColor: colors.border, borderWidth: 1 },
        ]}
      >
        <TouchableOpacity onPress={handleCopy} style={styles.copyButton}>
          <Ionicons
            name={copied ? 'checkmark' : 'copy-outline'}
            size={16}
            color={isUser ? '#fff' : colors.textSecondary}
          />
        </TouchableOpacity>
        <Text
          style={[
            styles.messageText,
            { color: isUser ? '#fff' : colors.text, fontFamily: 'Cairo_400Regular' },
          ]}
        >
          {message.content}
        </Text>
      </View>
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
  headerTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  headerEmoji: {
    fontSize: 24,
  },
  headerTitle: {
    fontSize: 18,
    color: '#fff',
    fontFamily: 'Cairo_700Bold',
  },
  conversationsButton: {
    padding: 8,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    gap: 16,
  },
  messageBubble: {
    flexDirection: 'row-reverse',
    gap: 12,
    alignItems: 'flex-start',
  },
  userBubble: {
    flexDirection: 'row',
  },
  assistantBubble: {
    flexDirection: 'row-reverse',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatar: {
    backgroundColor: '#3b82f6',
  },
  assistantAvatar: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  avatarEmoji: {
    fontSize: 20,
  },
  messageContent: {
    flex: 1,
    maxWidth: '75%',
    padding: 16,
    borderRadius: 20,
    position: 'relative',
  },
  copyButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    padding: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'right',
  },
  loadingDots: {
    flexDirection: 'row-reverse',
    gap: 8,
    paddingVertical: 16,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#9ca3af',
  },
  dot1: {
    opacity: 0.4,
  },
  dot2: {
    opacity: 0.6,
  },
  dot3: {
    opacity: 0.8,
  },
  inputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  fileIndicator: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  fileName: {
    flex: 1,
    fontSize: 13,
  },
  removeFileButton: {
    padding: 4,
  },
  inputRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
  },
  attachButton: {
    padding: 12,
    borderRadius: 24,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    textAlign: 'right',
  },
  sendButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#2563eb',
    borderRadius: 24,
  },
  sendButtonText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  panel: {
    height: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
  },
  panelHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  panelTitle: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  newConversationButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    margin: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  newConversationText: {
    fontSize: 14,
    color: '#2563eb',
  },
  conversationsList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 32,
    fontSize: 14,
  },
  conversationItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  conversationItemActive: {
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  conversationItemContent: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  conversationItemText: {
    flex: 1,
  },
  conversationTitle: {
    fontSize: 14,
  },
  conversationDate: {
    fontSize: 10,
    marginTop: 4,
  },
  deleteButton: {
    padding: 8,
  },
});
