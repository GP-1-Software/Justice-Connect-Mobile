import WebViewScreen from '@/components/WebViewScreen';
import { CLIENT_ROUTES, getWebViewUrl } from '@/config/webview.config';
import React from 'react';

export default function ClientSupport() {
  return (
    <WebViewScreen 
      url={getWebViewUrl(CLIENT_ROUTES.SUPPORT)}
      title="Support"
      showHeader={false}
    />
  );
}
