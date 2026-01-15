import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function CourtClerkFilings() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/court-clerk/inbox?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="صندوق الوارد" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
