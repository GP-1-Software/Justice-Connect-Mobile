// WebView Configuration
// Dynamically uses local development server or production URL
import { API_BASE_URL } from '@/utils/apiConfig';

// Use Vercel URL for production, localhost:3000 for development
export const WEB_APP_BASE_URL = API_BASE_URL.includes('localhost') 
  ? API_BASE_URL.replace(':5000', ':3000')
  : 'https://justice-connect-delta.vercel.app';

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

// Lawyer routes
export const LAWYER_ROUTES = {
  DASHBOARD: '/lawyer/dashboard',
  CASES: '/lawyer/cases',
  FILE_CASE: '/lawyer/file-case',
  APPOINTMENTS: '/lawyer/appointments',
  MESSAGES: '/lawyer/messages',
  PROFILE: '/lawyer/profile',
  SETTINGS: '/lawyer/settings',
  INVOICES: '/lawyer/invoices',
  JUSTICE_AI: '/lawyer/justice-ai',
};
