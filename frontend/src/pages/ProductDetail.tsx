import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PlaceholderVisual } from '../components/common/PlaceholderVisual'
import { Reveal } from '../components/common/Reveal'
import { ProductCard } from '../components/Products/ProductCard'
import { useCatalog } from '../context/useCatalog'
import { useStore } from '../context/useStore'
import { catalogApi } from '../services/api'
import type { Product } from '../types'
import type { CSSProperties } from 'react'

const fillStyle: CSSProperties = { fontVariationSettings: "'FILL' 1" }

export default function ProductDetail() {
  const { id } = useParams()
  const { products } = useCatalog()
  const { addToCart, toggleWishlist, isWishlisted } = useStore()
  const [remote, setRemote] = useState<Product | null>(null)

  useEffect(() => {
    if (!id) return
    let active = true
    catalogApi
      .product(id)
      .then((next) => {
        if (active) setRemote(next)
      })
      .catch(() => {
        // Keep the locally cached catalog entry when the API call fails.
      })
    return () => {
      active = false
    }
  }, [id])

  const local = products.find((p) => p.id === id)
  const product = remote && remote.id === id ? remote : local

  const [selection, setSelection] = useState<{ productId: string; size: string; qty: number } | null>(null)

  if (!product) {
    return (
      <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-xl flex flex-col items-center gap-4 text-center">
        <h1 className="font-headline text-headline-lg text-light-on-surface">Product not found</h1>
        <Link to="/shop" className="inline-flex items-center gap-2 px-6 py-3 rounded-full no-underline bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150">
          <span className="font-label text-label-lg">Back to Shop</span>
        </Link>
      </main>
    )
  }

  const selectedSize = selection?.productId === product.id ? selection.size : (product.sizes[0] ?? 'M')
  const qty = selection?.productId === product.id ? selection.qty : 1
  const wishlisted = isWishlisted(product.id)
  const related = products
    .filter((item) => item.category === product.category && item.id !== product.id)
    .slice(0, 3)

  const chooseSize = (option: string) => setSelection({ productId: product.id, size: option, qty })
  const changeQty = (next: number) => setSelection({ productId: product.id, size: selectedSize, qty: Math.max(1, next) })

  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant">
        <Link to="/" className="no-underline hover:text-light-primary">Home</Link>
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
        <Link to="/shop" className="no-underline hover:text-light-primary">Shop</Link>
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
        <span className="text-light-on-surface">{product.name}</span>
      </nav>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-start">
        <div className="group aspect-square rounded-xl overflow-hidden border border-light-outline-variant/40">
          <PlaceholderVisual
            src={product.image}
            alt={product.name}
            fit="contain"
            imageClassName="p-6 transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none"
          />
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {product.discount && (
              <span className="px-2.5 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm tabular-nums">
                {product.discount} today
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full bg-light-surface-container font-label text-label-sm text-light-on-surface-variant capitalize">
              {product.categoryName || product.category}
            </span>
          </div>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface">{product.name}</h1>

          <div className="flex items-center gap-2">
            <span className="flex items-center text-rating-star" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className="material-symbols-outlined text-[16px]" style={fillStyle}>star</span>
              ))}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {product.rating} ({product.reviewCount} reviews)
            </span>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="font-display text-headline-lg text-light-on-surface tabular-nums">{product.price}</span>
            {product.originalPrice && (
              <span className="font-body text-body-lg text-light-on-surface-variant line-through tabular-nums">{product.originalPrice}</span>
            )}
          </div>

          <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">{product.description}</p>

          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md text-light-on-surface">Select size</span>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Product sizes">
              {product.sizes.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => chooseSize(option)}
                  aria-pressed={selectedSize === option}
                  className={[
                    'min-w-11 px-3 py-2 rounded-default border font-label text-label-lg transition-colors duration-150',
                    selectedSize === option
                      ? 'border-light-primary bg-light-primary text-light-on-primary'
                      : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary',
                  ].join(' ')}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="inline-flex items-center rounded-full border border-light-outline-variant">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => changeQty(qty - 1)}
                className="w-10 h-10 rounded-full text-light-on-surface transition-[background-color,transform] duration-150 hover:bg-light-surface-container active:scale-90"
              >
                −
              </button>
              <span className="w-8 text-center font-label text-label-md tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => changeQty(qty + 1)}
                className="w-10 h-10 rounded-full text-light-on-surface transition-[background-color,transform] duration-150 hover:bg-light-surface-container active:scale-90"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={() => addToCart(product.id, selectedSize, qty)}
              className="group/cart inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-primary text-light-on-primary transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-light-primary-container hover:shadow-lg active:translate-y-0 active:scale-[0.98] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"
            >
              <span className="material-symbols-outlined text-[18px] transition-transform duration-200 group-hover/cart:-translate-y-0.5 motion-reduce:transition-none" aria-hidden="true">shopping_cart</span>
              <span className="font-label text-label-lg">Add to Cart</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={wishlisted}
              className={[
                'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border transition-[color,background-color,border-color,transform] duration-200 active:scale-95',
                wishlisted
                  ? 'border-light-primary bg-light-primary/10 text-light-primary'
                  : 'border-light-on-surface bg-light-surface text-light-on-surface hover:bg-light-surface-container hover:border-light-primary',
              ].join(' ')}
            >
              <span
                key={wishlisted ? 'on' : 'off'}
                className={['material-symbols-outlined text-[18px]', wishlisted ? 'animate-icon-pop' : ''].join(' ')}
                style={wishlisted ? fillStyle : undefined}
                aria-hidden="true"
              >
                favorite
              </span>
              <span className="font-label text-label-lg">{wishlisted ? 'Wishlisted' : 'Wishlist'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2 text-light-on-surface">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">local_shipping</span>
              <span className="font-body text-body-sm">Free shipping over $50</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">autorenew</span>
              <span className="font-body text-body-sm">30-day returns</span>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="flex flex-col gap-gutter-lg">
          <h2 className="font-headline text-headline-lg text-light-on-surface">You may also like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {related.map((item, index) => (
              <Reveal key={item.id} delay={index} className="h-full">
                <ProductCard product={item} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
