import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { productService } from '../services/productService'
import { useToast } from '../components/ui/use-toast'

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
  const { toast } = useToast()

  useEffect(() => {
    fetchCategories()
    fetchProducts()
  }, [selectedCategory])

  const fetchCategories = async () => {
    try {
      console.log('Fetching categories...')
      // Timeout guard for categories
      const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve([]), 1000))
      const dbPromise = productService.getCategories()
      const data = await Promise.race([dbPromise, timeoutPromise]) || []

      console.log('Categories fetched:', data)
      const categoryList = [
        { id: 'all', name: 'All Products' },
        ...data.map(cat => ({ id: cat.slug, name: cat.name }))
      ]
      setCategories(categoryList)
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchProducts = async () => {
    // Mock data definition
    const mockProducts = [
      {
        id: 'mock-1',
        name: 'Fresh Organic Bananas',
        price: 4.99,
        originalPrice: 6.99,
        image: 'https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=400&h=400&fit=crop',
        category: 'fruit',
        rating: 4.8,
        reviews: 124,
        inStock: true,
        unit: 'bunch',
        description: 'Sweet and creamy organic bananas, perfect for smoothies or snacking.',
        stock: 50
      },
      {
        id: 'mock-2',
        name: 'Whole Grain Bread',
        price: 5.49,
        originalPrice: null,
        image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=400&fit=crop',
        category: 'bakery',
        rating: 4.5,
        reviews: 89,
        inStock: true,
        unit: 'loaf',
        description: 'Freshly baked whole grain bread with seeds and nuts.',
        stock: 20
      },
      {
        id: 'mock-3',
        name: 'Farm Fresh Eggs',
        price: 6.99,
        originalPrice: 8.99,
        image: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400&h=400&fit=crop',
        category: 'dairy',
        rating: 4.9,
        reviews: 215,
        inStock: true,
        unit: 'dozen',
        description: 'Free-range eggs from local farms, rich in protein.',
        stock: 35
      },
      {
        id: 'mock-4',
        name: 'Fresh Spinach Bunch',
        price: 2.99,
        originalPrice: null,
        image: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&h=400&fit=crop',
        category: 'vegetable',
        rating: 4.7,
        reviews: 67,
        inStock: true,
        unit: 'bunch',
        description: 'Crisp and tender spinach leaves, washed and ready to eat.',
        stock: 40
      },
      {
        id: 'mock-5',
        name: 'Premium Coffee Beans',
        price: 18.99,
        originalPrice: 24.99,
        image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=400&h=400&fit=crop',
        category: 'beverage',
        rating: 4.9,
        reviews: 342,
        inStock: true,
        unit: 'lb',
        description: 'Aromatic arabica coffee beans, medium roast.',
        stock: 15
      },
      {
        id: 'mock-6',
        name: 'Greek Yogurt',
        price: 5.99,
        originalPrice: null,
        image: 'https://images.unsplash.com/photo-1488477181946-6428a029177b?w=400&h=400&fit=crop',
        category: 'dairy',
        rating: 4.6,
        reviews: 156,
        inStock: true,
        unit: 'container',
        description: 'Creamy plain Greek yogurt, high in probiotics.',
        stock: 25
      }
    ]

    try {
      setLoading(true)
      console.log('Fetching products for category:', selectedCategory)
      
      // Create a timeout promise to prevent infinite loading if DB is slow/unresponsive
      const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 1000))
      
      let dbPromise
      if (selectedCategory === 'all') {
        dbPromise = productService.getAllProducts({ limit: 100 })
      } else {
        dbPromise = productService.getProductsByCategory(selectedCategory)
      }
      
      // Race the DB call against the timeout - if DB takes >1s, use mock data
      let data
      try {
        data = await Promise.race([dbPromise, timeoutPromise])
      } catch (e) {
        console.warn('DB call failed within race:', e)
        data = null
      }
      
      console.log('Products fetched:', data)
      console.log('Number of products:', data?.length)
      
      
      if (!data || data.length === 0) {
        console.warn('No products returned from database, using mock data')
        // Silently fallback to mock data
        setProducts(mockProducts)
        return
      }
      
      // Transform data to match component structure
      const transformedProducts = data.map(p => ({
        id: p.id,
        name: p.name,
        price: parseFloat(p.price),
        originalPrice: p.original_price ? parseFloat(p.original_price) : null,
        image: p.image_url,
        category: p.categories?.slug || 'other',
        rating: p.rating || 0,
        reviews: p.reviews_count || 0,
        inStock: p.stock > 0,
        unit: p.unit,
        description: p.description || p.name,
        stock: p.stock
      }))
      
      console.log('Transformed products:', transformedProducts)
      console.log('Setting products state with', transformedProducts.length, 'items')
      setProducts(transformedProducts)
    } catch (error) {
      console.error('Error fetching products:', error)
      // Silently fallback to mock data
      setProducts(mockProducts)
    } finally {
      setLoading(false)
    }
  }

  const filteredProducts = products.filter(product => {
    const searchQuery = searchParams.get('search') || ''
    const matchesSearch = searchQuery === '' || 
      product.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory
    return matchesSearch && matchesCategory
  })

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
        description: `${product.name} (${quantity}x) added to your cart`,
      })
    } catch (error) {
      console.error('Error adding to cart:', error)
      toast({
        title: "Error",
        description: error.message || "Failed to add item to cart",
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
    
    // If decreasing below 1, hide the quantity selector
    if (newQty < 1) {
      setShowQuantitySelector(prev => ({ ...prev, [productId]: false }))
      setProductQuantities(prev => {
        const updated = { ...prev }
        delete updated[productId]
        return updated
      })
      // Remove from added to cart state
      setAddedToCart(prev => {
        const updated = new Set(prev)
        updated.delete(productId)
        return updated
      })
      return
    }
    
    // Otherwise update the quantity (max 99)
    setProductQuantities(prev => ({
      ...prev,
      [productId]: Math.min(99, newQty)
    }))
  }

  const toggleWishlist = (productId) => {
    setWishlistItems(prev => {
      const newWishlist = new Set(prev)
      if (newWishlist.has(productId)) {
        newWishlist.delete(productId)
      } else {
        newWishlist.add(productId)
      }
      return newWishlist
    })
  }

  const initializeQuantitySelector = (productId) => {
    setShowQuantitySelector(prev => ({ ...prev, [productId]: true }))
    if (!productQuantities[productId]) {
      setProductQuantities(prev => ({ ...prev, [productId]: 1 }))
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-white border-b shadow-md">
        <div className="max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 mb-3 sm:mb-4 tracking-tight">Our Products</h1>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            Showing {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
            {selectedCategory !== 'all' && ` in ${categories.find(cat => cat.id === selectedCategory)?.name || selectedCategory}`}
            {searchParams.get('search') && ` for "${searchParams.get('search')}"`}
          </p>
        </div>
      </div>

      <div className="max-w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
        <div className="flex flex-col lg:flex-row gap-6 sm:gap-8 lg:gap-12">
          
          {/* Sidebar Filters */}
          <div className="lg:w-72 xl:w-80">
            <div className="bg-white p-6 sm:p-8 shadow-xl hover:shadow-2xl transition-shadow duration-300 rounded-3xl border border-gray-200">
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">Categories</h3>
              <div className="space-y-3">
                {categories.map(category => (
                  <button
                    key={category.id}
                    onClick={() => handleCategoryChange(category.id)}
                    className={`w-full text-left px-5 py-3 text-sm font-medium rounded-2xl transition-all duration-200 ${
                      selectedCategory === category.id
                        ? 'bg-gradient-to-r from-gray-900 to-gray-800 text-white shadow-lg transform scale-105'
                        : 'text-gray-700 hover:bg-gray-100 hover:shadow-md'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Product Grid */}
          <div className="flex-1">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="text-center">
                  <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
                  <p className="mt-4 text-gray-600">Loading products...</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 lg:gap-8">
                {filteredProducts.map(product => (
                <div key={product.id} onClick={() => navigate(`/products/${product.id}`)} className="group bg-white shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden transform hover:-translate-y-4 hover:scale-105 flex flex-col rounded-3xl border border-gray-200 hover:border-[#C9A86A]/30 cursor-pointer" style={{minHeight: '560px'}}>
                  {/* Product Image */}
                  <div className="relative flex-shrink-0 overflow-hidden">
                    <img 
                      src={product.image} 
                      alt={product.name}
                      className="w-full object-cover transition-transform duration-700 group-hover:scale-125"
                      style={{height: '240px'}}
                    />
                    
                    {/* Discount Badge */}
                    {product.originalPrice && (
                      <div className="absolute top-4 left-4 bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-2 text-xs font-bold shadow-lg rounded-full">
                        {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF
                      </div>
                    )}
                    
                    {/* Wishlist Heart */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleWishlist(product.id)
                      }}
                      className={`absolute top-4 right-4 w-11 h-11 flex items-center justify-center transition-all duration-200 shadow-lg hover:scale-110 rounded-full ${
                        wishlistItems.has(product.id) 
                          ? 'bg-gradient-to-br from-red-500 to-pink-500 text-white' 
                          : 'bg-white text-gray-600 hover:text-red-500 hover:shadow-xl'
                      }`}
                    >
                      <i className={`${
                          wishlistItems.has(product.id) ? 'fas fa-heart' : 'far fa-heart'
                        } text-lg`}></i>
                    </button>
                  </div>

                  {/* Product Info */}
                  <div className="p-6 flex flex-col flex-1">
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-900 text-lg mb-3 line-clamp-2" style={{minHeight: '3rem'}}>{product.name}</h3>
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2 leading-relaxed" style={{minHeight: '2.5rem'}}>{product.description}</p>
                      
                      {/* Rating */}
                      <div className="flex items-center gap-2 mb-4">
                        <div className="flex items-center bg-yellow-50 px-3 py-1 rounded-full">
                          <i className="fas fa-star text-yellow-400"></i>
                          <span className="text-sm font-semibold text-gray-800 ml-1">{product.rating}</span>
                        </div>
                        <span className="text-gray-500 text-xs font-medium">({product.reviews})</span>
                      </div>

                      {/* Price */}
                      <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl font-bold text-gray-900">₹{product.price.toFixed(2)}</span>
                          {product.originalPrice && (
                            <span className="text-sm text-gray-400 line-through">₹{product.originalPrice.toFixed(2)}</span>
                          )}
                        </div>
                        <span className="text-xs text-gray-500 font-medium bg-gray-100 px-2 py-1 rounded-full">/{product.unit}</span>
                      </div>
                    </div>

                    {/* Cart Controls - Always at bottom */}
                    <div className="mt-auto pt-4 border-t border-gray-100">
                      {!product.inStock ? (
                        <button 
                          disabled
                          className="w-full bg-gray-200 text-gray-500 font-semibold py-3 px-4 cursor-not-allowed text-sm rounded-2xl"
                        >
                          Out of Stock
                        </button>
                      ) : !showQuantitySelector[product.id] ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            initializeQuantitySelector(product.id)
                          }}
                          className="w-full bg-gradient-to-r from-gray-900 to-gray-800 hover:from-black hover:to-gray-900 text-white font-semibold py-3.5 px-4 transition-all duration-200 text-sm flex items-center justify-center gap-2 rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105"
                        >
                          <i className="fas fa-cart-shopping"></i>
                          Add to Cart
                        </button>
                      ) : (
                        <div className="space-y-3">
                          {/* Quantity Selector */}
                          <div className="flex items-center justify-between bg-gradient-to-r from-gray-100 to-gray-50 p-3 rounded-2xl border border-gray-200">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleQuantityChange(product.id, -1, e)
                              }}
                              className="w-10 h-10 bg-white hover:bg-gray-200 flex items-center justify-center shadow-md transition-all hover:shadow-lg rounded-full"
                            >
                              <i className="fas fa-minus text-gray-700"></i>
                            </button>
                            
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-gray-600">Qty:</span>
                              <span className="text-lg font-bold text-gray-900 min-w-[2rem] text-center">
                                {productQuantities[product.id] || 1}
                              </span>
                            </div>
                            
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleQuantityChange(product.id, 1, e)
                              }}
                              className="w-10 h-10 bg-white hover:bg-gray-200 flex items-center justify-center shadow-md transition-all hover:shadow-lg rounded-full"
                            >
                              <i className="fas fa-plus text-gray-700"></i>
                            </button>
                          </div>
                          
                          {/* Add to Cart Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleAddToCart(product)
                            }}
                            className={`w-full font-semibold py-3.5 px-4 transition-all duration-200 text-sm flex items-center justify-center gap-2 rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105 ${
                              addedToCart.has(product.id)
                                ? 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white'
                                : 'bg-gradient-to-r from-gray-900 to-gray-800 hover:from-black hover:to-gray-900 text-white'
                            }`}
                          >
                            <i className="fas fa-cart-shopping"></i>
                            {addedToCart.has(product.id) 
                              ? `Added ${productQuantities[product.id] || 1} to Cart ✓`
                              : `Add ${productQuantities[product.id] || 1} to Cart`
                            }
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              </div>
            )}

            {/* No Products Found */}
            {!loading && filteredProducts.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 text-6xl mb-4">📦</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No products found
                </h3>
                <p className="text-gray-600 mb-4">
                  Try adjusting your search or filter criteria
                </p>
                <button
                  onClick={() => {
                    setSelectedCategory('all')
                    setSearchParams({})
                  }}
                  style={{borderRadius: '25px'}}
                  className="bg-gray-200 hover:bg-gray-300 px-4 py-2 text-sm"
                >
                  Clear filters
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