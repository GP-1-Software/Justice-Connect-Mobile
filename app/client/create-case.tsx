import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function ClientCreateCase() {
  const webUrl = FRONTEND_URL + '/client/create-case?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="تقديم دعوى جديدة" showHeader={false} />;
}
