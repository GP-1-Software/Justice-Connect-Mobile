import WebViewScreen from "@/components/WebViewScreen";
import { useTheme } from "@/contexts/ThemeContext";
import { supabase } from "@/lib/supabase";
import { FRONTEND_URL } from "@/utils/apiConfig";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

export default function LawyerCases() {
  const { colors } = useTheme();
  const [key, setKey] = useState(Date.now());
  const [lawyerId, setLawyerId] = useState<number | null>(null);

  // Load lawyer ID on mount
  useEffect(() => {
    const loadLawyerId = async () => {
      try {
        const userJson = await AsyncStorage.getItem("user");
        if (userJson) {
          const user = JSON.parse(userJson);
          if (user.lawyer_id) {
            setLawyerId(user.lawyer_id);
          }
        }
      } catch (error) {
        console.error("Error loading lawyer ID:", error);
      }
    };
    loadLawyerId();
  }, []);

  // Realtime subscription for case updates
  useEffect(() => {
    if (!lawyerId) return;

    const channel = supabase
      .channel("lawyer-cases-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "cases",
          filter: `assigned_lawyer_id=eq.${lawyerId}`,
        },
        () => {
          // Refresh WebView when any case is updated
          setKey(Date.now());
        },
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [lawyerId]);

  // Update key when screen is focused
  useFocusEffect(
    useCallback(() => {
      setKey(Date.now());
    }, []),
  );

  const webUrl = `${FRONTEND_URL}/lawyer/cases?mobile=true&hideNav=true&cache=reload&t=${key}`;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <WebViewScreen
        key={key}
        url={webUrl}
        title="قضاياي"
        showHeader={false}
        customStyles={styles.floatingButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20, // تقليل من 40 إلى 20 لأن WebViewScreen أصبح عنده paddingTop: 30
  },
  floatingButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    top: 35, // رفع زر الرجوع لفوق
  },
});
