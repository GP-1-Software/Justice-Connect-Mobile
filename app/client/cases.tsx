import WebViewScreen from "@/components/WebViewScreen";
import { CLIENT_ROUTES, getWebViewUrl } from "@/config/webview.config";
import { supabase } from "@/lib/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";

export default function ClientCases() {
  const [key, setKey] = useState(Date.now());
  const [userId, setUserId] = useState<number | null>(null);

  // Load user ID on mount
  useEffect(() => {
    const loadUserId = async () => {
      try {
        const userJson = await AsyncStorage.getItem("user");
        if (userJson) {
          const user = JSON.parse(userJson);
          if (user.user_id) {
            setUserId(user.user_id);
          }
        }
      } catch (error) {
        console.error("Error loading user ID:", error);
      }
    };
    loadUserId();
  }, []);

  // Realtime subscription for case updates
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel("client-cases-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "cases",
          filter: `client_id=eq.${userId}`,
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
  }, [userId]);

  // Update key when screen is focused
  useFocusEffect(
    useCallback(() => {
      setKey(Date.now());
    }, []),
  );

  return (
    <WebViewScreen
      key={key}
      url={`${getWebViewUrl(CLIENT_ROUTES.CASES)}&t=${key}&cache=reload`}
      title="My Cases"
      showHeader={false}
    />
  );
}
