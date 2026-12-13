export interface Product {
  id: string
  slug?: string
  name: string
  price: string
  priceValue: number
  originalPrice?: string
  rating: number
  reviewCount: number
  image: string
  discount: string
  category: string
  categoryName?: string
  description: string
  sizes: string[]
  stock: number
  isActive?: boolean
  isFeatured?: boolean
}

export type CategoryStatus = 'Active' | 'Inactive'

export interface Category {
  id: string
  title: string
  slug: string
  href: string
  image: string
  description: string
  count: number
  status: CategoryStatus
}

export interface TrustBadge {
  id: number
  icon: string
  title: string
  description: string
}

export interface NavItem {
  label: string
  to: string
}

export interface FooterColumn {
  title: string
  links: { label: string; to: string }[]
}

export interface ContactItem {
  type: 'email' | 'phone' | 'location_on'
  value: string
  icon: string
}

export type UserRole = 'user' | 'admin'

export interface AuthUser {
  id?: string
  name: string
  email: string
  role: UserRole
  phone?: string
  address?: string
}

export interface CartItem {
  productId: string
  size: string
  qty: number
}

export interface OrderCustomer {
  fullName: string
  email: string
  phone: string
  address: string
  city: string
  postalCode: string
  notes?: string
}

export interface OrderItem {
  productId: string
  name: string
  size: string
  qty: number
  unitPrice: number
  lineTotal: number
  image: string
}

export type OrderStatus =
  | 'Pending'
  | 'Paid'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Refunded'
  | 'Cancelled'

export interface Order {
  id: string
  mongoId?: string
  orderNumber?: string
  items: OrderItem[]
  subtotal: number
  shipping: number
  total: number
  customer: OrderCustomer
  paymentMethod: string
  shippingMethod: string
  createdAt: string
  status: OrderStatus
}

export type CustomerStatus = 'Active' | 'Inactive'

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  address: string
  city: string
  postalCode: string
  status: CustomerStatus
  createdAt: string
  orderCount?: number
  totalSpent?: number
}

export type InventoryMovementType = 'in' | 'out' | 'adjustment'

export interface InventoryMovement {
  id: string
  productId: string
  productName: string
  type: InventoryMovementType
  quantity: number
  reason: string
  createdAt: string
}
