import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function AdminCases() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/admin/cases?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="إدارة القضايا" 
      showHeader={false}
      enableWebNavigation={true}
      showFloatingLogout={true}
    />
  );
}
