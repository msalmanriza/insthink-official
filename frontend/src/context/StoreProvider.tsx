import * as React from 'react'
import { orderApi } from '../services/api'
import type { CartItem, Order } from '../types'
import { StoreContext } from './StoreContext'
import type { PlaceOrderInput, StoreContextValue } from './StoreContext'
import { useCatalog } from './useCatalog'
import { useAuth } from './useAuth'

const CART_KEY = 'insthink.cart'
const WISHLIST_KEY = 'insthink.wishlist'

const readStorage = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

const writeStorage = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage can be unavailable (private mode); the in-memory state still works.
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { products } = useCatalog()
  const { user } = useAuth()
  const [cart, setCart] = React.useState<CartItem[]>(() =>
    readStorage<CartItem[]>(CART_KEY, []).map((line) => ({ ...line, productId: String(line.productId) })),
  )
  const [wishlist, setWishlist] = React.useState<string[]>(() =>
    readStorage<unknown[]>(WISHLIST_KEY, []).map((id) => String(id)),
  )
  const [orders, setOrders] = React.useState<Order[]>([])
  const [toast, setToast] = React.useState<string | null>(null)
  const toastTimer = React.useRef<number | undefined>(undefined)

  React.useEffect(() => {
    writeStorage(CART_KEY, cart)
  }, [cart])

  React.useEffect(() => {
    writeStorage(WISHLIST_KEY, wishlist)
  }, [wishlist])

  React.useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  const showToast = React.useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const dismissToast = React.useCallback(() => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    setToast(null)
  }, [])

  const refreshOrders = React.useCallback(async () => {
    if (!user) {
      setOrders([])
      return
    }
    try {
      const list = await orderApi.my()
      setOrders(list)
    } catch {
      // Keep the in-memory order list when the API is unavailable.
    }
  }, [user])

  React.useEffect(() => {
    void refreshOrders()
  }, [refreshOrders])

  const addToCart = React.useCallback(
    (productId: string, size: string, qty = 1) => {
      const safeQty = Math.max(1, Math.floor(qty))
      setCart((prev) => {
        const existing = prev.find((line) => line.productId === productId && line.size === size)
        if (existing) {
          return prev.map((line) =>
            line.productId === productId && line.size === size ? { ...line, qty: line.qty + safeQty } : line,
          )
        }
        return [...prev, { productId, size, qty: safeQty }]
      })
      const product = products.find((item) => item.id === productId)
      showToast(product ? `Added ${product.name} to cart` : 'Added to cart')
    },
    [products, showToast],
  )

  const removeFromCart = React.useCallback((productId: string, size: string) => {
    setCart((prev) => prev.filter((line) => !(line.productId === productId && line.size === size)))
  }, [])

  const updateQty = React.useCallback((productId: string, size: string, qty: number) => {
    setCart((prev) =>
      prev.map((line) =>
        line.productId === productId && line.size === size ? { ...line, qty: Math.max(1, qty) } : line,
      ),
    )
  }, [])

  const clearCart = React.useCallback(() => setCart([]), [])

  const toggleWishlist = React.useCallback(
    (productId: string) => {
      const has = wishlist.includes(productId)
      setWishlist(has ? wishlist.filter((id) => id !== productId) : [...wishlist, productId])
      showToast(has ? 'Removed from wishlist' : 'Saved to wishlist')
    },
    [showToast, wishlist],
  )

  const isWishlisted = React.useCallback((productId: string) => wishlist.includes(productId), [wishlist])

  const placeOrder = React.useCallback(
    async (input: PlaceOrderInput): Promise<Order> => {
      if (!user) {
        throw new Error('Please sign in before checking out.')
      }
      if (cart.length === 0) {
        throw new Error('Your cart is empty.')
      }

      const order = await orderApi.create({
        items: cart.map((line) => ({
          product: line.productId,
          size: line.size,
          quantity: line.qty,
        })),
        shippingAddress: {
          fullName: input.customer.fullName,
          phone: input.customer.phone,
          street: input.customer.address,
          city: input.customer.city,
          postalCode: input.customer.postalCode,
          notes: input.customer.notes,
        },
        paymentMethod: input.paymentMethod,
        shippingMethod: input.shippingMethod,
      })

      setOrders((prev) => [order, ...prev])
      setCart([])
      showToast(`Order ${order.id} confirmed`)
      return order
    },
    [cart, showToast, user],
  )

  const cartCount = cart.reduce((sum, line) => sum + line.qty, 0)
  const cartSubtotal = cart.reduce((sum, line) => {
    const product = products.find((item) => item.id === line.productId)
    return sum + (product ? product.priceValue : 0) * line.qty
  }, 0)

  const value: StoreContextValue = {
    cart,
    wishlist,
    orders,
    cartCount,
    cartSubtotal,
    addToCart,
    removeFromCart,
    updateQty,
    clearCart,
    toggleWishlist,
    isWishlisted,
    placeOrder,
    refreshOrders,
    toast,
    showToast,
    dismissToast,
  }

  return (
    <StoreContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 inline-flex max-w-[calc(100vw-3rem)] items-center gap-2 rounded-full bg-dark-bar px-4 py-3 text-light-inverse-on-surface shadow-lg"
        >
          <span className="material-symbols-outlined text-[18px] text-dark-primary" aria-hidden="true">check_circle</span>
          <span className="font-label text-label-lg">{toast}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-white/10"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
          </button>
        </div>
      )}
    </StoreContext.Provider>
  )
}
