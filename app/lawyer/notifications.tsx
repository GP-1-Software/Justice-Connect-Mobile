import { useTheme } from "@/contexts/ThemeContext";
import { useNotifications } from "@/hooks/useNotifications";
import { formatNotificationTime } from "@/services/notificationService";
import {
    Cairo_400Regular,
    Cairo_700Bold,
    useFonts,
} from "@expo-google-fonts/cairo";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function NotificationsPage() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [userData, setUserData] = useState<any>(null);
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [refreshing, setRefreshing] = useState(false);

  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_700Bold,
  });

  const userId = userData?.lawyer_id;
  const userType = "lawyer";

  const {
    notifications,
    unreadCount,
    loading,
    markRead,
    markAllRead,
    deleteNotif,
    refetch,
  } = useNotifications(userId, userType, { limit: 100 });

  useEffect(() => {
    console.log("📱 Notifications state:", {
      userId,
      userType,
      notificationsCount: notifications.length,
      unreadCount,
      loading,
    });
  }, [userId, userType, notifications, unreadCount, loading]);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem("user");
      console.log("📱 Notifications - user from storage:", userJson);
      if (userJson) {
        const user = JSON.parse(userJson);
        console.log("📱 Notifications - parsed user:", user);
        setUserData(user);
      } else {
        console.log("⚠️ No user found in storage");
      }
    } catch (error) {
      console.error("❌ Error loading user data:", error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const filteredNotifications = notifications.filter((notif) => {
    if (filterType === "all") return true;
    if (filterType === "unread") return !notif.is_read;
    if (filterType === "messages") return notif.type?.includes("MESSAGE");
    if (filterType === "cases") return notif.type?.includes("CASE");
    if (filterType === "appointments")
      return notif.type?.includes("APPOINTMENT");
    if (filterType === "payments")
      return notif.type?.includes("PAYMENT") || notif.type?.includes("INVOICE");
    return true;
  });

  const sortedNotifications = [...filteredNotifications].sort((a, b) => {
    if (sortBy === "newest") {
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } else if (sortBy === "oldest") {
      return (
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    } else if (sortBy === "priority") {
      const priorityOrder: any = { urgent: 4, high: 3, normal: 2, low: 1 };
      return (
        (priorityOrder[b.priority || "normal"] || 0) -
        (priorityOrder[a.priority || "normal"] || 0)
      );
    }
    return 0;
  });

  const handleNotificationClick = async (notification: any) => {
    if (!notification.is_read) {
      await markRead(notification.notification_id);
    }

    // معالجة خاصة لإشعارات الرسائل - التوجيه للـ Native
    if (
      notification.action_url === "NATIVE_MESSAGES" ||
      notification.type === "new_message"
    ) {
      router.push("/lawyer/messages");
    } else if (notification.action_url) {
      // Fix routing for appointments, cases, and other types
      let targetUrl = notification.action_url;

      // Convert web routes to mobile routes
      if (targetUrl.includes("/appointments/")) {
        // Map appointment detail URLs to appointments list
        targetUrl = "/lawyer/appointments";
      } else if (targetUrl.includes("/lawyer/cases/")) {
        // Keep case detail URL - open WebView with specific case
        // Format: /lawyer/cases/{caseId} - WebView will handle it
        targetUrl = targetUrl; // Keep the full URL with case ID
      } else if (targetUrl.includes("/court-clerk/")) {
        // Map court clerk notifications to cases (as they're usually case-related)
        targetUrl = "/lawyer/cases";
      } else if (!targetUrl.startsWith("/lawyer/")) {
        // Ensure all routes start with /lawyer/
        targetUrl = targetUrl.replace(/^\//, "/lawyer/");
      }

      router.push(targetUrl as any);
    }
  };

  const getIcon = (type: string) => {
    if (type?.includes("MESSAGE")) return "chatbubble";
    if (type?.includes("CASE")) return "briefcase";
    if (type?.includes("APPOINTMENT")) return "calendar";
    if (type?.includes("PAYMENT") || type?.includes("INVOICE")) return "cash";
    if (type?.includes("REMINDER") || type?.includes("DEADLINE")) return "time";
    return "notifications";
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "#ef4444";
      case "high":
        return "#f97316";
      case "normal":
        return "#3b82f6";
      case "low":
        return "#9ca3af";
      default:
        return "#3b82f6";
    }
  };

  const getPriorityBgColor = (priority: string, isDark: boolean) => {
    switch (priority) {
      case "urgent":
        return isDark ? "rgba(239, 68, 68, 0.1)" : "rgba(239, 68, 68, 0.05)";
      case "high":
        return isDark ? "rgba(249, 115, 22, 0.1)" : "rgba(249, 115, 22, 0.05)";
      case "normal":
        return isDark ? "rgba(59, 130, 246, 0.1)" : "rgba(59, 130, 246, 0.05)";
      case "low":
        return isDark
          ? "rgba(156, 163, 175, 0.1)"
          : "rgba(156, 163, 175, 0.05)";
      default:
        return isDark ? "rgba(59, 130, 246, 0.1)" : "rgba(59, 130, 246, 0.05)";
    }
  };

  if (!fontsLoaded) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!userData) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <View style={[styles.header, { backgroundColor: "#2563eb" }]}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-forward" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { fontFamily: "Cairo_700Bold" }]}>
              الإشعارات
            </Text>
          </View>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text
            style={[
              styles.emptySubtitle,
              {
                color: colors.textSecondary,
                marginTop: 16,
                fontFamily: "Cairo_400Regular",
              },
            ]}
          >
            جاري التحميل...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: "#2563eb" }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-forward" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { fontFamily: "Cairo_700Bold" }]}>
            الإشعارات
          </Text>
          <Text
            style={[styles.headerSubtitle, { fontFamily: "Cairo_400Regular" }]}
          >
            {unreadCount > 0
              ? `لديك ${unreadCount} إشعار غير مقروء`
              : "جميع الإشعارات مقروءة"}
          </Text>
        </View>
        <TouchableOpacity
          onPress={markAllRead}
          disabled={unreadCount === 0}
          style={[
            styles.markAllButton,
            { opacity: unreadCount === 0 ? 0.5 : 1 },
          ]}
        >
          <Ionicons name="checkmark-done" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Filters */}
      <View style={[styles.filtersContainer, { backgroundColor: colors.card }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersScroll}
        >
          <TouchableOpacity
            onPress={() => setFilterType("all")}
            style={[
              styles.filterButton,
              filterType === "all" && styles.filterButtonActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                filterType === "all" && styles.filterTextActive,
                { fontFamily: "Cairo_400Regular" },
              ]}
            >
              الكل ({notifications.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setFilterType("unread")}
            style={[
              styles.filterButton,
              filterType === "unread" && styles.filterButtonActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                filterType === "unread" && styles.filterTextActive,
                { fontFamily: "Cairo_400Regular" },
              ]}
            >
              غير مقروء ({unreadCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setFilterType("messages")}
            style={[
              styles.filterButton,
              filterType === "messages" && styles.filterButtonActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                filterType === "messages" && styles.filterTextActive,
                { fontFamily: "Cairo_400Regular" },
              ]}
            >
              الرسائل
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setFilterType("cases")}
            style={[
              styles.filterButton,
              filterType === "cases" && styles.filterButtonActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                filterType === "cases" && styles.filterTextActive,
                { fontFamily: "Cairo_400Regular" },
              ]}
            >
              القضايا
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setFilterType("appointments")}
            style={[
              styles.filterButton,
              filterType === "appointments" && styles.filterButtonActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                filterType === "appointments" && styles.filterTextActive,
                { fontFamily: "Cairo_400Regular" },
              ]}
            >
              المواعيد
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Sort */}
      <View style={[styles.sortContainer, { backgroundColor: colors.card }]}>
        <Ionicons name="filter" size={20} color={colors.textSecondary} />
        <Text
          style={[
            styles.sortLabel,
            { color: colors.textSecondary, fontFamily: "Cairo_400Regular" },
          ]}
        >
          الترتيب:
        </Text>
        <View style={styles.sortButtons}>
          <TouchableOpacity
            onPress={() => setSortBy("newest")}
            style={[
              styles.sortButton,
              sortBy === "newest" && styles.sortButtonActive,
            ]}
          >
            <Text
              style={[
                styles.sortButtonText,
                sortBy === "newest" && styles.sortButtonTextActive,
                { fontFamily: "Cairo_400Regular" },
              ]}
            >
              الأحدث
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSortBy("oldest")}
            style={[
              styles.sortButton,
              sortBy === "oldest" && styles.sortButtonActive,
            ]}
          >
            <Text
              style={[
                styles.sortButtonText,
                sortBy === "oldest" && styles.sortButtonTextActive,
                { fontFamily: "Cairo_400Regular" },
              ]}
            >
              الأقدم
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Notifications List */}
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#2563eb"]}
          />
        }
      >
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
          </View>
        ) : sortedNotifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="notifications-off-outline"
              size={64}
              color={colors.textSecondary}
            />
            <Text
              style={[
                styles.emptyTitle,
                { color: colors.text, fontFamily: "Cairo_700Bold" },
              ]}
            >
              لا توجد إشعارات
            </Text>
            <Text
              style={[
                styles.emptySubtitle,
                { color: colors.textSecondary, fontFamily: "Cairo_400Regular" },
              ]}
            >
              {filterType === "all"
                ? "لم تتلق أي إشعارات بعد"
                : "لا توجد إشعارات في هذه الفئة"}
            </Text>
          </View>
        ) : (
          <View style={styles.notificationsList}>
            {sortedNotifications.map((notification) => (
              <TouchableOpacity
                key={notification.notification_id}
                onPress={() => handleNotificationClick(notification)}
                style={[
                  styles.notificationCard,
                  {
                    backgroundColor: getPriorityBgColor(
                      notification.priority || "normal",
                      isDark,
                    ),
                    borderRightColor: getPriorityColor(
                      notification.priority || "normal",
                    ),
                    borderRightWidth: 4,
                  },
                  !notification.is_read && {
                    borderColor: "#2563eb",
                    borderWidth: 2,
                  },
                ]}
              >
                <View style={styles.notificationContent}>
                  <View
                    style={[
                      styles.iconContainer,
                      {
                        backgroundColor:
                          getPriorityColor(notification.priority || "normal") +
                          "20",
                      },
                    ]}
                  >
                    <Ionicons
                      name={getIcon(notification.type) as any}
                      size={24}
                      color={getPriorityColor(
                        notification.priority || "normal",
                      )}
                    />
                  </View>

                  <View style={styles.notificationText}>
                    <View style={styles.titleRow}>
                      <Text
                        style={[
                          styles.notificationTitle,
                          { color: colors.text, fontFamily: "Cairo_700Bold" },
                        ]}
                      >
                        {notification.title}
                      </Text>
                      {!notification.is_read && (
                        <View style={styles.unreadDot} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.notificationMessage,
                        {
                          color: colors.textSecondary,
                          fontFamily: "Cairo_400Regular",
                        },
                      ]}
                    >
                      {notification.message}
                    </Text>
                    <Text
                      style={[
                        styles.notificationTime,
                        {
                          color: colors.textSecondary,
                          fontFamily: "Cairo_400Regular",
                        },
                      ]}
                    >
                      {formatNotificationTime(notification.created_at)}
                    </Text>
                  </View>

                  <View style={styles.actionsContainer}>
                    {!notification.is_read && (
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          markRead(notification.notification_id);
                        }}
                        style={styles.actionButton}
                      >
                        <Ionicons name="checkmark" size={20} color="#2563eb" />
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        deleteNotif(notification.notification_id);
                      }}
                      style={styles.actionButton}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color="#ef4444"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  backButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    color: "#fff",
    fontFamily: "Cairo_700Bold",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#fff",
    opacity: 0.9,
    marginTop: 2,
    fontFamily: "Cairo_400Regular",
  },
  markAllButton: {
    padding: 8,
  },
  filtersContainer: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  filtersScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    marginRight: 8,
  },
  filterButtonActive: {
    backgroundColor: "#2563eb",
  },
  filterText: {
    fontSize: 14,
    color: "#374151",
    fontFamily: "Cairo_400Regular",
  },
  filterTextActive: {
    color: "#fff",
  },
  sortContainer: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  sortLabel: {
    fontSize: 14,
    fontFamily: "Cairo_400Regular",
  },
  sortButtons: {
    flexDirection: "row-reverse",
    gap: 8,
    flex: 1,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "#f3f4f6",
  },
  sortButtonActive: {
    backgroundColor: "#2563eb",
  },
  sortButtonText: {
    fontSize: 12,
    color: "#374151",
    fontFamily: "Cairo_400Regular",
  },
  sortButtonTextActive: {
    color: "#fff",
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 48,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 20,
    marginTop: 16,
    fontFamily: "Cairo_700Bold",
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 8,
    fontFamily: "Cairo_400Regular",
  },
  notificationsList: {
    padding: 16,
    gap: 12,
  },
  notificationCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  notificationContent: {
    flexDirection: "row-reverse",
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  notificationText: {
    flex: 1,
  },
  titleRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  notificationTitle: {
    fontSize: 16,
    fontFamily: "Cairo_700Bold",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#2563eb",
  },
  notificationMessage: {
    fontSize: 14,
    marginTop: 4,
    fontFamily: "Cairo_400Regular",
  },
  notificationTime: {
    fontSize: 12,
    marginTop: 4,
    fontFamily: "Cairo_400Regular",
  },
  actionsContainer: {
    flexDirection: "column",
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
});
