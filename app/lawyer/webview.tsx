import WebViewScreen from "@/components/WebViewScreen";
import { getWebViewUrl } from "@/config/webview.config";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function LawyerWebView() {
  const params = useLocalSearchParams();
  const webPath = params.url as string;

  if (!webPath) {
    return null;
  }

  // Build full URL with mobile params and cache reload
  const fullUrl = `${getWebViewUrl(webPath)}&cache=reload&t=${Date.now()}`;

  return (
    <WebViewScreen
      url={fullUrl}
      title="تفاصيل"
      showHeader={true}
      enableWebNavigation={true}
    />
  );
}
