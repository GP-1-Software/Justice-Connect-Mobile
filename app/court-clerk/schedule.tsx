import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function CourtClerkSchedule() {
  const webUrl = FRONTEND_URL + '/court-clerk/hearings?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="جدول الجلسات" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
