import { supabase } from '../lib/supabase'

export const cartService = {
  async getCart() {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to view cart')
      }
      
      const { data, error } = await supabase
        .from('cart_items')
        .select(`
          *,
          products:product_id (
            id,
            name,
            slug,
            price,
            image_url,
            stock,
            unit
          )
        `)
        .eq('user_id', user.id)
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch cart')
    }
  },

  async addToCart(productId, quantity = 1) {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to add items to cart')
      }
      
      // Check if item already exists in cart
      const { data: existingItem } = await supabase
        .from('cart_items')
        .select('*')
        .eq('user_id', user.id)
        .eq('product_id', productId)
        .single()
      
      if (existingItem) {
        // Update quantity
        const { data, error } = await supabase
          .from('cart_items')
          .update({ quantity: existingItem.quantity + quantity })
          .eq('id', existingItem.id)
          .select()
          .single()
        
        if (error) throw error
        return data
      } else {
        // Insert new item
        const { data, error } = await supabase
          .from('cart_items')
          .insert([{
            user_id: user.id,
            product_id: productId,
            quantity
          }])
          .select()
          .single()
        
        if (error) throw error
        return data
      }
    } catch (error) {
      throw new Error(error.message || 'Failed to add to cart')
    }
  },

  async updateCartItem(itemId, quantity) {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to update cart')
      }
      
      const { data, error } = await supabase
        .from('cart_items')
        .update({ quantity })
        .eq('id', itemId)
        .eq('user_id', user.id)
        .select()
        .single()
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to update cart item')
    }
  },

  async removeFromCart(itemId) {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to remove items from cart')
      }
      
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('id', itemId)
        .eq('user_id', user.id)
      
      if (error) throw error
      return { success: true }
    } catch (error) {
      throw new Error(error.message || 'Failed to remove from cart')
    }
  },

  async clearCart() {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to clear cart')
      }
      
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)
      
      if (error) throw error
      return { success: true }
    } catch (error) {
      throw new Error(error.message || 'Failed to clear cart')
    }
  }
}
