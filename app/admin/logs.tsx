import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function AdminLogs() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/admin/logs?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="سجلات النظام" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
