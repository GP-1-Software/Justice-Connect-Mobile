import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function LawyerCases() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/lawyer/cases?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="قضاياي" showHeader={false} />;
}
