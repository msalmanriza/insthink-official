import { Link } from 'react-router-dom'
import { PlaceholderVisual } from '../components/common/PlaceholderVisual'
import { Reveal } from '../components/common/Reveal'
import { useCatalog } from '../context/useCatalog'

export default function CategoriesPage() {
  const { categories } = useCatalog()
  const visible = categories.filter((category) => category.status === 'Active')
  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
      <Reveal>
        <section aria-label="Categories header" className="rounded-xl bg-hero-tint p-8 lg:p-10 flex flex-col gap-2">
          <span className="font-label text-label-md text-light-primary-container">Browse</span>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface">Categories</h1>
          <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
            Find the fits that match your day, from heavyweight tees to washed vintage layers.
          </p>
        </section>
      </Reveal>

      <section aria-label="All categories" className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
        {visible.map((category, index) => (
          <Reveal key={category.id} delay={index} className="h-full">
            <Link
              to={`/shop?q=${encodeURIComponent(category.title)}`}
              className="group no-underline h-full rounded-xl bg-light-surface-container border border-light-outline-variant/40 p-6 flex flex-col gap-4 transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-light-primary hover:shadow-[0_18px_40px_-26px_rgba(11,18,14,0.45)] motion-reduce:hover:translate-y-0 motion-reduce:transition-none"
            >
              <div className="aspect-square rounded-lg overflow-hidden">
                <PlaceholderVisual
                  src={category.image}
                  alt={category.title}
                  fit="contain"
                  imageClassName="p-4 transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] motion-reduce:transform-none motion-reduce:transition-none"
                />
              </div>
              <div className="flex items-end justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="font-title text-title-lg text-light-on-surface">{category.title}</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{category.description}</p>
                  <span className="font-label text-label-sm text-light-on-surface-variant">{category.count} products</span>
                </div>
                <span className="w-9 h-9 rounded-full bg-dark-bar text-light-inverse-on-surface inline-flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true">
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
      </section>
    </main>
  )
}
