import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { productService } from '../services/productService'
import { wishlistService } from '../services/smartListService'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui/use-toast'
import { Search, Filter, ShoppingBag, Heart, Star, Minus, Plus, Loader2 } from 'lucide-react'

const PAGE_SIZE = 60

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all')
  const [showQuantitySelector, setShowQuantitySelector] = useState({})
  const [productQuantities, setProductQuantities] = useState({})
  const [wishlistItems, setWishlistItems] = useState(new Set())
  const [addedToCart, setAddedToCart] = useState(new Set())
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([{ id: 'all', name: 'All Products' }])
  const [loading, setLoading] = useState(true)
  const { addItem } = useCart()
  const { isAuthenticated } = useAuth()
  const { toast } = useToast()

  useEffect(() => {
    if (!isAuthenticated) {
      setWishlistItems(new Set())
      return
    }
    wishlistService.getWishlist()
      .then(rows => setWishlistItems(new Set(rows.map(row => row.product_id))))
      .catch(() => setWishlistItems(new Set()))
  }, [isAuthenticated])

  useEffect(() => {
    productService.getCategories()
      .then(rows => setCategories([
        { id: 'all', name: 'All Products' },
        ...rows.map(c => ({ id: c.slug, name: c.name })),
      ]))
      .catch(error => console.error('Failed to load categories:', error))
  }, [])

  // The catalogue is far too large to ship to the browser, so the search term
  // and category filter are pushed down to Postgres and only a page comes back.
  const searchTerm = searchParams.get('search') || ''

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    const timer = setTimeout(async () => {
      try {
        const rows = await productService.getAllProducts({
          category: selectedCategory,
          search: searchTerm || undefined,
          limit: PAGE_SIZE,
          sort_by: 'rating',
          sort_order: 'desc',
        })
        if (cancelled) return

        const mapped = rows.map(p => ({
          id: p.id,
          name: p.name,
          brand: p.brand,
          price: p.price,
          originalPrice: p.originalPrice,
          image: p.imageUrl,
          category: p.category || 'other',
          rating: p.rating,
          reviews: p.reviews,
          inStock: p.inStock,
          unit: p.unit,
          description: p.description || p.name,
          stock: p.stock,
        }))

        setProducts(mapped)
      } catch (error) {
        if (!cancelled) {
          console.error('Error loading products:', error)
          toast({ title: 'Could not load products', description: error.message, variant: 'destructive' })
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, searchTerm ? 300 : 0)

    return () => { cancelled = true; clearTimeout(timer) }
  }, [selectedCategory, searchTerm, toast])

  const filteredProducts = products

  const handleCategoryChange = (category) => {
    setSelectedCategory(category)
    setSearchParams(prev => {
      const newParams = new URLSearchParams(prev)
      if (category !== 'all') {
        newParams.set('category', category)
      } else {
        newParams.delete('category')
      }
      return newParams
    })
  }

  const handleAddToCart = async (product) => {
    try {
      const quantity = productQuantities[product.id] || 1
      await addItem(product, quantity)
      setAddedToCart(prev => new Set([...prev, product.id]))
      toast({
        title: "Added to cart",
        description: `${product.name} (${quantity}x) added to cart`,
        className: "bg-[#2C2416] text-white border-none"
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add item",
        variant: "destructive",
      })
    }
  }

  const handleQuantityChange = (productId, change, e) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    
    const currentQty = productQuantities[productId] || 1
    const newQty = currentQty + change
    
    if (newQty < 1) {
      setShowQuantitySelector(prev => ({ ...prev, [productId]: false }))
      setProductQuantities(prev => {
        const updated = { ...prev }
        delete updated[productId]
        return updated
      })
      setAddedToCart(prev => {
        const updated = new Set(prev)
        updated.delete(productId)
        return updated
      })
      return
    }
    
    setProductQuantities(prev => ({
      ...prev,
      [productId]: Math.min(99, newQty)
    }))
  }

  const toggleWishlist = async (productId) => {
    const wasWishlisted = wishlistItems.has(productId)

    setWishlistItems(prev => {
      const next = new Set(prev)
      if (wasWishlisted) next.delete(productId)
      else next.add(productId)
      return next
    })

    if (!isAuthenticated) return

    try {
      if (wasWishlisted) await wishlistService.remove(productId)
      else await wishlistService.add(productId)
    } catch (error) {
      setWishlistItems(prev => {
        const next = new Set(prev)
        if (wasWishlisted) next.add(productId)
        else next.delete(productId)
        return next
      })
      toast({ title: 'Wishlist not saved', description: error.message, variant: 'destructive' })
    }
  }

  const initializeQuantitySelector = (productId) => {
    setShowQuantitySelector(prev => ({ ...prev, [productId]: true }))
    if (!productQuantities[productId]) {
      setProductQuantities(prev => ({ ...prev, [productId]: 1 }))
    }
  }

  return (
    <div className="min-h-screen bg-[#F5EFE7] animate-in fade-in duration-500">
      
      {/* Hero Header */}
      <div className="bg-white border-b border-[#E5DFD7] shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#C9A86A] opacity-5 rounded-bl-full transform translate-x-32 -translate-y-32"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
          <h1 className="text-4xl md:text-5xl font-bold text-[#2C2416] mb-4 tracking-tight">
            Fresh <span className="text-[#C9A86A] italic">Harvest</span>
          </h1>
          <p className="text-[#8B6F47] text-lg max-w-2xl">
            Discover our curated selection of premium organic products, sourced directly from local farmers to your table.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col lg:flex-row gap-10">
          
          {/* Enhanced Sidebar Filters */}
          <div className="lg:w-64 flex-shrink-0">
            <div className="bg-white p-6 rounded-[2rem] shadow-lg shadow-[#C9A86A]/5 sticky top-24 border border-[#E5DFD7]">
              <div className="flex items-center gap-2 mb-6">
                <Filter className="w-5 h-5 text-[#C9A86A]" />
                <h3 className="text-lg font-bold text-[#2C2416]">Categories</h3>
              </div>
              <div className="space-y-2">
                {categories.map(category => (
                  <button
                    key={category.id}
                    onClick={() => handleCategoryChange(category.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl transition-all duration-300 flex items-center justify-between group ${
                      selectedCategory === category.id
                        ? 'bg-[#2C2416] text-white shadow-md transform scale-105'
                        : 'text-gray-600 hover:bg-[#F5EFE7] hover:text-[#8B6F47]'
                    }`}
                  >
                    <span className="font-medium">{category.name}</span>
                    {selectedCategory === category.id && (
                      <div className="w-2 h-2 rounded-full bg-[#C9A86A]"></div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Product Grid */}
          <div className="flex-1">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-32">
                <Loader2 className="w-12 h-12 text-[#C9A86A] animate-spin mb-4" />
                <p className="text-[#8B6F47] font-medium">Gathering fresh items...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
                {filteredProducts.map(product => (
                  <div 
                    key={product.id}
                    onClick={() => navigate(`/products/${product.id}`)}
                    className="group bg-white rounded-[2rem] overflow-hidden border border-[#E5DFD7] hover:border-[#C9A86A]/30 shadow-sm hover:shadow-xl hover:shadow-[#C9A86A]/10 transition-all duration-500 cursor-pointer flex flex-col h-full transform hover:-translate-y-1"
                  >
                    {/* Image Area */}
                    <div className="relative h-64 overflow-hidden bg-gray-50">
                      <img 
                        src={product.image} 
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      
                      {/* Overlays */}
                      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                      {product.originalPrice && (
                        <div className="absolute top-4 left-4 bg-[#C9A86A] text-white px-3 py-1 text-xs font-bold rounded-full shadow-lg">
                          {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF
                        </div>
                      )}
                      
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleWishlist(product.id)
                        }}
                        className="absolute top-4 right-4 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all duration-300 group/heart"
                      >
                        <Heart 
                          className={`w-5 h-5 transition-colors ${
                            wishlistItems.has(product.id) 
                              ? 'fill-red-500 text-red-500' 
                              : 'text-gray-400 group-hover/heart:text-red-500'
                          }`} 
                        />
                      </button>
                    </div>

                    {/* Content Area */}
                    <div className="p-6 flex flex-col flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-[#2C2416] text-lg line-clamp-1 group-hover:text-[#C9A86A] transition-colors">
                          {product.name}
                        </h3>
                        <div className="flex items-center gap-1 bg-[#F5EFE7] px-2 py-1 rounded-lg">
                          <Star className="w-3 h-3 fill-[#C9A86A] text-[#C9A86A]" />
                          <span className="text-xs font-bold text-[#8B6F47]">{product.rating}</span>
                        </div>
                      </div>

                      <p className="text-gray-500 text-sm mb-4 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>

                      <div className="mt-auto space-y-4">
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-bold text-[#2C2416]">₹{product.price.toFixed(2)}</span>
                          {product.originalPrice && (
                            <span className="text-sm text-gray-400 line-through">₹{product.originalPrice.toFixed(2)}</span>
                          )}
                          <span className="text-xs text-[#8B6F47] font-medium">/ {product.unit}</span>
                        </div>

                        {/* Smart Action Button */}
                        <div onClick={e => e.stopPropagation()}>
                          {!product.inStock ? (
                            <button disabled className="w-full py-3 bg-gray-100 text-gray-400 font-medium rounded-xl text-sm">
                              Out of Stock
                            </button>
                          ) : !showQuantitySelector[product.id] ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                initializeQuantitySelector(product.id)
                              }}
                              className="w-full py-3 bg-[#2C2416] text-white font-medium rounded-xl text-sm shadow-md shadow-[#2C2416]/20 hover:bg-[#8B6F47] transition-all duration-300 flex items-center justify-center gap-2 group/btn"
                            >
                              <ShoppingBag className="w-4 h-4 transition-transform group-hover/btn:-translate-y-0.5" />
                              Add to Cart
                            </button>
                          ) : (
                            <div className="flex items-center justify-between p-1 bg-[#F5EFE7] rounded-xl border border-[#C9A86A]/20">
                              <button
                                onClick={(e) => handleQuantityChange(product.id, -1, e)}
                                className="w-10 h-10 flex items-center justify-center bg-white rounded-lg shadow-sm text-[#2C2416] hover:bg-[#C9A86A] hover:text-white transition-colors"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              
                              <span className="font-bold text-[#2C2416] w-8 text-center">
                                {productQuantities[product.id] || 1}
                              </span>
                              
                              <button
                                onClick={(e) => handleQuantityChange(product.id, 1, e)}
                                className="w-10 h-10 flex items-center justify-center bg-white rounded-lg shadow-sm text-[#2C2416] hover:bg-[#C9A86A] hover:text-white transition-colors"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                              
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleAddToCart(product)
                                }}
                                className={`ml-2 px-4 h-10 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                                  addedToCart.has(product.id)
                                    ? 'bg-green-600 text-white'
                                    : 'bg-[#2C2416] text-white hover:bg-[#8B6F47]'
                                }`}
                              >
                                {addedToCart.has(product.id) ? '✓' : 'Add'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {/* Empty State */}
            {!loading && filteredProducts.length === 0 && (
              <div className="text-center py-20 bg-white rounded-[2rem] border border-dashed border-gray-300">
                <Search className="w-16 h-16 text-[#E5DFD7] mx-auto mb-4" />
                <h3 className="text-xl font-bold text-[#2C2416] mb-2">No products found</h3>
                <p className="text-gray-500 mb-6">Try adjusting your filters or search terms</p>
                <button
                  onClick={() => {
                    setSelectedCategory('all')
                    setSearchParams({})
                  }}
                  className="px-6 py-2 bg-[#F5EFE7] text-[#8B6F47] font-medium rounded-full hover:bg-[#E5DFD7] transition-colors"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Products
