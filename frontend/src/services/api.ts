import type {
  AuthUser,
  Category,
  Customer,
  InventoryMovement,
  InventoryMovementType,
  Order,
  OrderItem,
  OrderStatus,
  Product,
} from '../types'
import { productPhotos } from '../data/productImages'

const rawBaseUrl = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5000/api'
export const API_URL = rawBaseUrl.replace(/\/+$/, '')

// Base URL for the backend (used to resolve /uploads/... image paths)
export const BASE_URL = rawBaseUrl.replace('/api', '').replace(/\/+$/, '')

/**
 * Older admin edits could persist a Vite asset path (e.g.
 * `/src/product-assets/pr-jaket1.jpeg` or a hashed `/assets/...` URL) from a
 * previous build. Re-map it to the current bundled asset so historical orders
 * keep showing the right product photo.
 */
const resolveLegacyProductAsset = (value: string): string => {
  const filename = decodeURIComponent(value.split(/[?#]/)[0].split('/').pop() ?? '')
  if (!filename) return ''

  const normalized = filename.replace(/-[A-Za-z0-9_-]{6,}(\.[A-Za-z0-9]+)$/, '$1')
  const match =
    productPhotos.find((photo) => photo.file === filename) ??
    productPhotos.find((photo) => photo.file === normalized) ??
    productPhotos.find(
      (photo) => photo.file.replace(/\.[^.]+$/, '') === normalized.replace(/\.[^.]+$/, ''),
    )

  return match?.src ?? ''
}

/**
 * Normalize every product/order image path before it reaches an <img> tag.
 *
 * - `/uploads/...` is served by the backend, not the Vite dev server, so it
 *   must be prefixed with BASE_URL.
 * - Absolute, data and blob URLs are returned untouched.
 * - Frontend bundle assets (e.g. `/src/product-assets/...`) stay relative.
 * - Legacy or unresolved relative paths fall back to the related product
 *   image when one is available, which keeps old orders from showing a
 *   broken image thumbnail.
 */
export const resolveImageUrl = (
  value?: string | null,
  fallback?: string | null,
): string => {
  const image = (value ?? '').trim()
  const fallbackImage = (fallback ?? '').trim()

  if (!image) return fallbackImage ? resolveImageUrl(fallbackImage) : ''
  if (/^(data:|blob:|https?:\/\/)/i.test(image)) return image
  if (image.startsWith('/uploads/')) return `${BASE_URL}${image}`
  if (image.startsWith('uploads/')) return `${BASE_URL}/${image}`

  const legacyAsset = resolveLegacyProductAsset(image)
  if (legacyAsset) return legacyAsset

  if (image.startsWith('/')) return image

  // A bare legacy filename cannot be resolved reliably. Prefer the related
  // product image instead of requesting a non-existent file from the API.
  return fallbackImage ? resolveImageUrl(fallbackImage) : ''
}

const TOKEN_KEY = 'insthink.token'

export class ApiError extends Error {
  status: number
  details?: unknown

  constructor(message: string, status = 0, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export const getToken = (): string | null => {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export const setToken = (token: string): void => {
  try {
    window.localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // Ignore storage failures; the session still lives in memory.
  }
}

export const clearToken = (): void => {
  try {
    window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore storage failures.
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
}

const request = async <T,>(path: string, options: RequestOptions = {}): Promise<T> => {
  const headers: Record<string, string> = {}
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError(
      'Tidak dapat terhubung ke API Insthink. Pastikan backend sudah berjalan.',
      0,
    )
  }

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      // Expired/invalid session: drop the token and notify listeners so the
      // React auth state cannot keep acting on a stale identity.
      clearToken()
      try {
        window.localStorage.removeItem('insthink.auth')
      } catch {
        // Ignore storage failures.
      }
      window.dispatchEvent(new Event('insthink:unauthorized'))
    }

    const body = (payload ?? {}) as { message?: string; errors?: unknown }
    throw new ApiError(
      body.message || `Permintaan gagal (${response.status}).`,
      response.status,
      body.errors,
    )
  }

  return payload as T
}

export interface PageMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

interface ApiResponse<T> {
  success: boolean
  data: T
  meta?: PageMeta
  message?: string
}

interface PageResponse<T> {
  data: T[]
  meta?: PageMeta
}

const buildQuery = (params: Record<string, string | number | boolean | undefined>): string => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '' || value === false) continue
    search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

type QueryParams = Record<string, string | number | boolean | undefined>

// The API caps a page at 100 items. Walk every page so /shop and
// /admin/products always render the complete catalog instead of silently
// truncating once the collection grows past a single page.
const fetchAllPages = async <DTO, T>(
  path: string,
  map: (dto: DTO) => T,
  query: QueryParams = {},
): Promise<T[]> => {
  const limit = 100
  const first = await request<ApiResponse<DTO[]>>(
    `${path}${buildQuery({ ...query, page: 1, limit })}`,
  )
  const items = first.data.map(map)
  const totalPages = first.meta?.totalPages ?? 1

  if (totalPages <= 1) return items

  const remaining = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) =>
      request<ApiResponse<DTO[]>>(
        `${path}${buildQuery({ ...query, page: index + 2, limit })}`,
      ),
    ),
  )

  for (const page of remaining) {
    items.push(...page.data.map(map))
  }
  return items
}

