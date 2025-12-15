import { supabase } from '../lib/supabase';

export interface Invoice {
  invoice_id: number;
  invoice_number: string;
  lawyer_id: number;
  client_id: number;
  case_id?: number;
  appointment_id?: number;
  issue_date: string;
  due_date: string;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  currency: string;
  notes?: string;
  terms_conditions?: string;
  cancellation_reason?: string;
  created_at: string;
  updated_at: string;
  client?: any;
  items?: InvoiceItem[];
}

export interface InvoiceItem {
  item_id?: number;
  invoice_id?: number;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface InvoiceStats {
  paid: number;
  pending: number;
  overdue: number;
  cancelled: number;
  paidAmount: number;
  pendingAmount: number;
  overdueAmount: number;
  periodTotal: number;
  periodPaidAmount: number;
}

/**
 * Generate a new invoice number
 */
export const generateInvoiceNumber = async () => {
  try {
    const { data, error } = await supabase.rpc('generate_invoice_number');
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error generating invoice number:', error);
    // Fallback: generate manually
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return { data: `INV-${timestamp}-${random}`, error: null };
  }
};

/**
 * Create a new invoice with items
 */
export const createInvoice = async (invoiceData: any, items: InvoiceItem[]) => {
  try {
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .insert([invoiceData])
      .select()
      .single();

    if (invoiceError) throw invoiceError;

    const itemsWithInvoiceId = items.map((item) => ({
      ...item,
      invoice_id: invoice.invoice_id,
    }));

    const { data: invoiceItems, error: itemsError } = await supabase
      .from('invoice_items')
      .insert(itemsWithInvoiceId)
      .select();

    if (itemsError) throw itemsError;

    return {
      data: { ...invoice, items: invoiceItems },
      error: null,
    };
  } catch (error) {
    console.error('Error creating invoice:', error);
    return { data: null, error };
  }
};

/**
 * Get all invoices for a lawyer
 */
export const getLawyerInvoices = async (lawyerId: number, filters: any = {}) => {
  try {
    let query = supabase
      .from('invoices')
      .select(
        `
        *,
        client:users!invoices_client_id_fkey(user_id, first_name, last_name, email, phone),
        items:invoice_items(*)
      `
      )
      .eq('lawyer_id', lawyerId)
      .order('created_at', { ascending: false });

    if (filters.status) {
      query = query.eq('status', filters.status);
    }
    if (filters.fromDate) {
      query = query.gte('issue_date', filters.fromDate);
    }
    if (filters.toDate) {
      query = query.lte('issue_date', filters.toDate);
    }

    const { data, error } = await query;

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error fetching lawyer invoices:', error);
    return { data: null, error };
  }
};

/**
 * Get invoice statistics
 */
export const getInvoiceStats = async (lawyerId: number, period: string = 'month'): Promise<InvoiceStats> => {
  try {
    const { data, error } = await supabase
      .from('invoices')
      .select('status, total_amount, issue_date, due_date')
      .eq('lawyer_id', lawyerId);

    if (error) throw error;

    const now = new Date();
    const stats: InvoiceStats = {
      paid: 0,
      pending: 0,
      overdue: 0,
      cancelled: 0,
      paidAmount: 0,
      pendingAmount: 0,
      overdueAmount: 0,
      periodTotal: 0,
      periodPaidAmount: 0,
    };

    data?.forEach((invoice: any) => {
      const dueDate = new Date(invoice.due_date);
      const issueDate = new Date(invoice.issue_date);

      // Count by status
      if (invoice.status === 'paid') {
        stats.paid++;
        stats.paidAmount += invoice.total_amount;
      } else if (invoice.status === 'pending') {
        if (dueDate < now) {
          stats.overdue++;
          stats.overdueAmount += invoice.total_amount;
        } else {
          stats.pending++;
          stats.pendingAmount += invoice.total_amount;
        }
      } else if (invoice.status === 'cancelled') {
        stats.cancelled++;
      }

      // Period stats (this month)
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      if (issueDate >= monthStart) {
        stats.periodTotal++;
        if (invoice.status === 'paid') {
          stats.periodPaidAmount += invoice.total_amount;
        }
      }
    });

    return stats;
  } catch (error) {
    console.error('Error fetching invoice stats:', error);
    return {
      paid: 0,
      pending: 0,
      overdue: 0,
      cancelled: 0,
      paidAmount: 0,
      pendingAmount: 0,
      overdueAmount: 0,
      periodTotal: 0,
      periodPaidAmount: 0,
    };
  }
};

/**
 * Update invoice
 */
export const updateInvoice = async (invoiceId: number, updates: any, items?: InvoiceItem[]) => {
  try {
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .update(updates)
      .eq('invoice_id', invoiceId)
      .select()
      .single();

    if (invoiceError) throw invoiceError;

    if (items) {
      // Delete old items
      await supabase.from('invoice_items').delete().eq('invoice_id', invoiceId);

      // Insert new items
      const itemsWithInvoiceId = items.map((item) => ({
        ...item,
        invoice_id: invoiceId,
      }));

      await supabase.from('invoice_items').insert(itemsWithInvoiceId);
    }

    return { data: invoice, error: null };
  } catch (error) {
    console.error('Error updating invoice:', error);
    return { data: null, error };
  }
};

/**
 * Delete invoice
 */
export const deleteInvoice = async (invoiceId: number) => {
  try {
    // Delete items first
    await supabase.from('invoice_items').delete().eq('invoice_id', invoiceId);

    // Delete invoice
    const { error } = await supabase.from('invoices').delete().eq('invoice_id', invoiceId);

    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('Error deleting invoice:', error);
    return { error };
  }
};

/**
 * Cancel invoice
 */
export const cancelInvoice = async (invoiceId: number, reason: string) => {
  try {
    const { data, error } = await supabase
      .from('invoices')
      .update({
        status: 'cancelled',
        cancellation_reason: reason,
        updated_at: new Date().toISOString(),
      })
      .eq('invoice_id', invoiceId)
      .select()
      .single();

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('Error cancelling invoice:', error);
    return { data: null, error };
  }
};

/**
 * Format currency
 */
export const formatCurrency = (amount: number, currency: string = 'ILS') => {
  return `${currency} ${amount.toFixed(2)}`;
};
