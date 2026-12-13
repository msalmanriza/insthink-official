import { Link } from 'react-router-dom'
import { PlaceholderVisual } from '../components/common/PlaceholderVisual'
import { useCatalog } from '../context/useCatalog'
import { useStore } from '../context/useStore'

const FREE_SHIPPING_THRESHOLD = 50
const STANDARD_SHIPPING = 5

export default function Cart() {
  const { cart, cartSubtotal, updateQty, removeFromCart } = useStore()
  const { products } = useCatalog()

  const rows = cart
    .map((line) => {
      const product = products.find((item) => item.id === line.productId)
      return product ? { ...line, product } : null
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)

  const shipping = cartSubtotal === 0 || cartSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING
  const total = cartSubtotal + shipping

  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
      <section aria-label="Cart header" className="flex flex-col gap-2">
        <span className="font-label text-label-md text-light-primary-container">Your Bag</span>
        <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface">Cart &amp; Checkout</h1>
        <p className="font-body text-body-lg text-light-on-surface-variant">
          Review your items and continue to a secure checkout.
        </p>
      </section>

      {rows.length === 0 ? (
        <section className="rounded-xl bg-light-surface-container p-10 flex flex-col items-center gap-4 text-center">
          <span className="material-symbols-outlined text-[40px] text-light-on-surface-variant" aria-hidden="true">shopping_cart</span>
          <p className="font-body text-body-lg text-light-on-surface-variant">Your cart is empty.</p>
          <Link to="/shop" className="inline-flex items-center gap-2 px-6 py-3 rounded-full no-underline bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150">
            <span className="font-label text-label-lg">Browse Products</span>
          </Link>
        </section>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-xl items-start">
          <div className="lg:col-span-2 flex flex-col gap-4">
            {rows.map((row) => (
              <article
                key={`${row.productId}-${row.size}`}
                className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex gap-4"
              >
                <Link to={`/product/${row.product.id}`} className="w-24 h-24 rounded-md overflow-hidden shrink-0 no-underline">
                  <PlaceholderVisual src={row.product.image} alt={row.product.name} fit="contain" imageClassName="p-2" />
                </Link>
                <div className="flex-1 flex flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-0.5">
                      <Link to={`/product/${row.product.id}`} className="no-underline">
                        <h2 className="font-title text-title-md text-light-on-surface hover:text-light-primary transition-colors duration-150">
                          {row.product.name}
                        </h2>
                      </Link>
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Size {row.size} · {row.product.discount} today
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block font-title text-title-md text-light-on-surface tabular-nums">
                        ${(parseFloat(row.product.price.replace(/[^0-9.]/g, '')) * row.qty).toFixed(2)}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {row.product.price} each
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-light-outline-variant">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateQty(row.productId, row.size, row.qty - 1)}
                        className="w-8 h-8 rounded-full text-light-on-surface hover:bg-light-surface-container"
                      >
                        −
                      </button>
                      <span className="w-8 text-center font-label text-label-md tabular-nums">{row.qty}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateQty(row.productId, row.size, row.qty + 1)}
                        className="w-8 h-8 rounded-full text-light-on-surface hover:bg-light-surface-container"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(row.productId, row.size)}
                      className="font-label text-label-sm text-light-error hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <aside className="rounded-lg bg-light-surface-container p-6 flex flex-col gap-3 lg:sticky lg:top-24">
            <h2 className="font-headline text-headline-md text-light-on-surface">Order Summary</h2>
            <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant">
              <span>Subtotal</span>
              <span className="tabular-nums">${cartSubtotal.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant">
              <span>Shipping</span>
              <span className="tabular-nums">{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span>
            </div>
            {shipping > 0 && (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Add ${(FREE_SHIPPING_THRESHOLD - cartSubtotal).toFixed(2)} more for free shipping.
              </p>
            )}
            <div className="border-t border-light-outline-variant/60 pt-3 flex items-center justify-between font-title text-title-lg text-light-on-surface">
              <span>Total</span>
              <span className="tabular-nums">${total.toFixed(2)}</span>
            </div>
            <Link
              to="/checkout"
              className="mt-2 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full no-underline bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150"
            >
              <span className="font-label text-label-lg">Checkout</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lock</span>
            </Link>
            <Link to="/shop" className="text-center no-underline font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-150">
              Continue shopping
            </Link>
          </aside>
        </section>
      )}
    </main>
  )
}
