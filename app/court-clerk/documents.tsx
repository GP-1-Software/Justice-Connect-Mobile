import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function CourtClerkDocuments() {
  const webUrl = FRONTEND_URL + '/court-clerk/documents?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="المستندات" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
