import { Link } from 'react-router-dom'
import { 
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Mail,
  Phone,
  MapPin
} from 'lucide-react'
import { Button } from '../ui/button'

const Footer = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-[#2C2416] text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 lg:gap-12">
          
          {/* Company Info */}
          <div className="lg:col-span-1">
            <div className="mb-6">
              <div className="flex items-center mb-4">
                <span className="font-bold text-2xl text-[#C9A86A] italic">Smart</span>
                <span className="font-light text-2xl text-white">Grocer</span>
                <span className="text-2xl text-[#C9A86A]">.</span>
              </div>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              Your trusted partner for fresh, quality groceries delivered to your doorstep with care and convenience.
            </p>
            
            {/* Social Links */}
            <div className="flex space-x-4">
              <a href="#" className="w-10 h-10 rounded-full border border-gray-600 hover:border-[#C9A86A] flex items-center justify-center text-gray-400 hover:text-[#C9A86A] transition-colors">
                <Facebook className="h-4 w-4" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full border border-gray-600 hover:border-[#C9A86A] flex items-center justify-center text-gray-400 hover:text-[#C9A86A] transition-colors">
                <Twitter className="h-4 w-4" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full border border-gray-600 hover:border-[#C9A86A] flex items-center justify-center text-gray-400 hover:text-[#C9A86A] transition-colors">
                <Instagram className="h-4 w-4" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full border border-gray-600 hover:border-[#C9A86A] flex items-center justify-center text-gray-400 hover:text-[#C9A86A] transition-colors">
                <Linkedin className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-lg mb-4 text-[#C9A86A]">Quick Links</h3>
            <ul className="space-y-3">
              <li>
                <Link to="/products" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/discover" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                  Categories
                </Link>
              </li>
              <li>
                <Link to="/offers" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                  Special Offers
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 className="font-semibold text-lg mb-4 text-[#C9A86A]">Support</h3>
            <ul className="space-y-3">
              <li>
                <Link to="/contact" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/help" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                  Help Center
                </Link>
              </li>
              <li>
                <Link to="/orders" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                  Track Order
                </Link>
              </li>
              <li>
                <Link to="/returns" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                  Returns & Refunds
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="font-semibold text-lg mb-4 text-[#C9A86A]">Get In Touch</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <Phone className="h-4 w-4 text-[#C9A86A] flex-shrink-0" />
                <span className="text-gray-400 text-sm">+1 (555) 123-4567</span>
              </div>
              <div className="flex items-center space-x-3">
                <Mail className="h-4 w-4 text-[#C9A86A] flex-shrink-0" />
                <span className="text-gray-400 text-sm">hello@smartgrocer.com</span>
              </div>
              <div className="flex items-start space-x-3">
                <MapPin className="h-4 w-4 text-[#C9A86A] flex-shrink-0 mt-0.5" />
                <span className="text-gray-400 text-sm">
                  123 Main Street<br />
                  New York, NY 10001
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-700 mt-12 pt-8">
          <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0 gap-4">
            <div className="text-gray-400 text-sm">
              © {currentYear} SmartGrocer. All rights reserved.
            </div>
            
            <div className="flex flex-wrap justify-center sm:justify-end space-x-6">
              <Link to="/privacy" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                Privacy Policy
              </Link>
              <Link to="/terms" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                Terms of Service
              </Link>
              <Link to="/cookies" className="text-gray-400 hover:text-[#C9A86A] transition-colors text-sm">
                Cookie Policy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer