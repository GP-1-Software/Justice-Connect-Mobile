import WebViewScreen from '@/components/WebViewScreen';

export default function LawyerCreateCase() {
  // Direct URL - no config complications
  const webUrl = 'https://justice-connect-delta.vercel.app/lawyer/file-case?mobile=true&hideNav=true';
  
  return <WebViewScreen url={webUrl} title="تقديم دعوى جديدة" showHeader={false} />;
}
