import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';
import { useLocalSearchParams } from 'expo-router';

export default function WebViewTest() {
  const params = useLocalSearchParams();
  const role = params.role || 'admin';
  const page = params.page || 'dashboard';
  
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + `/${role}/${page}`;
  
  return <WebViewScreen url={webUrl} title={`Test: ${role}/${page}`} />;
}
