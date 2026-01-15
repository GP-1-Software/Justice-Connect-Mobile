import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function CourtClerkSettings() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/court-clerk/settings?mobile=true';
  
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
