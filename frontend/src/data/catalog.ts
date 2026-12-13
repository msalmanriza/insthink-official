import type { Category, Product } from '../types'
import { productPhotos } from './productImages'

type CategoryKey = 'tops' | 'bottoms' | 'outerwear' | 'footwear'

interface ProductMeta {
  name: string
  price: number
  compareAtPrice?: number
  stock: number
  rating: number
  isFeatured?: boolean
}

const CATEGORY_ORDER: CategoryKey[] = ['tops', 'bottoms', 'outerwear', 'footwear']

const CLOTHING_SIZES = ['S', 'M', 'L', 'XL']
const FOOTWEAR_SIZES = ['39', '40', '41', '42', '43']

// Mirrors backend/src/seed/seed.ts so the offline/storefront fallback keeps the
// same names, prices, compare-at prices, stock levels and featured picks as the
// API-backed catalog. Keys are file basenames without the extension.
const META: Record<string, ProductMeta> = {
  'pr-baju vintage': { name: 'Washed Vintage Graphic Tee', price: 38, compareAtPrice: 45, stock: 42, rating: 4.8, isFeatured: true },
  'pr-baju vintage1': { name: 'Boxy Heavyweight Tee', price: 34, compareAtPrice: 40, stock: 30, rating: 4.7, isFeatured: false },
  'pr-baju vintage2': { name: 'Vintage Striped Tee', price: 36, compareAtPrice: 45, stock: 40, rating: 4.5, isFeatured: false },
  'pr-baju vintage3': { name: 'Boxy Pocket Tee', price: 32, compareAtPrice: 40, stock: 45, rating: 4.3, isFeatured: false },
  'pr-baju vintage4': { name: 'Vintage Ringer Tee', price: 35, compareAtPrice: 42, stock: 38, rating: 4.4, isFeatured: false },

  'pr-jeans1': { name: 'Vintage Straight Jeans', price: 72, compareAtPrice: 90, stock: 28, rating: 4.9, isFeatured: true },
  'pr-jeans2': { name: 'Washed Relaxed Jeans', price: 68, compareAtPrice: 85, stock: 30, rating: 4.7, isFeatured: true },
  'pr-jeans3': { name: 'Wide-Leg Jeans', price: 70, compareAtPrice: 88, stock: 24, rating: 4.7, isFeatured: false },
  'pr-jeans4': { name: 'Tapered Vintage Jeans', price: 66, compareAtPrice: 82, stock: 21, rating: 4.5, isFeatured: false },
  'pr-jeans5': { name: 'Stone-Wash Loose Jeans', price: 74, compareAtPrice: 92, stock: 19, rating: 4.6, isFeatured: false },

  'pr-shortpants1': { name: 'Vintage Denim Shorts', price: 48, compareAtPrice: 60, stock: 35, rating: 4.4, isFeatured: false },
  'pr-shortpants2': { name: 'Relaxed Cotton Shorts', price: 44, compareAtPrice: 55, stock: 38, rating: 4.3, isFeatured: false },
  'pr-shortpants3': { name: 'Utility Cargo Shorts', price: 46, compareAtPrice: 55, stock: 24, rating: 4.5, isFeatured: false },
  'pr-shortpants4': { name: 'Washed Denim Jorts', price: 45, compareAtPrice: 56, stock: 26, rating: 4.5, isFeatured: false },
  'pr-shortpants5': { name: 'Nylon Track Shorts', price: 42, compareAtPrice: 52, stock: 44, rating: 4.2, isFeatured: false },
  'pr-shortpants6': { name: 'Pleated Twill Shorts', price: 44, compareAtPrice: 54, stock: 22, rating: 4.4, isFeatured: false },
  'pr-shortpants7': { name: 'Faded Camo Shorts', price: 47, compareAtPrice: 58, stock: 18, rating: 4.3, isFeatured: false },
  'pr-shortpants8': { name: 'Mesh Sport Shorts', price: 40, compareAtPrice: 50, stock: 33, rating: 4.1, isFeatured: false },

  'pr-jaket1': { name: 'Vintage Graphic Hoodie', price: 78, compareAtPrice: 95, stock: 20, rating: 4.6, isFeatured: true },
  'pr-jaket2': { name: 'Washed Bomber Jacket', price: 88, compareAtPrice: 110, stock: 18, rating: 4.8, isFeatured: true },
  'pr-jaket3': { name: 'Denim Trucker Jacket', price: 84, compareAtPrice: 105, stock: 16, rating: 4.7, isFeatured: false },
  'pr-jaket4': { name: 'Fleece Zip Hoodie', price: 72, compareAtPrice: 88, stock: 25, rating: 4.6, isFeatured: false },
  'pr-jaket5': { name: 'Puffer Varsity Jacket', price: 96, compareAtPrice: 120, stock: 12, rating: 4.8, isFeatured: false },
  'pr-jaket6': { name: 'Sherpa-Lined Work Jacket', price: 98, compareAtPrice: 125, stock: 10, rating: 4.9, isFeatured: false },

  'pr-outweer1': { name: 'Utility Overshirt', price: 68, compareAtPrice: 85, stock: 21, rating: 4.5, isFeatured: false },
  'pr-outweer2': { name: 'Relaxed Coach Jacket', price: 74, compareAtPrice: 90, stock: 19, rating: 4.4, isFeatured: false },
  'pr-outweer3': { name: 'Vintage Track Jacket', price: 62, compareAtPrice: 78, stock: 20, rating: 4.6, isFeatured: false },
  'pr-outweer4': { name: 'Washed Field Jacket', price: 92, compareAtPrice: 110, stock: 15, rating: 4.8, isFeatured: false },
  'pr-outweer5': { name: 'Canvas Chore Coat', price: 86, compareAtPrice: 105, stock: 14, rating: 4.6, isFeatured: false },
  'pr-outweer6': { name: 'Quilted Liner Jacket', price: 80, compareAtPrice: 98, stock: 17, rating: 4.5, isFeatured: false },
  'pr-outweer7': { name: 'Oversized Flannel Shirt', price: 58, compareAtPrice: 72, stock: 28, rating: 4.3, isFeatured: false },
  'pr-outweer8': { name: 'Hooded Anorak', price: 94, compareAtPrice: 115, stock: 11, rating: 4.7, isFeatured: false },

  'pr-sepatu1': { name: 'Canvas Low-Top Sneakers', price: 68, compareAtPrice: 82, stock: 26, rating: 4.7, isFeatured: true },
  'pr-sepatu2': { name: 'Retro Court Sneakers', price: 76, compareAtPrice: 92, stock: 22, rating: 4.6, isFeatured: false },
  'pr-sepatu3': { name: 'Suede Skate Sneakers', price: 82, compareAtPrice: 100, stock: 17, rating: 4.6, isFeatured: false },
  'pr-sepatu5': { name: 'Classic High-Top Sneakers', price: 74, compareAtPrice: 90, stock: 30, rating: 4.5, isFeatured: true },
  'pr-sepatu6': { name: 'Court Low Sneakers', price: 70, compareAtPrice: 85, stock: 35, rating: 4.4, isFeatured: false },
  'pr-sepatu7': { name: 'Trail Runner Sneakers', price: 86, compareAtPrice: 105, stock: 16, rating: 4.7, isFeatured: false },
  'pr-sepatu8': { name: 'Chunky Dad Sneakers', price: 90, compareAtPrice: 110, stock: 14, rating: 4.5, isFeatured: false },
  'pr-sepatu9': { name: 'Leather Boat Shoes', price: 78, compareAtPrice: 95, stock: 12, rating: 4.6, isFeatured: false },
  'pr-sepatu10': { name: 'Slip-On Skate Shoes', price: 64, compareAtPrice: 78, stock: 34, rating: 4.3, isFeatured: false },
  'pr-sepatu11': { name: 'Retro Runner Sneakers', price: 84, compareAtPrice: 102, stock: 19, rating: 4.8, isFeatured: false },
  'pr-sepatu12': { name: 'Platform Court Shoes', price: 88, compareAtPrice: 108, stock: 13, rating: 4.6, isFeatured: false },
}

