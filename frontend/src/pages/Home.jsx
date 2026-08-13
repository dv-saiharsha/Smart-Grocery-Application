import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { useAuth } from '../context/AuthContext'
import { ArrowRight, Play } from 'lucide-react'

const Home = () => {
  const { isAuthenticated } = useAuth()
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    setIsVisible(true)
  }, [])

  const services = [
    {
      icon: "🛒",
      title: "Easy Shopping",
      description: "Browse thousands of products with our user-friendly interface. Find what you need in seconds."
    },
    {
      icon: "🚚",
      title: "Fast Delivery",
      description: "Get your groceries delivered to your doorstep within 30 minutes or schedule for later."
    },
    {
      icon: "✨",
      title: "Fresh Quality",
      description: "We guarantee 100% fresh products, sourced daily from trusted suppliers for your family."
    }
  ]

  const testimonials = [
    {
      name: "Sarah Mitchell",
      role: "Home Chef",
      image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop",
      text: "SmartGrocer has transformed how I shop for groceries. Everything is always fresh and delivery is super fast!"
    },
    {
      name: "Michael Chen",
      role: "Busy Professional",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop",
      text: "The convenience is unmatched. I can order during my lunch break and have everything delivered by evening."
    },
    {
      name: "Emily Rodriguez",
      role: "Nutritionist",
      image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop",
      text: "I love the organic selection and the quality of produce. SmartGrocer makes healthy eating effortless."
    },
    {
      name: "David Park",
      role: "Family Dad",
      image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop",
      text: "As a father of three, SmartGrocer saves me so much time. The kids love picking items from the app too!"
    }
  ]

  const categories = [
    {
      name: "Fresh Vegetables",
      image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300&h=400&fit=crop"
    },
    {
      name: "Organic Fruits",
      image: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=300&h=400&fit=crop"
    },
    {
      name: "Dairy Products",
      image: "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=300&h=400&fit=crop"
    },
    {
      name: "Fresh Bakery",
      image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300&h=400&fit=crop"
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F5EFE7] to-white overflow-hidden">
      
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto w-full">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            
            {/* Left Content */}
            <div className={`space-y-8 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'}`}>
              
              {/* Badge */}
              <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm px-4 py-2 rounded-full shadow-md">
                <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-[#C9A86A]">
                  <img 
                    src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=100&h=100&fit=crop" 
                    alt="Fresh" 
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-sm font-medium text-gray-700">Nature's Finest Harvest</span>
              </div>

              <div>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold leading-tight mb-6 text-gray-900">
                  Fresh Groceries
                  <br />
                  <span className="text-[#8B6F47]">At Your Doorstep</span>
                </h1>
                
                <p className="text-lg sm:text-xl text-gray-600 mb-8 max-w-xl leading-relaxed">
                  Welcome to <span className="font-semibold text-[#8B6F47]">SmartGrocer</span>! Your trusted partner for fresh, quality groceries delivered fast.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <Link to={isAuthenticated ? "/products" : "/signup"}>
                    <Button className="bg-[#C9A86A] hover:bg-[#B8965A] text-white font-medium px-8 py-6 rounded-full text-lg shadow-lg hover:shadow-xl transition-all">
                      Start Shopping
                    </Button>
                  </Link>
                  
                  <Link to="/products">
                    <button className="flex items-center gap-3 text-gray-700 hover:text-[#8B6F47] transition-colors group">
                      <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-md group-hover:shadow-lg transition-all">
                        <Play className="h-5 w-5 fill-current text-[#C9A86A]" />
                      </div>
                      <span className="font-medium">Explore</span>
                    </button>
                  </Link>
                </div>
              </div>

              {/* Stats */}
              <div className="flex flex-wrap gap-8 pt-6">
                <div className="border-l-2 border-[#C9A86A] pl-4">
                  <div className="text-3xl font-bold text-gray-900">10k+</div>
                  <div className="text-sm text-gray-600">Products Available</div>
                </div>
                <div className="border-l-2 border-[#C9A86A] pl-4">
                  <div className="text-3xl font-bold text-gray-900">50k+</div>
                  <div className="text-sm text-gray-600">Happy Customers</div>
                </div>
              </div>
            </div>

            {/* Right Content - Hero Image */}
            <div className={`relative transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'}`}>
              <div className="relative">
                {/* Main circular image */}
                <div className="relative w-full max-w-md mx-auto aspect-square">
                  <div className="absolute inset-0 bg-gradient-to-br from-[#C9A86A]/20 to-[#8B6F47]/20 rounded-full blur-3xl"></div>
                  <div className="relative w-full h-full rounded-full overflow-hidden border-8 border-white shadow-2xl">
                    <img 
                      src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=600&h=600&fit=crop" 
                      alt="Fresh Groceries"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Decorative dots */}
                <div className="absolute -bottom-8 -right-8 w-32 h-32 grid grid-cols-4 gap-2 opacity-40">
                  {[...Array(16)].map((_, i) => (
                    <div key={i} className="w-2 h-2 bg-[#C9A86A] rounded-full"></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Provide Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              What We Provide
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              We provide a safe, easy and reliable shopping experience. You're looking at the best online grocery store.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {services.map((service, index) => (
              <div 
                key={index}
                className="group text-center p-8 rounded-2xl bg-white hover:bg-[#F5EFE7] transition-all duration-500 hover:shadow-2xl hover:-translate-y-3 hover:scale-105 cursor-pointer border border-transparent hover:border-[#C9A86A]/20"
              >
                <div className="text-6xl mb-6 transform group-hover:scale-110 transition-transform duration-500">{service.icon}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-4 group-hover:text-[#8B6F47] transition-colors duration-300">
                  {service.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {service.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who Are We Section */}
      <section className="py-20 bg-gradient-to-b from-white to-[#F5EFE7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            
            {/* Image Side */}
            <div className="relative">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <img 
                    src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=300&h=400&fit=crop"
                    alt="Organic Products"
                    className="w-full h-64 object-cover rounded-2xl shadow-lg"
                  />
                  <img 
                    src="https://images.unsplash.com/photo-1609501676725-7186f017a4b8?w=300&h=200&fit=crop"
                    alt="Fresh Vegetables"
                    className="w-full h-48 object-cover rounded-2xl shadow-lg"
                  />
                </div>
                <div className="pt-12">
                  <img 
                    src="https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=300&h=500&fit=crop"
                    alt="Fresh Fruits"
                    className="w-full h-80 object-cover rounded-2xl shadow-lg"
                  />
                </div>
              </div>

              {/* Decorative dots */}
              <div className="absolute -top-6 -left-6 w-24 h-24 grid grid-cols-4 gap-2 opacity-40">
                {[...Array(16)].map((_, i) => (
                  <div key={i} className="w-2 h-2 bg-[#C9A86A] rounded-full"></div>
                ))}
              </div>
            </div>

            {/* Content Side */}
            <div className="space-y-6">
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">
                Who Are We?
              </h2>
              <p className="text-gray-600 leading-relaxed">
                SmartGrocer is more than just a grocery delivery service. We're your partner in maintaining a healthy lifestyle. Founded with a vision to make quality groceries accessible to everyone, we've been serving thousands of happy families.
              </p>
              <p className="text-gray-600 leading-relaxed">
                Our commitment to quality, freshness, and customer satisfaction has made us one of the most trusted names in online grocery shopping. Every product is carefully selected and delivered with care.
              </p>
              <div className="pt-4">
                <Link to="/contact">
                  <Button className="bg-[#C9A86A] hover:bg-[#B8965A] text-white px-8 py-6 rounded-full">
                    Learn More About Us
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Categories Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Our Popular Categories
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Explore our wide range of fresh products, carefully selected to meet all your daily needs.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((category, index) => (
              <Link 
                key={index}
                to="/products"
                className="group relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-4 hover:scale-105"
              >
                <div className="aspect-[3/4] overflow-hidden">
                  <img 
                    src={category.image}
                    alt={category.name}
                    className="w-full h-full object-cover group-hover:scale-125 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent group-hover:from-black/80 transition-all duration-500"></div>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white transform group-hover:translate-y-0 transition-transform duration-500">
                  <h3 className="text-xl font-bold mb-2 transform group-hover:scale-110 transition-transform duration-300">{category.name}</h3>
                  <div className="flex items-center gap-2 text-sm opacity-90 group-hover:opacity-100 transition-opacity duration-300">
                    <span>Shop Now</span>
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-2 transition-transform duration-300" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-gradient-to-b from-white to-[#F5EFE7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Our Happy Customers
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Don't just take our word for it. Here's what our customers have to say about their experience.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {testimonials.map((testimonial, index) => (
              <div 
                key={index}
                className="group bg-white p-6 rounded-2xl shadow-md hover:shadow-2xl transition-all duration-500 hover:-translate-y-4 hover:scale-105 cursor-pointer border border-transparent hover:border-[#C9A86A]/30 hover:bg-gradient-to-br hover:from-white hover:to-[#F5EFE7]/30"
              >
                <div className="flex flex-col items-center text-center">
                  <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[#C9A86A] mb-4 transform group-hover:scale-110 group-hover:border-[#8B6F47] transition-all duration-500">
                    <img 
                      src={testimonial.image}
                      alt={testimonial.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  </div>
                  <h4 className="font-bold text-gray-900 mb-1 group-hover:text-[#8B6F47] transition-colors duration-300">{testimonial.name}</h4>
                  <p className="text-sm text-[#8B6F47] mb-3 group-hover:text-[#C9A86A] transition-colors duration-300">{testimonial.role}</p>
                  <p className="text-sm text-gray-600 leading-relaxed group-hover:text-gray-800 transition-colors duration-300">
                    "{testimonial.text}"
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#8B6F47] to-[#6B5437]"></div>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
            backgroundSize: '30px 30px'
          }}></div>
        </div>
        
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6">
            Start Shopping Today
          </h2>
          <p className="text-lg text-white/90 mb-10 max-w-2xl mx-auto">
            Join thousands of satisfied customers who trust SmartGrocer for their daily grocery needs. 
            Fresh quality, fast delivery, amazing prices.
          </p>
          
          <div className="flex flex-wrap justify-center gap-4">
            <Link to={isAuthenticated ? "/products" : "/signup"}>
              <Button className="bg-white text-[#8B6F47] hover:bg-gray-100 font-medium px-8 py-6 rounded-full text-lg shadow-lg hover:shadow-xl transition-all">
                {isAuthenticated ? "Browse Products" : "Create Account"}
              </Button>
            </Link>
            <Link to="/contact">
              <Button className="bg-transparent border-2 border-white text-white hover:bg-white/10 font-medium px-8 py-6 rounded-full text-lg transition-all">
                Contact Us
              </Button>
            </Link>
          </div>

          <div className="mt-12 text-white/80 text-sm">
            <p>Available on Web • iOS • Android</p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
