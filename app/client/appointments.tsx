import WebViewScreen from '@/components/WebViewScreen';
import { CLIENT_ROUTES, getWebViewUrl } from '@/config/webview.config';
import React from 'react';

export default function ClientAppointments() {
  return (
    <WebViewScreen 
      url={getWebViewUrl(CLIENT_ROUTES.APPOINTMENTS)}
      title="My Appointments"
      showHeader={false}
    />
  );
}
