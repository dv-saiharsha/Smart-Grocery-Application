import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { X } from 'lucide-react'

const Signup = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: ''
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  
  const { signup, isAuthenticated, error, clearError } = useAuth()
  const navigate = useNavigate()

  // Arriving at the form should never show a failure from an earlier attempt.
  useEffect(() => { clearError() }, [clearError])

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const validateForm = () => {
    const newErrors = {}
    if (!formData.fullName.trim()) newErrors.fullName = 'Name is required'
    if (!formData.email) newErrors.email = 'Email is required'
    if (!formData.password) newErrors.password = 'Password is required'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return
    setLoading(true)
    try {
      await signup({
        full_name: formData.fullName,
        email: formData.email,
        password: formData.password
      })
    } catch (err) {
      console.error('Signup failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }))
  }

  return (
    <div className="min-h-screen bg-white grid grid-cols-1 lg:grid-cols-2">
      {/* Left Column - Decorative */}
      <div className="hidden lg:flex relative bg-[#F5EFE7] items-center justify-center overflow-hidden">
        {/* Abstract Blob Background */}
        <div className="absolute w-[140%] h-[140%] bg-[#C9A86A] rounded-[40%_60%_60%_40%_/_40%_40%_60%_60%] animate-blob opacity-20 transform -translate-x-1/2 -translate-y-1/2 top-1/2 left-1/2"></div>
        <div className="absolute w-[120%] h-[120%] bg-[#C9A86A] rounded-[30%_70%_70%_30%_/_30%_30%_70%_70%] opacity-40 transform translate-x-10 translate-y-10"></div>
        
        {/* Main Image Container with Blob Mask */}
        <div className="relative w-[500px] h-[600px] z-10 transition-transform hover:scale-105 duration-700">
           {/* Blob Shape Behind Image */}
           <div className="absolute inset-0 bg-[#C9A86A] rounded-[38%_62%_63%_37%_/_41%_44%_56%_59%] transform rotate-12 shadow-2xl"></div>
           
           {/* Image Masked */}
           <div className="absolute inset-4 overflow-hidden rounded-[38%_62%_63%_37%_/_41%_44%_56%_59%] transform rotate-12 ring-4 ring-white/30">
             <img 
               src="https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=1000&auto=format&fit=crop" 
               alt="Grocery Shopping" 
               className="w-full h-full object-cover transform -rotate-12 scale-125"
             />
           </div>
        </div>
      </div>

      {/* Right Column - Form */}
      <div className="flex items-center justify-center p-8 sm:p-12 lg:p-16 bg-white">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center lg:text-left">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Create your Free Account</h1>
            <p className="text-gray-500">Join SmartGrocer today</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-xl flex items-center gap-2 text-sm">
                <X className="w-4 h-4" /> {error}
              </div>
            )}

            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-gray-600 font-medium ml-1">Full Name</Label>
                <Input
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your Full Name here"
                  className="bg-gray-100 border-none rounded-xl py-6 px-4 text-gray-700 placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-[#C9A86A] transition-all"
                />
                {errors.fullName && <p className="text-red-500 text-xs ml-1 mt-1">{errors.fullName}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-600 font-medium ml-1">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your Email here"
                  className="bg-gray-100 border-none rounded-xl py-6 px-4 text-gray-700 placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-[#C9A86A] transition-all"
                />
                {errors.email && <p className="text-red-500 text-xs ml-1 mt-1">{errors.email}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-gray-600 font-medium ml-1">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your Password here"
                  className="bg-gray-100 border-none rounded-xl py-6 px-4 text-gray-700 placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-[#C9A86A] transition-all"
                />
                {errors.password && <p className="text-red-500 text-xs ml-1 mt-1">{errors.password}</p>}
              </div>
            </div>

            <Button 
              type="submit" 
              disabled={loading}
              className="w-full bg-[#C9A86A] hover:bg-[#8B6F47] text-white font-bold py-6 text-lg rounded-xl shadow-lg shadow-[#C9A86A]/20 transition-all hover:scale-[1.02] active:scale-95"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </Button>

            <div className="text-center font-medium text-gray-500">
              Already have a account? <Link to="/login" className="text-[#C9A86A] hover:underline">Log in</Link>
            </div>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-gray-400 uppercase tracking-widest">- OR -</span>
              </div>
            </div>

            <div className="flex flex-col">
              <button type="button" className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-gray-100 rounded-xl hover:bg-gray-50 transition-colors font-medium text-gray-600">
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-6 h-6" alt="Google" />
                <span>Continue with Google</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Signup