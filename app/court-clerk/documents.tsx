import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function CourtClerkDocuments() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/court-clerk/documents?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="المستندات" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
