import { createContext } from 'react'
import type { CartItem, Order, OrderCustomer } from '../types'

export interface PlaceOrderInput {
  customer: OrderCustomer
  paymentMethod: string
  shippingMethod: string
  shippingCost: number
}

export interface StoreContextValue {
  cart: CartItem[]
  wishlist: string[]
  orders: Order[]
  cartCount: number
  cartSubtotal: number
  addToCart: (productId: string, size: string, qty?: number) => void
  removeFromCart: (productId: string, size: string) => void
  updateQty: (productId: string, size: string, qty: number) => void
  clearCart: () => void
  toggleWishlist: (productId: string) => void
  isWishlisted: (productId: string) => boolean
  placeOrder: (input: PlaceOrderInput) => Promise<Order>
  refreshOrders: () => Promise<void>
  toast: string | null
  showToast: (message: string) => void
  dismissToast: () => void
}

export const StoreContext = createContext<StoreContextValue | null>(null)
