import { supabase } from '../lib/supabase';

export const getLawyerAppointments = async (lawyerId: number) => {
  try {
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        clients:users!appointments_client_id_fkey (
          user_id,
          user_type,
          first_name,
          last_name,
          email,
          phone,
          city,
          id_number,
          account_status,
          created_at,
          profile_image_url
        )
      `)
      .eq('lawyer_id', lawyerId)
      .order('appointment_date', { ascending: false })
      .order('appointment_time', { ascending: false });

    if (error) {
      console.error('Error fetching lawyer appointments:', error);
      throw error;
    }

    const appointmentsWithCases = await Promise.all(
      (data || []).map(async (apt: any) => {
        if (apt.case_id) {
          try {
            const { data: caseData } = await supabase
              .from('cases')
              .select('case_id, case_number, title, case_type, status')
              .eq('case_id', apt.case_id)
              .single();
            return { ...apt, cases: caseData || null };
          } catch (caseError) {
            console.error('Error fetching case:', caseError);
            return { ...apt, cases: null };
          }
        }
        return { ...apt, cases: null };
      })
    );

    return appointmentsWithCases || [];
  } catch (error) {
    console.error('Error in getLawyerAppointments:', error);
    throw error;
  }
};

export const updateLawyerAppointmentStatus = async (
  appointmentId: string,
  status: string,
  lawyerId: number,
  rejectionReason: string | null = null
) => {
  try {
    const updateData: any = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (rejectionReason) {
      updateData.rejection_reason = rejectionReason;
    }

    const { data, error } = await supabase
      .from('appointments')
      .update(updateData)
      .eq('id', appointmentId)
      .select(`
        *,
        clients:users!appointments_client_id_fkey (
          user_id,
          user_type,
          first_name,
          last_name,
          email,
          phone,
          city,
          id_number,
          account_status,
          created_at,
          profile_image_url
        )
      `)
      .single();

    if (error) {
      console.error('Error updating appointment status:', error);
      throw error;
    }

    if (data?.case_id) {
      try {
        const { data: caseData } = await supabase
          .from('cases')
          .select('case_id, case_number, title, case_type, status')
          .eq('case_id', data.case_id)
          .single();
        data.cases = caseData || null;
      } catch (caseError) {
        console.error('Error fetching case:', caseError);
        data.cases = null;
      }
    } else {
      data.cases = null;
    }

    return data;
  } catch (error) {
    console.error('Error in updateLawyerAppointmentStatus:', error);
    throw error;
  }
};

export const getLawyerAppointmentStats = async (lawyerId: number) => {
  try {
    const { data, error } = await supabase
      .from('appointments')
      .select('status, appointment_date')
      .eq('lawyer_id', lawyerId);

    if (error) throw error;

    const today = new Date().toISOString().split('T')[0];
    const stats = {
      pending: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
      today: 0,
    };

    (data || []).forEach((apt: any) => {
      if (apt.status) stats[apt.status as keyof typeof stats] = (stats[apt.status as keyof typeof stats] || 0) + 1;
      if (apt.appointment_date === today) stats.today += 1;
    });

    return stats;
  } catch (error) {
    console.error('Error in getLawyerAppointmentStats:', error);
    return { pending: 0, confirmed: 0, completed: 0, cancelled: 0, today: 0 };
  }
};
