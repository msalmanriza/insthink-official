import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ProductCard } from '../components/Products/ProductCard'
import { Reveal } from '../components/common/Reveal'
import { useCatalog } from '../context/useCatalog'
import { catalogApi } from '../services/api'
import type { Product } from '../types'

export default function Shop() {
  const { products: catalogProducts, categories } = useCatalog()
  const filters = useMemo(
    () => [{ key: 'all', label: 'All' }, ...categories.filter((c) => c.status === 'Active').map((c) => ({ key: c.slug, label: c.title }))],
    [categories],
  )
  const [searchParams, setSearchParams] = useSearchParams()
  const [active, setActive] = useState('all')
  const [sort, setSort] = useState('featured')
  const [remoteProducts, setRemoteProducts] = useState<Product[] | null>(null)

  const query = searchParams.get('q') ?? ''
  const term = query.trim().toLowerCase()

  const updateQuery = (value: string) => {
    setSearchParams(value ? { q: value } : {}, { replace: true })
  }

  useEffect(() => {
    let activeRequest = true
    setRemoteProducts(null)

    catalogApi
      .allProducts({
        q: term || undefined,
        category: active === 'all' ? undefined : active,
        sort: sort === 'featured' ? undefined : sort,
      })
      .then((result) => {
        if (activeRequest) setRemoteProducts(result)
      })
      .catch(() => {
        // Fall back to filtering the locally cached catalog.
        if (activeRequest) setRemoteProducts(null)
      })

    return () => {
      activeRequest = false
    }
  }, [active, sort, term])

  const visible = useMemo(() => {
    if (remoteProducts) return remoteProducts

    const filtered = catalogProducts.filter((product) => {
      const matchesCategory = active === 'all' || product.category === active
      if (!matchesCategory) return false
      if (!term) return true
      return (
        product.name.toLowerCase().includes(term) ||
        product.category.includes(term) ||
        product.description.toLowerCase().includes(term)
      )
    })

    const sorted = [...filtered]
    if (sort === 'price-asc') sorted.sort((a, b) => a.priceValue - b.priceValue)
    if (sort === 'price-desc') sorted.sort((a, b) => b.priceValue - a.priceValue)
    if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating)
    return sorted
  }, [active, catalogProducts, remoteProducts, sort, term])

  const hasFilters = active !== 'all' || Boolean(query)
  const resetFilters = () => {
    setActive('all')
    setSearchParams({}, { replace: true })
  }

  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
      {/* Page header */}
      <Reveal>
        <section aria-label="Shop header" className="rounded-xl bg-hero-tint p-8 lg:p-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md text-light-primary-container">Insthink Store</span>
            <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface">All Products</h1>
            <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
              Graphic tees, relaxed fits, and washed vintage essentials for daily rotation.
            </p>
          </div>
          <span className="font-label text-label-md text-light-on-surface-variant tabular-nums shrink-0">
            Showing {visible.length} of {catalogProducts.length} products
          </span>
        </section>
      </Reveal>

      {/* Toolbar */}
      <section aria-label="Product filters" className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setActive(f.key)}
                aria-pressed={active === f.key}
                className={[
                  'px-4 py-2 rounded-full font-label text-label-md transition-[color,background-color,transform] duration-150 active:scale-95',
                  active === f.key
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high',
                ].join(' ')}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <form
              role="search"
              onSubmit={(event) => event.preventDefault()}
              className="flex items-center rounded-full bg-light-surface-container border border-light-outline-variant/60 px-4 py-2 transition-[border-color,background-color,box-shadow] duration-200 focus-within:border-light-primary focus-within:bg-light-surface focus-within:shadow-[0_0_0_3px_rgba(18,105,55,0.14)]"
            >
              <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant mr-2" aria-hidden="true">search</span>
              <input
                type="search"
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
                aria-label="Search products"
                placeholder="Search products or categories..."
                className="w-full sm:w-52 bg-transparent border-0 p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
              />
            </form>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="sort-select" className="font-label text-label-md text-light-on-surface-variant">Sort by</label>
              <select
                id="sort-select"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="rounded-full bg-light-surface-container border border-light-outline-variant/60 px-4 py-2 pr-8 font-label text-label-md text-light-on-surface focus:border-light-primary focus:ring-0"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        </div>

        {hasFilters && (
          <div className="flex flex-wrap items-center gap-3 font-body text-body-sm text-light-on-surface-variant">
            <span>
              {query ? `Results for “${query}”` : 'Filtered results'}
              {active !== 'all' ? ` in ${filters.find((f) => f.key === active)?.label ?? active}` : ''}
            </span>
            <button type="button" onClick={resetFilters} className="font-label text-label-sm text-light-primary hover:underline">
              Clear filters
            </button>
          </div>
        )}
      </section>

      {/* Grid */}
      <section aria-label="Product catalog">
        {visible.length === 0 ? (
          <div className="rounded-xl bg-light-surface-container p-10 flex flex-col items-center gap-4 text-center">
            <span className="material-symbols-outlined text-[40px] text-light-on-surface-variant" aria-hidden="true">search_off</span>
            <p className="font-body text-body-lg text-light-on-surface-variant">No products match your search.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150"
            >
              <span className="font-label text-label-lg">Clear filters</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {visible.map((product, index) => (
              <Reveal key={product.id} delay={index % 8} className="h-full">
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
