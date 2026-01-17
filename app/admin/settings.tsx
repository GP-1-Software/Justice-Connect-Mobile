import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function AdminSettings() {
  const webUrl = FRONTEND_URL + '/admin/settings?mobile=true';
  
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
