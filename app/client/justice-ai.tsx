import WebViewScreen from '@/components/WebViewScreen';
import { CLIENT_ROUTES, getWebViewUrl } from '@/config/webview.config';
import React from 'react';

export default function ClientJusticeAI() {
  return (
    <WebViewScreen 
      url={getWebViewUrl(CLIENT_ROUTES.JUSTICE_AI)}
      title="Justice AI"
      showHeader={false}
    />
  );
}
