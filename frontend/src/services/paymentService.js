import { supabase } from '../lib/supabase'

// Payment confirmation runs in the process-payment Edge Function: the orders
// table refuses client-side writes to payment_status, so the charge and the
// status flip both happen server-side with the amount read from the order row.
export const paymentService = {
  async confirmPayment(orderId, paymentMethodId = null) {
    const { data, error } = await supabase.functions.invoke('process-payment', {
      body: { order_id: orderId, payment_method_id: paymentMethodId },
    })

    if (error) {
      const message = await extractFunctionError(error)
      throw new Error(message)
    }
    if (data?.error) throw new Error(data.error)

    return data
  },

  async getPaymentHistory() {
    const { data, error } = await supabase
      .from('orders')
      .select('id, order_number, total_amount, payment_method, payment_status, created_at')
      .neq('payment_status', 'pending')
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data ?? []
  },
}

// Edge Function errors carry their JSON body on the response, not in error.message.
const extractFunctionError = async (error) => {
  try {
    const body = await error.context?.json()
    if (body?.error) return body.error
  } catch {
    // Non-JSON response — fall through to the generic message.
  }
  return error.message || 'Payment failed'
}
