import * as React from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../types'
import { useStore } from '../../context/useStore'
import { PlaceholderVisual } from '../common/PlaceholderVisual'

export interface ProductCardProps {
  product: Product
}

const fillStyle: React.CSSProperties = { fontVariationSettings: "'FILL' 1" }

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart, toggleWishlist, isWishlisted } = useStore()
  const wishlisted = isWishlisted(product.id)
  const defaultSize = product.sizes?.[0] ?? 'M'

  return (
    <article className="group h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col justify-between gap-3 transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-light-primary hover:shadow-[0_18px_40px_-24px_rgba(11,18,14,0.45)] motion-reduce:hover:translate-y-0 motion-reduce:transition-none">
      <div className="flex flex-col gap-3">
        <header className="flex items-center justify-between">
          {product.discount ? (
            <span className="px-2.5 py-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm tabular-nums transition-transform duration-200 group-hover:scale-105 motion-reduce:group-hover:scale-100">
              {product.discount}
            </span>
          ) : (
            <span aria-hidden="true" />
          )}
          <button
            type="button"
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            aria-pressed={wishlisted}
            onClick={() => toggleWishlist(product.id)}
            className={[
              'w-8 h-8 rounded-full flex items-center justify-center transition-[color,background-color,transform] duration-150 active:scale-90',
              wishlisted
                ? 'text-light-primary bg-light-primary/10'
                : 'text-light-on-surface-variant hover:text-light-primary',
            ].join(' ')}
          >
            <span
              key={wishlisted ? 'on' : 'off'}
              className={[
                'material-symbols-outlined text-[20px]',
                wishlisted ? 'animate-icon-pop' : '',
              ].join(' ')}
              style={wishlisted ? fillStyle : undefined}
              aria-hidden="true"
            >
              favorite
            </span>
          </button>
        </header>

        <Link to={`/product/${product.id}`} className="block aspect-square rounded-md overflow-hidden no-underline">
          <PlaceholderVisual
            src={product.image}
            alt={product.name}
            fit="contain"
            imageClassName="p-3 transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] motion-reduce:transform-none motion-reduce:transition-none"
          />
        </Link>

        <div className="flex flex-col gap-1">
          <Link to={`/product/${product.id}`} className="no-underline">
            <h3 className="font-title text-title-md text-light-on-surface hover:text-light-primary transition-colors duration-150">
              {product.name}
            </h3>
          </Link>

          <div className="flex items-center gap-1">
            <span className="flex items-center text-rating-star" aria-hidden="true">
              <span className="material-symbols-outlined text-[14px]" style={fillStyle}>star</span>
              <span className="material-symbols-outlined text-[14px]" style={fillStyle}>star</span>
              <span className="material-symbols-outlined text-[14px]" style={fillStyle}>star</span>
              <span className="material-symbols-outlined text-[14px]" style={fillStyle}>star</span>
              <span className="material-symbols-outlined text-[14px]" style={fillStyle}>star</span>
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {product.rating} ({product.reviewCount})
            </span>
          </div>

          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-title text-title-lg text-light-on-surface tabular-nums">{product.price}</span>
            {product.originalPrice && (
              <span className="font-body text-body-sm text-light-on-surface-variant line-through tabular-nums">
                {product.originalPrice}
              </span>
            )}
          </div>
        </div>
      </div>

      <footer className="pt-1">
        <button
          type="button"
          className="group/cart w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-default bg-light-primary text-light-on-primary transition-[background-color,transform,box-shadow] duration-200 ease-state-change hover:-translate-y-0.5 hover:bg-light-primary-container hover:shadow-[0_12px_24px_-16px_rgba(0,79,38,0.75)] active:translate-y-0 active:scale-[0.98] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"
          onClick={() => addToCart(product.id, defaultSize)}
        >
          <span className="material-symbols-outlined text-[18px] transition-transform duration-200 group-hover/cart:-translate-y-0.5 motion-reduce:transition-none" aria-hidden="true">shopping_cart</span>
          <span className="font-label text-label-lg">Add to Cart</span>
        </button>
      </footer>
    </article>
  )
}
