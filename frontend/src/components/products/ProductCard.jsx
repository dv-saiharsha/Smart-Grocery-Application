import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart, Star, ShoppingBag, Minus, Plus } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'
import { wishlistService } from '../../services/smartListService'
import { useToast } from '../ui/use-toast'

export const ProductCard = ({ product, isWishlisted = false, onToggleWishlist }) => {
  const navigate = useNavigate()
  const { addItem } = useCart()
  const { isAuthenticated } = useAuth()
  const { toast } = useToast()

  const [quantity, setQuantity] = useState(1)
  const [showQuantitySelector, setShowQuantitySelector] = useState(false)
  const [added, setAdded] = useState(false)
  const [wishlisted, setWishlisted] = useState(isWishlisted)
  const [savingWishlist, setSavingWishlist] = useState(false)

  useEffect(() => {
    setWishlisted(isWishlisted)
  }, [isWishlisted])

  const imageUrl = product.imageUrl || product.image || product.image_url
  const price = Number(product.price ?? 0)
  const rawOriginalPrice = product.originalPrice ?? product.original_price
  const originalPrice = rawOriginalPrice != null ? Number(rawOriginalPrice) : null
  const inStock = product.inStock ?? (product.stock ?? 0) > 0

  const handleAddToCart = async (e) => {
    e.stopPropagation()
    try {
      await addItem(product, quantity)
      setAdded(true)
      toast({
        title: "Added to cart",
        description: `${product.name} (${quantity}x) added to cart`,
        className: "bg-[#2C2416] text-white border-none"
      })

      // Reset after 2 seconds
      setTimeout(() => setAdded(false), 2000)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add item",
        variant: "destructive",
      })
    }
  }

  const handleToggleWishlist = async (e) => {
    e.stopPropagation()
    if (savingWishlist) return

    const next = !wishlisted
    setWishlisted(next)
    onToggleWishlist?.(product.id)

    if (!isAuthenticated) return

    setSavingWishlist(true)
    try {
      if (next) {
        await wishlistService.add(product.id)
      } else {
        await wishlistService.remove(product.id)
      }
    } catch (error) {
      setWishlisted(!next)
      onToggleWishlist?.(product.id)
      toast({
        title: "Error",
        description: "Could not update your wishlist",
        variant: "destructive",
      })
    } finally {
      setSavingWishlist(false)
    }
  }

  const adjustQuantity = (delta, e) => {
    e.stopPropagation()
    const newQty = quantity + delta
    if (newQty < 1) {
      setShowQuantitySelector(false)
      setQuantity(1)
      return
    }
    setQuantity(Math.min(99, newQty))
  }

  return (
    <div
      onClick={() => navigate(`/products/${product.id}`)}
      className="group bg-white rounded-[2rem] overflow-hidden border border-[#E5DFD7] hover:border-[#C9A86A]/30 shadow-sm hover:shadow-xl hover:shadow-[#C9A86A]/10 transition-all duration-500 cursor-pointer flex flex-col h-full transform hover:-translate-y-1"
    >
      {/* Image Area */}
      <div className="relative h-64 overflow-hidden bg-gray-50">
        <img
          src={imageUrl}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />

        {/* Overlays */}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

        {originalPrice > 0 && (
          <div className="absolute top-4 left-4 bg-[#C9A86A] text-white px-3 py-1 text-xs font-bold rounded-full shadow-lg">
            {Math.round(((originalPrice - price) / originalPrice) * 100)}% OFF
          </div>
        )}

        <button
          onClick={handleToggleWishlist}
          className="absolute top-4 right-4 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all duration-300 group/heart"
        >
          <Heart
            className={`w-5 h-5 transition-colors ${
              wishlisted
                ? 'fill-red-500 text-red-500'
                : 'text-gray-400 group-hover/heart:text-red-500'
            }`}
          />
        </button>
      </div>

      {/* Content Area */}
      <div className="p-6 flex flex-col flex-1">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-bold text-[#2C2416] text-lg lg:text-xl line-clamp-1 group-hover:text-[#C9A86A] transition-colors">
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
            <span className="text-2xl font-bold text-[#2C2416]">₹{price.toFixed(2)}</span>
            {originalPrice > 0 && (
              <span className="text-sm text-gray-400 line-through">₹{originalPrice.toFixed(2)}</span>
            )}
            <span className="text-xs text-[#8B6F47] font-medium">/ {product.unit}</span>
          </div>

          {/* Smart Action Button */}
          <div onClick={e => e.stopPropagation()}>
            {!inStock ? (
              <button disabled className="w-full py-3 bg-gray-100 text-gray-400 font-medium rounded-xl text-sm">
                Out of Stock
              </button>
            ) : !showQuantitySelector ? (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setShowQuantitySelector(true)
                }}
                className="w-full py-3 bg-[#2C2416] text-white font-medium rounded-xl text-sm shadow-md shadow-[#2C2416]/20 hover:bg-[#8B6F47] transition-all duration-300 flex items-center justify-center gap-2 group/btn"
              >
                <ShoppingBag className="w-4 h-4 transition-transform group-hover/btn:-translate-y-0.5" />
                Add to Cart
              </button>
            ) : (
              <div className="flex items-center justify-between p-1 bg-[#F5EFE7] rounded-xl border border-[#C9A86A]/20">
                <button
                  onClick={(e) => adjustQuantity(-1, e)}
                  className="w-10 h-10 flex items-center justify-center bg-white rounded-lg shadow-sm text-[#2C2416] hover:bg-[#C9A86A] hover:text-white transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>

                <span className="font-bold text-[#2C2416] w-8 text-center">
                  {quantity}
                </span>

                <button
                  onClick={(e) => adjustQuantity(1, e)}
                  className="w-10 h-10 flex items-center justify-center bg-white rounded-lg shadow-sm text-[#2C2416] hover:bg-[#C9A86A] hover:text-white transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>

                <button
                  onClick={handleAddToCart}
                  className={`ml-2 px-4 h-10 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                    added
                      ? 'bg-green-600 text-white'
                      : 'bg-[#2C2416] text-white hover:bg-[#8B6F47]'
                  }`}
                >
                  {added ? '✓' : 'Add'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
