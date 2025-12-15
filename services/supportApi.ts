import { supabase } from '../lib/supabase';

interface TicketData {
  user_id?: number | null;
  lawyer_id?: number | null;
  submitter_type: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
}

export const getSupportTickets = async (userType: string, userId: number) => {
  let query = supabase
    .from('support_tickets')
    .select('*')
    .order('created_at', { ascending: false });

  if (userType === 'client') {
    query = query.eq('user_id', userId);
  } else if (userType === 'lawyer') {
    query = query.eq('lawyer_id', userId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
};

export const createSupportTicket = async (ticketData: TicketData) => {
  const { error } = await supabase
    .from('support_tickets')
    .insert([ticketData]);

  if (error) throw error;
  return { success: true };
};

export const updateTicketStatus = async (ticketId: number, status: string, adminResponse: string) => {
  const { error } = await supabase
    .from('support_tickets')
    .update({
      status,
      admin_response: adminResponse,
      updated_at: new Date()
    })
    .eq('ticket_id', ticketId);

  if (error) throw error;
  return { success: true };
};

export const addReplyToTicket = async (
  ticketId: number,
  senderType: string,
  senderId: number,
  senderName: string,
  message: string
) => {
  const { data: ticket, error: fetchError } = await supabase
    .from('support_tickets')
    .select('replies, user_id, lawyer_id, submitter_type, subject')
    .eq('ticket_id', ticketId)
    .single();

  if (fetchError) throw fetchError;

  const newReply = {
    sender_type: senderType,
    sender_id: senderId,
    sender_name: senderName,
    message: message,
    created_at: new Date().toISOString()
  };

  const updatedReplies = [...(ticket.replies || []), newReply];

  const { error: updateError } = await supabase
    .from('support_tickets')
    .update({
      replies: updatedReplies,
      updated_at: new Date()
    })
    .eq('ticket_id', ticketId);

  if (updateError) throw updateError;

  if (senderType === 'admin') {
    const recipientId = ticket.submitter_type === 'client' ? ticket.user_id : ticket.lawyer_id;
    const recipientType = ticket.submitter_type;

    await supabase.from('notifications').insert([{
      user_id: recipientId,
      user_type: recipientType,
      title: 'رد جديد على تذكرة الدعم الفني',
      message: `تلقيت رداً جديداً من ${senderName} على تذكرة: ${ticket.subject}`,
      type: 'support_reply',
      related_id: ticketId,
      related_type: 'support_ticket',
      is_read: false
    }]);
  }

  return { success: true };
};
