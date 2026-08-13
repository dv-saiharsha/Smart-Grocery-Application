import { supabase } from '../lib/supabase'

const requireUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new Error('You must be signed in to do that')
  return user
}

export const wishlistService = {
  async getWishlist() {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('wishlist_items')
      .select(`
        id, product_id, created_at,
        products:product_id ( id, name, slug, price, original_price, image_url, stock, unit, rating )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data ?? []
  },

  async add(productId) {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('wishlist_items')
      .upsert({ user_id: user.id, product_id: productId }, { onConflict: 'user_id,product_id' })
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },

  async remove(productId) {
    const user = await requireUser()

    const { error } = await supabase
      .from('wishlist_items')
      .delete()
      .eq('user_id', user.id)
      .eq('product_id', productId)

    if (error) throw new Error(error.message)
  },
}

export const pantryService = {
  async getPantry() {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('pantry_items')
      .select('*')
      .eq('user_id', user.id)
      .order('expires_at', { nullsFirst: false })

    if (error) throw new Error(error.message)
    return data ?? []
  },

  async addItem({ name, quantity, unit, product_id, expires_at, low_stock_threshold }) {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('pantry_items')
      .insert({
        user_id: user.id,
        name,
        quantity,
        unit,
        product_id: product_id ?? null,
        expires_at: expires_at ?? null,
        low_stock_threshold: low_stock_threshold ?? 1,
      })
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },

  async updateItem(id, updates) {
    const { data, error } = await supabase
      .from('pantry_items')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },

  async removeItem(id) {
    const { error } = await supabase.from('pantry_items').delete().eq('id', id)
    if (error) throw new Error(error.message)
  },

  // Items running low or approaching their expiry date.
  async getAlerts(days = 5) {
    const { data, error } = await supabase.rpc('get_pantry_alerts', { p_days: days })
    if (error) throw new Error(error.message)
    return data ?? []
  },
}

export const savedListService = {
  async getLists() {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('saved_lists')
      .select(`
        id, name, created_at,
        saved_list_items ( id, product_id, quantity, products:product_id ( id, name, price, image_url, unit ) )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data ?? []
  },

  async createList(name) {
    const user = await requireUser()

    const { data, error } = await supabase
      .from('saved_lists')
      .insert({ user_id: user.id, name })
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },

  async addItem(listId, productId, quantity = 1) {
    const { data, error } = await supabase
      .from('saved_list_items')
      .upsert({ list_id: listId, product_id: productId, quantity }, { onConflict: 'list_id,product_id' })
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },

  async removeItem(itemId) {
    const { error } = await supabase.from('saved_list_items').delete().eq('id', itemId)
    if (error) throw new Error(error.message)
  },

  async deleteList(listId) {
    const { error } = await supabase.from('saved_lists').delete().eq('id', listId)
    if (error) throw new Error(error.message)
  },
}