const money = (value: number): string => `$${value.toFixed(2)}`

// ---------------------------------------------------------------------------
// DTOs (snake/shape mirror of the backend responses)
// ---------------------------------------------------------------------------

export interface UserDTO {
  id: string
  name: string
  email: string
  role: 'user' | 'admin'
  phone?: string
  address?: string
  isActive?: boolean
  createdAt?: string
}

interface CategoryRefDTO {
  _id?: string
  id?: string
  name?: string
  slug?: string
  isActive?: boolean
}

export interface ProductDTO {
  _id?: string
  id?: string
  name: string
  slug?: string
  category: string | CategoryRefDTO
  price: number
  compareAtPrice?: number | null
  discountPercent?: number
  stock?: number
  sizes?: string[]
  description?: string
  image?: string
  rating?: number
  isFeatured?: boolean
  isActive?: boolean
}

export interface CategoryDTO {
  _id?: string
  id?: string
  name: string
  slug: string
  description?: string
  image?: string
  isActive?: boolean
  productCount?: number
}

interface OrderItemDTO {
  product?: string | { _id?: string; id?: string; name?: string; image?: string }
  name?: string
  image?: string
  size?: string
  quantity?: number
  qty?: number
  price?: number
}

interface OrderDTO {
  _id?: string
  id?: string
  orderNumber?: string
  user?: string | { name?: string; email?: string; phone?: string }
  items?: OrderItemDTO[]
  shippingAddress?: {
    fullName?: string
    phone?: string
    street?: string
    city?: string
    postalCode?: string
    notes?: string
  }
  paymentMethod?: string
  shippingMethod?: string
  subtotal?: number
  shippingFee?: number
  totalAmount?: number
  status?: string
  createdAt?: string
}

interface CustomerDTO {
  id?: string
  _id?: string
  name: string
  email: string
  phone?: string
  address?: string
  city?: string
  postalCode?: string
  isActive?: boolean
  createdAt?: string
  orderCount?: number
  totalSpent?: number
}

interface InventoryMovementDTO {
  _id?: string
  id?: string
  product?: string | { _id?: string; id?: string; name?: string }
  type?: string
  quantityChange?: number
  quantity?: number
  reason?: string
  createdAt?: string
}

interface InventoryDTO {
  movements: InventoryMovementDTO[]
  products: ProductDTO[]
  summary: {
    totalProducts: number
    totalStock: number
    lowStockCount: number
    lowStockThreshold: number
  }
}

// ---------------------------------------------------------------------------
// Mappers: backend DTO -> frontend domain model
// ---------------------------------------------------------------------------

