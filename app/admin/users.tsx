import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function AdminUsers() {
  const webUrl = FRONTEND_URL + '/admin/users?mobile=true';
  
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
