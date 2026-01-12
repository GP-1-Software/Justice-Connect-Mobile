import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';

/**
 * Template for WebView-based pages
 * 
 * Usage:
 * 1. Copy this file
 * 2. Rename to your page name
 * 3. Change the route and title
 * 
 * Example:
 * - Lawyer: '/lawyer/cases' -> "قضاياي"
 * - Client: '/client/profile' -> "الملف الشخصي"
 * - Admin: '/admin/users' -> "إدارة المستخدمين"
 */

export default function WebViewPage() {
  // Change this to your route
  const route = '/lawyer/cases'; // ⬅️ غيّر هنا
  const title = 'قضاياي'; // ⬅️ غيّر هنا
  
  // Auto-detect IP and construct URL
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + route;
  
  return <WebViewScreen url={webUrl} title={title} />;
}
