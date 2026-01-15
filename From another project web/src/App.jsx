import React from 'react';
import { Toaster } from 'react-hot-toast';
import { Route, Routes } from 'react-router-dom';
import BanListener from './components/BanListener';
import { ClientAuthProvider } from './hooks/useClientAuth.jsx';
import { LawyerAuthProvider } from './hooks/useLawyerAuth.jsx';
import Analytics from './pages/admin/Analytics';
import AppointmentsManagement from './pages/admin/AppointmentsManagement';
import CasesManagement from './pages/admin/CasesManagement';
import DeletionRequests from './pages/admin/DeletionRequests';
import PaymentsManagement from './pages/admin/PaymentsManagement';
import SystemAI from './pages/admin/SystemAI';
import AdminCasesManagement from './pages/AdminCasesManagement';
import AdminDashboard from './pages/AdminDashboard';
import AdminVerification from './pages/AdminVerification';
import HomePage from './pages/HomePage';
import LegislationPage from './pages/LegislationPage';
import Login from './pages/Login';
import PendingVerification from './pages/PendingVerification';
import Signup from './pages/Signup';
import SupportTickets from './pages/SupportTickets';
import ClientRoutes from './routes/clientRoutes';
import CourtClerkRoutes from './routes/courtClerkRoutes';
import LawyerRoutes from './routes/lawyerRoutes';


// Import ThemeProvider
import { ThemeProvider } from './context/ThemeContext';

function App() {
  // Check if running in mobile app
  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const isMobile = urlParams.get('mobile') === 'true';
    
    if (isMobile) {
      document.body.classList.add('mobile-app');
      console.log('🔵 Mobile app mode enabled');
      
      // Add mobile-specific meta tags
      const viewport = document.querySelector('meta[name="viewport"]');
      if (viewport) {
        viewport.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no');
      }
      
      // Disable pull-to-refresh
      document.body.style.overscrollBehavior = 'none';
    }
    
    // Apply theme from localStorage if available
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    }
  }, []);

  return (
    <ThemeProvider>
      {/* Provide both auth contexts so nested routes can consume without error */}
      <ClientAuthProvider>
        <LawyerAuthProvider>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admin/verification" element={<AdminVerification />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/cases-management" element={<AdminCasesManagement />} />
            <Route path="/admin/cases" element={<CasesManagement />} />
            <Route path="/admin/deletion-requests" element={<DeletionRequests />} />
            <Route path="/admin/analytics" element={<Analytics />} />
            <Route path="/admin/appointments" element={<AppointmentsManagement />} />
            <Route path="/admin/payments" element={<PaymentsManagement />} />
            <Route path="/admin/system-ai" element={<SystemAI />} />
            <Route path="/pending-verification" element={<PendingVerification />} />
            <Route path="/support" element={<SupportTickets />} />
            <Route path="/legislation" element={<LegislationPage />} />
            {/* Court Clerk protected area */}
            <Route path="/court-clerk/*" element={<CourtClerkRoutes />} />
            {/* Client protected area */}
            <Route path="/client/*" element={<ClientRoutes />} />
            {/* Lawyer protected area */}
            <Route path="/*" element={<LawyerRoutes />} />
          </Routes>
          <Toaster
            position="top-center"
            reverseOrder={false}
            gutter={8}
            containerClassName=""
            containerStyle={{}}
            toastOptions={{
              // Define default options
              className: '',
              duration: 4000,
              style: {
                background: '#06B6D4',
                color: '#FFFFFF',
                fontFamily: 'Cairo, sans-serif',
                direction: 'rtl',
              },
              // Default options for specific types
              success: {
                duration: 3000,
                theme: {
                  primary: 'green',
                  secondary: 'black',
                },
              },
            }}
          />
          {/* Real-time Ban Listener */}
          <BanListener />
        </LawyerAuthProvider>
      </ClientAuthProvider>
    </ThemeProvider>
  );
}

export default App;
