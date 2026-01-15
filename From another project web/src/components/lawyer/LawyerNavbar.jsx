import {
    LogOut,
    Menu,
    Moon,
    Scale,
    Settings,
    Sun,
    User
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useLawyerAuth } from '../../hooks/useLawyerAuth';
import NotificationBell from '../notifications/NotificationBell';
// RoleSwitcher removed - using fixed role display now

const LawyerNavbar = ({ onMenuClick }) => {
  const { lawyer, signOut } = useLawyerAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const mobileUserMenuRef = useRef(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      const isOutsideDesktop = userMenuRef.current && !userMenuRef.current.contains(event.target);
      const isOutsideMobile = mobileUserMenuRef.current && !mobileUserMenuRef.current.contains(event.target);

      // Only close if clicking outside both refs
      if (isOutsideDesktop && isOutsideMobile) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <nav className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md shadow-lg fixed w-full top-0 z-50 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Mobile Sidebar Toggle */}
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-6 w-6 text-gray-700 dark:text-gray-300" />
          </button>

          {/* Logo */}
          <Link to="/lawyer/dashboard" className="flex items-center space-x-3 space-x-reverse hover:opacity-80 transition">
            <Scale className="h-8 w-8 text-green-600" />
            <span className="text-xl sm:text-2xl font-bold gradient-text">المنصة القانونية</span>
            <span className="text-sm text-gray-500 dark:text-gray-400 hidden sm:block">- المحامي</span>
          </Link>


          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-6 space-x-reverse">
            {/* Fixed Role Badge */}
            <div className="px-3 py-1.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">محامي</span>
            </div>

            {/* Theme Toggle */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              aria-label="تبديل المظهر"
            >
              {darkMode ? (
                <Sun className="h-5 w-5 text-yellow-500" />
              ) : (
                <Moon className="h-5 w-5 text-gray-500" />
              )}
            </button>

            {/* Notifications */}
            <NotificationBell
              key={lawyer?.lawyer_id || 'guest'}
              userId={lawyer?.lawyer_id}
              userType="lawyer"
            />

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center space-x-2 space-x-reverse px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
              >
                <div className="w-8 h-8 bg-gradient-to-br from-green-600 to-green-500 rounded-full flex items-center justify-center">
                  <User className="h-4 w-4 text-white" />
                </div>
                <span className="text-gray-700 dark:text-gray-200 font-semibold hidden lg:block">
                  {lawyer?.first_name} {lawyer?.last_name}
                </span>
              </button>

              {/* User Dropdown */}
              {userMenuOpen && (
                <div className="absolute left-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-2 z-50">
                  <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {lawyer?.first_name} {lawyer?.last_name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate" title={lawyer?.email}>
                      {lawyer?.email}
                    </p>
                  </div>



                  <Link
                    to="/lawyer/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center space-x-2 space-x-reverse px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                  >
                    <User className="h-4 w-4" />
                    <span>الملف الشخصي</span>
                  </Link>

                  <Link
                    to="/lawyer/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center space-x-2 space-x-reverse px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                  >
                    <Settings className="h-4 w-4" />
                    <span>الإعدادات</span>
                  </Link>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleLogout();
                    }}
                    className="w-full flex items-center space-x-2 space-x-reverse px-4 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>تسجيل الخروج</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Right Side */}
          <div className="flex md:hidden items-center space-x-2 space-x-reverse">
            {/* Theme Toggle Mobile */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
            >
              {darkMode ? (
                <Sun className="h-5 w-5 text-yellow-500" />
              ) : (
                <Moon className="h-5 w-5 text-gray-500" />
              )}
            </button>

            {/* Notifications Mobile */}
            <div className="lg:hidden">
              <NotificationBell
                key={`mobile-${lawyer?.lawyer_id || 'guest'}`}
                userId={lawyer?.lawyer_id}
                userType="lawyer"
              />
            </div>

            {/* User Avatar Mobile */}
            <div className="relative" ref={mobileUserMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="w-8 h-8 bg-gradient-to-br from-green-600 to-green-500 rounded-full flex items-center justify-center"
              >
                <User className="h-4 w-4 text-white" />
              </button>

              {/* Mobile User Dropdown */}
              {userMenuOpen && (
                <div className="absolute left-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-2 z-50">
                  <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {lawyer?.first_name} {lawyer?.last_name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate" title={lawyer?.email}>
                      {lawyer?.email}
                    </p>
                  </div>

                  {/* Role Switcher in Mobile Menu */}
                  <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
                    <RoleSwitcher />
                  </div>

                  <Link
                    to="/lawyer/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center space-x-2 space-x-reverse px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                  >
                    <User className="h-4 w-4" />
                    <span>الملف الشخصي</span>
                  </Link>

                  <Link
                    to="/lawyer/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center space-x-2 space-x-reverse px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                  >
                    <Settings className="h-4 w-4" />
                    <span>الإعدادات</span>
                  </Link>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleLogout();
                    }}
                    className="w-full flex items-center space-x-2 space-x-reverse px-4 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>تسجيل الخروج</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default LawyerNavbar;
