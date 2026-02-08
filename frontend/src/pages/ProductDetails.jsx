import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { useCart } from '../context/CartContext'
import { productService } from '../services/productService'
import { useToast } from '../components/ui/use-toast'
import { ArrowLeft, Star, Truck, ShieldCheck, Heart } from 'lucide-react'

const ProductDetails = () => {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const { addItem } = useCart()
  const { toast } = useToast()

  // Mock data definitions matching Products.jsx
  const mockProducts = {
    'mock-1': {
      id: 'mock-1',
      name: 'Fresh Organic Bananas',
      price: 4.99,
      originalPrice: 6.99,
      image_url: 'https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=800&h=800&fit=crop',
      category: 'fruit',
      rating: 4.8,
      reviews_count: 124,
      stock: 50,
      unit: 'bunch',
      description: 'Sweet and creamy organic bananas, perfect for smoothies or snacking. Grown without artificial pesticides or fertilizers. Each bunch is carefully selected for perfect ripeness.'
    },
    'mock-2': {
      id: 'mock-2',
      name: 'Whole Grain Bread',
      price: 5.49,
      originalPrice: null,
      image_url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&h=800&fit=crop',
      category: 'bakery',
      rating: 4.5,
      reviews_count: 89,
      stock: 20,
      unit: 'loaf',
      description: 'Freshly baked whole grain bread with seeds and nuts. High in fiber and zero preservatives. Baked daily in our artisan bakery.'
    },
    'mock-3': {
      id: 'mock-3',
      name: 'Farm Fresh Eggs',
      price: 6.99,
      originalPrice: 8.99,
      image_url: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=800&h=800&fit=crop',
      category: 'dairy',
      rating: 4.9,
      reviews_count: 215,
      stock: 35,
      unit: 'dozen',
      description: 'Free-range eggs from local farms, rich in protein. Our hens roam freely and are fed a natural diet.'
    },
    'mock-4': {
      id: 'mock-4',
      name: 'Fresh Spinach Bunch',
      price: 2.99,
      originalPrice: null,
      image_url: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=800&h=800&fit=crop',
      category: 'vegetable',
      rating: 4.7,
      reviews_count: 67,
      stock: 40,
      unit: 'bunch',
      description: 'Crisp and tender spinach leaves, washed and ready to eat. Packed with iron and vitamins.'
    },
    'mock-5': {
      id: 'mock-5',
      name: 'Premium Coffee Beans',
      price: 18.99,
      originalPrice: 24.99,
      image_url: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=800&h=800&fit=crop',
      category: 'beverage',
      rating: 4.9,
      reviews_count: 342,
      stock: 15,
      unit: 'lb',
      description: 'Aromatic arabica coffee beans, medium roast. Sourced directly from sustainable farms in Colombia.'
    },
    'mock-6': {
      id: 'mock-6',
      name: 'Greek Yogurt',
      price: 5.99,
      originalPrice: null,
      image_url: 'https://images.unsplash.com/photo-1488477181946-6428a029177b?w=800&h=800&fit=crop',
      category: 'dairy',
      rating: 4.6,
      reviews_count: 156,
      stock: 25,
      unit: 'container',
      description: 'Creamy plain Greek yogurt, high in probiotics. No added sugar or artificial sweeteners.'
    }
  }

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true)
      try {
        if (id.startsWith('mock-')) {
          const mockData = mockProducts[id]
          if (mockData) {
            setProduct(mockData)
          } else {
            throw new Error('Product not found')
          }
        } else {
          try {
            const data = await productService.getProductById(id)
            setProduct(data)
          } catch (err) {
            console.error(err)
            // Silent error handling for details loading
          }
        }
      } catch (error) {
        console.error('Error fetching product:', error)
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      fetchProduct()
    }
  }, [id])

  const handleAddToCart = async () => {
    if (!product) return
    
    try {
      const cartItem = {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image_url || product.image,
        unit: product.unit
      }
      
      await addItem(cartItem, quantity)
      toast({
        title: "Added to cart",
        description: `${quantity} ${product.unit}(s) of ${product.name} added`,
      })
    } catch (error) {
      console.error('Failed to add to cart:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-[#8B6F47] animate-pulse text-xl font-medium">Loading details...</div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Product Not Found</h2>
        <Link to="/products">
          <Button className="bg-[#8B6F47] hover:bg-[#6B5437] text-white">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Products
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F5EFE7]/30 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/products" className="inline-flex items-center text-gray-600 hover:text-[#8B6F47] mb-8 transition-colors">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Products
        </Link>

        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-white/50">
          <div className="grid lg:grid-cols-2 gap-0">
            {/* Image Section */}
            <div className="relative h-[400px] lg:h-[600px] bg-gray-50 flex items-center justify-center p-8">
              <img 
                src={product.image_url || product.image} 
                alt={product.name}
                className="w-full h-full object-contain max-h-[500px] filter drop-shadow-xl hover:scale-105 transition-transform duration-500"
              />
              {product.originalPrice && (
                <div className="absolute top-8 left-8 bg-red-500 text-white px-4 py-2 rounded-full font-bold shadow-lg">
                  {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF
                </div>
              )}
            </div>

            {/* Details Section */}
            <div className="p-8 lg:p-12 flex flex-col justify-center">
              <div className="mb-2 text-[#8B6F47] font-medium uppercase tracking-wide text-sm">
                {product.category || 'Grocery'}
              </div>
              
              <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
                {product.name}
              </h1>

              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center bg-[#F5EFE7] px-3 py-1 rounded-full border border-[#C9A86A]/20">
                  <Star className="w-4 h-4 text-[#C9A86A] fill-current" />
                  <span className="ml-2 font-bold text-gray-900">{product.rating}</span>
                  <span className="mx-1 text-gray-400">•</span>
                  <span className="text-gray-600 text-sm">{product.reviews_count} Reviews</span>
                </div>
                
                {product.stock > 0 ? (
                  <span className="text-green-600 font-medium flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4" /> In Stock
                  </span>
                ) : (
                  <span className="text-red-500 font-medium">Out of Stock</span>
                )}
              </div>

              <div className="flex items-baseline gap-4 mb-8">
                <span className="text-4xl font-bold text-gray-900">₹{product.price}</span>
                {product.originalPrice && (
                  <span className="text-xl text-gray-400 line-through">₹{product.originalPrice}</span>
                )}
                <span className="text-gray-500 text-lg">/ {product.unit}</span>
              </div>

              <p className="text-gray-600 leading-relaxed mb-8 text-lg">
                {product.description}
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-8 border-t border-gray-100 pt-8">
                <div className="flex items-center border-2 border-gray-200 rounded-full w-fit">
                  <button 
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-12 h-12 flex items-center justify-center text-gray-500 hover:text-[#8B6F47] rounded-l-full hover:bg-gray-50 transition-colors text-xl font-bold"
                  >
                    -
                  </button>
                  <span className="w-12 text-center font-bold text-lg text-gray-900">{quantity}</span>
                  <button 
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-12 h-12 flex items-center justify-center text-gray-500 hover:text-[#8B6F47] rounded-r-full hover:bg-gray-50 transition-colors text-xl font-bold"
                  >
                    +
                  </button>
                </div>

                <Button 
                  onClick={handleAddToCart}
                  disabled={product.stock <= 0}
                  className="flex-1 bg-[#8B6F47] hover:bg-[#6B5437] text-white rounded-full h-12 text-lg shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all"
                >
                  Add to Cart • ₹{(product.price * quantity).toFixed(2)}
                </Button>
                
                <button className="w-12 h-12 flex items-center justify-center rounded-full border-2 border-gray-200 text-gray-400 hover:text-red-500 hover:border-red-500 transition-all">
                  <Heart className="w-6 h-6" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl">
                  <Truck className="w-6 h-6 text-[#C9A86A]" />
                  <span>Free delivery on orders over ₹50</span>
                </div>
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl">
                  <ShieldCheck className="w-6 h-6 text-[#C9A86A]" />
                  <span>Quality freshness guaranteed</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductDetails