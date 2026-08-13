import { useState, useEffect, useCallback } from 'react'
import { Loader2, Search } from 'lucide-react'
import { ProductCard } from './ProductCard'
import { useAuth } from '../../context/AuthContext'
import { wishlistService } from '../../services/smartListService'

export const ProductGrid = ({
  products = [],
  loading,
  wishlistItems,
  onToggleWishlist,
  onClearFilters
}) => {
  const { isAuthenticated } = useAuth()
  const [ownWishlist, setOwnWishlist] = useState(() => new Set())

  const isControlled = wishlistItems !== undefined
  const activeWishlist = isControlled ? wishlistItems : ownWishlist

  useEffect(() => {
    if (isControlled || !isAuthenticated) return

    let cancelled = false
    wishlistService
      .getWishlist()
      .then(rows => {
        if (!cancelled) setOwnWishlist(new Set(rows.map(row => row.product_id)))
      })
      .catch(error => console.error('Error loading wishlist:', error))

    return () => {
      cancelled = true
    }
  }, [isControlled, isAuthenticated])

  const handleToggleWishlist = useCallback((productId) => {
    if (onToggleWishlist) {
      onToggleWishlist(productId)
      return
    }

    setOwnWishlist(prev => {
      const next = new Set(prev)
      if (next.has(productId)) {
        next.delete(productId)
      } else {
        next.add(productId)
      }
      return next
    })
  }, [onToggleWishlist])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <Loader2 className="w-12 h-12 text-[#C9A86A] animate-spin mb-4" />
        <p className="text-[#8B6F47] font-medium">Gathering fresh items...</p>
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-[2rem] border border-dashed border-gray-300">
        <Search className="w-16 h-16 text-[#E5DFD7] mx-auto mb-4" />
        <h3 className="text-xl font-bold text-[#2C2416] mb-2">No products found</h3>
        <p className="text-gray-500 mb-6">Try adjusting your filters or search terms</p>
        <button
          onClick={onClearFilters}
          className="px-6 py-2 bg-[#F5EFE7] text-[#8B6F47] font-medium rounded-full hover:bg-[#E5DFD7] transition-colors"
        >
          Clear all filters
        </button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
      {products.map(product => (
        <ProductCard
          key={product.id}
          product={product}
          isWishlisted={activeWishlist?.has(product.id) ?? false}
          onToggleWishlist={handleToggleWishlist}
        />
      ))}
    </div>
  )
}
