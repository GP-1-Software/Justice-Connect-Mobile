import WebViewScreen from '@/components/WebViewScreen';
import { CLIENT_ROUTES, getWebViewUrl } from '@/config/webview.config';
import React from 'react';

export default function ClientProfile() {
  return (
    <WebViewScreen 
      url={getWebViewUrl(CLIENT_ROUTES.PROFILE)}
      title="Profile"
      showHeader={false}
    />
  );
}
