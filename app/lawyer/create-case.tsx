import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function LawyerCreateCase() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/lawyer/file-case?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="تقديم دعوى جديدة" showHeader={false} />;
}
