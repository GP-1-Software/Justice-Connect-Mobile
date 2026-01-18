import WebViewScreen from '@/components/WebViewScreen';
import { LAWYER_ROUTES, getWebViewUrl } from '@/config/webview.config';

export default function LawyerCreateCase() {
  const webUrl = getWebViewUrl(LAWYER_ROUTES.FILE_CASE);
  
  return <WebViewScreen url={webUrl} title="تقديم دعوى جديدة" showHeader={false} />;
}
