import Constants from 'expo-constants';

/**
 * Get the API base URL dynamically
 * This automatically detects the computer's IP address when running in development
 */
export function getApiBaseUrl(): string {
  // First check app.json extra (for production builds)
  if (Constants.expoConfig?.extra?.EXPO_PUBLIC_API_URL) {
    return Constants.expoConfig.extra.EXPO_PUBLIC_API_URL;
  }
  
  // Then check .env (for development)
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // In development, use Expo's debuggerHost to auto-detect IP
  const debuggerHost = Constants.expoConfig?.hostUri?.split(':')[0];
  
  if (debuggerHost) {
    return `http://${debuggerHost}:5000`;
  }

  // Fallback to localhost (for web)
  return 'http://localhost:5000';
}

/**
 * Get the Frontend base URL dynamically
 */
export function getFrontendUrl(): string {
  // First check app.json extra (for production builds)
  if (Constants.expoConfig?.extra?.EXPO_PUBLIC_FRONTEND_URL) {
    return Constants.expoConfig.extra.EXPO_PUBLIC_FRONTEND_URL;
  }
  
  // Then check .env (for development)
  if (process.env.EXPO_PUBLIC_FRONTEND_URL) {
    return process.env.EXPO_PUBLIC_FRONTEND_URL;
  }

  // Check if API is pointing to production (Render)
  const apiUrl = getApiBaseUrl();
  if (apiUrl.includes('justice-connect-mobile.onrender.com')) {
    return 'https://justice-connect-delta.vercel.app';
  }

  // In development, use Expo's debuggerHost to auto-detect IP
  const debuggerHost = Constants.expoConfig?.hostUri?.split(':')[0];
  
  if (debuggerHost) {
    return `http://${debuggerHost}:3000`;
  }

  // Fallback to localhost (for web)
  return 'http://localhost:3000';
}

export const API_BASE_URL = getApiBaseUrl();
export const FRONTEND_URL = getFrontendUrl();