const baseName = (file: string): string => file.replace(/\.[^.]+$/, '')

const categoryForFile = (file: string): CategoryKey => {
  if (file.startsWith('pr-baju')) return 'tops'
  if (file.startsWith('pr-jeans') || file.startsWith('pr-shortpants')) return 'bottoms'
  if (file.startsWith('pr-jaket') || file.startsWith('pr-outweer')) return 'outerwear'
  if (file.startsWith('pr-sepatu')) return 'footwear'
  return 'tops'
}

const descriptionFor = (name: string, category: CategoryKey, base: string): string => {
  if (category === 'footwear') {
    return `${name} with a cushioned footbed, durable outsole, and a vintage-inspired upper built for all-day wear.`
  }
  if (category === 'outerwear') {
    return `${name} cut for layering with a washed finish, practical pockets, and a relaxed streetwear silhouette.`
  }
  if (base.startsWith('pr-shortpants')) {
    return `${name} made for warm-weather rotation with a roomy cut, durable fabric, and a faded vintage look.`
  }
  if (category === 'bottoms') {
    return `${name} in mid-weight denim with a worn-in vintage fade and a relaxed leg made for daily wear.`
  }
  return `${name} cut from heavyweight cotton with a boxy, relaxed fit and a washed vintage finish for everyday rotation.`
}

