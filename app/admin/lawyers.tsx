import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function AdminLawyers() {
  const webUrl = FRONTEND_URL + '/admin/lawyers?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="إدارة المحامين" 
      showHeader={false}
      enableWebNavigation={true}
      showFloatingLogout={true}
    />
  );
}
