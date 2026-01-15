import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function AdminLawyers() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/admin/lawyers?mobile=true';
  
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
