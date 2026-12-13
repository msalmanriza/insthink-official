import { Link } from 'react-router-dom'
import { TrustStrip } from '../components/Trust/TrustStrip'
import { trustBadges } from '../data/mock'

const stats = [
  { value: '50k+', label: 'Happy customers' },
  { value: '4.8', label: 'Average rating' },
  { value: '30-day', label: 'Easy returns' },
]

export default function About() {
  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
      <section aria-label="About header" className="rounded-xl bg-hero-tint p-8 lg:p-12 flex flex-col gap-3">
        <span className="font-label text-label-md text-light-primary-container">Our Story</span>
        <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface max-w-2xl text-balance">
          Streetwear that fits into real life.
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant max-w-2xl">
          Insthink curates graphic tees, relaxed fits, and washed vintage essentials — designed to be
          simple, dependable, and made for daily rotation.
        </p>
      </section>

      <section aria-label="Our mission" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-center">
        <div className="flex flex-col gap-4">
          <h2 className="font-headline text-headline-lg text-light-on-surface">Built around you</h2>
          <p className="font-body text-body-lg text-light-on-surface-variant">
            Every piece is chosen for a clear reason: it should feel good and last. We check fabric
            weight, fit, and finish so you do not have to.
          </p>
          <p className="font-body text-body-lg text-light-on-surface-variant">
            From the first sketch to the final unboxing, quality is the non-negotiable.
          </p>
          <Link
            to="/shop"
            className="self-start mt-2 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full no-underline bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150"
          >
            <span className="font-label text-label-lg">Explore the Collection</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-lg bg-light-surface-container p-6 flex flex-col gap-1 text-center">
              <span className="font-display text-headline-lg text-light-primary">{stat.value}</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      <TrustStrip badges={trustBadges} />
    </main>
  )
}