const refId = (ref: unknown): string => {
  if (typeof ref === 'string') return ref
  if (ref && typeof ref === 'object') {
    const record = ref as { _id?: string; id?: string }
    return String(record._id ?? record.id ?? '')
  }
  return ''
}

const refName = (ref: unknown): string => {
  if (ref && typeof ref === 'object') {
    const record = ref as { name?: string }
    return record.name ?? ''
  }
  return ''
}

export const toAuthUser = (dto: UserDTO): AuthUser => ({
  id: dto.id,
  name: dto.name,
  email: dto.email,
  role: dto.role,
  phone: dto.phone ?? '',
  address: dto.address ?? '',
})

export const toProduct = (dto: ProductDTO): Product => {
  const slugRef = typeof dto.category === 'string' ? '' : dto.category?.slug ?? ''
  const price = Number(dto.price ?? 0)
  const compareAt = dto.compareAtPrice == null ? null : Number(dto.compareAtPrice)
  const discountPercent =
    dto.discountPercent != null
      ? Number(dto.discountPercent)
      : compareAt && compareAt > price
        ? Math.round((1 - price / compareAt) * 100)
        : 0

  return {
    id: String(dto._id ?? dto.id ?? dto.slug ?? ''),
    slug: dto.slug,
    name: dto.name,
    price: money(price),
    priceValue: price,
    originalPrice: compareAt && compareAt > 0 ? money(compareAt) : undefined,
    rating: Number(dto.rating ?? 0),
    reviewCount: Math.round(Number(dto.rating ?? 0) * 100),
    image: resolveImageUrl(dto.image),
    discount: discountPercent > 0 ? `-${Math.round(discountPercent)}%` : '',
    category: slugRef || refId(dto.category),
    categoryName: typeof dto.category === 'string' ? '' : dto.category?.name ?? '',
    description: dto.description ?? '',
    sizes: Array.isArray(dto.sizes) ? dto.sizes : [],
    stock: Number(dto.stock ?? 0),
    isActive: dto.isActive,
    isFeatured: dto.isFeatured,
  }
}

export const toCategory = (dto: CategoryDTO): Category => ({
  id: String(dto._id ?? dto.id ?? dto.slug),
  title: dto.name,
  slug: dto.slug,
  href: '/shop',
  image: resolveImageUrl(dto.image),
  description: dto.description ?? '',
  count: Number(dto.productCount ?? 0),
  status: dto.isActive === false ? 'Inactive' : 'Active',
})

export const toOrder = (dto: OrderDTO): Order => {
  const user = typeof dto.user === 'object' && dto.user ? dto.user : null
  const items: OrderItem[] = (dto.items ?? []).map((item) => {
    const quantity = Number(item.quantity ?? item.qty ?? 0)
    const unitPrice = Number(item.price ?? 0)
    const populatedProduct =
      item.product && typeof item.product === 'object' ? item.product : null
    return {
      productId: refId(item.product),
      name: item.name ?? refName(item.product) ?? 'Product',
      size: item.size ?? '',
      qty: quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
      image: resolveImageUrl(item.image, populatedProduct?.image),
    }
  })

  const address = dto.shippingAddress ?? {}

  return {
    id: dto.orderNumber ?? dto.id ?? String(dto._id ?? ''),
    mongoId: dto._id ? String(dto._id) : undefined,
    orderNumber: dto.orderNumber,
    items,
    subtotal: Number(dto.subtotal ?? 0),
    shipping: Number(dto.shippingFee ?? 0),
    total: Number(dto.totalAmount ?? 0),
    customer: {
      fullName: address.fullName ?? user?.name ?? '',
      email: user?.email ?? '',
      phone: address.phone ?? user?.phone ?? '',
      address: address.street ?? '',
      city: address.city ?? '',
      postalCode: address.postalCode ?? '',
      notes: address.notes ?? '',
    },
    paymentMethod: dto.paymentMethod ?? '',
    shippingMethod: dto.shippingMethod ?? 'Standard Shipping',
    createdAt: dto.createdAt ?? new Date().toISOString(),
    status: (dto.status ?? 'Pending') as OrderStatus,
  }
}

