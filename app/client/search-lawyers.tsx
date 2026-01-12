import WebViewScreen from '@/components/WebViewScreen';
import { CLIENT_ROUTES, getWebViewUrl } from '@/config/webview.config';
import React from 'react';

export default function SearchLawyers() {
  return (
    <WebViewScreen 
      url={getWebViewUrl(CLIENT_ROUTES.SEARCH_LAWYERS)}
      title="Search Lawyers"
      showHeader={false}
    />
  );
}
