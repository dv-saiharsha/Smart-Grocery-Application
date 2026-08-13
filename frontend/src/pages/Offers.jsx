import { useState, useEffect } from 'react'
import { Card, CardContent } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Input } from '../components/ui/input'
import {
  Search,
  Clock,
  Star,
  Gift,
  Crown,
  Loader2
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/ui/use-toast'

const CATEGORY_META = {
  all: { name: 'All Offers', icon: '🎯' },
  grocery: { name: 'Grocery', icon: '🛒' },
  fruits: { name: 'Fruits & Vegetables', icon: '🥬' },
  vegetables: { name: 'Vegetables', icon: '🥦' },
  dairy: { name: 'Dairy', icon: '🥛' },
  snacks: { name: 'Snacks', icon: '🍿' },
  bakery: { name: 'Bakery', icon: '🥖' },
  beverages: { name: 'Beverages', icon: '🥤' }
}

const titleize = (slug) =>
  slug.replace(/[-_]/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase())

const formatValidUntil = (value) => {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

const Offers = () => {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [isVisible, setIsVisible] = useState(false)
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [subscribing, setSubscribing] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    setIsVisible(true)
  }, [])

  useEffect(() => {
    const loadOffers = async () => {
      setLoading(true)
      const { data, error } = await supabase
        .from('offers')
        .select('*')
        .eq('is_active', true)
        .order('sort_order')

      if (error) {
        console.error('Error loading offers:', error)
        setOffers([])
        toast({
          title: 'Could not load offers',
          description: error.message,
          variant: 'destructive'
        })
      } else {
        setOffers(data ?? [])
      }
      setLoading(false)
    }

    loadOffers()
  }, [])

  const handleSubscribe = async (e) => {
    e.preventDefault()
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      toast({
        title: 'Email required',
        description: 'Enter your email address to subscribe'
      })
      return
    }

    setSubscribing(true)
    const { error } = await supabase
      .from('newsletter_subscribers')
      .insert({ email: trimmedEmail })
    setSubscribing(false)

    if (error) {
      if (error.code === '23505') {
        setEmail('')
        toast({
          title: "You're already subscribed",
          description: 'This email is already on our deals list'
        })
        return
      }

      toast({
        title: 'Subscription failed',
        description: error.message,
        variant: 'destructive'
      })
      return
    }

    setEmail('')
    toast({
      title: 'Subscribed!',
      description: "You'll be the first to hear about new deals"
    })
  }

  const offerCategories = [
    { id: 'all', ...CATEGORY_META.all },
    ...Array.from(new Set(offers.map((offer) => offer.category).filter((c) => c && c !== 'all')))
      .map((slug) => ({
        id: slug,
        name: CATEGORY_META[slug]?.name ?? titleize(slug),
        icon: CATEGORY_META[slug]?.icon ?? '🏷️'
      }))
  ]

  const filteredOffers = offers.filter(offer => {
    const term = searchTerm.toLowerCase()
    const matchesSearch = [offer.title, offer.subtitle, offer.description]
      .some(field => (field ?? '').toLowerCase().includes(term))
    const matchesCategory = selectedCategory === 'all' || offer.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const featuredOffers = offers.filter(offer => offer.is_featured)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-green-600 to-green-500 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-4">🎯 Amazing Offers</h1>
            <p className="text-xl opacity-90 mb-6">
              Save big on your favorite products with exclusive deals
            </p>

            {/* Search */}
            <div className="max-w-md mx-auto relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                type="text"
                placeholder="Search offers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white/10 border-white/20 placeholder-white/70 text-white"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <Loader2 className="w-12 h-12 text-green-600 animate-spin mb-4" />
            <p className="text-gray-600 font-medium">Loading offers...</p>
          </div>
        ) : offers.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🎁</div>
            <h3 className="text-xl font-semibold mb-2 text-gray-900">No offers available right now</h3>
            <p className="text-gray-600 mb-4">
              Check back soon — fresh deals are added all the time
            </p>
            <Link to="/products">
              <Button className="bg-green-600 hover:bg-green-700">
                Browse Products
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Category Filter */}
            <div className="mb-8">
              <div className="flex flex-wrap gap-3 justify-center">
                {offerCategories.map((category, index) => (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
                      selectedCategory === category.id
                        ? 'bg-green-600 text-white shadow-lg'
                        : 'bg-white text-gray-700 hover:bg-green-50 hover:text-green-700'
                    } ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
                    style={{ transitionDelay: `${index * 100}ms` }}
                  >
                    <span>{category.icon}</span>
                    <span className="font-medium">{category.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Featured Offers */}
            {selectedCategory === 'all' && featuredOffers.length > 0 && (
              <section className="mb-12">
                <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
                  🌟 Featured Deals
                </h2>
                <div className="grid md:grid-cols-3 gap-6">
                  {featuredOffers.map((offer, index) => (
                    <Link
                      key={offer.id}
                      to={offer.link || '/products'}
                      className={`block transition-all duration-700 hover:scale-105 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
                      style={{ transitionDelay: `${index * 200}ms` }}
                    >
                      <Card className={`bg-gradient-to-br ${offer.bg_gradient || 'from-green-500 to-green-600'} text-white border-0 shadow-xl overflow-hidden group relative`}>
                        <div className="absolute top-2 right-2">
                          <Crown className="h-6 w-6 text-yellow-300" />
                        </div>
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <h3 className="text-2xl font-bold mb-1">{offer.title}</h3>
                              <p className="text-white/90 mb-2">{offer.subtitle}</p>
                              <p className="text-sm text-white/80">{offer.description}</p>
                            </div>
                            <div className="text-4xl group-hover:scale-110 transition-transform">
                              {offer.icon}
                            </div>
                          </div>

                          <div className="space-y-2 mb-4">
                            {offer.code && (
                              <div className="flex items-center text-sm">
                                <Gift className="h-4 w-4 mr-2" />
                                <span>Code: <strong>{offer.code}</strong></span>
                              </div>
                            )}
                            {formatValidUntil(offer.valid_until) && (
                              <div className="flex items-center text-sm">
                                <Clock className="h-4 w-4 mr-2" />
                                <span>Valid until {formatValidUntil(offer.valid_until)}</span>
                              </div>
                            )}
                          </div>

                          {offer.min_order != null && (
                            <Badge className="bg-white/20 text-white border-white/30">
                              Min order: ₹{offer.min_order}
                            </Badge>
                          )}
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* All Offers Grid */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
                {selectedCategory === 'all' ? '🎁 All Offers' : `Offers in ${offerCategories.find(c => c.id === selectedCategory)?.name}`}
              </h2>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredOffers.map((offer, index) => (
                  <Link
                    key={offer.id}
                    to={offer.link || '/products'}
                    className={`block transition-all duration-700 hover:scale-105 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
                    style={{ transitionDelay: `${index * 150}ms` }}
                  >
                    <Card className="bg-white hover:shadow-xl transition-all border-0 shadow-md overflow-hidden group">
                      <CardContent className="p-0">
                        <div className={`bg-gradient-to-r ${offer.bg_gradient || 'from-green-500 to-green-600'} p-6 text-white relative`}>
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h3 className="text-xl font-bold mb-1">{offer.title}</h3>
                              <p className="text-white/90 text-sm">{offer.subtitle}</p>
                            </div>
                            <div className="text-3xl group-hover:scale-110 transition-transform">
                              {offer.icon}
                            </div>
                          </div>

                          {offer.is_featured && (
                            <div className="absolute top-2 right-2">
                              <Star className="h-5 w-5 text-yellow-300 fill-current" />
                            </div>
                          )}
                        </div>

                        <div className="p-4">
                          <p className="text-gray-600 text-sm mb-3">{offer.description}</p>

                          <div className="space-y-2 mb-4">
                            {offer.code && (
                              <div className="flex items-center text-sm text-gray-500">
                                <Gift className="h-4 w-4 mr-2 text-green-600" />
                                <span>Use code: <strong className="text-gray-900">{offer.code}</strong></span>
                              </div>
                            )}
                            {formatValidUntil(offer.valid_until) && (
                              <div className="flex items-center text-sm text-gray-500">
                                <Clock className="h-4 w-4 mr-2 text-gray-400" />
                                <span>Valid until {formatValidUntil(offer.valid_until)}</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between">
                            {offer.min_order != null ? (
                              <Badge variant="outline" className="text-green-700 border-green-200">
                                Min order: ₹{offer.min_order}
                              </Badge>
                            ) : (
                              <span />
                            )}
                            <Button size="sm" className="bg-green-600 hover:bg-green-700">
                              Shop Now
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>

            {filteredOffers.length === 0 && (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🔍</div>
                <h3 className="text-xl font-semibold mb-2 text-gray-900">No offers found</h3>
                <p className="text-gray-600 mb-4">
                  Try searching for different terms or browse all categories
                </p>
                <Button onClick={() => {
                  setSearchTerm('')
                  setSelectedCategory('all')
                }}>
                  View All Offers
                </Button>
              </div>
            )}
          </>
        )}

        {/* CTA Section */}
        <section className="mt-16 text-center bg-gradient-to-r from-green-600 to-green-500 rounded-2xl p-8 text-white">
          <h2 className="text-3xl font-bold mb-4">🎉 Don't Miss Out!</h2>
          <p className="text-xl mb-6 opacity-90">
            Subscribe to get notified about exclusive deals and offers
          </p>
          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-4 justify-center max-w-md mx-auto">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="bg-white/10 border-white/20 placeholder-white/70 text-white flex-1"
            />
            <Button
              type="submit"
              disabled={subscribing}
              className="bg-white text-green-600 hover:bg-gray-100 font-semibold"
            >
              {subscribing ? 'Subscribing...' : 'Subscribe'}
            </Button>
          </form>
        </section>
      </div>
    </div>
  )
}

export default Offers
