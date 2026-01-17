import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function AdminDashboard() {
  const webUrl = FRONTEND_URL + '/admin/dashboard?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="لوحة تحكم المسؤول" 
      showHeader={false}
      enableWebNavigation={true}      showFloatingLogout={true}    />
  );
}
