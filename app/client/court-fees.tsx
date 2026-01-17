import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function ClientCourtFees() {
  const webUrl = FRONTEND_URL + '/client/court-fees?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="رسوم المحكمة" showHeader={false} />;
}
