import { supabase } from '../lib/supabase'

const requireUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new Error('You must be signed in to use your cart')
  return user
}

export const cartService = {
  async getCart() {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('cart_items')
      .select(`
        id, product_id, quantity,
        products:product_id ( id, name, slug, price, image_url, stock, unit )
      `)
      .eq('user_id', user.id)
      .order('created_at')

    if (error) throw new Error(error.message)
    return data ?? []
  },

  // The (user_id, product_id) unique constraint makes this a single round trip
  // instead of a select-then-insert-or-update dance.
  async addToCart(productId, quantity = 1) {
    const user = await requireUser()

    const { data: existing } = await supabase
      .from('cart_items')
      .select('quantity')
      .eq('user_id', user.id)
      .eq('product_id', productId)
      .maybeSingle()

    const { data, error } = await supabase
      .from('cart_items')
      .upsert(
        {
          user_id: user.id,
          product_id: productId,
          quantity: (existing?.quantity ?? 0) + quantity,
        },
        { onConflict: 'user_id,product_id' }
      )
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },

  async updateCartItem(itemId, quantity) {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('cart_items')
      .update({ quantity })
      .eq('id', itemId)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },

  async removeFromCart(itemId) {
    const user = await requireUser()

    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('id', itemId)
      .eq('user_id', user.id)

    if (error) throw new Error(error.message)
  },

  async clearCart() {
    const user = await requireUser()

    const { error } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', user.id)

    if (error) throw new Error(error.message)
  },

  // Merges the guest localStorage cart into the account cart at sign-in.
  async mergeGuestCart(guestItems = []) {
    if (!guestItems.length) return
    const user = await requireUser()

    const { data: existing } = await supabase
      .from('cart_items')
      .select('product_id, quantity')
      .eq('user_id', user.id)

    const existingByProduct = new Map((existing ?? []).map(row => [row.product_id, row.quantity]))

    const rows = guestItems.map(item => {
      const productId = item.product_id ?? item.id
      return {
        user_id: user.id,
        product_id: productId,
        quantity: (existingByProduct.get(productId) ?? 0) + item.quantity,
      }
    })

    const { error } = await supabase
      .from('cart_items')
      .upsert(rows, { onConflict: 'user_id,product_id' })

    if (error) throw new Error(error.message)
  },
}
