import { supabase } from '../lib/supabase'

const PRODUCT_FIELDS = `
  id, slug, name, description, price, original_price, image_url,
  unit, stock, is_organic, is_featured, dietary_tags, rating, reviews_count,
  category_id, categories:category_id ( id, slug, name )
`

// Single normalization point: every consumer gets camelCase `imageUrl`/`originalPrice`
// plus the raw snake_case row, so pages never have to guess which convention won.
const normalizeProduct = (row) => ({
  ...row,
  price: parseFloat(row.price),
  originalPrice: row.original_price != null ? parseFloat(row.original_price) : null,
  imageUrl: row.image_url,
  image: row.image_url,
  category: row.categories?.slug ?? null,
  categoryName: row.categories?.name ?? null,
  rating: parseFloat(row.rating ?? 0),
  reviews: row.reviews_count ?? 0,
  reviewsCount: row.reviews_count ?? 0,
  inStock: (row.stock ?? 0) > 0,
})

export const productService = {
  async getAllProducts(params = {}) {
    let query = supabase.from('products').select(PRODUCT_FIELDS)

    if (params.category && params.category !== 'all') {
      const { data: category } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', params.category)
        .maybeSingle()

      if (!category) return []
      query = query.eq('category_id', category.id)
    }

    if (params.is_featured) query = query.eq('is_featured', true)
    if (params.is_organic) query = query.eq('is_organic', true)
    if (params.in_stock) query = query.gt('stock', 0)
    if (params.dietary_tags?.length) query = query.contains('dietary_tags', params.dietary_tags)
    if (params.min_price != null) query = query.gte('price', params.min_price)
    if (params.max_price != null) query = query.lte('price', params.max_price)
    if (params.search) query = query.ilike('name', `%${params.search}%`)

    const sortColumn = params.sort_by ?? 'created_at'
    query = query.order(sortColumn, { ascending: params.sort_order !== 'desc' })

    if (params.limit) {
      const offset = params.offset ?? 0
      query = query.range(offset, offset + params.limit - 1)
    }

    const { data, error } = await query
    if (error) throw new Error(error.message)
    return (data ?? []).map(normalizeProduct)
  },

  async getProductById(id) {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_FIELDS)
      .eq('id', id)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return data ? normalizeProduct(data) : null
  },

  async getProductBySlug(slug) {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_FIELDS)
      .eq('slug', slug)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return data ? normalizeProduct(data) : null
  },

  async searchProducts(query, filters = {}) {
    return this.getAllProducts({ ...filters, search: query })
  },

  async getProductsByCategory(category) {
    return this.getAllProducts({ category })
  },

  async getFeaturedProducts(limit = 8) {
    return this.getAllProducts({ is_featured: true, limit })
  },

  async getRecommendedProducts(limit = 8) {
    const { data, error } = await supabase.rpc('get_recommended_products', { p_limit: limit })
    if (error) throw new Error(error.message)
    return (data ?? []).map(normalizeProduct)
  },

  async getCategories() {
    const { data, error } = await supabase
      .from('categories')
      .select('id, slug, name, description, image_url')
      .order('name')

    if (error) throw new Error(error.message)
    return data ?? []
  },

  async getProductReviews(productId) {
    const { data, error } = await supabase
      .from('product_reviews')
      .select('id, rating, comment, reviewer_name, created_at, user_id')
      .eq('product_id', productId)
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data ?? []
  },

  async addReview(productId, { rating, comment }) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('You must be signed in to leave a review')

    const { data, error } = await supabase
      .from('product_reviews')
      .upsert(
        { product_id: productId, user_id: user.id, rating, comment },
        { onConflict: 'product_id,user_id' }
      )
      .select()
      .single()

    if (error) throw new Error(error.message)
    return data
  },
}
