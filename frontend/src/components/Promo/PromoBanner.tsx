import * as React from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '../common/Reveal'
import { PlaceholderVisual } from '../common/PlaceholderVisual'
import promoBannerImage from '../../product-assets/banner-diskon.jpeg'

export interface PromoBannerProps {
  title: string
  subtitle: string
  discount: string
  ctaText: string
  ctaLink: string
  image?: string
}

export const PromoBanner: React.FC<PromoBannerProps> = ({
  title,
  subtitle,
  discount,
  ctaText,
  ctaLink,
  image = promoBannerImage,
}) => {
  return (
    <section aria-label="Limited time offer" className="group relative rounded-xl bg-hero-tint overflow-hidden">
      <div className="relative min-h-[420px] sm:min-h-[360px] lg:min-h-0 lg:aspect-[21/9]">
        {image ? (
          <img
            src={image}
            alt={title}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover will-change-transform transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
          />
        ) : (
          <PlaceholderVisual className="absolute inset-0" />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-hero-tint via-hero-tint/85 to-hero-tint/30 lg:via-hero-tint/70 lg:to-transparent" />

        <div className="relative flex h-full items-center p-6 sm:p-8 lg:p-12">
          <Reveal className="w-full max-w-md">
            <div className="flex flex-col items-start gap-4">
              <span className="px-3.5 py-1 rounded-full bg-light-surface-container-high font-label text-label-md text-light-on-surface">
                Limited Time Offer
              </span>

              <h2 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface">
                Up to <span className="text-light-primary-container">{discount} OFF</span>
              </h2>

              <p className="font-body text-body-lg text-light-on-surface-variant">{subtitle}</p>

              <Link
                to={ctaLink}
                className="group/cta mt-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full no-underline bg-dark-bar text-light-inverse-on-surface transition-[background-color,transform,box-shadow] duration-200 ease-state-change hover:-translate-y-0.5 hover:bg-light-primary hover:shadow-lg active:translate-y-0 active:scale-[0.98] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"
              >
                <span className="font-label text-label-lg">{ctaText}</span>
                <span className="material-symbols-outlined text-[18px] transition-transform duration-200 group-hover/cta:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true">arrow_forward</span>
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
