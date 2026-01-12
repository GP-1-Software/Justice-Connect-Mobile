import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function ClientNotifications() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/client/notifications?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="الإشعارات" showHeader={false} />;
}
