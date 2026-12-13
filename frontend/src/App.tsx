import { HeroBanner } from './components/Hero/HeroBanner'
import { ShopByCategory } from './components/Categories/ShopByCategory'
import { BestSellers } from './components/Products/BestSellers'
import { PromoBanner } from './components/Promo/PromoBanner'
import { TrustStrip } from './components/Trust/TrustStrip'
import { NewsletterForm } from './components/Newsletter/NewsletterForm'
import { useCatalog } from './context/useCatalog'
import { trustBadges } from './data/mock'

export default function App() {
  const { products, categories } = useCatalog()

  return (
    <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-xl">
      <HeroBanner
        title="Everyday Streetwear,"
        titleAccent="Casual & Vintage"
        subtitle="Curated graphic tees, relaxed fits, and washed vintage essentials made for daily rotation."
        ctaText="Shop Now"
        ctaLink="/shop"
        secondaryCtaText="Explore Collection"
        secondaryCtaLink="/categories"
        showIndicators
      />

      <ShopByCategory categories={categories.filter((category) => category.status === 'Active')} />

      <BestSellers products={products} />

      <PromoBanner
        title="Limited Time Offer"
        subtitle="On Graphic Tees, Cargos & Vintage Denim"
        discount="40%"
        ctaText="Shop the Deal"
        ctaLink="/shop"
      />

      <TrustStrip badges={trustBadges} />

      <NewsletterForm />
    </main>
  )
}
