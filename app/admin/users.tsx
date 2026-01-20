import WebViewScreen from "@/components/WebViewScreen";
import { supabase } from "@/lib/supabase";
import { FRONTEND_URL } from "@/utils/apiConfig";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";

export default function AdminUsers() {
  const [key, setKey] = useState(Date.now());

  // Realtime subscription for users and lawyers updates
  useEffect(() => {
    // Subscribe to both users and lawyers tables
    const usersChannel = supabase
      .channel("admin-users-realtime")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "users",
        },
        () => {
          // Refresh WebView when any user is updated
          setKey(Date.now());
        },
      )
      .subscribe();

    const lawyersChannel = supabase
      .channel("admin-lawyers-realtime")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "lawyers",
        },
        () => {
          // Refresh WebView when any lawyer is updated
          setKey(Date.now());
        },
      )
      .subscribe();

    return () => {
      usersChannel.unsubscribe();
      lawyersChannel.unsubscribe();
    };
  }, []);

  // Update key when screen is focused
  useFocusEffect(
    useCallback(() => {
      setKey(Date.now());
    }, []),
  );

  const webUrl = `${FRONTEND_URL}/admin/users?mobile=true&t=${key}`;

  return (
    <WebViewScreen
      key={key}
      url={webUrl}
      title="إدارة المستخدمين"
      showHeader={false}
      enableWebNavigation={true}
      showFloatingLogout={true}
    />
  );
}
