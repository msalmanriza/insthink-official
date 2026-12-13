import { createContext } from 'react'
import type {
  Category,
  CategoryStatus,
  Customer,
  CustomerStatus,
  InventoryMovement,
  InventoryMovementType,
  Order,
  OrderStatus,
  Product,
} from '../types'

export interface ProductInput {
  name: string
  category: string
  price: number
  originalPrice?: number | null
  stock: number
  sizes: string[]
  description: string
  image: string
  isFeatured?: boolean
}

export interface CategoryInput {
  title: string
  slug: string
  description: string
  image: string
  status: CategoryStatus
}

export interface CustomerInput {
  name: string
  email: string
  password?: string
  phone: string
  address: string
  city: string
  postalCode: string
  status: CustomerStatus
}

export interface AdminDataContextValue {
  products: Product[]
  categories: Category[]
  orders: Order[]
  inventoryMovements: InventoryMovement[]
  customers: Customer[]
  loading: boolean
  error: string | null
  toast: string | null
  showToast: (message: string) => void
  dismissToast: () => void
  refresh: () => Promise<void>
  createProduct: (input: ProductInput) => Promise<void>
  updateProduct: (id: string, input: ProductInput) => Promise<void>
  setProductFeatured: (id: string, isFeatured: boolean) => Promise<void>
  deleteProduct: (id: string) => Promise<void>
  createCategory: (input: CategoryInput) => Promise<void>
  updateCategory: (id: string, input: CategoryInput) => Promise<void>
  deleteCategory: (id: string) => Promise<void>
  updateOrderStatus: (id: string, status: OrderStatus) => Promise<void>
  deleteOrder: (id: string) => Promise<void>
  adjustStock: (
    productId: string,
    type: InventoryMovementType,
    quantity: number,
    reason: string,
  ) => Promise<void>
  createCustomer: (input: CustomerInput) => Promise<void>
  updateCustomer: (id: string, input: CustomerInput) => Promise<void>
  deleteCustomer: (id: string) => Promise<void>
}

export const AdminDataContext = createContext<AdminDataContextValue | null>(null)
