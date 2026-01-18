import WebViewScreen from '@/components/WebViewScreen';
import { FRONTEND_URL } from '@/utils/apiConfig';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export default function AdminUsers() {
  // Use state to force re-render with new timestamp on each focus
  const [key, setKey] = useState(Date.now());
  
  // Update key (and thus URL) every time the screen is focused
  useFocusEffect(
    useCallback(() => {
      setKey(Date.now());
    }, [])
  );
  
  const webUrl = `${FRONTEND_URL}/admin/users?mobile=true&t=${key}`;
  
  return (
    <WebViewScreen 
      key={key}
      url={webUrl} 
      title="إدارة المستخدمين" 
      showHeader={false}
      enableWebNavigation={true}
      showFloatingLogout={true}
    />
  );
}
