import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL, FRONTEND_URL } from '@/utils/apiConfig';

export default function ClientInvoices() {
  const webUrl = FRONTEND_URL + '/client/invoices?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="الفواتير" showHeader={false} />;
}
