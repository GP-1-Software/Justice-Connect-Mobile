import WebViewScreen from '@/components/WebViewScreen';
import { CLIENT_ROUTES, getWebViewUrl } from '@/config/webview.config';
import React from 'react';

export default function ClientCases() {
  return (
    <WebViewScreen 
      url={getWebViewUrl(CLIENT_ROUTES.CASES)}
      title="My Cases"
      showHeader={false}
    />
  );
}
