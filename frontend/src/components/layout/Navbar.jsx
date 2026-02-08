import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { 
  ShoppingCart, 
  User, 
  Menu, 
  X,
  LogOut,
  Package,
  ChevronDown
} from 'lucide-react'
import { useState, useRef, useEffect } from 'react'

const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuth()
  const { itemCount } = useCart()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [productsMenuOpen, setProductsMenuOpen] = useState(false)
  const navigate = useNavigate()
  const userMenuRef = useRef(null)
  const productsMenuRef = useRef(null)

  const handleLogout = () => {
    logout()
    navigate('/')
    setUserMenuOpen(false)
  }

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false)
      }
      if (productsMenuRef.current && !productsMenuRef.current.contains(event.target)) {
        setProductsMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close mobile menu when window resizes
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileMenuOpen(false)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return (
    <>
      {/* Main Navigation */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md w-full shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            
            {/* Left - Desktop Navigation Links */}
            <div className="hidden lg:flex items-center space-x-8 flex-1">
              <Link to="/" className="text-gray-700 hover:text-[#8B6F47] transition-colors font-medium">
                Home
              </Link>
              
              {/* Products Dropdown */}
              <div className="relative" ref={productsMenuRef}>
                <button
                  onClick={() => setProductsMenuOpen(!productsMenuOpen)}
                  className="flex items-center text-gray-700 hover:text-[#8B6F47] transition-colors font-medium"
                >
                  Products
                  <ChevronDown className="ml-1 h-4 w-4" />
                </button>
                
                {productsMenuOpen && (
                  <div className="absolute left-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl py-2 z-50 border border-gray-100">
                    <Link
                      to="/products"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-[#F5EFE7] transition-colors"
                      onClick={() => setProductsMenuOpen(false)}
                    >
                      All Products
                    </Link>
                    <Link
                      to="/products?category=vegetables"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-[#F5EFE7] transition-colors"
                      onClick={() => setProductsMenuOpen(false)}
                    >
                      Fresh Vegetables
                    </Link>
                    <Link
                      to="/products?category=fruits"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-[#F5EFE7] transition-colors"
                      onClick={() => setProductsMenuOpen(false)}
                    >
                      Fresh Fruits
                    </Link>
                    <Link
                      to="/products?category=dairy"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-[#F5EFE7] transition-colors"
                      onClick={() => setProductsMenuOpen(false)}
                    >
                      Dairy Products
                    </Link>
                  </div>
                )}
              </div>

              <Link to="/contact" className="text-gray-700 hover:text-[#8B6F47] transition-colors font-medium">
                Contact
              </Link>
            </div>

            {/* Center - Logo */}
            <Link to="/" className="flex items-center space-x-2 absolute left-1/2 transform -translate-x-1/2">
              <div className="flex items-center">
                <span className="font-bold text-2xl text-[#8B6F47] italic">Smart</span>
                <span className="font-light text-2xl text-gray-700">Grocer</span>
                <span className="text-2xl text-[#C9A86A]">.</span>
              </div>
            </Link>

            {/* Right side actions */}
            <div className="flex items-center space-x-3 flex-1 justify-end">
              
              {/* Cart */}
              <Link to="/cart">
                <Button variant="ghost" size="icon" className="relative p-2 hover:bg-[#F5EFE7] rounded-full">
                  <ShoppingCart className="h-5 w-5 text-gray-700" />
                  {itemCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 bg-[#C9A86A] text-white text-xs font-bold rounded-full flex items-center justify-center">
                      {itemCount > 9 ? '9+' : itemCount}
                    </span>
                  )}
                </Button>
              </Link>

              {/* User menu */}
              {isAuthenticated ? (
                <div className="relative hidden lg:block" ref={userMenuRef}>
                  <Button
                    variant="ghost"
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center space-x-2 p-2 hover:bg-[#F5EFE7] rounded-full"
                  >
                    <div className="w-8 h-8 bg-[#C9A86A] text-white rounded-full flex items-center justify-center text-sm font-medium">
                      {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <span className="text-sm font-medium text-gray-700">
                      {user?.full_name?.split(' ')[0] || 'User'}
                    </span>
                  </Button>

                  {/* User Dropdown */}
                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl py-2 z-50 border border-gray-100">
                      <div className="px-4 py-3 border-b border-gray-100">
                        <div className="font-medium text-gray-900 text-sm">{user?.full_name}</div>
                        <div className="text-xs text-gray-500">{user?.email}</div>
                      </div>
                      
                      <Link
                        to="/orders"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-[#F5EFE7] transition-colors"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Package className="h-4 w-4 mr-3 text-gray-400" />
                        My Orders
                      </Link>

                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-[#F5EFE7] transition-colors"
                      >
                        <LogOut className="h-4 w-4 mr-3 text-gray-400" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden lg:flex items-center space-x-2">
                  <Link to="/login">
                    <Button className="text-gray-700 hover:text-[#8B6F47] bg-transparent hover:bg-[#F5EFE7] font-medium px-6 py-2 rounded-full transition-colors">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/signup">
                    <Button className="bg-[#C9A86A] hover:bg-[#B8965A] text-white font-medium px-6 py-2 rounded-full transition-colors shadow-md">
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )}

              {/* Mobile menu button */}
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden p-2 hover:bg-[#F5EFE7] rounded-full"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? (
                  <X className="h-6 w-6 text-gray-700" />
                ) : (
                  <Menu className="h-6 w-6 text-gray-700" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}>
          <div 
            className="fixed right-0 top-0 h-full w-80 max-w-sm bg-white shadow-2xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              {/* Close button */}
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center">
                  <span className="font-bold text-xl text-[#8B6F47] italic">Smart</span>
                  <span className="font-light text-xl text-gray-700">Grocer</span>
                  <span className="text-xl text-[#C9A86A]">.</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="p-2 hover:bg-[#F5EFE7] rounded-full">
                  <X className="h-6 w-6 text-gray-600" />
                </button>
              </div>

              {/* User info for authenticated users */}
              {isAuthenticated && (
                <div className="mb-6 pb-6 border-b border-gray-200">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-[#C9A86A] text-white rounded-full flex items-center justify-center text-lg font-medium">
                      {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{user?.full_name}</div>
                      <div className="text-sm text-gray-500">{user?.email}</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Link
                  to="/"
                  className="block text-gray-700 font-medium hover:text-[#8B6F47] hover:bg-[#F5EFE7] py-3 px-4 rounded-lg transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Home
                </Link>
                <Link
                  to="/products"
                  className="block text-gray-700 font-medium hover:text-[#8B6F47] hover:bg-[#F5EFE7] py-3 px-4 rounded-lg transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Products
                </Link>
                <Link
                  to="/contact"
                  className="block text-gray-700 font-medium hover:text-[#8B6F47] hover:bg-[#F5EFE7] py-3 px-4 rounded-lg transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Contact
                </Link>
                {isAuthenticated && (
                  <>
                    <Link
                      to="/orders"
                      className="block text-gray-700 font-medium hover:text-[#8B6F47] hover:bg-[#F5EFE7] py-3 px-4 rounded-lg transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      My Orders
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="block w-full text-left text-gray-700 font-medium hover:text-[#8B6F47] hover:bg-[#F5EFE7] py-3 px-4 rounded-lg transition-colors"
                    >
                      Sign Out
                    </button>
                  </>
                )}
              </div>

              {!isAuthenticated && (
                <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full text-gray-700 hover:text-[#8B6F47] bg-[#F5EFE7] hover:bg-[#E5DFD7] font-medium py-3 rounded-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/signup" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full bg-[#C9A86A] hover:bg-[#B8965A] text-white font-medium py-3 rounded-full shadow-md">
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Navbar