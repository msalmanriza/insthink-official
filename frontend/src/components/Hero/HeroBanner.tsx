import * as React from 'react'
import { Link } from 'react-router-dom'
import heroSlide1 from '../../assets/Banner-Hero-Insthink 1.jpg'
import heroSlide2 from '../../assets/Banner-Hero-Insthink 2.jpg'
import heroSlide3 from '../../assets/Banner-Hero-Insthink 6.jpg'
import heroSlide4 from '../../assets/Banner-Hero-Insthink 7.jpg'
import heroSlide5 from '../../assets/Banner-Hero-Insthink 3.jpg'

export interface HeroBannerProps {
  title: string
  titleAccent?: string
  subtitle: string
  ctaText: string
  ctaLink: string
  secondaryCtaText: string
  secondaryCtaLink: string
  showIndicators?: boolean
}

interface HeroSlide {
  src: string
  alt: string
}

// Mixed selection: editorial banners + minimalis variants.
const HERO_SLIDES: HeroSlide[] = [
  { src: heroSlide1, alt: 'Insthink lifestyle collection in the garden' },
  { src: heroSlide2, alt: 'Insthink editorial banner' },
  { src: heroSlide3, alt: 'Insthink streetwear campaign' },
  { src: heroSlide4, alt: 'Insthink minimalis series — studio portrait' },
  { src: heroSlide5, alt: 'Insthink minimalis series — casual look' },
]

const AUTOPLAY_MS = 3000

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const HeroBanner: React.FC<HeroBannerProps> = ({
  title,
  titleAccent = 'Casual & Vintage',
  subtitle,
  ctaText,
  ctaLink,
  secondaryCtaText,
  secondaryCtaLink,
  showIndicators = true,
}) => {
  const [active, setActive] = React.useState(0)
  const [paused, setPaused] = React.useState(false)
  const sectionRef = React.useRef<HTMLElement | null>(null)
  const artRef = React.useRef<HTMLDivElement | null>(null)

  // Subtle scroll parallax on the hero artwork only. Kept tiny (max ~14px)
  // and transform-based so copy stays perfectly readable and nothing shifts.
  React.useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return
    const section = sectionRef.current
    const art = artRef.current
    if (!section || !art) return

    let frame = 0
    const update = () => {
      frame = 0
      const rect = section.getBoundingClientRect()
      const viewport = window.innerHeight || 1
      const progress = (rect.top + rect.height / 2 - viewport / 2) / viewport
      const offset = Math.max(-14, Math.min(14, -progress * 26))
      art.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`
    }
    const requestUpdate = () => {
      if (frame) return
      frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', requestUpdate, { passive: true })
    window.addEventListener('resize', requestUpdate)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', requestUpdate)
      window.removeEventListener('resize', requestUpdate)
    }
  }, [])

  // Auto-play; relies on `active` so any manual navigation restarts the timer.
  React.useEffect(() => {
    if (paused) return
    const timer = window.setTimeout(() => {
      setActive((current) => (current + 1) % HERO_SLIDES.length)
    }, AUTOPLAY_MS)
    return () => window.clearTimeout(timer)
  }, [paused, active])

  const total = HERO_SLIDES.length

  const goTo = (index: number) => setActive((index + total) % total)
  const goPrev = () => setActive((current) => (current - 1 + total) % total)
  const goNext = () => setActive((current) => (current + 1) % total)

  return (
    <section
      ref={sectionRef}
      aria-label="Featured collection"
      className="relative rounded-xl bg-hero-tint overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center"
    >
      <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col items-start gap-5">
        <span className="animate-fade-up px-3.5 py-1 rounded-full bg-light-surface border border-light-outline-variant/60 font-label text-label-md text-light-on-surface" style={{ animationDelay: '40ms' }}>
          Streetwear • Casual • Vintage
        </span>

        <h1 className="animate-fade-up font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance" style={{ animationDelay: '110ms' }}>
          {title} <span className="text-light-primary-container block">{titleAccent}</span>
        </h1>

        <p className="animate-fade-up font-body text-body-lg text-light-on-surface-variant max-w-md text-pretty" style={{ animationDelay: '170ms' }}>
          {subtitle}
        </p>

        <div className="animate-fade-up flex flex-wrap items-center gap-3 pt-1" style={{ animationDelay: '230ms' }}>
          <Link
            to={ctaLink}
            className="group/cta inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full no-underline bg-light-primary text-light-on-primary transition-[background-color,transform,box-shadow] duration-200 ease-state-change hover:-translate-y-0.5 hover:bg-light-primary-container hover:shadow-lg active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"
          >
            <span className="font-label text-label-lg">{ctaText}</span>
            <span className="material-symbols-outlined text-[18px] transition-transform duration-200 group-hover/cta:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true">arrow_forward</span>
          </Link>

          <Link
            to={secondaryCtaLink}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full no-underline border border-light-on-surface bg-light-surface text-light-on-surface transition-[background-color,transform,border-color] duration-200 ease-state-change hover:-translate-y-0.5 hover:bg-light-surface-container hover:border-light-primary active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"
          >
            <span className="font-label text-label-lg">{secondaryCtaText}</span>
          </Link>
        </div>

        <div className="animate-fade-up flex flex-wrap items-center gap-6 pt-3 text-light-on-surface" style={{ animationDelay: '290ms' }}>
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">bolt</span>
            <span className="font-body text-body-sm">Heavyweight Fabric</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">verified_user</span>
            <span className="font-body text-body-sm">Curated Drops</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">support_agent</span>
            <span className="font-body text-body-sm">Fast Support</span>
          </div>
        </div>
      </div>

      {/* Portrait carousel — its own column so text/CTA never overlaps the art */}
      <div ref={artRef} className="lg:col-span-5 p-6 lg:p-10 flex items-center justify-center will-change-transform">
        <div
          className="relative w-full max-w-[420px] aspect-[3/4] overflow-hidden rounded-xl border border-light-outline-variant/40 bg-light-surface-container"
          role="region"
          aria-roledescription="carousel"
          aria-label="Insthink hero highlights"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          {HERO_SLIDES.map((slide, index) => (
            <img
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              width={736}
              height={981}
              loading={index === 0 ? 'eager' : 'lazy'}
              decoding="async"
              className={[
                'absolute inset-0 h-full w-full object-cover will-change-[opacity,transform] motion-safe:transition-[opacity,transform] motion-safe:duration-[900ms] motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]',
                index === active ? 'opacity-100 motion-safe:scale-100' : 'opacity-0 motion-safe:scale-[1.06]',
              ].join(' ')}
              aria-hidden={index !== active}
            />
          ))}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/45 via-black/10 to-transparent" />

          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-light-on-surface shadow-sm backdrop-blur transition-[background-color,transform] duration-150 hover:scale-105 hover:bg-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-light-on-surface shadow-sm backdrop-blur transition-[background-color,transform] duration-150 hover:scale-105 hover:bg-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
          </button>

          <span className="absolute right-3 top-3 rounded-full bg-black/35 px-2.5 py-1 font-label text-label-sm text-white backdrop-blur tabular-nums">
            {active + 1} / {total}
          </span>

          {showIndicators && (
            <div
              className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1.5 backdrop-blur"
              aria-label="Slide indicators"
            >
              {HERO_SLIDES.map((slide, index) => (
                <button
                  key={slide.src}
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={index === active}
                  className={[
                    'h-1.5 rounded-full transition-[width,background-color] duration-300 ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                    index === active ? 'w-6 bg-white' : 'w-1.5 bg-white/60 hover:bg-white',
                  ].join(' ')}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
