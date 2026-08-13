import { supabase } from '../lib/supabase'

const ORDER_WITH_ITEMS = `
  *,
  order_items (
    id, product_id, product_name, product_image, quantity, unit_price, total_price
  )
`

const requireUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new Error('You must be signed in to do that')
  return user
}

export const orderService = {
  // Totals, tax, delivery fee and discount are all computed by the database in
  // place_order(); the client only says what it wants and where to send it.
  async createOrder({ items, shipping_address, billing_address, payment_method, delivery_option, promo_code, notes }) {
    const { data, error } = await supabase.rpc('place_order', {
      p_items: items.map(item => ({
        product_id: item.product_id ?? item.id,
        quantity: item.quantity,
      })),
      p_shipping_address: shipping_address,
      p_payment_method: payment_method,
      p_delivery_option: delivery_option ?? 'standard',
      p_billing_address: billing_address ?? null,
      p_promo_code: promo_code ?? null,
      p_notes: notes ?? null,
    })

    if (error) throw new Error(error.message)
    return data
  },

  async getUserOrders() {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('orders')
      .select(ORDER_WITH_ITEMS)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data ?? []
  },

  async getOrderById(id) {
    const { data, error } = await supabase
      .from('orders')
      .select(ORDER_WITH_ITEMS)
      .eq('id', id)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return data
  },

  // Pages route by order_number, so look-ups accept either identifier.
  async getOrderByNumber(orderNumber) {
    const { data, error } = await supabase
      .from('orders')
      .select(ORDER_WITH_ITEMS)
      .eq('order_number', orderNumber)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return data
  },

  async cancelOrder(id) {
    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },

  async trackOrder(orderNumber) {
    const order = await this.getOrderByNumber(orderNumber)
    if (!order) throw new Error('Order not found')

    const { data: events, error } = await supabase
      .from('order_tracking_events')
      .select('id, status, description, location, occurred_at')
      .eq('order_id', order.id)
      .order('occurred_at', { ascending: true })

    if (error) throw new Error(error.message)
    return { ...order, tracking: events ?? [] }
  },

  async rateOrder(orderId, { rating, feedback }) {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('order_reviews')
      .upsert(
        { order_id: orderId, user_id: user.id, rating, feedback },
        { onConflict: 'order_id' }
      )
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },

  async reportIssue(orderId, { issue_type, description }) {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('order_issues')
      .insert({ order_id: orderId, user_id: user.id, issue_type, description })
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },
}
