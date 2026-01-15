import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function CourtClerkDashboard() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/court-clerk/dashboard?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="لوحة تحكم موظف المحكمة" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