const photoOrder = [...productPhotos].sort((a, b) => {
  const categoryDelta =
    CATEGORY_ORDER.indexOf(categoryForFile(baseName(a.file))) -
    CATEGORY_ORDER.indexOf(categoryForFile(baseName(b.file)))
  if (categoryDelta !== 0) return categoryDelta
  return a.file.localeCompare(b.file, undefined, { numeric: true })
})

export const products: Product[] = photoOrder.map((photo, index) => {
  const base = baseName(photo.file)
  const category = categoryForFile(base)
  const meta = META[base] ?? {
    name: base.replace(/[-_]+/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()),
    price: 49,
    stock: 20,
    rating: 4.5,
  }
  const discountPct =
    meta.compareAtPrice && meta.compareAtPrice > meta.price
      ? Math.round((1 - meta.price / meta.compareAtPrice) * 100)
      : 0
  const reviewCount = 120 + ((index * 97) % 860)

  return {
    id: String(index + 1),
    slug: base,
    name: meta.name,
    price: `$${meta.price.toFixed(2)}`,
    priceValue: meta.price,
    originalPrice:
      meta.compareAtPrice && meta.compareAtPrice > meta.price
        ? `$${meta.compareAtPrice.toFixed(2)}`
        : undefined,
    rating: meta.rating,
    reviewCount,
    image: photo.src,
    discount: discountPct > 0 ? `-${discountPct}%` : '',
    category,
    categoryName: category.charAt(0).toUpperCase() + category.slice(1),
    description: descriptionFor(meta.name, category, base),
    sizes: category === 'footwear' ? FOOTWEAR_SIZES : CLOTHING_SIZES,
    stock: meta.stock,
    isActive: true,
    isFeatured: meta.isFeatured ?? false,
  }
})

interface CategoryMeta {
  key: CategoryKey
  title: string
  description: string
}

const CATEGORY_META: CategoryMeta[] = [
  { key: 'tops', title: 'Tops', description: 'Boxy tees, graphic tees, and washed vintage tops.' },
  { key: 'bottoms', title: 'Bottoms', description: 'Vintage jeans, relaxed pants, and everyday shorts.' },
  { key: 'outerwear', title: 'Outerwear', description: 'Hoodies, bombers, and vintage layers.' },
  { key: 'footwear', title: 'Footwear', description: 'Sneakers and casual footwear for daily wear.' },
]

export const categories: Category[] = CATEGORY_META.map((meta, index) => {
  const items = products.filter((product) => product.category === meta.key)
  // Keep the Tops tile on the clean black tee shot so it matches the card layout.
  const preferredImage =
    meta.key === 'tops' ? items.find((product) => product.name === 'Boxy Heavyweight Tee')?.image : undefined
  return {
    id: String(index + 1),
    title: meta.title,
    slug: meta.key,
    href: '/shop',
    image: preferredImage ?? items[0]?.image ?? '',
    description: meta.description,
    count: items.length,
    status: 'Active',
  }
})
