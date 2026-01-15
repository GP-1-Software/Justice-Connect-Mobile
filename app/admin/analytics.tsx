import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function AdminAnalytics() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/admin/analytics?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="التحليلات والإحصائيات" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
