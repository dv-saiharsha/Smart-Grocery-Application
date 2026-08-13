import { createContext, useContext, useReducer, useEffect, useCallback } from 'react'
import authService from '../services/authService'
import { supabase } from '../lib/supabase'

const AuthContext = createContext()

const initialState = {
  user: null,
  isAuthenticated: false,
  loading: true,
  error: null,
}

const authReducer = (state, action) => {
  switch (action.type) {
    case 'AUTH_START':
      return { ...state, loading: true, error: null }
    case 'AUTH_SUCCESS':
      return { ...state, user: action.payload, isAuthenticated: true, loading: false, error: null }
    case 'AUTH_FAILURE':
      return { ...state, user: null, isAuthenticated: false, loading: false, error: action.payload }
    case 'LOGOUT':
      return { ...state, user: null, isAuthenticated: false, loading: false, error: null }
    case 'CLEAR_ERROR':
      return { ...state, error: null }
    default:
      return state
  }
}

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState)

  const loadUser = useCallback(async () => {
    try {
      const user = await authService.getCurrentUser()
      if (user) {
        dispatch({ type: 'AUTH_SUCCESS', payload: user })
      } else {
        dispatch({ type: 'AUTH_FAILURE', payload: null })
      }
    } catch (error) {
      dispatch({ type: 'AUTH_FAILURE', payload: error.message })
    }
  }, [])

  useEffect(() => {
    loadUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        dispatch({ type: 'LOGOUT' })
        return
      }
      // Supabase warns against awaiting inside this callback — it holds an
      // internal lock, so the profile fetch is deferred to a fresh task.
      if (session && ['SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED', 'INITIAL_SESSION'].includes(event)) {
        setTimeout(loadUser, 0)
      }
    })

    return () => subscription?.unsubscribe()
  }, [loadUser])

  const login = async (email, password) => {
    dispatch({ type: 'AUTH_START' })
    try {
      const result = await authService.login(email, password)
      dispatch({ type: 'AUTH_SUCCESS', payload: result.user })
      return { success: true, user: result.user }
    } catch (error) {
      dispatch({ type: 'AUTH_FAILURE', payload: error.message })
      return { success: false, error: error.message }
    }
  }

  const signup = async (userData) => {
    dispatch({ type: 'AUTH_START' })
    try {
      const result = await authService.signup(userData)
      if (result.needsEmailConfirmation) {
        dispatch({ type: 'AUTH_FAILURE', payload: null })
        return { success: true, needsEmailConfirmation: true, message: result.message }
      }
      dispatch({ type: 'AUTH_SUCCESS', payload: result.user })
      return { success: true, user: result.user }
    } catch (error) {
      dispatch({ type: 'AUTH_FAILURE', payload: error.message })
      return { success: false, error: error.message }
    }
  }

  const logout = async () => {
    try {
      await authService.logout()
    } finally {
      dispatch({ type: 'LOGOUT' })
    }
  }

  const updateProfile = async (updates) => {
    await authService.updateProfile(updates)
    await loadUser()
  }

  // Memoised so consumers can safely depend on it in an effect.
  const clearError = useCallback(() => dispatch({ type: 'CLEAR_ERROR' }), [])

  return (
    <AuthContext.Provider value={{ ...state, login, signup, logout, updateProfile, clearError }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
