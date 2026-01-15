import { createClient } from "@supabase/supabase-js";
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixSuperAdmin() {
    try {
        console.log('🔍 Checking super admin accounts...');
        
        // 1. Check all admins
        const { data: admins, error: adminsError } = await supabase
            .from('admins')
            .select('*');
        
        if (adminsError) {
            console.error('❌ Error fetching admins:', adminsError);
            return;
        }
        
        console.log('📋 All admins:', admins);
        
        // 2. Find super admin (usually Adam Abahri or first admin)
        const superAdmin = admins.find(a => 
            a.email === 'aadamadamm343@gmail.com' || 
            a.first_name === 'Adam' || 
            a.admin_id === 1
        );
        
        if (!superAdmin) {
            console.error('❌ Super admin not found!');
            return;
        }
        
        console.log('✅ Found super admin:', superAdmin);
        
        // 3. Update role to super_admin in admins table
        const { error: updateError } = await supabase
            .from('admins')
            .update({ role: 'super_admin' })
            .eq('admin_id', superAdmin.admin_id);
        
        if (updateError) {
            console.error('❌ Error updating admin role:', updateError);
            return;
        }
        
        console.log('✅ Updated admin role to super_admin in admins table');
        
        // 4. Update user_roles table
        const { data: userRoles, error: rolesError } = await supabase
            .from('user_roles')
            .select('*')
            .eq('id_number', superAdmin.id_number);
        
        console.log('📋 Current user_roles:', userRoles);
        
        // Check if super_admin role exists
        const hasSuperAdminRole = userRoles?.some(r => r.role === 'super_admin');
        
        if (!hasSuperAdminRole) {
            // Add super_admin role
            const { error: insertError } = await supabase
                .from('user_roles')
                .insert({
                    id_number: superAdmin.id_number,
                    role: 'super_admin',
                    created_at: new Date().toISOString()
                });
            
            if (insertError) {
                console.error('❌ Error adding super_admin role:', insertError);
            } else {
                console.log('✅ Added super_admin role to user_roles');
            }
        } else {
            console.log('✅ super_admin role already exists in user_roles');
        }
        
        // Remove 'admin' role if exists
        const hasAdminRole = userRoles?.some(r => r.role === 'admin');
        if (hasAdminRole) {
            const { error: deleteError } = await supabase
                .from('user_roles')
                .delete()
                .eq('id_number', superAdmin.id_number)
                .eq('role', 'admin');
            
            if (deleteError) {
                console.error('❌ Error removing admin role:', deleteError);
            } else {
                console.log('✅ Removed duplicate admin role from user_roles');
            }
        }
        
        console.log('✅ ✅ ✅ Super admin setup complete!');
        console.log('👤 Super Admin:', superAdmin.first_name, superAdmin.last_name);
        console.log('📧 Email:', superAdmin.email);
        console.log('🆔 ID Number:', superAdmin.id_number);
        
    } catch (error) {
        console.error('❌ Error:', error);
    }
}

fixSuperAdmin();
