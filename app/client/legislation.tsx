import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function ClientLegislation() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/lawyer/legislation?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="التشريعات" showHeader={false} />;
}
