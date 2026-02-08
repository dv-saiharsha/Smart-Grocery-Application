import { supabase } from '../lib/supabase'

export const orderService = {
  async createOrder(orderData) {
    try {
      console.log('OrderService: Starting order creation...')
      
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        console.error('OrderService: User authentication failed', userError)
        throw new Error('You must be logged in to create an order')
      }
      
      console.log('OrderService: User authenticated:', user.id)
      
      // Generate order number
      const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 10000)}`
      console.log('OrderService: Generated order number:', orderNumber)
      
      // Prepare order record
      const orderRecord = {
        order_number: orderNumber,
        user_id: user.id,
        status: 'pending',
        total_amount: orderData.total_amount,
        subtotal: orderData.subtotal,
        tax_amount: orderData.tax_amount || 0,
        delivery_fee: orderData.delivery_fee || 0,
        discount_amount: orderData.discount_amount || 0,
        payment_method: orderData.payment_method,
        payment_status: 'pending',
        shipping_address: orderData.shipping_address,
        billing_address: orderData.billing_address || orderData.shipping_address,
        notes: orderData.notes || null,
        estimated_delivery_date: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString() // 4 hours from now
      }
      
      console.log('OrderService: Inserting order into database...')
      
      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([orderRecord])
        .select()
        .single()
      
      if (orderError) {
        console.error('OrderService: Order insertion failed', orderError)
        throw orderError
      }
      
      if (!order || !order.id) {
        console.error('OrderService: Order created but no data returned')
        throw new Error('Order creation failed - no order data returned')
      }
      
      console.log('OrderService: Order inserted successfully')
      console.log('OrderService: Order ID:', order.id)
      console.log('OrderService: Order Number:', order.order_number)
      
      // Create order items
      if (orderData.items && orderData.items.length > 0) {
        console.log(`OrderService: Inserting ${orderData.items.length} order items...`)
        
        const orderItems = orderData.items.map(item => ({
          order_id: order.id,
          product_id: item.product_id,
          product_name: item.product_name,
          product_image: item.product_image,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.quantity * item.unit_price
        }))
        
        const { data: insertedItems, error: itemsError } = await supabase
          .from('order_items')
          .insert(orderItems)
          .select()
        
        if (itemsError) {
          console.error('OrderService: Order items insertion failed', itemsError)
          // Try to delete the order if items failed
          await supabase.from('orders').delete().eq('id', order.id)
          throw new Error('Failed to create order items: ' + itemsError.message)
        }
        
        console.log('OrderService: Order items inserted successfully:', insertedItems?.length || 0)
      }
      
      console.log('OrderService: ✅ Order creation complete')
      return order
      
    } catch (error) {
      console.error('OrderService: Error in createOrder:', error)
      throw new Error(error.message || 'Failed to create order')
    }
  },

  async getUserOrders() {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to view orders')
      }
      
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            *,
            products:product_id (
              id,
              name,
              image_url
            )
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch orders')
    }
  },

  async getOrderById(id) {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to view order details')
      }
      
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            *,
            products:product_id (
              id,
              name,
              image_url,
              slug
            )
          )
        `)
        .eq('id', id)
        .eq('user_id', user.id)
        .single()
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch order')
    }
  },

  async updateOrderStatus(id, status) {
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', id)
        .select()
        .single()
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to update order status')
    }
  },

  async cancelOrder(id) {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to cancel an order')
      }
      
      const { data, error } = await supabase
        .from('orders')
        .update({ 
          status: 'cancelled',
          payment_status: 'refunded'
        })
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single()
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to cancel order')
    }
  },

  async trackOrder(id) {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to track an order')
      }
      
      const { data, error } = await supabase
        .from('orders')
        .select('id, order_number, status, tracking_number, estimated_delivery_date, created_at, updated_at')
        .eq('id', id)
        .eq('user_id', user.id)
        .single()
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to track order')
    }
  }
}