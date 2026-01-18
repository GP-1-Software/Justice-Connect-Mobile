import WebViewScreen from '@/components/WebViewScreen';
import { FRONTEND_URL } from '@/utils/apiConfig';

export default function AdminUsers() {
  // Add timestamp to prevent caching issues
  const timestamp = Date.now();
  const webUrl = `${FRONTEND_URL}/admin/users?mobile=true&t=${timestamp}`;
  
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
