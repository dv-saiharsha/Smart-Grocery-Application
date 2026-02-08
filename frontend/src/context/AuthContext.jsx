import React, { createContext, useContext, useReducer, useEffect } from 'react'
import authService from '../services/authService'
import { supabase } from '../lib/supabase'

const AuthContext = createContext()

const initialState = {
  user: null,
  isAuthenticated: false,
  loading: true,
  error: null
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

  useEffect(() => {
    checkAuthStatus()
    
    // Listen to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session) {
        try {
          const user = await authService.getCurrentUser()
          dispatch({ type: 'AUTH_SUCCESS', payload: user })
        } catch (error) {
          console.error('Error getting user:', error)
        }
      } else if (event === 'SIGNED_OUT') {
        dispatch({ type: 'LOGOUT' })
      }
    })

    return () => {
      subscription?.unsubscribe()
    }
  }, [])

  const checkAuthStatus = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        const user = await authService.getCurrentUser()
        dispatch({ type: 'AUTH_SUCCESS', payload: user })
      } else {
        dispatch({ type: 'AUTH_FAILURE', payload: null })
      }
    } catch (error) {
      dispatch({ type: 'AUTH_FAILURE', payload: error.message })
    }
  }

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
      dispatch({ type: 'AUTH_SUCCESS', payload: result.user })
      return { success: true, user: result.user }
    } catch (error) {
      dispatch({ type: 'AUTH_FAILURE', payload: error.message })
      return { success: false, error: error.message }
    }
  }

  const logout = async () => {
    await authService.logout()
    dispatch({ type: 'LOGOUT' })
  }

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' })
  }

  const value = {
    ...state,
    login,
    signup,
    logout,
    clearError
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}