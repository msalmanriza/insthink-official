import * as React from 'react'
import { Link } from 'react-router-dom'
import type { Category } from '../../types'
import { Reveal } from '../common/Reveal'
import { PlaceholderVisual } from '../common/PlaceholderVisual'

export interface ShopByCategoryProps {
  categories: Category[]
}

export const ShopByCategory: React.FC<ShopByCategoryProps> = ({ categories }) => {
  return (
    <section id="categories" className="flex flex-col gap-gutter-lg">
      <Reveal>
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="w-8 h-1 rounded-full bg-light-primary-container" />
            <h2 className="font-headline text-headline-lg text-light-on-surface">Shop by Category</h2>
          </div>
          <Link to="/categories" className="inline-flex items-center gap-1.5 no-underline font-label text-label-md text-light-on-surface hover:text-light-primary transition-colors duration-150">
            <span>View All Categories</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
          </Link>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
        {(categories || []).map((category, index) => (
          <Reveal key={category.id} delay={index} className="h-full">
            <Link
              to={`/shop?q=${encodeURIComponent(category.title)}`}
              className="group no-underline h-full rounded-lg bg-light-surface-container p-5 flex flex-col justify-between gap-4 transition-[background-color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:bg-light-surface-container-high hover:shadow-[0_18px_36px_-26px_rgba(11,18,14,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary motion-reduce:hover:translate-y-0 motion-reduce:transition-none"
            >
              <div className="aspect-square rounded-md overflow-hidden">
                <PlaceholderVisual
                  src={category.image}
                  alt={category.title}
                  fit="contain"
                  imageClassName="p-4 transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] motion-reduce:transform-none motion-reduce:transition-none"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <h3 className="font-title text-title-md text-light-on-surface">{category.title}</h3>
                  <span className="font-body text-body-sm text-light-on-surface-variant">{category.count} products</span>
                </div>
                <span className="w-8 h-8 rounded-full bg-dark-bar text-light-inverse-on-surface inline-flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true">
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
