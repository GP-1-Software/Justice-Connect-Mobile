// WebView Configuration
// Dynamically uses local development server or production URL
import { API_BASE_URL } from '@/utils/apiConfig';

export const WEB_APP_BASE_URL = API_BASE_URL.replace(':5000', ':3000');

// You can also use environment variables for production:
// export const WEB_APP_BASE_URL = process.env.EXPO_PUBLIC_WEB_APP_URL || API_BASE_URL.replace(':5000', ':3000');

export const getWebViewUrl = (path: string) => {
  // إضافة query parameter لإخفاء الـ header/nav
  const separator = path.includes('?') ? '&' : '?';
  return `${WEB_APP_BASE_URL}${path}${separator}mobile=true&hideNav=true`;
};

// Client routes
export const CLIENT_ROUTES = {
  DASHBOARD: '/client/dashboard',
  CASES: '/client/cases',
  APPOINTMENTS: '/client/appointments',
  MESSAGES: '/client/messages',
  PROFILE: '/client/profile-settings',
  SETTINGS: '/client/settings',
  SEARCH_LAWYERS: '/client/search-lawyers',
  SUPPORT: '/client/support',
  JUSTICE_AI: '/client/justice-ai',
  CREATE_CASE: '/client/create-case',
  INVOICES: '/client/invoices',
  COURT_FEES: '/client/court-fees',
};

// Lawyer routes (if needed)
export const LAWYER_ROUTES = {
  DASHBOARD: '/lawyer/dashboard',
  CASES: '/lawyer/cases',
  APPOINTMENTS: '/lawyer/appointments',
  MESSAGES: '/lawyer/messages',
  PROFILE: '/lawyer/profile',
  SETTINGS: '/lawyer/settings',
};
