import WebViewScreen from "@/components/WebViewScreen";
import { CLIENT_ROUTES, getWebViewUrl } from "@/config/webview.config";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";

export default function ClientCases() {
  // Use state to force re-render with new timestamp on each focus
  const [key, setKey] = useState(Date.now());

  // Update key (and thus URL) every time the screen is focused
  useFocusEffect(
    useCallback(() => {
      setKey(Date.now());
    }, []),
  );

  return (
    <WebViewScreen
      key={key}
      url={`${getWebViewUrl(CLIENT_ROUTES.CASES)}&t=${key}`}
      title="My Cases"
      showHeader={false}
    />
  );
}
