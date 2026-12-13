import { Link, useParams } from 'react-router-dom'
import { PlaceholderVisual } from '../components/common/PlaceholderVisual'
import { OrderTrackingMap } from '../components/orders/OrderTrackingMap'
import { useCatalog } from '../context/useCatalog'
import { useStore } from '../context/useStore'
import { resolveImageUrl } from '../services/api'

export default function OrderConfirmation() {
  const { orderNumber } = useParams()
  const { orders } = useStore()
  const { products } = useCatalog()
  const order = orders.find((item) => item.id === orderNumber)

  if (!order) {
    return (
      <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-xl flex flex-col items-center gap-4 text-center">
        <span className="material-symbols-outlined text-[40px] text-light-on-surface-variant" aria-hidden="true">receipt_long</span>
        <h1 className="font-headline text-headline-lg text-light-on-surface">Order not found</h1>
        <p className="font-body text-body-lg text-light-on-surface-variant">We could not locate this order in your history.</p>
        <Link to="/shop" className="inline-flex items-center gap-2 px-6 py-3 rounded-full no-underline bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150">
          <span className="font-label text-label-lg">Back to Shop</span>
        </Link>
      </main>
    )
  }

  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <section className="rounded-xl bg-hero-tint p-8 lg:p-10 flex flex-col items-start gap-3">
        <span className="w-12 h-12 rounded-full bg-light-primary text-light-on-primary inline-flex items-center justify-center" aria-hidden="true">
          <span className="material-symbols-outlined text-[26px]">check</span>
        </span>
        <span className="font-label text-label-md text-light-primary-container">Order confirmed</span>
        <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface">Thank you for your order!</h1>
        <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
          Order <span className="font-mono text-mono-sm text-light-on-surface">{order.id}</span> is {order.status.toLowerCase()}. A confirmation has been sent to {order.customer.email}.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link to="/shop" className="inline-flex items-center gap-2 px-6 py-3 rounded-full no-underline bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150">
            <span className="font-label text-label-lg">Continue shopping</span>
          </Link>
          <Link to="/account" className="inline-flex items-center gap-2 px-6 py-3 rounded-full no-underline border border-light-on-surface bg-light-surface text-light-on-surface hover:bg-light-surface-container transition-colors duration-150">
            <span className="font-label text-label-lg">View account</span>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-start">
        <div className="lg:col-span-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface">Order items</h2>
            <span className="font-label text-label-sm text-light-on-surface-variant">{order.createdAt.slice(0, 10)}</span>
          </div>
          <ul className="flex flex-col gap-4">
            {order.items.map((item) => {
              const related = products.find((product) => product.id === item.productId)
                ?? products.find((product) => product.name === item.name)
              const image = resolveImageUrl(item.image, related?.image)
              const fallbackImage = resolveImageUrl(related?.image)

              return (
                <li key={`${item.productId}-${item.size}`} className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-md overflow-hidden shrink-0 bg-light-surface-container">
                    <PlaceholderVisual src={image} fallbackSrc={fallbackImage} alt={item.name} fit="contain" imageClassName="p-1" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-title text-title-md text-light-on-surface truncate">{item.name}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">Size {item.size} · Qty {item.qty}</p>
                  </div>
                  <span className="font-label text-label-md text-light-on-surface tabular-nums">${item.lineTotal.toFixed(2)}</span>
                </li>
              )
            })}
          </ul>
          <div className="border-t border-light-outline-variant/60 pt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant">
              <span>Subtotal</span>
              <span className="tabular-nums">${order.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant">
              <span>Shipping</span>
              <span className="tabular-nums">{order.shipping === 0 ? 'Free' : `$${order.shipping.toFixed(2)}`}</span>
            </div>
            <div className="flex items-center justify-between font-title text-title-lg text-light-on-surface">
              <span>Total</span>
              <span className="tabular-nums">${order.total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <aside className="rounded-lg bg-light-surface-container p-6 flex flex-col gap-3">
          <h2 className="font-headline text-headline-md text-light-on-surface">Delivery</h2>
          <div className="flex flex-col gap-1 font-body text-body-md text-light-on-surface-variant">
            <span className="font-label text-label-md text-light-on-surface">{order.customer.fullName}</span>
            <span>{order.customer.address}</span>
            <span>{order.customer.city} {order.customer.postalCode}</span>
            <span>{order.customer.phone}</span>
            <span>{order.customer.email}</span>
          </div>
          <div className="border-t border-light-outline-variant/60 pt-3 flex flex-col gap-1 font-body text-body-md text-light-on-surface-variant">
            <span>Shipping: <span className="text-light-on-surface">{order.shippingMethod}</span></span>
            <span>Payment: <span className="text-light-on-surface">{order.paymentMethod}</span></span>
          </div>
          {order.customer.notes && (
            <p className="font-body text-body-sm text-light-on-surface-variant">Notes: {order.customer.notes}</p>
          )}
        </aside>
      </section>

      <OrderTrackingMap
        status={order.status}
        city={order.customer.city}
        address={order.customer.address}
        postalCode={order.customer.postalCode}
        orderNumber={order.orderNumber ?? order.id}
      />
    </main>
  )
}
