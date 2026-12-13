import * as React from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { PlaceholderVisual } from '../components/common/PlaceholderVisual'
import { useAuth } from '../context/useAuth'
import { useCatalog } from '../context/useCatalog'
import { useStore } from '../context/useStore'
import { ApiError } from '../services/api'
import type { OrderCustomer } from '../types'

const SHIPPING_OPTIONS = [
  { id: 'standard', label: 'Standard Shipping', detail: '5–7 business days', cost: 5 },
  { id: 'express', label: 'Express Shipping', detail: '2–3 business days', cost: 12 },
  { id: 'pickup', label: 'Store Pickup', detail: 'Ready in 24 hours', cost: 0 },
]

const PAYMENT_OPTIONS = [
  { id: 'card', label: 'Credit / Debit Card', icon: 'credit_card' },
  { id: 'bank', label: 'Bank Transfer', icon: 'account_balance' },
  { id: 'cod', label: 'Cash on Delivery', icon: 'local_shipping' },
]

export default function Checkout() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { cart, cartSubtotal, placeOrder } = useStore()
  const { products } = useCatalog()

  const [form, setForm] = React.useState<OrderCustomer>({
    fullName: user?.name ?? '',
    email: user?.email ?? '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    notes: '',
  })
  const [shippingId, setShippingId] = React.useState('standard')
  const [paymentId, setPaymentId] = React.useState('card')
  const [error, setError] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: '/checkout',
          returnTo: '/checkout',
          message: 'Please sign in or create an account to complete your checkout.',
        }}
      />
    )
  }

  const shippingOption = SHIPPING_OPTIONS.find((option) => option.id === shippingId) ?? SHIPPING_OPTIONS[0]
  const shippingCost = shippingOption.id === 'standard' && cartSubtotal >= 50 ? 0 : shippingOption.cost
  const total = cartSubtotal + shippingCost

  if (cart.length === 0) {
    return (
      <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-xl flex flex-col items-center gap-4 text-center">
        <span className="material-symbols-outlined text-[40px] text-light-on-surface-variant" aria-hidden="true">shopping_cart</span>
        <h1 className="font-headline text-headline-lg text-light-on-surface">Your cart is empty</h1>
        <p className="font-body text-body-lg text-light-on-surface-variant">Add a few pieces before heading to checkout.</p>
        <Link to="/shop" className="inline-flex items-center gap-2 px-6 py-3 rounded-full no-underline bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150">
          <span className="font-label text-label-lg">Browse Products</span>
        </Link>
      </main>
    )
  }

  const update = (field: keyof OrderCustomer, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const payment = PAYMENT_OPTIONS.find((option) => option.id === paymentId) ?? PAYMENT_OPTIONS[0]
      const order = await placeOrder({
        customer: { ...form, notes: form.notes?.trim() || undefined },
        paymentMethod: payment.label,
        shippingMethod: shippingOption.label,
        shippingCost,
      })
      navigate(`/order-confirmation/${order.id}`)
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Unable to place your order right now. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const fieldClass =
    'w-full rounded-default border border-light-outline-variant bg-light-surface px-4 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-0'

  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant">
        <Link to="/cart" className="no-underline hover:text-light-primary">Cart</Link>
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
        <span className="text-light-on-surface">Checkout</span>
      </nav>

      <section aria-label="Checkout header" className="flex flex-col gap-2">
        <span className="font-label text-label-md text-light-primary-container">Secure Checkout</span>
        <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface">Complete your order</h1>
        <p className="font-body text-body-lg text-light-on-surface-variant">Enter your delivery details and choose how you want to pay.</p>
      </section>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-xl items-start">
        <div className="lg:col-span-2 flex flex-col gap-gutter-lg">
          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-light-on-surface">Delivery details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 font-label text-label-md text-light-on-surface">
                Full name
                <input required name="fullName" value={form.fullName} onChange={(event) => update('fullName', event.target.value)} className={fieldClass} placeholder="Jordan Lee" />
              </label>
              <label className="flex flex-col gap-1.5 font-label text-label-md text-light-on-surface">
                Email
                <input required name="email" type="email" value={form.email} onChange={(event) => update('email', event.target.value)} className={fieldClass} placeholder="you@example.com" />
              </label>
              <label className="flex flex-col gap-1.5 font-label text-label-md text-light-on-surface">
                Phone
                <input required name="phone" value={form.phone} onChange={(event) => update('phone', event.target.value)} className={fieldClass} placeholder="+1 555 000 0000" />
              </label>
              <label className="flex flex-col gap-1.5 font-label text-label-md text-light-on-surface">
                Postal code
                <input required name="postalCode" value={form.postalCode} onChange={(event) => update('postalCode', event.target.value)} className={fieldClass} placeholder="10012" />
              </label>
            </div>
            <label className="flex flex-col gap-1.5 font-label text-label-md text-light-on-surface">
              Street address
              <input required name="address" value={form.address} onChange={(event) => update('address', event.target.value)} className={fieldClass} placeholder="123 Mercer Street" />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 font-label text-label-md text-light-on-surface">
                City
                <input required name="city" value={form.city} onChange={(event) => update('city', event.target.value)} className={fieldClass} placeholder="New York" />
              </label>
              <label className="flex flex-col gap-1.5 font-label text-label-md text-light-on-surface">
                Order notes (optional)
                <input name="notes" value={form.notes ?? ''} onChange={(event) => update('notes', event.target.value)} className={fieldClass} placeholder="Apt, floor, delivery notes" />
              </label>
            </div>
          </section>

          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface">Shipping method</h2>
            {SHIPPING_OPTIONS.map((option) => {
              const cost = option.id === 'standard' && cartSubtotal >= 50 ? 0 : option.cost
              return (
                <label
                  key={option.id}
                  className={[
                    'flex items-center justify-between gap-3 rounded-default border p-4 cursor-pointer transition-colors duration-150',
                    shippingId === option.id ? 'border-light-primary bg-light-primary/5' : 'border-light-outline-variant hover:border-light-primary',
                  ].join(' ')}
                >
                  <span className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shipping"
                      checked={shippingId === option.id}
                      onChange={() => setShippingId(option.id)}
                      className="accent-light-primary"
                    />
                    <span className="flex flex-col">
                      <span className="font-label text-label-lg text-light-on-surface">{option.label}</span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">{option.detail}</span>
                    </span>
                  </span>
                  <span className="font-label text-label-md text-light-on-surface tabular-nums">
                    {cost === 0 ? 'Free' : `$${cost.toFixed(2)}`}
                  </span>
                </label>
              )
            })}
          </section>

          <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface">Payment method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PAYMENT_OPTIONS.map((option) => (
                <label
                  key={option.id}
                  className={[
                    'flex flex-col items-start gap-2 rounded-default border p-4 cursor-pointer transition-colors duration-150',
                    paymentId === option.id ? 'border-light-primary bg-light-primary/5' : 'border-light-outline-variant hover:border-light-primary',
                  ].join(' ')}
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentId === option.id}
                      onChange={() => setPaymentId(option.id)}
                      className="accent-light-primary"
                    />
                    <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">{option.icon}</span>
                  </span>
                  <span className="font-label text-label-md text-light-on-surface">{option.label}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="rounded-lg bg-light-surface-container p-6 flex flex-col gap-4 lg:sticky lg:top-24">
          <h2 className="font-headline text-headline-md text-light-on-surface">Order summary</h2>

          <ul className="flex flex-col gap-3">
            {cart.map((line) => {
              const product = products.find((item) => item.id === line.productId)
              if (!product) return null
              const unitPrice = product.priceValue
              return (
                <li key={`${line.productId}-${line.size}`} className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-md overflow-hidden shrink-0 bg-light-surface-container-lowest">
                    <PlaceholderVisual src={product.image} alt={product.name} fit="contain" imageClassName="p-1" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-label text-label-md text-light-on-surface truncate">{product.name}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">Size {line.size} · Qty {line.qty}</p>
                  </div>
                  <span className="font-label text-label-md text-light-on-surface tabular-nums">
                    ${(unitPrice * line.qty).toFixed(2)}
                  </span>
                </li>
              )
            })}
          </ul>

          <div className="border-t border-light-outline-variant/60 pt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant">
              <span>Subtotal</span>
              <span className="tabular-nums">${cartSubtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant">
              <span>Shipping</span>
              <span className="tabular-nums">{shippingCost === 0 ? 'Free' : `$${shippingCost.toFixed(2)}`}</span>
            </div>
            <div className="flex items-center justify-between font-title text-title-lg text-light-on-surface">
              <span>Total</span>
              <span className="tabular-nums">${total.toFixed(2)}</span>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-default border border-light-error/30 bg-light-error/10 px-3 py-2 font-body text-body-sm text-light-error">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="font-label text-label-lg">{submitting ? 'Placing order…' : 'Place order'}</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lock</span>
          </button>
          <Link to="/cart" className="text-center no-underline font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-150">
            Back to cart
          </Link>
        </aside>
      </form>
    </main>
  )
}
