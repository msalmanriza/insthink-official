import * as React from 'react'
import { adminApi } from '../services/api'
import type {
  Category,
  Customer,
  InventoryMovement,
  InventoryMovementType,
  Order,
  OrderStatus,
  Product,
} from '../types'
import { AdminDataContext } from './AdminDataContext'
import type {
  AdminDataContextValue,
  CategoryInput,
  CustomerInput,
  ProductInput,
} from './AdminDataContext'
import { useAuth } from './useAuth'
import { useCatalog } from './useCatalog'

interface AdminState {
  products: Product[]
  categories: Category[]
  orders: Order[]
  inventoryMovements: InventoryMovement[]
  customers: Customer[]
}

const EMPTY_STATE: AdminState = {
  products: [],
  categories: [],
  orders: [],
  inventoryMovements: [],
  customers: [],
}

const toMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.'

const productBody = (input: ProductInput): Record<string, unknown> => ({
  name: input.name.trim(),
  category: input.category,
  price: input.price,
  compareAtPrice: input.originalPrice ?? null,
  stock: input.stock,
  sizes: input.sizes,
  description: input.description.trim(),
  image: input.image,
  ...(input.isFeatured === undefined ? {} : { isFeatured: input.isFeatured }),
})

const categoryBody = (input: CategoryInput): Record<string, unknown> => ({
  name: input.title.trim(),
  slug: input.slug.trim(),
  description: input.description.trim(),
  image: input.image,
  isActive: input.status === 'Active',
})

const customerBody = (input: CustomerInput): Record<string, unknown> => {
  const address = [input.address, input.city, input.postalCode]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ')

  return {
    name: input.name.trim(),
    email: input.email.trim(),
    password: input.password,
    phone: input.phone.trim(),
    address,
    isActive: input.status === 'Active',
  }
}

export const AdminDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth()
  const { refresh: refreshCatalog } = useCatalog()
  const [state, setState] = React.useState<AdminState>(EMPTY_STATE)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [toast, setToast] = React.useState<string | null>(null)
  const toastTimer = React.useRef<number | undefined>(undefined)

  React.useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  const showToast = React.useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2800)
  }, [])

  const dismissToast = React.useCallback(() => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    setToast(null)
  }, [])

  const refresh = React.useCallback(async () => {
    if (!user || user.role !== 'admin') {
      setState(EMPTY_STATE)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const [products, categories, orders, inventory, customers] = await Promise.all([
        adminApi.listProducts(),
        adminApi.listCategories(),
        adminApi.listOrders(),
        adminApi.getInventory(),
        adminApi.listCustomers(),
      ])
      setState({
        products,
        categories,
        orders,
        inventoryMovements: inventory.movements,
        customers,
      })
    } catch (refreshError) {
      const message = toMessage(refreshError)
      setError(message)
      showToast(message)
    } finally {
      setLoading(false)
    }
  }, [showToast, user])

  React.useEffect(() => {
    void refresh()
  }, [refresh])

  const createProduct = React.useCallback(
    async (input: ProductInput) => {
      await adminApi.createProduct(productBody(input))
      await Promise.all([refresh(), refreshCatalog()])
    },
    [refresh, refreshCatalog],
  )

  const updateProduct = React.useCallback(
    async (id: string, input: ProductInput) => {
      await adminApi.updateProduct(id, productBody(input))
      await Promise.all([refresh(), refreshCatalog()])
    },
    [refresh, refreshCatalog],
  )

  const deleteProduct = React.useCallback(
    async (id: string) => {
      await adminApi.deleteProduct(id)
      await Promise.all([refresh(), refreshCatalog()])
    },
    [refresh, refreshCatalog],
  )

  const setProductFeatured = React.useCallback(
    async (id: string, isFeatured: boolean) => {
      await adminApi.updateProduct(id, { isFeatured })
      await Promise.all([refresh(), refreshCatalog()])
    },
    [refresh, refreshCatalog],
  )

  const createCategory = React.useCallback(
    async (input: CategoryInput) => {
      await adminApi.createCategory(categoryBody(input))
      await refresh()
    },
    [refresh],
  )

  const updateCategory = React.useCallback(
    async (id: string, input: CategoryInput) => {
      await adminApi.updateCategory(id, categoryBody(input))
      await refresh()
    },
    [refresh],
  )

  const deleteCategory = React.useCallback(
    async (id: string) => {
      await adminApi.deleteCategory(id)
      await refresh()
    },
    [refresh],
  )

  const updateOrderStatus = React.useCallback(
    async (id: string, status: OrderStatus) => {
      const target = state.orders.find((order) => order.id === id)
      await adminApi.updateOrderStatus(target?.mongoId ?? id, status)
      await refresh()
    },
    [refresh, state.orders],
  )

  const deleteOrder = React.useCallback(
    async (id: string) => {
      const target = state.orders.find((order) => order.id === id)
      await adminApi.deleteOrder(target?.mongoId ?? id)
      await refresh()
    },
    [refresh, state.orders],
  )

  const adjustStock = React.useCallback(
    async (productId: string, type: InventoryMovementType, quantity: number, reason: string) => {
      await adminApi.adjustInventory({ productId, type, quantity, reason: reason.trim() })
      await refresh()
    },
    [refresh],
  )

  const createCustomer = React.useCallback(
    async (input: CustomerInput) => {
      await adminApi.createCustomer(customerBody(input))
      await refresh()
    },
    [refresh],
  )

  const updateCustomer = React.useCallback(
    async (id: string, input: CustomerInput) => {
      await adminApi.updateCustomer(id, customerBody(input))
      await refresh()
    },
    [refresh],
  )

  const deleteCustomer = React.useCallback(
    async (id: string) => {
      await adminApi.deleteCustomer(id)
      await refresh()
    },
    [refresh],
  )

  const value: AdminDataContextValue = {
    products: state.products,
    categories: state.categories,
    orders: state.orders,
    inventoryMovements: state.inventoryMovements,
    customers: state.customers,
    loading,
    error,
    toast,
    showToast,
    dismissToast,
    refresh,
    createProduct,
    updateProduct,
    setProductFeatured,
    deleteProduct,
    createCategory,
    updateCategory,
    deleteCategory,
    updateOrderStatus,
    deleteOrder,
    adjustStock,
    createCustomer,
    updateCustomer,
    deleteCustomer,
  }

  return (
    <AdminDataContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-[60] inline-flex max-w-[calc(100vw-3rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-dark-bar px-4 py-3 text-light-inverse-on-surface shadow-lg"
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
    </AdminDataContext.Provider>
  )
}
