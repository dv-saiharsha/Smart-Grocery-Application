import { createContext, useContext, useReducer, useEffect, useCallback, useRef } from 'react'
import { cartService } from '../services/cartService'
import { useAuth } from './AuthContext'

const CartContext = createContext()

const GUEST_CART_KEY = 'cart'

const initialState = {
  items: [],
  total: 0,
  itemCount: 0,
  loading: false,
}

const withTotals = (items) => ({
  items,
  total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
  loading: false,
})

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'SET_ITEMS':
      return withTotals(action.payload)
    case 'SET_LOADING':
      return { ...state, loading: action.payload }
    case 'ADD_ITEM': {
      const existing = state.items.find(item => item.id === action.payload.id)
      const items = existing
        ? state.items.map(item =>
            item.id === action.payload.id
              ? { ...item, quantity: item.quantity + action.payload.quantity }
              : item
          )
        : [...state.items, action.payload]
      return withTotals(items)
    }
    case 'REMOVE_ITEM':
      return withTotals(state.items.filter(item => item.id !== action.payload))
    case 'UPDATE_QUANTITY':
      return withTotals(
        state.items
          .map(item => (item.id === action.payload.id ? { ...item, quantity: action.payload.quantity } : item))
          .filter(item => item.quantity > 0)
      )
    case 'CLEAR_CART':
      return { ...initialState }
    default:
      return state
  }
}

const readGuestCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(GUEST_CART_KEY) ?? '{}')
    return Array.isArray(saved.items) ? saved.items : []
  } catch {
    return []
  }
}

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState)
  const { isAuthenticated, user } = useAuth()
  const mergedForUser = useRef(null)

  const loadCart = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const rows = await cartService.getCart()
      dispatch({
        type: 'SET_ITEMS',
        payload: rows.map(row => ({
          id: row.id,
          product_id: row.product_id,
          name: row.products?.name ?? 'Unknown product',
          price: parseFloat(row.products?.price ?? 0),
          image: row.products?.image_url ?? '',
          quantity: row.quantity,
          stock: row.products?.stock ?? 0,
          unit: row.products?.unit ?? 'unit',
        })),
      })
    } catch (error) {
      console.error('Failed to load cart:', error)
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated || !user) {
      mergedForUser.current = null
      dispatch({ type: 'SET_ITEMS', payload: readGuestCart() })
      return
    }

    // Carry anything added while signed out into the account cart, once per user.
    const sync = async () => {
      if (mergedForUser.current !== user.id) {
        mergedForUser.current = user.id
        const guestItems = readGuestCart()
        if (guestItems.length) {
          try {
            await cartService.mergeGuestCart(guestItems)
            localStorage.removeItem(GUEST_CART_KEY)
          } catch (error) {
            console.error('Failed to merge guest cart:', error)
          }
        }
      }
      await loadCart()
    }

    sync()
  }, [isAuthenticated, user, loadCart])

  useEffect(() => {
    if (!isAuthenticated) {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify({ items: state.items }))
    }
  }, [state.items, isAuthenticated])

  const addItem = async (product, quantity = 1) => {
    if (!isAuthenticated || !user) {
      dispatch({
        type: 'ADD_ITEM',
        payload: {
          id: product.id,
          product_id: product.id,
          name: product.name,
          price: parseFloat(product.price),
          image: product.imageUrl ?? product.image_url ?? product.image ?? '',
          quantity,
          stock: product.stock ?? 0,
          unit: product.unit ?? 'unit',
        },
      })
      return
    }

    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      await cartService.addToCart(product.id, quantity)
      await loadCart()
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const removeItem = async (itemId) => {
    if (!isAuthenticated) {
      dispatch({ type: 'REMOVE_ITEM', payload: itemId })
      return
    }

    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      await cartService.removeFromCart(itemId)
      await loadCart()
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const updateQuantity = async (itemId, quantity) => {
    if (!isAuthenticated) {
      dispatch({ type: 'UPDATE_QUANTITY', payload: { id: itemId, quantity } })
      return
    }

    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      if (quantity <= 0) {
        await cartService.removeFromCart(itemId)
      } else {
        await cartService.updateCartItem(itemId, quantity)
      }
      await loadCart()
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const clearCart = async () => {
    if (!isAuthenticated) {
      localStorage.removeItem(GUEST_CART_KEY)
      dispatch({ type: 'CLEAR_CART' })
      return
    }

    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      await cartService.clearCart()
      dispatch({ type: 'CLEAR_CART' })
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  return (
    <CartContext.Provider
      value={{
        ...state,
        addItem,
        removeItem,
        removeFromCart: removeItem,
        updateQuantity,
        clearCart,
        reloadCart: loadCart,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
