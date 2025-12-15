import { supabase } from '../lib/supabase';

interface DeletionRequestData {
  user_type: string;
  reason: string;
  status: string;
  user_id?: number | null;
  lawyer_id?: number | null;
}

export const createDeletionRequest = async (userId: number, userType: string, reason: string) => {
  try {
    const requestData: DeletionRequestData = {
      user_type: userType,
      reason: reason,
      status: 'pending'
    };

    if (userType === 'client') {
      requestData.user_id = userId;
      requestData.lawyer_id = null;
    } else if (userType === 'lawyer') {
      requestData.lawyer_id = userId;
      requestData.user_id = null;
    }

    const { data, error } = await supabase
      .from('account_deletion_requests')
      .insert(requestData)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('Error creating deletion request:', error);
    return { success: false, error: error.message, message: error.message };
  }
};

export const getUserDeletionRequest = async (userId: number, userType: string = 'client') => {
  try {
    let query = supabase
      .from('account_deletion_requests')
      .select('*');

    if (userType === 'client') {
      query = query.eq('user_id', userId);
    } else if (userType === 'lawyer') {
      query = query.eq('lawyer_id', userId);
    }

    const { data, error } = await query
      .order('requested_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('Error fetching deletion request:', error);
    return { success: false, error: error.message };
  }
};
