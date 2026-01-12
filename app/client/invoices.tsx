import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

export default function ClientInvoices() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/client/invoices?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="الفواتير" showHeader={false} />;
}
