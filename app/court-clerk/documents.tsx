import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function CourtClerkDocuments() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/court-clerk/documents?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="إدارة المستندات" showHeader={false} />;
}
