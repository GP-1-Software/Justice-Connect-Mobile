import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function CourtClerkSettings() {
  const webUrl = FRONTEND_URL + '/court-clerk/settings?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="الإعدادات" 
      showHeader={false}
      enableWebNavigation={true}
      showFloatingLogout={true}
    />
  );
}
