import { useCallback, useEffect, useRef, useState } from 'react';
import {
    deleteNotification,
    getUnreadCount,
    getUserNotifications,
    markAllAsRead,
    markAsRead,
    subscribeToNotifications,
    subscribeToUnreadCount
} from '../services/notificationService';

interface Notification {
  notification_id: number;
  user_id: number;
  user_type: string;
  title: string;
  message: string;
  type: string;
  priority?: string;
  is_read: boolean;
  read_at?: string;
  created_at: string;
  action_url?: string;
  related_id?: number;
  related_type?: string;
}

interface UseNotificationsFilters {
  isRead?: boolean;
  type?: string;
  limit?: number;
}

export const useNotifications = (
  userId: number | undefined,
  userType: string | undefined,
  filters: UseNotificationsFilters = {}
) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);

  const hookId = useRef(Math.random().toString(36).substring(7)).current;

  const fetchNotifications = useCallback(async () => {
    if (!userId || !userType) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await getUserNotifications(userId, userType, filters);
      if (fetchError) throw fetchError;
      setNotifications(data || []);
    } catch (err) {
      setError(err);
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [userId, userType, JSON.stringify(filters)]);

  const fetchUnreadCount = useCallback(async () => {
    if (!userId || !userType) return;

    try {
      const { data } = await getUnreadCount(userId, userType);
      setUnreadCount(data || 0);
    } catch (err) {
      console.error('Error fetching unread count:', err);
    }
  }, [userId, userType]);

  useEffect(() => {
    if (!userId || !userType) return;

    fetchNotifications();
    fetchUnreadCount();

    const notifSubscription = subscribeToNotifications(userId, userType, (payload: any) => {
      console.log('Notification change:', payload);

      if (payload.eventType === 'INSERT') {
        setNotifications(prev => [payload.new, ...prev]);
        setUnreadCount(prev => prev + 1);
      } else if (payload.eventType === 'UPDATE') {
        setNotifications(prev =>
          prev.map(notif =>
            notif.notification_id === payload.new.notification_id ? payload.new : notif
          )
        );
        fetchUnreadCount();
      } else if (payload.eventType === 'DELETE') {
        setNotifications(prev =>
          prev.filter(notif => notif.notification_id !== payload.old.notification_id)
        );
        fetchUnreadCount();
      }
    }, hookId);

    const countSubscription = subscribeToUnreadCount(userId, userType, (count: number) => {
      setUnreadCount(count);
    }, hookId);

    return () => {
      notifSubscription.unsubscribe();
      countSubscription.unsubscribe();
    };
  }, [userId, userType, fetchNotifications, fetchUnreadCount, hookId]);

  const markRead = async (notificationId: number) => {
    try {
      const { error } = await markAsRead(notificationId);
      if (error) throw error;

      setNotifications(prev =>
        prev.map(notif =>
          notif.notification_id === notificationId
            ? { ...notif, is_read: true, read_at: new Date().toISOString() }
            : notif
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const markAllRead = async () => {
    try {
      const { error } = await markAllAsRead(userId!, userType!);
      if (error) throw error;

      setNotifications(prev =>
        prev.map(notif => ({ ...notif, is_read: true, read_at: new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const deleteNotif = async (notificationId: number) => {
    try {
      const { error } = await deleteNotification(notificationId);
      if (error) throw error;

      setNotifications(prev =>
        prev.filter(notif => notif.notification_id !== notificationId)
      );
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markRead,
    markAllRead,
    deleteNotif,
    refetch: fetchNotifications
  };
};

export const useUnreadCount = (userId: number | undefined, userType: string | undefined) => {
  const [count, setCount] = useState(0);
  const hookId = useRef(Math.random().toString(36).substring(7)).current;

  useEffect(() => {
    if (!userId || !userType) return;

    const fetchCount = async () => {
      const { data } = await getUnreadCount(userId, userType);
      setCount(data || 0);
    };

    fetchCount();

    const subscription = subscribeToUnreadCount(userId, userType, (newCount: number) => {
      setCount(newCount);
    }, hookId);

    return () => {
      subscription.unsubscribe();
    };
  }, [userId, userType, hookId]);

  return count;
};
