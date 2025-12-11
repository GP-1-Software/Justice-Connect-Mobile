import { supabase } from '@/lib/supabase';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.56.1:5000';

// Get or create conversation
export const getOrCreateConversation = async (
  participant1_id: number,
  participant1_type: string,
  participant2_id: number,
  participant2_type: string
) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/messages/conversations/get-or-create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        participant1_id,
        participant1_type,
        participant2_id,
        participant2_type,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to get or create conversation');
    }

    const data = await response.json();
    return data.conversation;
  } catch (error) {
    console.error('Error in getOrCreateConversation:', error);
    throw error;
  }
};

// Get all conversations for a user
export const getUserConversations = async (userId: number, userType: string) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/messages/conversations/${userId}/${userType}`);

    if (!response.ok) {
      throw new Error('Failed to fetch conversations');
    }

    const data = await response.json();
    return data.conversations;
  } catch (error) {
    console.error('Error in getUserConversations:', error);
    throw error;
  }
};

// Send a message
export const sendMessage = async (
  conversationId: string,
  senderId: number,
  senderType: string,
  receiverId: number,
  receiverType: string,
  content: string
) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/messages/messages/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        conversation_id: conversationId,
        sender_id: senderId,
        sender_type: senderType,
        receiver_id: receiverId,
        receiver_type: receiverType,
        content,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to send message');
    }

    const data = await response.json();
    return data.message;
  } catch (error) {
    console.error('Error in sendMessage:', error);
    throw error;
  }
};

// Get messages for a conversation
export const getConversationMessages = async (
  conversationId: string,
  limit: number = 50,
  offset: number = 0
) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/messages/messages/${conversationId}?limit=${limit}&offset=${offset}`
    );

    if (!response.ok) {
      throw new Error('Failed to fetch messages');
    }

    const data = await response.json();
    return data.messages;
  } catch (error) {
    console.error('Error in getConversationMessages:', error);
    throw error;
  }
};

// Mark messages as read
export const markMessagesAsRead = async (
  conversationId: string,
  userId: number,
  userType: string
) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/messages/messages/mark-read`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        conversation_id: conversationId,
        user_id: userId,
        user_type: userType,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to mark messages as read');
    }

    const data = await response.json();
    return data.updated_count;
  } catch (error) {
    console.error('Error in markMessagesAsRead:', error);
    throw error;
  }
};

// Search for users
export const searchUsers = async (searchTerm: string, searcherType: string) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/messages/search/${encodeURIComponent(searchTerm)}/${searcherType}`
    );

    if (!response.ok) {
      throw new Error('Failed to search users');
    }

    const data = await response.json();
    return data.results;
  } catch (error) {
    console.error('Error in searchUsers:', error);
    throw error;
  }
};

// Block user
export const blockUser = async (
  blockerId: number,
  blockerType: string,
  blockedId: number,
  blockedType: string,
  reason: string | null = null
) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/messages/block`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        blocker_id: blockerId,
        blocker_type: blockerType,
        blocked_id: blockedId,
        blocked_type: blockedType,
        reason,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to block user');
    }

    return await response.json();
  } catch (error) {
    console.error('Error blocking user:', error);
    throw error;
  }
};

// Unblock user
export const unblockUser = async (
  blockerId: number,
  blockerType: string,
  blockedId: number,
  blockedType: string
) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/messages/unblock`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        blocker_id: blockerId,
        blocker_type: blockerType,
        blocked_id: blockedId,
        blocked_type: blockedType,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to unblock user');
    }

    return await response.json();
  } catch (error) {
    console.error('Error unblocking user:', error);
    throw error;
  }
};

// Check if user is blocked
export const checkIfBlocked = async (
  userId: number,
  userType: string,
  otherUserId: number,
  otherUserType: string
) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/messages/check-blocked/${userId}/${userType}/${otherUserId}/${otherUserType}`
    );

    if (!response.ok) {
      throw new Error('Failed to check block status');
    }

    return await response.json();
  } catch (error) {
    console.error('Error checking block status:', error);
    throw error;
  }
};

// Delete conversation
export const deleteConversation = async (
  conversationId: string,
  userId: number,
  userType: string
) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/messages/conversations/${conversationId}/delete`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userId,
          user_type: userType,
        }),
      }
    );

    if (!response.ok) {
      throw new Error('Failed to delete conversation');
    }

    return await response.json();
  } catch (error) {
    console.error('Error deleting conversation:', error);
    throw error;
  }
};

// Subscribe to new messages in a conversation (Realtime)
export const subscribeToMessages = (conversationId: string, callback: (message: any) => void) => {
  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        callback(payload.new);
      }
    )
    .subscribe();

  return channel;
};

// Subscribe to message updates (read status)
export const subscribeToMessageUpdates = (
  conversationId: string,
  callback: (message: any) => void
) => {
  const channel = supabase
    .channel(`message-updates:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        callback(payload.new);
      }
    )
    .subscribe();

  return channel;
};

// Subscribe to conversation updates
export const subscribeToConversations = (
  userId: number,
  userType: string,
  callback: (payload: any) => void
) => {
  const channel = supabase
    .channel(`conversations:${userId}:${userType}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'conversations',
      },
      (payload) => {
        // Check if user is a participant
        const conv: any = payload.new || payload.old;
        if (
          (conv.participant1_id === userId && conv.participant1_type === userType) ||
          (conv.participant2_id === userId && conv.participant2_type === userType)
        ) {
          callback(payload);
        }
      }
    )
    .subscribe();

  return channel;
};

// Unsubscribe from a channel
export const unsubscribeFromChannel = async (channel: any) => {
  if (channel) {
    await supabase.removeChannel(channel);
  }
};

// Broadcast typing status
export const broadcastTyping = async (
  conversationId: string,
  userId: number,
  userType: string,
  isTyping: boolean
) => {
  try {
    const channel = supabase.channel(`typing:${conversationId}`);
    await channel.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId, userType, isTyping },
    });
  } catch (error) {
    console.error('Error broadcasting typing:', error);
  }
};

// Subscribe to typing status
export const subscribeToTyping = (conversationId: string, callback: (payload: any) => void) => {
  const channel = supabase.channel(`typing:${conversationId}`);

  channel
    .on('broadcast', { event: 'typing' }, (payload) => {
      callback(payload.payload);
    })
    .subscribe();

  return channel;
};
