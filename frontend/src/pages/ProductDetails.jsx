import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { productService } from '../services/productService'
import { useToast } from '../components/ui/use-toast'
import { ArrowLeft, Star, Truck, ShieldCheck, Heart, Loader2 } from 'lucide-react'

const formatReviewDate = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

const ProductDetails = () => {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [reviews, setReviews] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const { addItem } = useCart()
  const { isAuthenticated, user } = useAuth()
  const { toast } = useToast()

  const fetchProduct = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await productService.getProductById(id)
      setProduct(data)
    } catch (err) {
      console.error('Error fetching product:', err)
      setProduct(null)
      setError(err.message || 'We could not load this product right now')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    if (id) fetchProduct()
  }, [id, fetchProduct])

  const loadReviews = useCallback(async (productId) => {
    setReviewsLoading(true)
    try {
      const data = await productService.getProductReviews(productId)
      setReviews(data)
    } catch (err) {
      console.error('Error loading reviews:', err)
      setReviews([])
    } finally {
      setReviewsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (product?.id) loadReviews(product.id)
  }, [product?.id, loadReviews])

  const myReview = user ? reviews.find(review => review.user_id === user.id) : null

  useEffect(() => {
    if (myReview) {
      setReviewRating(myReview.rating)
      setReviewComment(myReview.comment ?? '')
    }
  }, [myReview?.id])

  const handleAddToCart = async () => {
    if (!product) return

    try {
      const cartItem = {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.imageUrl || product.image_url,
        unit: product.unit
      }

      await addItem(cartItem, quantity)
      toast({
        title: "Added to cart",
        description: `${quantity} ${product.unit}(s) of ${product.name} added`,
      })
    } catch (error) {
      console.error('Failed to add to cart:', error)
      toast({
        title: "Could not add to cart",
        description: error.message,
        variant: "destructive",
      })
    }
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    if (!product) return

    setSubmittingReview(true)
    try {
      await productService.addReview(product.id, {
        rating: reviewRating,
        comment: reviewComment.trim()
      })
      await loadReviews(product.id)

      // The row's rating/reviews_count are maintained server-side, so re-read
      // the product to keep the summary badge in sync with the new review.
      const refreshed = await productService.getProductById(product.id)
      if (refreshed) setProduct(refreshed)

      toast({
        title: myReview ? "Review updated" : "Thanks for your review",
        description: `Your feedback on ${product.name} is now live`,
      })
    } catch (err) {
      toast({
        title: "Could not submit review",
        description: err.message,
        variant: "destructive",
      })
    } finally {
      setSubmittingReview(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-[#8B6F47] animate-pulse text-xl font-medium">Loading details...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h2>
        <p className="text-gray-600 mb-6 max-w-md">{error}</p>
        <div className="flex flex-wrap gap-4 justify-center">
          <Button onClick={fetchProduct} className="bg-[#8B6F47] hover:bg-[#6B5437] text-white">
            Try Again
          </Button>
          <Link to="/products">
            <Button variant="outline" className="border-[#8B6F47] text-[#8B6F47] hover:bg-[#F5EFE7]">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Products
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Product Not Found</h2>
        <p className="text-gray-600 mb-6">This product is no longer available.</p>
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
                src={product.imageUrl || product.image_url}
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
                {product.categoryName || product.category || 'Grocery'}
              </div>

              <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
                {product.name}
              </h1>

              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center bg-[#F5EFE7] px-3 py-1 rounded-full border border-[#C9A86A]/20">
                  <Star className="w-4 h-4 text-[#C9A86A] fill-current" />
                  <span className="ml-2 font-bold text-gray-900">{product.rating}</span>
                  <span className="mx-1 text-gray-400">•</span>
                  <span className="text-gray-600 text-sm">{product.reviewsCount ?? 0} Reviews</span>
                </div>

                {product.inStock ? (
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
                  disabled={!product.inStock}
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

        {/* Reviews Section */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-white/50 mt-8 p-8 lg:p-12">
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-8">
            Customer Reviews
            {reviews.length > 0 && (
              <span className="text-gray-400 font-medium text-xl"> ({reviews.length})</span>
            )}
          </h2>

          <div className="grid lg:grid-cols-2 gap-12">
            <div>
              {reviewsLoading ? (
                <div className="flex items-center gap-3 text-[#8B6F47]">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="font-medium">Loading reviews...</span>
                </div>
              ) : reviews.length === 0 ? (
                <div className="text-center py-10 border border-dashed border-gray-200 rounded-2xl">
                  <Star className="w-10 h-10 text-[#E5DFD7] mx-auto mb-3" />
                  <p className="text-gray-500">No reviews yet — be the first to share your thoughts.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {reviews.map(review => (
                    <div key={review.id} className="border-b border-gray-100 last:border-0 pb-6 last:pb-0">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-gray-900">
                          {review.reviewer_name || 'SmartGrocer Customer'}
                          {user && review.user_id === user.id && (
                            <span className="ml-2 text-xs font-medium text-[#8B6F47] bg-[#F5EFE7] px-2 py-1 rounded-full">
                              You
                            </span>
                          )}
                        </span>
                        <span className="text-sm text-gray-400">{formatReviewDate(review.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-1 mb-2">
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star
                            key={star}
                            className={`w-4 h-4 fill-current ${star <= review.rating ? 'text-[#C9A86A]' : 'text-gray-200'}`}
                          />
                        ))}
                      </div>
                      {review.comment && (
                        <p className="text-gray-600 leading-relaxed">{review.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              {isAuthenticated ? (
                <form onSubmit={handleSubmitReview} className="bg-[#F5EFE7]/50 rounded-2xl p-6 border border-[#C9A86A]/20">
                  <h3 className="font-bold text-gray-900 mb-4">
                    {myReview ? 'Update your review' : 'Write a review'}
                  </h3>

                  <div className="flex items-center gap-2 mb-4">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="transition-transform hover:scale-110"
                        aria-label={`Rate ${star} out of 5`}
                      >
                        <Star
                          className={`w-7 h-7 fill-current ${star <= reviewRating ? 'text-[#C9A86A]' : 'text-gray-300'}`}
                        />
                      </button>
                    ))}
                  </div>

                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    rows={4}
                    placeholder="How was it? Share the details with other shoppers."
                    className="w-full rounded-2xl border-2 border-gray-200 bg-white p-4 text-gray-700 focus:border-[#C9A86A] focus:outline-none transition-colors resize-none mb-4"
                  />

                  <Button
                    type="submit"
                    disabled={submittingReview}
                    className="bg-[#8B6F47] hover:bg-[#6B5437] text-white rounded-full h-11 px-8"
                  >
                    {submittingReview ? 'Submitting...' : myReview ? 'Update Review' : 'Submit Review'}
                  </Button>
                </form>
              ) : (
                <div className="bg-[#F5EFE7]/50 rounded-2xl p-6 border border-[#C9A86A]/20 text-center">
                  <h3 className="font-bold text-gray-900 mb-2">Shopped this before?</h3>
                  <p className="text-gray-600 mb-4">
                    Sign in to share your rating and help other shoppers choose.
                  </p>
                  <Link to="/login">
                    <Button className="bg-[#8B6F47] hover:bg-[#6B5437] text-white rounded-full h-11 px-8">
                      Sign In to Review
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductDetails
