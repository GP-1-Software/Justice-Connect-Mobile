import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function AdminSettings() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/admin/settings?mobile=true';
  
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
