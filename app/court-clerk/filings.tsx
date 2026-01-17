import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function CourtClerkFilings() {
  const webUrl = FRONTEND_URL + '/court-clerk/inbox?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="صندوق الوارد" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
