import { supabase } from '../lib/supabase'

// Authentication service using Supabase
const authService = {
  async login(email, password) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      
      if (error) throw error
      
      // Create basic user object immediately from auth data
      const user = {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.name || email.split('@')[0],
        role: 'customer',
        avatar: data.user.user_metadata?.avatar || null,
        phone: null,
        address: {}
      }
      
      // Try to get/create profile in background (non-blocking)
      this.ensureUserProfile(data.user).catch(err => {
        console.warn('Profile sync failed (non-critical):', err)
      })
      
      // Store user in localStorage for quick access
      localStorage.setItem('user', JSON.stringify(user))
      
      return {
        user,
        token: data.session.access_token
      }
    } catch (error) {
      throw new Error(error.message || 'Login failed')
    }
  },

  async ensureUserProfile(authUser) {
    try {
      // Check if profile exists
      const { data: userProfile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle()
      
      // If profile doesn't exist, create it
      if (!userProfile && (!profileError || profileError.code === 'PGRST116')) {
        await supabase
          .from('users')
          .insert([{
            id: authUser.id,
            email: authUser.email,
            name: authUser.user_metadata?.name || authUser.email.split('@')[0],
            role: 'customer',
            avatar: null
          }])
      }
    } catch (error) {
      console.error('Background profile sync error:', error)
    }
  },

  async signup(userData) {
    try {
      const { email, password, name, role = 'customer' } = userData
      
      // Sign up with Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            role
          }
        }
      })
      
      if (error) throw error
      
      // Create user profile in users table
      if (data.user) {
        const { error: profileError } = await supabase
          .from('users')
          .insert([{
            id: data.user.id,
            email: data.user.email,
            name,
            role,
            avatar: null
          }])
        
        if (profileError) {
          console.error('Error creating user profile:', profileError)
        }
      }
      
      return {
        message: 'Please check your email to verify your account',
        user: data.user
      }
    } catch (error) {
      throw new Error(error.message || 'Signup failed')
    }
  },

  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (error) throw error
      if (!user) return null
      
      // Return user immediately from auth data
      const userData = {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name || user.email.split('@')[0],
        role: 'customer',
        avatar: user.user_metadata?.avatar || null,
        phone: userProfile?.phone || null,
        address: userProfile?.address || {}
      }
      
      localStorage.setItem('user', JSON.stringify(userData))
      return userData
    } catch (error) {
      localStorage.removeItem('user')
      throw new Error(error.message || 'Failed to get user')
    }
  },

  async refreshToken() {
    try {
      const { data, error } = await supabase.auth.refreshSession()
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Token refresh failed')
    }
  },

  async forgotPassword(email) {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      })
      
      if (error) throw error
      
      return {
        message: 'Password reset link has been sent to your email'
      }
    } catch (error) {
      throw new Error(error.message || 'Password reset failed')
    }
  },

  async resetPassword(newPassword) {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      })
      
      if (error) throw error
      
      return {
        message: 'Password has been reset successfully'
      }
    } catch (error) {
      throw new Error(error.message || 'Password reset failed')
    }
  },

  async googleLogin() {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      })
      
      if (error) throw error
      return data
    } catch (error) {
      throw new Error(error.message || 'Google login failed')
    }
  },

  async logout() {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      
      localStorage.removeItem('user')
    } catch (error) {
      console.error('Logout error:', error)
      localStorage.removeItem('user')
    }
  },

  // Listen to auth state changes
  onAuthStateChange(callback) {
    return supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session)
    })
  }
}

export default authService