export const toCustomer = (dto: CustomerDTO): Customer => ({
  id: String(dto.id ?? dto._id ?? dto.email),
  name: dto.name,
  email: dto.email,
  phone: dto.phone ?? '',
  address: dto.address ?? '',
  city: dto.city ?? '',
  postalCode: dto.postalCode ?? '',
  status: dto.isActive === false ? 'Inactive' : 'Active',
  createdAt: dto.createdAt ?? new Date().toISOString(),
  orderCount: dto.orderCount,
  totalSpent: dto.totalSpent,
})

export const toInventoryMovement = (dto: InventoryMovementDTO): InventoryMovement => ({
  id: String(dto._id ?? dto.id ?? ''),
  productId: refId(dto.product),
  productName: refName(dto.product),
  type: (dto.type ?? 'adjustment') as InventoryMovementType,
  quantity: Number(dto.quantityChange ?? dto.quantity ?? 0),
  reason: dto.reason ?? '',
  createdAt: dto.createdAt ?? new Date().toISOString(),
})

// ---------------------------------------------------------------------------
// Auth endpoints
// ---------------------------------------------------------------------------

export const authApi = {
  login: async (email: string, password: string): Promise<{ user: AuthUser; token: string }> => {
    const response = await request<ApiResponse<{ user: UserDTO; token: string }>>('/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    return { user: toAuthUser(response.data.user), token: response.data.token }
  },
  register: async (input: {
    name: string
    email: string
    password: string
    phone?: string
    address?: string
  }): Promise<{ user: AuthUser; token: string }> => {
    const response = await request<ApiResponse<{ user: UserDTO; token: string }>>('/auth/register', {
      method: 'POST',
      body: input,
    })
    return { user: toAuthUser(response.data.user), token: response.data.token }
  },
  me: async (): Promise<AuthUser> => {
    const response = await request<ApiResponse<{ user: UserDTO }>>('/auth/me')
    return toAuthUser(response.data.user)
  },
}

// ---------------------------------------------------------------------------
// Public catalog endpoints
// ---------------------------------------------------------------------------

export interface ProductQuery {
  q?: string
  category?: string
  sort?: string
  featured?: boolean
  page?: number
  limit?: number
}

export const catalogApi = {
  categories: async (): Promise<Category[]> => {
    const response = await request<ApiResponse<CategoryDTO[]>>('/categories')
    return response.data.map(toCategory)
  },
  products: async (query: ProductQuery = {}): Promise<PageResponse<Product>> => {
    const qs = buildQuery({
      q: query.q?.trim() || undefined,
      category: query.category,
      sort: query.sort,
      featured: query.featured ? 'true' : undefined,
      page: query.page,
      limit: query.limit ?? 100,
    })
    const response = await request<ApiResponse<ProductDTO[]>>(`/products${qs}`)
    return { data: response.data.map(toProduct), meta: response.meta }
  },
  allProducts: async (query: Omit<ProductQuery, 'page' | 'limit'> = {}): Promise<Product[]> =>
    fetchAllPages('/products', toProduct, {
      q: query.q?.trim() || undefined,
      category: query.category,
      sort: query.sort,
      featured: query.featured ? 'true' : undefined,
    }),
  product: async (id: string): Promise<Product> => {
    const response = await request<ApiResponse<ProductDTO>>(`/products/${encodeURIComponent(id)}`)
    return toProduct(response.data)
  },
}

// ---------------------------------------------------------------------------
// Newsletter endpoints
// ---------------------------------------------------------------------------

export const newsletterApi = {
  subscribe: async (email: string): Promise<{ alreadySubscribed: boolean }> => {
    const response = await request<ApiResponse<{ email: string; alreadySubscribed: boolean }>>(
      '/newsletter',
      {
        method: 'POST',
        body: { email },
      },
    )
    return { alreadySubscribed: Boolean(response.data.alreadySubscribed) }
  },
}

export interface NewsletterSummary {
  total: number
  subscribers: { id: string; email: string; createdAt?: string }[]
}

// ---------------------------------------------------------------------------
// Customer order endpoints
// ---------------------------------------------------------------------------

export interface CreateOrderInput {
  items: { product: string; size: string; quantity: number }[]
  shippingAddress: {
    fullName: string
    phone: string
    street: string
    city: string
    postalCode: string
    notes?: string
  }
  paymentMethod: string
  shippingMethod?: string
  shippingFee?: number
}

export const orderApi = {
  create: async (input: CreateOrderInput): Promise<Order> => {
    const response = await request<ApiResponse<{ order: OrderDTO }>>('/orders', {
      method: 'POST',
      body: input,
    })
    return toOrder(response.data.order)
  },
  my: async (): Promise<Order[]> => {
    const qs = buildQuery({ limit: 100 })
    const response = await request<ApiResponse<OrderDTO[]>>(`/orders/my${qs}`)
    return response.data.map(toOrder)
  },
}

// ---------------------------------------------------------------------------
// Admin endpoints
// ---------------------------------------------------------------------------

export const adminApi = {
  listProducts: async (): Promise<Product[]> =>
    fetchAllPages('/admin/products', toProduct, { sort: 'newest' }),
  createProduct: async (body: Record<string, unknown>): Promise<void> => {
    await request('/admin/products', { method: 'POST', body })
  },
  updateProduct: async (id: string, body: Record<string, unknown>): Promise<void> => {
    await request(`/admin/products/${encodeURIComponent(id)}`, { method: 'PATCH', body })
  },
  deleteProduct: async (id: string): Promise<void> => {
    await request(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },

  listCategories: async (): Promise<Category[]> => {
    const response = await request<ApiResponse<CategoryDTO[]>>('/admin/categories')
    return response.data.map(toCategory)
  },
  createCategory: async (body: Record<string, unknown>): Promise<void> => {
    await request('/admin/categories', { method: 'POST', body })
  },
  updateCategory: async (id: string, body: Record<string, unknown>): Promise<void> => {
    await request(`/admin/categories/${encodeURIComponent(id)}`, { method: 'PUT', body })
  },
  deleteCategory: async (id: string): Promise<void> => {
    await request(`/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },

  listOrders: async (): Promise<Order[]> => {
    const qs = buildQuery({ limit: 100 })
    const response = await request<ApiResponse<OrderDTO[]>>(`/admin/orders${qs}`)
    return response.data.map(toOrder)
  },
  updateOrderStatus: async (id: string, status: OrderStatus): Promise<void> => {
    await request(`/admin/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    })
  },
  deleteOrder: async (id: string): Promise<void> => {
    await request(`/admin/orders/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },

  getInventory: async (): Promise<{ movements: InventoryMovement[]; products: Product[] }> => {
    const qs = buildQuery({ limit: 100 })
    const response = await request<ApiResponse<InventoryDTO>>(`/admin/inventory${qs}`)
    return {
      movements: response.data.movements.map(toInventoryMovement),
      products: response.data.products.map(toProduct),
    }
  },
  adjustInventory: async (body: Record<string, unknown>): Promise<void> => {
    await request('/admin/inventory', { method: 'POST', body })
  },

  listCustomers: async (): Promise<Customer[]> => {
    const qs = buildQuery({ limit: 100 })
    const response = await request<ApiResponse<CustomerDTO[]>>(`/admin/customers${qs}`)
    return response.data.map(toCustomer)
  },
  createCustomer: async (body: Record<string, unknown>): Promise<void> => {
    await request('/admin/customers', { method: 'POST', body })
  },
  updateCustomer: async (id: string, body: Record<string, unknown>): Promise<void> => {
    await request(`/admin/customers/${encodeURIComponent(id)}`, { method: 'PATCH', body })
  },
  deleteCustomer: async (id: string): Promise<void> => {
    await request(`/admin/customers/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },

  getNewsletter: async (): Promise<NewsletterSummary> => {
    const response = await request<ApiResponse<NewsletterSummary>>('/admin/newsletter')
    return response.data
  },
}
