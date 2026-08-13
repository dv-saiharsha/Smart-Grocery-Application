import { supabase } from '../lib/supabase'

// Delivery pricing and tax rate come from the database so the cart page, the
// checkout page and place_order() can never disagree about the total.
export const checkoutService = {
  async getDeliveryOptions() {
    const { data, error } = await supabase
      .from('delivery_options')
      .select('id, name, description, price')
      .eq('is_active', true)
      .order('sort_order')

    if (error) throw new Error(error.message)
    return (data ?? []).map(option => ({ ...option, price: parseFloat(option.price) }))
  },

  async getStoreSettings() {
    const { data, error } = await supabase
      .from('store_settings')
      .select('tax_rate, currency, free_delivery_threshold')
      .maybeSingle()

    if (error) throw new Error(error.message)
    return {
      taxRate: parseFloat(data?.tax_rate ?? 0.08),
      currency: data?.currency ?? 'INR',
      freeDeliveryThreshold: data?.free_delivery_threshold != null
        ? parseFloat(data.free_delivery_threshold)
        : null,
    }
  },

  // Discount rules live server-side; the client only learns the resulting amount.
  async validatePromoCode(code, subtotal) {
    const { data, error } = await supabase.rpc('validate_promo_code', {
      p_code: code,
      p_subtotal: subtotal,
    })

    if (error) throw new Error(error.message)
    const result = Array.isArray(data) ? data[0] : data
    return {
      valid: result?.valid ?? false,
      code: result?.code ?? code,
      discountAmount: parseFloat(result?.discount_amount ?? 0),
      message: result?.message ?? 'Invalid promo code',
    }
  },
}
