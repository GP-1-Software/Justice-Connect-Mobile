import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function AdminAnalytics() {
  const webUrl = FRONTEND_URL + '/admin/analytics?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="التحليلات والإحصائيات" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
