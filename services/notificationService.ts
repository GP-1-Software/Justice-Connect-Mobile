import { supabase } from '../lib/supabase';

interface NotificationData {
  user_id: number;
  user_type: string;
  title: string;
  message: string;
  type: string;
  priority?: string;
  related_id?: number;
  related_type?: string;
  action_url?: string;
}

interface NotificationFilters {
  isRead?: boolean;
  type?: string;
  limit?: number;
}

export const getUserNotifications = async (
  userId: number,
  userType: string,
  filters: NotificationFilters = {}
) => {
  try {
    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .eq('user_type', userType)
      .order('created_at', { ascending: false });

    if (filters.isRead !== undefined) {
      query = query.eq('is_read', filters.isRead);
    }
    if (filters.type) {
      query = query.eq('type', filters.type);
    }
    if (filters.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return { data: null, error };
  }
};

export const getUnreadCount = async (userId: number, userType: string) => {
  try {
    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('user_type', userType)
      .eq('is_read', false);

    if (error) throw error;
    return { data: count, error: null };
  } catch (error) {
    console.error('Error fetching unread count:', error);
    return { data: 0, error };
  }
};

export const markAsRead = async (notificationId: number) => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .update({
        is_read: true,
        read_at: new Date().toISOString()
      })
      .eq('notification_id', notificationId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return { data: null, error };
  }
};

export const markAllAsRead = async (userId: number, userType: string) => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .update({
        is_read: true,
        read_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .eq('user_type', userType)
      .eq('is_read', false)
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error marking all as read:', error);
    return { data: null, error };
  }
};

export const deleteNotification = async (notificationId: number) => {
  try {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('notification_id', notificationId);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting notification:', error);
    return { error };
  }
};

export const subscribeToNotifications = (
  userId: number,
  userType: string,
  callback: (payload: any) => void,
  uniqueId: string = ''
) => {
  const channelName = `notifications-${userId}${uniqueId ? `-${uniqueId}` : ''}`;
  const subscription = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`
      },
      callback
    )
    .subscribe();

  return subscription;
};

export const subscribeToUnreadCount = (
  userId: number,
  userType: string,
  callback: (count: number) => void,
  uniqueId: string = ''
) => {
  const channelName = `unread-count-${userId}${uniqueId ? `-${uniqueId}` : ''}`;
  const subscription = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`
      },
      async () => {
        const { data } = await getUnreadCount(userId, userType);
        callback(data || 0);
      }
    )
    .subscribe();

  return subscription;
};

export const formatNotificationTime = (timestamp: string) => {
  const now = new Date();
  const notifTime = new Date(timestamp);
  const diffMs = now.getTime() - notifTime.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'الآن';
  if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  if (diffDays < 7) return `منذ ${diffDays} يوم`;

  return notifTime.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};
