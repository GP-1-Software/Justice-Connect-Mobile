import { useEffect, useRef, useState } from 'react';
import {
    broadcastTyping,
    getConversationMessages,
    getUserConversations,
    markMessagesAsRead,
    sendMessage,
    subscribeToConversations,
    subscribeToMessages,
    subscribeToMessageUpdates,
    subscribeToTyping,
    unsubscribeFromChannel,
} from '../services/messageService';

export const useMessages = (userId: number, userType: string) => {
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOtherUserTyping, setIsOtherUserTyping] = useState(false);

  const messageChannel = useRef<any>(null);
  const updateChannel = useRef<any>(null);
  const conversationChannel = useRef<any>(null);
  const typingChannel = useRef<any>(null);
  const typingTimeout = useRef<any>(null);

  // Load conversations
  const loadConversations = async () => {
    try {
      setLoading(true);
      const data = await getUserConversations(userId, userType);
      console.log('Loaded conversations, count:', data.length);
      setConversations(data);
      setError(null);
    } catch (err: any) {
      // Don't show fetch errors to user
      if (!err.message?.includes('Failed to fetch') && !err.message?.includes('NetworkError')) {
        setError(err.message);
      }
      console.error('Error loading conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load messages for a conversation
  const loadMessages = async (conversationId: string) => {
    try {
      setLoading(true);
      const data = await getConversationMessages(conversationId);
      setMessages(data);
      setError(null);

      // Mark messages as read
      await markMessagesAsRead(conversationId, userId, userType);
    } catch (err: any) {
      // Don't show fetch errors to user
      if (!err.message?.includes('Failed to fetch') && !err.message?.includes('NetworkError')) {
        setError(err.message);
      }
      console.error('Error loading messages:', err);
    } finally {
      setLoading(false);
    }
  };

  // Send a new message
  const handleSendMessage = async (content: string) => {
    if (!activeConversation) return;

    try {
      const conversation = conversations.find((c) => c.conversation_id === activeConversation);
      if (!conversation) return;

      const isParticipant1 =
        conversation.participant1_id === userId && conversation.participant1_type === userType;

      const receiverId = isParticipant1
        ? conversation.participant2_id
        : conversation.participant1_id;
      const receiverType = isParticipant1
        ? conversation.participant2_type
        : conversation.participant1_type;

      const message = await sendMessage(
        conversation.conversation_id,
        userId,
        userType,
        receiverId,
        receiverType,
        content
      );

      // Add message immediately with is_read = false
      const newMessage = {
        ...message,
        is_read: false,
        message_id: message.message_id || Date.now(),
        created_at: message.created_at || new Date().toISOString(),
      };

      setMessages((prev) => [...prev, newMessage]);

      // Update conversation's last message
      setConversations((prev) =>
        prev.map((c) =>
          c.conversation_id === activeConversation
            ? { ...c, last_message: newMessage }
            : c
        )
      );
    } catch (err: any) {
      // Don't show fetch errors to user
      if (!err.message?.includes('Failed to fetch') && !err.message?.includes('NetworkError')) {
        setError(err.message);
      }
      console.error('Error sending message:', err);
    }
  };

  // Handle user typing
  const handleUserTyping = () => {
    if (!activeConversation) return;

    broadcastTyping(activeConversation, userId, userType, true);

    if (typingTimeout.current) {
      clearTimeout(typingTimeout.current);
    }

    typingTimeout.current = setTimeout(() => {
      broadcastTyping(activeConversation, userId, userType, false);
    }, 2000);
  };

  // Select a conversation
  const selectConversation = async (conversationId: string) => {
    setActiveConversation(conversationId);
    await loadMessages(conversationId);

    // Subscribe to new messages
    if (messageChannel.current) {
      await unsubscribeFromChannel(messageChannel.current);
    }
    messageChannel.current = subscribeToMessages(conversationId, (newMessage) => {
      setMessages((prev) => {
        // Avoid duplicates
        if (prev.find((m) => m.message_id === newMessage.message_id)) {
          return prev;
        }
        return [...prev, newMessage];
      });

      // Mark as read if not sender
      if (newMessage.sender_id !== userId || newMessage.sender_type !== userType) {
        markMessagesAsRead(conversationId, userId, userType);
      }
    });

    // Subscribe to message updates
    if (updateChannel.current) {
      await unsubscribeFromChannel(updateChannel.current);
    }
    updateChannel.current = subscribeToMessageUpdates(conversationId, (updatedMessage) => {
      setMessages((prev) =>
        prev.map((m) => (m.message_id === updatedMessage.message_id ? updatedMessage : m))
      );
    });

    // Subscribe to typing
    if (typingChannel.current) {
      await unsubscribeFromChannel(typingChannel.current);
    }
    typingChannel.current = subscribeToTyping(conversationId, (payload) => {
      if (payload.userId !== userId || payload.userType !== userType) {
        setIsOtherUserTyping(payload.isTyping);
      }
    });
  };

  // Load conversations on mount
  useEffect(() => {
    if (userId && userType) {
      loadConversations();

      // Subscribe to conversation updates
      conversationChannel.current = subscribeToConversations(userId, userType, async (payload) => {
        console.log('Conversation update:', payload);
        await loadConversations();
      });
    }

    return () => {
      if (messageChannel.current) unsubscribeFromChannel(messageChannel.current);
      if (updateChannel.current) unsubscribeFromChannel(updateChannel.current);
      if (conversationChannel.current) unsubscribeFromChannel(conversationChannel.current);
      if (typingChannel.current) unsubscribeFromChannel(typingChannel.current);
    };
  }, [userId, userType]);

  return {
    conversations,
    setConversations,
    activeConversation,
    setActiveConversation,
    messages,
    setMessages,
    loading,
    error,
    isOtherUserTyping,
    selectConversation,
    handleSendMessage,
    handleUserTyping,
    loadConversations,
  };
};
