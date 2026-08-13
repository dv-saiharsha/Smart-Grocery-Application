import { lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from 'react-query'
import { Loader2 } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ThemeProvider } from './context/ThemeContext'
import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'
import Home from './pages/Home'
import { Toaster } from './components/ui/toaster'
import ErrorBoundary from './components/ErrorBoundary'

// Home renders eagerly; everything else splits into its own chunk so the
// first paint doesn't carry the checkout and analytics code with it.
const Login = lazy(() => import('./pages/Login'))
const Signup = lazy(() => import('./pages/Signup'))
const Products = lazy(() => import('./pages/ProductsNew'))
const ProductDetails = lazy(() => import('./pages/ProductDetails'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'))
const TrackOrder = lazy(() => import('./pages/TrackOrder'))
const Orders = lazy(() => import('./pages/Orders'))
const Offers = lazy(() => import('./pages/Offers'))
const SellerDashboard = lazy(() => import('./pages/SellerDashboard'))
const Analytics = lazy(() => import('./pages/Analytics'))
const Contact = lazy(() => import('./pages/Contact'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 60_000 },
  },
})

const PageLoader = () => (
  <div className="flex items-center justify-center py-32">
    <Loader2 className="w-10 h-10 animate-spin text-[#C9A86A]" />
  </div>
)

// Client-side guards are UX, not security — the database enforces the real
// rules through RLS, so a forged role here still reaches an empty result set.
const RequireAuth = ({ children, roles }) => {
  const { isAuthenticated, loading, user } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader />
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />

  return children
}

const AppRoutes = () => (
  <Suspense fallback={<PageLoader />}>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/products" element={<Products />} />
      <Route path="/products/:id" element={<ProductDetails />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/offers" element={<Offers />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
      <Route path="/order-success/:orderId" element={<RequireAuth><OrderSuccess /></RequireAuth>} />
      <Route path="/track-order/:orderId" element={<RequireAuth><TrackOrder /></RequireAuth>} />
      <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
      <Route path="/seller" element={<RequireAuth roles={['seller', 'admin']}><SellerDashboard /></RequireAuth>} />
      <Route path="/analytics" element={<RequireAuth roles={['admin']}><Analytics /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
)

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <CartProvider>
              <Router>
                <div className="min-h-screen bg-background flex flex-col w-full">
                  <Navbar />
                  <main className="flex-1 w-full">
                    <AppRoutes />
                  </main>
                  <Footer />
                  <Toaster />
                </div>
              </Router>
            </CartProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}

export default App
