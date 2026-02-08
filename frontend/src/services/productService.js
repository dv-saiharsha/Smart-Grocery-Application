import { supabase } from '../lib/supabase'

export const productService = {
  async getAllProducts(params = {}) {
    try {
      let query = supabase
        .from('products')
        .select(`
          *,
          categories:category_id (
            id,
            name,
            slug
          )
        `)
      
      // Apply filters
      if (params.category) {
        query = query.eq('categories.slug', params.category)
      }
      
      if (params.is_featured) {
        query = query.eq('is_featured', true)
      }
      
      if (params.is_organic) {
        query = query.eq('is_organic', true)
      }
      
      if (params.min_price) {
        query = query.gte('price', params.min_price)
      }
      
      if (params.max_price) {
        query = query.lte('price', params.max_price)
      }
      
      // Apply sorting
      const sortBy = params.sort_by || 'created_at'
      const sortOrder = params.sort_order || 'desc'
      query = query.order(sortBy, { ascending: sortOrder === 'asc' })
      
      // Apply pagination
      if (params.limit) {
        query = query.limit(params.limit)
      }
      
      if (params.offset) {
        query = query.range(params.offset, params.offset + (params.limit || 10) - 1)
      }
      
      const { data, error } = await query
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch products')
    }
  },

  async getProductById(id) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          categories:category_id (
            id,
            name,
            slug,
            icon
          )
        `)
        .eq('id', id)
        .single()
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch product')
    }
  },

  async searchProducts(query, filters = {}) {
    try {
      let supabaseQuery = supabase
        .from('products')
        .select(`
          *,
          categories:category_id (
            id,
            name,
            slug
          )
        `)
      
      // Search by name or description
      if (query) {
        supabaseQuery = supabaseQuery.or(`name.ilike.%${query}%,description.ilike.%${query}%`)
      }
      
      // Apply additional filters
      if (filters.category) {
        supabaseQuery = supabaseQuery.eq('categories.slug', filters.category)
      }
      
      if (filters.min_price) {
        supabaseQuery = supabaseQuery.gte('price', filters.min_price)
      }
      
      if (filters.max_price) {
        supabaseQuery = supabaseQuery.lte('price', filters.max_price)
      }
      
      const { data, error } = await supabaseQuery
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to search products')
    }
  },

  async getProductsByCategory(category) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          categories:category_id!inner (
            id,
            name,
            slug
          )
        `)
        .eq('categories.slug', category)
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch products by category')
    }
  },

  async getCategories() {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name')
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch categories')
    }
  },

  async getFeaturedProducts() {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          categories:category_id (
            id,
            name,
            slug
          )
        `)
        .eq('is_featured', true)
        .limit(8)
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch featured products')
    }
  },

  async getProductReviews(productId) {
    try {
      const { data, error } = await supabase
        .from('product_reviews')
        .select(`
          *,
          users:user_id (
            id,
            name,
            avatar
          )
        `)
        .eq('product_id', productId)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to fetch product reviews')
    }
  },

  async addReview(productId, reviewData) {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to add a review')
      }
      
      const { data, error } = await supabase
        .from('product_reviews')
        .insert([{
          product_id: productId,
          user_id: user.id,
          rating: reviewData.rating,
          comment: reviewData.comment,
          images: reviewData.images || []
        }])
        .select()
        .single()
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Failed to add review')
    }
  }
}