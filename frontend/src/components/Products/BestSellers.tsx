import * as React from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../types'
import { Reveal } from '../common/Reveal'
import { ProductCard } from './ProductCard'

export interface BestSellersProps {
  products: Product[]
}

export const BestSellers: React.FC<BestSellersProps> = ({ products }) => {
  const list = Array.isArray(products) ? products : []

  // Admin-controlled: show active products marked "Best Seller" (isFeatured).
  // Stable order keeps the storefront predictable between refreshes.
  const activeProducts = list.filter((product) => product.isActive !== false)
  const featured = activeProducts
    .filter((product) => product.isFeatured)
    .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name))
    .slice(0, 8)

  // Safe fallback for a fresh catalog with no Best Seller flag yet.
  const fallback = activeProducts
    .slice()
    .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name))
    .slice(0, 4)
  const visible = featured.length > 0 ? featured : fallback

  if (visible.length === 0) return null

  return (
    <section id="best-sellers" className="flex flex-col gap-gutter-lg">
      <div className="flex items-end justify-between gap-4">
        <Reveal>
          <div className="flex flex-col gap-1.5">
            <span className="w-8 h-1 rounded-full bg-light-primary-container" />
            <h2 className="font-headline text-headline-lg text-light-on-surface">Best Sellers</h2>
          </div>
        </Reveal>
        <Reveal delay={1}>
          <Link to="/shop" className="inline-flex items-center gap-1.5 no-underline font-label text-label-md text-light-on-surface hover:text-light-primary transition-colors duration-150">
            <span>View All Products</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
          </Link>
        </Reveal>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
        {visible.map((product, index) => (
          <Reveal key={product.id} delay={index % 4} className="h-full">
            <ProductCard product={product} />
          </Reveal>
        ))}
      </div>
    </section>
  )
}
