import React, { createContext, useContext, useReducer, useEffect } from 'react'
import { cartService } from '../services/cartService'
import { useAuth } from './AuthContext'

const CartContext = createContext()

const initialState = {
  items: [],
  total: 0,
  itemCount: 0,
  loading: false
}

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_CART':
      return { ...state, ...action.payload, loading: false }
    case 'SET_LOADING':
      return { ...state, loading: action.payload }
    case 'ADD_ITEM': {
      const existingItem = state.items.find(item => item.id === action.payload.id)
      let updatedItems
      
      if (existingItem) {
        updatedItems = state.items.map(item =>
          item.id === action.payload.id
            ? { ...item, quantity: item.quantity + action.payload.quantity }
            : item
        )
      } else {
        updatedItems = [...state.items, action.payload]
      }
      
      const total = updatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      const itemCount = updatedItems.reduce((sum, item) => sum + item.quantity, 0)
      
      return { items: updatedItems, total, itemCount, loading: false }
    }
    case 'REMOVE_ITEM': {
      const updatedItems = state.items.filter(item => item.id !== action.payload)
      const total = updatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      const itemCount = updatedItems.reduce((sum, item) => sum + item.quantity, 0)
      
      return { items: updatedItems, total, itemCount, loading: false }
    }
    case 'UPDATE_QUANTITY': {
      const updatedItems = state.items.map(item =>
        item.id === action.payload.id
          ? { ...item, quantity: action.payload.quantity }
          : item
      ).filter(item => item.quantity > 0)
      
      const total = updatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      const itemCount = updatedItems.reduce((sum, item) => sum + item.quantity, 0)
      
      return { items: updatedItems, total, itemCount, loading: false }
    }
    case 'CLEAR_CART':
      return { ...initialState, loading: false }
    default:
      return state
  }
}

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState)
  const { isAuthenticated, user } = useAuth()

  const loadCart = async () => {
    if (!isAuthenticated) return
    
    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      const cartItems = await cartService.getCart()
      
      console.log('Cart items loaded:', cartItems)
      
      // Check if cartItems is valid
      if (!cartItems || cartItems.length === 0) {
        dispatch({ type: 'LOAD_CART', payload: { items: [], total: 0, itemCount: 0 } })
        return
      }
      
      // Transform cart items to match state structure
      const items = cartItems.map(item => ({
        id: item.id,
        product_id: item.product_id,
        name: item.products?.name || 'Unknown Product',
        price: parseFloat(item.products?.price || 0),
        image: item.products?.image_url || '',
        quantity: item.quantity,
        stock: item.products?.stock || 0,
        unit: item.products?.unit || 'unit'
      }))
      
      const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
      
      console.log('Cart loaded:', { itemCount, total, items })
      
      dispatch({ type: 'LOAD_CART', payload: { items, total, itemCount } })
    } catch (error) {
      console.error('Error loading cart:', error)
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }

  useEffect(() => {
    if (isAuthenticated && user) {
      loadCart()
    } else {
      // Load from localStorage for guest users
      const savedCart = localStorage.getItem('cart')
      if (savedCart) {
        dispatch({ type: 'LOAD_CART', payload: JSON.parse(savedCart) })
      }
    }
  }, [isAuthenticated, user])

  useEffect(() => {
    // Save cart to localStorage for guest users
    if (!isAuthenticated) {
      localStorage.setItem('cart', JSON.stringify(state))
    }
  }, [state, isAuthenticated])

  const addItem = async (product, quantity = 1) => {
    console.log('addItem called - isAuthenticated:', isAuthenticated, 'user:', user)
    
    if (!isAuthenticated || !user) {
      // Local cart for guest users
      console.log('Adding to local cart (guest):', product.name, 'x', quantity)
      dispatch({
        type: 'ADD_ITEM',
        payload: {
          id: product.id,
          product_id: product.id,
          name: product.name,
          price: product.price,
          image: product.image_url || product.image,
          quantity
        }
      })
      return
    }

    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      console.log('Adding to cart (authenticated) - user.id:', user.id, 'product:', product.name, 'x', quantity)
      await cartService.addToCart(product.id, quantity)
      await loadCart()
      console.log('Cart updated successfully')
    } catch (error) {
      console.error('Error adding to cart:', error)
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const removeItem = async (itemId) => {
    if (!isAuthenticated) {
      // Local cart for guest users
      dispatch({ type: 'REMOVE_ITEM', payload: itemId })
      return
    }

    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      await cartService.removeFromCart(itemId)
      await loadCart()
    } catch (error) {
      console.error('Error removing from cart:', error)
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const updateQuantity = async (itemId, quantity) => {
    if (!isAuthenticated) {
      // Local cart for guest users
      dispatch({ type: 'UPDATE_QUANTITY', payload: { id: itemId, quantity } })
      return
    }

    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      if (quantity <= 0) {
        await cartService.removeFromCart(itemId)
      } else {
        await cartService.updateCartItem(itemId, quantity)
      }
      await loadCart()
    } catch (error) {
      console.error('Error updating cart:', error)
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const clearCart = async () => {
    if (!isAuthenticated) {
      // Local cart for guest users
      dispatch({ type: 'CLEAR_CART' })
      return
    }

    try {
      dispatch({ type: 'SET_LOADING', payload: true })
      await cartService.clearCart()
      dispatch({ type: 'CLEAR_CART' })
    } catch (error) {
      console.error('Error clearing cart:', error)
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const value = {
    ...state,
    addItem,
    removeItem,
    removeFromCart: removeItem, // Alias for compatibility
    updateQuantity,
    clearCart
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}