import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function CourtClerkDashboard() {
  const webUrl = FRONTEND_URL + '/court-clerk/dashboard?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="لوحة تحكم موظف المحكمة" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
