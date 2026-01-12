import WebViewScreen from '@/components/WebViewScreen';
import { CLIENT_ROUTES, getWebViewUrl } from '@/config/webview.config';
import React from 'react';

export default function ClientMessages() {
  return (
    <WebViewScreen 
      url={getWebViewUrl(CLIENT_ROUTES.MESSAGES)}
      title="Messages"
      showHeader={false}
    />
  );
}
