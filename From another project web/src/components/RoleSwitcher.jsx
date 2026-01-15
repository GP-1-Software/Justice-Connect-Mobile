import { Check, ChevronDown, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

const RoleSwitcher = () => {
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const [roles, setRoles] = useState([]);
    const [currentRole, setCurrentRole] = useState('');
    const [user, setUser] = useState(null);

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            const userData = JSON.parse(storedUser);
            setUser(userData);
            setCurrentRole(userData.user_type || 'client');
            fetchRoles(userData.id_number);
        }
    }, []);

    const fetchRoles = async (idNumber) => {
        try {
            if (!idNumber) return;

            const cleanId = idNumber.replace(/[\s-]/g, '');
            const { data, error } = await supabase
                .from('user_roles')
                .select('role')
                .eq('id_number', cleanId);

            if (data) {
                // Check if user is actually an admin by querying admins table
                const { data: adminData } = await supabase
                    .from('admins')
                    .select('admin_id, role')
                    .eq('id_number', cleanId)
                    .single();

                // Filter out admin/super_admin roles if user is not in admins table
                const filteredRoles = data
                    .map(r => r.role)
                    .filter(role => {
                        if (role === 'admin' || role === 'super_admin') {
                            return adminData !== null; // Only include if user exists in admins table
                        }
                        return true;
                    })
                    .map(role => {
                        // If role is admin but user is actually super_admin, show super_admin
                        if (role === 'admin' && adminData?.role === 'super_admin') {
                            return 'super_admin';
                        }
                        return role;
                    });

                setRoles(filteredRoles);
            }
        } catch (error) {
            console.error('Error fetching roles:', error);
        }
    };

    const handleSwitchRole = async (newRole) => {
        try {
            if (newRole === currentRole) {
                setIsOpen(false);
                return;
            }

            // CRITICAL: Fetch user data from correct table based on selected role
            // This ensures we get admin_id if switching to admin, lawyer_id if switching to lawyer
            const response = await fetch('http://localhost:5000/api/auth/get-user-by-role', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id_number: user.id_number,
                    role: newRole
                })
            });

            const data = await response.json();

            if (!response.ok || !data.user) {
                console.error('Failed to fetch user data for role:', newRole);
                alert('فشل تبديل الدور. يرجى المحاولة مرة أخرى.');
                return;
            }

            const newUserData = data.user;

            // Update localStorage with actual role (use role from admins table if admin)
            const actualRole = (newRole === 'admin' || newRole === 'super_admin') && newUserData.role 
                ? newUserData.role 
                : newRole;
            const updatedUser = { ...newUserData, user_type: actualRole, role: actualRole };
            localStorage.setItem('user', JSON.stringify(updatedUser));
            
            console.log('✅ [RoleSwitcher] Switched to role:', actualRole);
            console.log('✅ [RoleSwitcher] User data:', updatedUser);
            console.log('✅ [RoleSwitcher] admin_id:', updatedUser.admin_id);
            console.log('✅ [RoleSwitcher] lawyer_id:', updatedUser.lawyer_id);
            console.log('✅ [RoleSwitcher] admin_id:', updatedUser.admin_id);
            console.log('✅ [RoleSwitcher] lawyer_id:', updatedUser.lawyer_id);

            // Send login email notification with the new role
            fetch('http://localhost:5000/api/auth/send-login-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user: updatedUser, role: newRole })
            }).catch(err => console.error('Failed to trigger login email:', err));

            // Navigate to appropriate dashboard
            if (newRole === 'client') {
                window.location.href = '/client/dashboard';
            } else if (newRole === 'lawyer') {
                window.location.href = '/lawyer/dashboard';
            } else if (newRole === 'admin' || newRole === 'super_admin') {
                window.location.href = '/admin/dashboard';
            } else if (newRole === 'court_clerk') {
                window.location.href = '/court-clerk/dashboard';
            }

            setIsOpen(false);
        } catch (error) {
            console.error('Switch role error:', error);
        }
    };

    if (roles.length <= 1) return null;

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center space-x-2 space-x-reverse px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
                <Users className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    {currentRole === 'client' ? 'عميل' :
                        currentRole === 'lawyer' ? 'محامي' :
                            currentRole === 'court_clerk' ? 'قلم محكمة' :
                                'مسؤول'}
                </span>
                <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 py-1 z-50">
                    {roles.map((role) => (
                        <button
                            key={role}
                            onClick={() => handleSwitchRole(role)}
                            className="w-full px-4 py-2 text-right flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                            <span className="text-sm text-gray-700 dark:text-gray-200">
                                {role === 'client' ? 'حساب عميل' :
                                    role === 'lawyer' ? 'حساب محامي' :
                                        role === 'court_clerk' ? 'موظف قلم محكمة' :
                                            role === 'admin' ? 'مسؤول' : 'مسؤول عام'}
                            </span>
                            {currentRole === role && <Check className="h-4 w-4 text-blue-600" />}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default RoleSwitcher;
