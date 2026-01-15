import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function CourtClerkSchedule() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/court-clerk/hearings?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="جدول الجلسات" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
