import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function AdminUsers() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/admin/users?mobile=true';
  
  return (
    <WebViewScreen 
      url={webUrl} 
      title="إدارة المستخدمين" 
      showHeader={false}
      enableWebNavigation={true}
      showFloatingLogout={true}
    />
  );
}
