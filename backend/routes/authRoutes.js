import { createClient } from "@supabase/supabase-js";
import express from "express";
import { sendLoginNotification } from '../services/emailService.js';

const router = express.Router();

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Login Endpoint
router.post("/login", async (req, res) => {
    try {
        const { id_number, password } = req.body;

        if (!id_number || !password) {
            return res.status(400).json({ error: "يرجى إدخال رقم الهوية وكلمة المرور" });
        }

        const cleanIdNumber = id_number.replace(/[\s-]/g, '');

        // 1. Check user_roles to see what roles exist
        const { data: roles, error: rolesError } = await supabase
            .from("user_roles")
            .select("role")
            .eq("id_number", cleanIdNumber);

        if (rolesError) {
            console.error("Error fetching roles:", rolesError);
            return res.status(500).json({ error: "Database error" });
        }

        if (!roles || roles.length === 0) {
            // Fallback: Check individual tables if migration hasn't run or for legacy support
            // But for now, let's assume migration ran. 
            // If not found in user_roles, maybe return 401.
            return res.status(401).json({ error: "رقم الهوية أو كلمة المرور غير صحيحة" });
        }

        // 2. Verify password
        // Check against the first available role's table
        let user = null;
        let validRole = null;

        for (const r of roles) {
            let table = 'users';
            if (r.role === 'lawyer') table = 'lawyers';
            if (r.role === 'admin' || r.role === 'super_admin') table = 'admins';

            const { data, error } = await supabase
                .from(table)
                .select("*")
                .eq("id_number", cleanIdNumber)
                .eq("password_hash", password)
                .single();

            console.log(`🔍 [Login] Checking ${table} for role ${r.role}:`, data ? '✅ Found' : '❌ Not found');

            if (data && !error) {
                user = data;
                validRole = r.role;
                break;
            }
        }

        if (!user) {
            return res.status(401).json({ error: "كلمة المرور غير صحيحة" });
        }

        // 3. Check if user is banned
        if (user.account_status === 'banned') {
            return res.status(403).json({
                error: "تم تعليق حسابك. للاستفسار يرجى التواصل مع الدعم الفني:\nالبريد الإلكتروني: ali.odeh.pss@gmail.com \nالهاتف: 0592891676-972+",
                banned: true,
                ban_reason: user.ban_reason || null
            });
        }

        // 4. Return success with available roles
        // For admins, use the actual role from admins table (could be 'admin' or 'super_admin')
        const actualRole = (validRole === 'admin' && user.role) ? user.role : validRole;

        console.log('🔍 [Login API] Valid Role:', validRole);
        console.log('🔍 [Login API] User Role from DB:', user.role);
        console.log('🔍 [Login API] Actual Role:', actualRole);

        // CRITICAL: Check if user exists in admins table SEPARATELY
        // This is needed because user data might have been fetched from lawyers/users table first
        const { data: adminCheck } = await supabase
            .from('admins')
            .select('admin_id, role')
            .eq('id_number', cleanIdNumber)
            .single();

        console.log('🔍 [Login API] Admin Check Result:', adminCheck);

        // IMPORTANT: Filter out 'admin' role if user is not actually in admins table
        // This prevents lawyers/clients from accessing admin dashboard even if they have 'admin' in user_roles
        const filteredRoles = roles
            .filter(r => {
                // If role is 'admin', only include it if user exists in admins table
                if (r.role === 'admin' || r.role === 'super_admin') {
                    return adminCheck !== null; // Use separate admin check, not user.admin_id
                }
                return true; // Keep all other roles
            })
            .map(r => {
                // If role is 'admin', check if user is actually super_admin
                if (r.role === 'admin' && adminCheck?.role === 'super_admin') {
                    return 'super_admin';
                }
                return r.role;
            });

        console.log('🔍 [Login API] Filtered Roles:', filteredRoles);
        console.log('🔍 [Login API] User has admin_id?', adminCheck !== null);

        // Note: Email notification is sent from frontend after role selection

        res.json({
            success: true,
            roles: filteredRoles,
            user: {
                ...user,
                user_type: actualRole, // Use actual role (super_admin if they are super_admin)
                role: actualRole // Actual role (super_admin or admin)
            }
        });

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ error: error.message });
    }
});

// Send Login Email Notification (called after role selection)
router.post("/send-login-email", async (req, res) => {
    try {
        const { user, role } = req.body;

        if (!user || !role) {
            return res.status(400).json({ error: "Missing user or role" });
        }

        // Send login notification email
        sendLoginNotification(user, role).catch(err => {
            console.error('Failed to send login email:', err);
        });

        res.json({ success: true, message: "Email notification triggered" });

    } catch (error) {
        console.error("Send login email error:", error);
        res.status(500).json({ error: error.message });
    }
});

// Get user data by specific role (used when user selects a role)
router.post("/get-user-by-role", async (req, res) => {
    try {
        const { id_number, role } = req.body;

        if (!id_number || !role) {
            return res.status(400).json({ error: "بيانات غير مكتملة" });
        }

        const cleanIdNumber = id_number.replace(/[\s-]/g, '');

        // Determine table based on role
        let table = 'users';
        if (role === 'lawyer') table = 'lawyers';
        if (role === 'admin' || role === 'super_admin') table = 'admins';
        if (role === 'court_clerk') table = 'users';

        console.log(`🔍 [GetUserByRole] Fetching from ${table} for role ${role}`);

        // Fetch user data from the correct table
        const { data: userData, error } = await supabase
            .from(table)
            .select("*")
            .eq("id_number", cleanIdNumber)
            .single();

        if (error || !userData) {
            console.error(`❌ [GetUserByRole] User not found in ${table}:`, error);
            return res.status(404).json({ error: "لم يتم العثور على المستخدم لهذا الدور" });
        }

        console.log(`✅ [GetUserByRole] Found user in ${table}:`, {
            admin_id: userData.admin_id,
            lawyer_id: userData.lawyer_id,
            user_id: userData.user_id,
            role: userData.role
        });

        // For admins, use actual role from admins table
        const actualRole = (role === 'admin' || role === 'super_admin') && userData.role 
            ? userData.role 
            : role;

        res.json({
            success: true,
            user: {
                ...userData,
                user_type: actualRole,
                role: actualRole
            }
        });

    } catch (error) {
        console.error("Get user by role error:", error);
        res.status(500).json({ error: error.message });
    }
});

