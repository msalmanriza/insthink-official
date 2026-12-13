import { Link } from 'react-router-dom'
import { ProductCard } from '../components/Products/ProductCard'
import { useCatalog } from '../context/useCatalog'
import { useStore } from '../context/useStore'

export default function Wishlist() {
  const { wishlist } = useStore()
  const { products } = useCatalog()
  const items = products.filter((product) => wishlist.includes(product.id))

  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
      <section aria-label="Wishlist header" className="rounded-xl bg-hero-tint p-8 lg:p-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-md text-light-primary-container">Saved For Later</span>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface">Your Wishlist</h1>
          <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
            Keep an eye on the pieces you love and move them to your cart when you are ready.
          </p>
        </div>
        <span className="font-label text-label-md text-light-on-surface-variant tabular-nums shrink-0">
          {items.length} {items.length === 1 ? 'item' : 'items'} saved
        </span>
      </section>

      {items.length === 0 ? (
        <section className="rounded-xl bg-light-surface-container p-10 flex flex-col items-center gap-4 text-center">
          <span className="material-symbols-outlined text-[40px] text-light-on-surface-variant" aria-hidden="true">favorite</span>
          <p className="font-body text-body-lg text-light-on-surface-variant">Your wishlist is empty.</p>
          <Link to="/shop" className="inline-flex items-center gap-2 px-6 py-3 rounded-full no-underline bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150">
            <span className="font-label text-label-lg">Explore Products</span>
          </Link>
        </section>
      ) : (
        <section aria-label="Wishlist products">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
