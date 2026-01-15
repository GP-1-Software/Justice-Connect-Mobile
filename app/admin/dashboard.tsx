import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function AdminDashboard() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/admin/dashboard?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="لوحة تحكم المسؤول" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