// Assign Role Endpoint (Admin only)
router.post("/assign-role", async (req, res) => {
    try {
        const { target_id_number, new_role } = req.body;

        if (!target_id_number || !new_role) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        const cleanIdNumber = target_id_number.replace(/[\s-]/g, '');

        // Check if role already exists
        const { data: existingRole } = await supabase
            .from("user_roles")
            .select("*")
            .eq("id_number", cleanIdNumber)
            .eq("role", new_role)
            .single();

        if (existingRole) {
            return res.status(400).json({ error: "User already has this role" });
        }

        // Get existing user data to copy
        const { data: existingRoles } = await supabase
            .from("user_roles")
            .select("role")
            .eq("id_number", cleanIdNumber);

        if (!existingRoles || existingRoles.length === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        const sourceRole = existingRoles[0].role;
        let sourceTable = 'users';
        if (sourceRole === 'lawyer') sourceTable = 'lawyers';
        if (sourceRole === 'admin' || sourceRole === 'super_admin') sourceTable = 'admins';

        const { data: sourceUser } = await supabase
            .from(sourceTable)
            .select("*")
            .eq("id_number", cleanIdNumber)
            .single();

        if (!sourceUser) {
            return res.status(500).json({ error: "Source user data not found" });
        }

        // Insert into new role table
        let targetTable = 'users';
        if (new_role === 'lawyer') targetTable = 'lawyers';
        if (new_role === 'admin' || new_role === 'super_admin') targetTable = 'admins';

        const commonData = {
            id_number: sourceUser.id_number,
            first_name: sourceUser.first_name,
            last_name: sourceUser.last_name,
            email: sourceUser.email,
            phone: sourceUser.phone,
            city: sourceUser.city,
            password_hash: sourceUser.password_hash,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        if (new_role === 'lawyer') {
            commonData.user_type = 'lawyer';
            commonData.account_status = 'approved';
        } else if (new_role === 'client') {
            commonData.user_type = 'client';
            commonData.account_status = 'approved';
        } else if (new_role === 'admin' || new_role === 'super_admin') {
            commonData.role = new_role;
        }

        const { error: insertError } = await supabase
            .from(targetTable)
            .insert(commonData);

        if (insertError) {
            console.error("Error creating new role profile:", insertError);
            return res.status(500).json({ error: "Failed to create profile for new role: " + insertError.message });
        }

        // Add to user_roles
        const { error: roleError } = await supabase
            .from("user_roles")
            .insert({
                id_number: cleanIdNumber,
                role: new_role
            });

        if (roleError) {
            return res.status(500).json({ error: "Failed to update user_roles" });
        }

        res.json({ success: true, message: "Role assigned successfully" });

    } catch (error) {
        console.error("Assign role error:", error);
        res.status(500).json({ error: error.message });
    }
});

// Debug endpoint to check triggers and schema
router.get("/debug-triggers", async (req, res) => {
    try {
        // Check triggers on users table
        const { data: triggers, error: triggerError } = await supabase
            .rpc('exec_sql', { sql_query: "SELECT trigger_name, action_statement FROM information_schema.triggers WHERE event_object_table = 'users'" });

        // Check columns of user_roles table
        const { data: columns, error: columnError } = await supabase
            .rpc('exec_sql', { sql_query: "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'user_roles'" });

        res.json({
            triggers: triggers || triggerError,
            columns: columns || columnError
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Change Password Endpoint for Lawyers
router.post("/change-password-lawyer", async (req, res) => {
    try {
        const { lawyer_id, current_password, new_password } = req.body;

        if (!lawyer_id || !current_password || !new_password) {
            return res.status(400).json({ success: false, message: "بيانات مفقودة" });
        }

        // Get lawyer from database
        const { data: lawyer, error: fetchError } = await supabase
            .from('lawyers')
            .select('password_hash')
            .eq('lawyer_id', lawyer_id)
            .single();

        if (fetchError || !lawyer) {
            return res.status(404).json({ success: false, message: "المحامي غير موجود" });
        }

        // Verify current password matches
        if (lawyer.password_hash !== current_password) {
            return res.status(401).json({ success: false, message: "كلمة المرور الحالية غير صحيحة" });
        }

        // Update password
        const { error: updateError } = await supabase
            .from('lawyers')
            .update({ 
                password_hash: new_password,
                updated_at: new Date().toISOString()
            })
            .eq('lawyer_id', lawyer_id);

        if (updateError) {
            console.error("Error updating password:", updateError);
            return res.status(500).json({ success: false, message: "فشل تحديث كلمة المرور" });
        }

        return res.json({ success: true, message: "تم تغيير كلمة المرور بنجاح" });
    } catch (error) {
        console.error("Change password error:", error);
        return res.status(500).json({ success: false, message: "حدث خطأ أثناء تغيير كلمة المرور" });
    }
});

export default router;
