import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function AdminCases() {
  const webUrl = FRONTEND_URL + '/admin/cases?mobile=true';
  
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
