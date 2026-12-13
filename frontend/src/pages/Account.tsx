import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PlaceholderVisual } from '../components/common/PlaceholderVisual'
import { OrderTrackingMap } from '../components/orders/OrderTrackingMap'
import { ProductCard } from '../components/Products/ProductCard'
import { useAuth } from '../context/useAuth'
import { useCatalog } from '../context/useCatalog'
import { useStore } from '../context/useStore'
import { resolveImageUrl } from '../services/api'
import type { Order, Product } from '../types'

const initialsOf = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

interface OrderDetailModalProps {
  order: Order
  products: Product[]
  onClose: () => void
}

const OrderDetailModal = ({ order, products, onClose }: OrderDetailModalProps) => {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-dark-bar/55 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${order.id}`}
        className="my-auto w-full max-w-2xl rounded-xl bg-light-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant/50 px-5 py-4">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-light-on-surface-variant">Order detail</span>
            <h2 className="font-headline text-headline-md text-light-on-surface">{order.orderNumber ?? order.id}</h2>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {order.createdAt.slice(0, 10)} · {order.shippingMethod}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex rounded-full bg-light-secondary-container px-2.5 py-1 font-label text-label-sm text-light-on-secondary-container">
              {order.status}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close order detail"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
            </button>
          </div>
        </div>

        <div className="flex max-h-[75vh] flex-col gap-5 overflow-y-auto px-5 py-5">
          <div className="flex flex-col gap-2">
            <h3 className="font-title text-title-md text-light-on-surface">Order items</h3>
            <ul className="flex flex-col gap-3">
              {order.items.map((item) => {
                const related = products.find((product) => product.id === item.productId)
                  ?? products.find((product) => product.name === item.name)
                const image = resolveImageUrl(item.image, related?.image)
                const fallbackImage = resolveImageUrl(related?.image)

                return (
                  <li key={`${item.productId}-${item.size}`} className="flex items-center gap-3 rounded-default border border-light-outline-variant/60 p-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-light-surface-container">
                      <PlaceholderVisual src={image} fallbackSrc={fallbackImage} alt={item.name} fit="contain" imageClassName="p-1" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-title text-title-md text-light-on-surface">{item.name}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Size {item.size} · Qty {item.qty} · ${item.unitPrice.toFixed(2)}
                      </p>
                    </div>
                    <span className="font-label text-label-md text-light-on-surface tabular-nums">${item.lineTotal.toFixed(2)}</span>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-light-surface-container p-4">
              <h3 className="font-title text-title-md text-light-on-surface">Delivery address</h3>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                {order.customer.fullName}<br />
                {order.customer.address}<br />
                {order.customer.city} {order.customer.postalCode}<br />
                {order.customer.phone}
              </p>
            </div>
            <div className="rounded-lg bg-light-surface-container p-4">
              <h3 className="font-title text-title-md text-light-on-surface">Payment</h3>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                {order.paymentMethod}<br />
                Subtotal ${order.subtotal.toFixed(2)}<br />
                Shipping {order.shipping === 0 ? 'Free' : `$${order.shipping.toFixed(2)}`}<br />
                <span className="font-label text-label-md text-light-on-surface">Total ${order.total.toFixed(2)}</span>
              </p>
            </div>
          </div>

          <OrderTrackingMap
            status={order.status}
            city={order.customer.city}
            address={order.customer.address}
            postalCode={order.customer.postalCode}
            orderNumber={order.orderNumber ?? order.id}
          />
        </div>
      </div>
    </div>
  )
}

export default function Account() {
  const { user, logout } = useAuth()
  const { orders, wishlist } = useStore()
  const { products } = useCatalog()
  const navigate = useNavigate()
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  if (!user) return null

  const myOrders = orders
  const wishlistItems = products.filter((product) => wishlist.includes(product.id)).slice(0, 4)
  const spent = myOrders.reduce((sum, order) => sum + order.total, 0)

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
      <section className="rounded-xl bg-hero-tint p-8 lg:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <span className="w-16 h-16 rounded-full bg-light-primary text-light-on-primary inline-flex items-center justify-center font-display text-headline-md">
            {initialsOf(user.name)}
          </span>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-primary-container">
              {user.role === 'admin' ? 'Administrator' : 'Customer'}
            </span>
            <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface">{user.name}</h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">{user.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user.role === 'admin' && (
            <Link to="/admin" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full no-underline bg-dark-bar text-light-inverse-on-surface hover:bg-light-primary transition-colors duration-150">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">dashboard</span>
              <span className="font-label text-label-lg">Admin Dashboard</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-light-on-surface bg-light-surface text-light-on-surface hover:bg-light-surface-container transition-colors duration-150"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
            <span className="font-label text-label-lg">Logout</span>
          </button>
        </div>
      </section>

      <section aria-label="Account stats" className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg">
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant">Orders</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">{myOrders.length}</span>
        </div>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant">Wishlist</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">{wishlist.length}</span>
        </div>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-1">
          <span className="font-label text-label-md text-light-on-surface-variant">Total spent</span>
          <span className="font-display text-headline-lg text-light-on-surface tabular-nums">${spent.toFixed(2)}</span>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-start">
        <div className="lg:col-span-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface">Order history</h2>
            <Link to="/shop" className="font-label text-label-md text-light-primary hover:underline no-underline">Shop again</Link>
          </div>
          {myOrders.length === 0 ? (
            <div className="rounded-default bg-light-surface-container p-6 flex flex-col items-center gap-3 text-center">
              <span className="material-symbols-outlined text-[32px] text-light-on-surface-variant" aria-hidden="true">receipt_long</span>
              <p className="font-body text-body-md text-light-on-surface-variant">You have not placed an order yet.</p>
              <Link to="/shop" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full no-underline bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150">
                <span className="font-label text-label-md">Start shopping</span>
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {myOrders.map((order) => (
                <li key={order.id} className="rounded-default border border-light-outline-variant p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-mono-sm text-light-on-surface">{order.id}</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {order.createdAt.slice(0, 10)} · {order.items.reduce((sum, item) => sum + item.qty, 0)} items · {order.shippingMethod}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-label text-label-md text-light-on-surface tabular-nums">${order.total.toFixed(2)}</span>
                    <span className="inline-flex px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                      {order.status}
                    </span>
                    <Link to={`/order-confirmation/${order.id}`} className="font-label text-label-sm text-light-primary hover:underline no-underline">
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="font-label text-label-sm text-light-primary hover:underline"
                    >
                      Detail
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="rounded-lg bg-light-surface-container p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface">Wishlist</h2>
            <Link to="/wishlist" className="font-label text-label-md text-light-primary hover:underline no-underline">View all</Link>
          </div>
          {wishlistItems.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant">No saved items yet. Tap the heart on any product to save it.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              {wishlistItems.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </aside>
      </section>

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          products={products}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </main>
  )
}
