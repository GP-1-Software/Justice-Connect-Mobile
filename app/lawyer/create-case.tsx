import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function LawyerCreateCase() {
  const webUrl = FRONTEND_URL + '/lawyer/file-case?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="تقديم دعوى جديدة" showHeader={false} />;
}
