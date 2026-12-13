import type { Types } from 'mongoose';
import { connectDB, disconnectDB } from '../config/db';
import { env, isProduction } from '../config/env';
import { Category, type ICategory } from '../models/Category';
import { InventoryMovement } from '../models/InventoryMovement';
import { Order, type IOrderItem } from '../models/Order';
import { Payment } from '../models/Payment';
import { Product } from '../models/Product';
import { User, type IUser } from '../models/User';

interface CategorySeed {
  name: string;
  slug: string;
  description: string;
  image: string;
}

interface ProductSeed {
  name: string;
  slug: string;
  categorySlug: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  sizes: string[];
  description: string;
  image: string;
  rating: number;
  isFeatured: boolean;
}

const uploadedImage = (file: string): string => `/uploads/products/${file}`;

const PLACEHOLDER_IMAGE_PATTERN =
  /placehold\.co|via\.placeholder\.com|dummyimage\.com|placeholder\.com/i;

const isMissingOrPlaceholderImage = (value?: string | null): boolean => {
  const image = (value ?? '').trim();
  return image.length === 0 || PLACEHOLDER_IMAGE_PATTERN.test(image);
};

// Seed files live in backend/uploads/products and are copied from the curated
// storefront photography, so the storefront never relies on placehold.co.
const CATEGORY_SEEDS: CategorySeed[] = [
  {
    name: 'Tops',
    slug: 'tops',
    description: 'Boxy tees, graphic tees, and washed vintage tops.',
    image: uploadedImage('boxy-heavyweight-tee.jpeg'),
  },
  {
    name: 'Bottoms',
    slug: 'bottoms',
    description: 'Vintage jeans, relaxed pants, and everyday shorts.',
    image: uploadedImage('vintage-straight-jeans.jpeg'),
  },
  {
    name: 'Outerwear',
    slug: 'outerwear',
    description: 'Hoodies, bombers, and vintage layers.',
    image: uploadedImage('washed-bomber-jacket.jpeg'),
  },
  {
    name: 'Footwear',
    slug: 'footwear',
    description: 'Sneakers and casual footwear for daily wear.',
    image: uploadedImage('canvas-low-top-sneakers.jpeg'),
  },
];

const CLOTHING_SIZES = ['S', 'M', 'L', 'XL'];
const FOOTWEAR_SIZES = ['39', '40', '41', '42', '43'];

// The seed catalog mirrors the curated storefront photography in
// frontend/src/product-assets (43 `pr-*` images). Every entry below points at a
// real file that also exists in backend/uploads/products, so the API and the
// local frontend fallback stay in sync without placeholder images.
const PRODUCT_SEEDS: ProductSeed[] = [
  {
    name: 'Washed Vintage Graphic Tee',
    slug: 'washed-vintage-graphic-tee',
    categorySlug: 'tops',
    price: 38,
    compareAtPrice: 45,
    stock: 42,
    sizes: CLOTHING_SIZES,
    description:
      'Cut from heavyweight cotton with a boxy, relaxed fit and a washed vintage finish for everyday rotation.',
    image: uploadedImage('washed-vintage-graphic-tee.jpeg'),
    rating: 4.8,
    isFeatured: true,
  },
  {
    name: 'Boxy Heavyweight Tee',
    slug: 'boxy-heavyweight-tee',
    categorySlug: 'tops',
    price: 34,
    compareAtPrice: 40,
    stock: 30,
    sizes: CLOTHING_SIZES,
    description:
      'A heavyweight cotton tee with a structured boxy silhouette and a soft garment-washed hand feel.',
    image: uploadedImage('boxy-heavyweight-tee.jpeg'),
    rating: 4.7,
    isFeatured: false,
  },
  {
    name: 'Vintage Straight Jeans',
    slug: 'vintage-straight-jeans',
    categorySlug: 'bottoms',
    price: 72,
    compareAtPrice: 90,
    stock: 28,
    sizes: ['29', '30', '31', '32', '33', '34'],
    description:
      'Mid-weight denim with a worn-in vintage fade, a comfortable mid rise, and a classic straight leg.',
    image: uploadedImage('vintage-straight-jeans.jpeg'),
    rating: 4.9,
    isFeatured: true,
  },
  {
    name: 'Utility Cargo Shorts',
    slug: 'utility-cargo-shorts',
    categorySlug: 'bottoms',
    price: 46,
    compareAtPrice: 55,
    stock: 24,
    sizes: ['S', 'M', 'L', 'XL'],
    description:
      'Roomy cotton cargo shorts with oversized pockets and an adjustable waist for warm-weather rotation.',
    image: uploadedImage('utility-cargo-shorts.jpeg'),
    rating: 4.5,
    isFeatured: false,
  },
  {
    name: 'Washed Bomber Jacket',
    slug: 'washed-bomber-jacket',
    categorySlug: 'outerwear',
    price: 88,
    compareAtPrice: 110,
    stock: 18,
    sizes: CLOTHING_SIZES,
    description:
      'A relaxed bomber with a washed finish, ribbed trims, and a lightweight feel that layers easily.',
    image: uploadedImage('washed-bomber-jacket.jpeg'),
    rating: 4.8,
    isFeatured: true,
  },
  {
    name: 'Vintage Track Jacket',
    slug: 'vintage-track-jacket',
    categorySlug: 'outerwear',
    price: 62,
    compareAtPrice: 78,
    stock: 20,
    sizes: CLOTHING_SIZES,
    description:
      'Retro-inspired track jacket with contrast piping, a stand collar, and a comfortable relaxed fit.',
    image: uploadedImage('vintage-track-jacket.jpeg'),
    rating: 4.6,
    isFeatured: false,
  },
  {
    name: 'Canvas Low-Top Sneakers',
    slug: 'canvas-low-top-sneakers',
    categorySlug: 'footwear',
    price: 68,
    compareAtPrice: 82,
    stock: 26,
    sizes: FOOTWEAR_SIZES,
    description:
      'Canvas low-tops with a cushioned footbed, durable rubber outsole, and a vintage-inspired upper.',
    image: uploadedImage('canvas-low-top-sneakers.jpeg'),
    rating: 4.7,
    isFeatured: true,
  },
  {
    name: 'Retro Court Sneakers',
    slug: 'retro-court-sneakers',
    categorySlug: 'footwear',
    price: 76,
    compareAtPrice: 92,
    stock: 22,
    sizes: FOOTWEAR_SIZES,
    description:
      'Clean court-inspired sneakers with a padded collar and a classic contrast sole for daily wear.',
    image: uploadedImage('retro-court-sneakers.jpeg'),
    rating: 4.6,
    isFeatured: false,
  },
  // --- Additional products extending the catalog using existing assets ---
  {
    name: 'Vintage Striped Tee',
    slug: 'vintage-striped-tee',
    categorySlug: 'tops',
    price: 36,
    compareAtPrice: 45,
    stock: 40,
    sizes: CLOTHING_SIZES,
    description:
      'Cut from heavyweight cotton with a boxy fit and vertical stripe pattern for casual rotation.',
    image: uploadedImage('pr-baju vintage2.jpeg'),
    rating: 4.5,
    isFeatured: false,
  },
  {
    name: 'Boxy Pocket Tee',
    slug: 'boxy-pocket-tee',
    categorySlug: 'tops',
    price: 32,
    compareAtPrice: 40,
    stock: 45,
    sizes: CLOTHING_SIZES,
    description:
      'A boxy tee with a chest pocket and garment-washed hand feel for everyday layering.',
    image: uploadedImage('pr-baju vintage3.jpeg'),
    rating: 4.3,
    isFeatured: false,
  },
  {
    name: 'Washed Relaxed Jeans',
    slug: 'washed-relaxed-jeans',
    categorySlug: 'bottoms',
    price: 68,
    compareAtPrice: 85,
    stock: 30,
    sizes: ['29', '30', '31', '32', '33', '34'],
    description:
      'Mid-weight denim with a worn-in fade and a relaxed, roomy fit for daily wear.',
    image: uploadedImage('pr-jeans2.jpeg'),
    rating: 4.7,
    isFeatured: true,
  },
  {
    name: 'Vintage Denim Shorts',
    slug: 'vintage-denim-shorts',
    categorySlug: 'bottoms',
    price: 48,
    compareAtPrice: 60,
    stock: 35,
    sizes: ['S', 'M', 'L', 'XL'],
    description:
      'Vintage-inspired denim shorts with a faded wash and a roomy cut for warm weather.',
    image: uploadedImage('pr-shortpants1.jpeg'),
    rating: 4.4,
    isFeatured: false,
  },
  {
    name: 'Vintage Graphic Hoodie',
    slug: 'vintage-graphic-hoodie',
    categorySlug: 'outerwear',
    price: 78,
    compareAtPrice: 95,
    stock: 20,
    sizes: CLOTHING_SIZES,
    description:
      'Hoodie with screen-printed graphic on the front and a relaxed, streetwear silhouette.',
    image: uploadedImage('pr-jaket1.jpeg'),
    rating: 4.6,
    isFeatured: true,
  },
  {
    name: 'Washed Field Jacket',
    slug: 'washed-field-jacket',
    categorySlug: 'outerwear',
    price: 92,
    compareAtPrice: 110,
    stock: 15,
    sizes: CLOTHING_SIZES,
    description:
      'Field jacket with multiple pockets, washed finish, and a relaxed streetwear silhouette.',
    image: uploadedImage('pr-outweer4.jpeg'),
    rating: 4.8,
    isFeatured: false,
  },
  {
    name: 'Classic High-Top Sneakers',
    slug: 'classic-high-top-sneakers',
    categorySlug: 'footwear',
    price: 74,
    compareAtPrice: 90,
    stock: 30,
    sizes: FOOTWEAR_SIZES,
    description:
      'High-top sneakers with a cushioned footbed, durable rubber outsole, and vintage-inspired upper.',
    image: uploadedImage('pr-sepatu5.jpeg'),
    rating: 4.5,
    isFeatured: true,
  },
  {
    name: 'Court Low Sneakers',
    slug: 'court-low-sneakers',
    categorySlug: 'footwear',
    price: 70,
    compareAtPrice: 85,
    stock: 35,
    sizes: FOOTWEAR_SIZES,
    description:
      'Low-top court sneakers with a clean rubber outsole and vintage-inspired upper construction.',
    image: uploadedImage('pr-sepatu6.jpeg'),
    rating: 4.4,
    isFeatured: false,
  },
  // --- Tops: completes the five `pr-baju vintage` photos ---
  {
    name: 'Vintage Ringer Tee',
    slug: 'vintage-ringer-tee',
    categorySlug: 'tops',
    price: 35,
    compareAtPrice: 42,
    stock: 38,
    sizes: CLOTHING_SIZES,
    description:
      'Soft cotton ringer tee with contrast ribbed trims and a slightly boxy, retro-inspired fit.',
    image: uploadedImage('pr-baju vintage4.jpeg'),
    rating: 4.4,
    isFeatured: false,
  },
  // --- Bottoms: completes the five `pr-jeans` photos ---
  {
    name: 'Wide-Leg Jeans',
    slug: 'wide-leg-jeans',
    categorySlug: 'bottoms',
    price: 70,
    compareAtPrice: 88,
    stock: 24,
    sizes: ['29', '30', '31', '32', '33', '34'],
    description:
      'High-rise denim cut with a wide, fluid leg and a clean vintage wash for an easy everyday silhouette.',
    image: uploadedImage('pr-jeans3.jpeg'),
    rating: 4.7,
    isFeatured: false,
  },
  {
    name: 'Tapered Vintage Jeans',
    slug: 'tapered-vintage-jeans',
    categorySlug: 'bottoms',
    price: 66,
    compareAtPrice: 82,
    stock: 21,
    sizes: ['29', '30', '31', '32', '33', '34'],
    description:
      'Vintage-washed denim with a relaxed thigh and a tapered leg that finishes neatly at the ankle.',
    image: uploadedImage('pr-jeans4.jpeg'),
    rating: 4.5,
    isFeatured: false,
  },
  {
    name: 'Stone-Wash Loose Jeans',
    slug: 'stone-wash-loose-jeans',
    categorySlug: 'bottoms',
    price: 74,
    compareAtPrice: 92,
    stock: 19,
    sizes: ['29', '30', '31', '32', '33', '34'],
    description:
      'Loose-fit denim in a stone-washed finish with a comfortable rise and an easy, lived-in drape.',
    image: uploadedImage('pr-jeans5.jpeg'),
    rating: 4.6,
    isFeatured: false,
  },
  // --- Bottoms: completes the eight `pr-shortpants` photos ---
  {
    name: 'Relaxed Cotton Shorts',
    slug: 'relaxed-cotton-shorts',
    categorySlug: 'bottoms',
    price: 44,
    compareAtPrice: 55,
    stock: 38,
    sizes: ['S', 'M', 'L', 'XL'],
    description:
      'Everyday cotton shorts with a relaxed cut, a comfortable waist, and a soft washed hand feel.',
    image: uploadedImage('pr-shortpants2.jpeg'),
    rating: 4.3,
    isFeatured: false,
  },
  {
    name: 'Washed Denim Jorts',
    slug: 'washed-denim-jorts',
    categorySlug: 'bottoms',
    price: 45,
    compareAtPrice: 56,
    stock: 26,
    sizes: ['S', 'M', 'L', 'XL'],
    description:
      'Long-line denim shorts with a faded wash and a roomy fit inspired by vintage skate styling.',
    image: uploadedImage('pr-shortpants4.jpeg'),
    rating: 4.5,
    isFeatured: false,
  },
  {
    name: 'Nylon Track Shorts',
    slug: 'nylon-track-shorts',
    categorySlug: 'bottoms',
    price: 42,
    compareAtPrice: 52,
    stock: 44,
    sizes: ['S', 'M', 'L', 'XL'],
    description:
      'Lightweight nylon track shorts with a quick-dry finish and an adjustable drawcord waist.',
    image: uploadedImage('pr-shortpants5.jpeg'),
    rating: 4.2,
    isFeatured: false,
  },
  {
    name: 'Pleated Twill Shorts',
    slug: 'pleated-twill-shorts',
    categorySlug: 'bottoms',
    price: 44,
    compareAtPrice: 54,
    stock: 22,
    sizes: ['S', 'M', 'L', 'XL'],
    description:
      'Tailored twill shorts with a single front pleat and a clean, structured drape.',
    image: uploadedImage('pr-shortpants6.jpeg'),
    rating: 4.4,
    isFeatured: false,
  },
  {
    name: 'Faded Camo Shorts',
    slug: 'faded-camo-shorts',
    categorySlug: 'bottoms',
    price: 47,
    compareAtPrice: 58,
    stock: 18,
    sizes: ['S', 'M', 'L', 'XL'],
    description:
      'Cargo shorts in a faded camo print with roomy pockets and a broken-in vintage finish.',
    image: uploadedImage('pr-shortpants7.jpeg'),
    rating: 4.3,
    isFeatured: false,
  },
  {
    name: 'Mesh Sport Shorts',
    slug: 'mesh-sport-shorts',
    categorySlug: 'bottoms',
    price: 40,
    compareAtPrice: 50,
    stock: 33,
    sizes: ['S', 'M', 'L', 'XL'],
    description:
      'Breathable mesh shorts with a sporty cut and a soft lining for warm-weather days.',
    image: uploadedImage('pr-shortpants8.jpeg'),
    rating: 4.1,
    isFeatured: false,
  },
  // --- Outerwear: completes the six `pr-jaket` photos ---
  {
    name: 'Denim Trucker Jacket',
    slug: 'denim-trucker-jacket',
    categorySlug: 'outerwear',
    price: 84,
    compareAtPrice: 105,
    stock: 16,
    sizes: CLOTHING_SIZES,
    description:
      'Classic denim trucker jacket with a washed finish, chest pockets, and a relaxed fit.',
    image: uploadedImage('pr-jaket3.jpeg'),
    rating: 4.7,
    isFeatured: false,
  },
  {
    name: 'Fleece Zip Hoodie',
    slug: 'fleece-zip-hoodie',
    categorySlug: 'outerwear',
    price: 72,
    compareAtPrice: 88,
    stock: 25,
    sizes: CLOTHING_SIZES,
    description:
      'Mid-weight fleece hoodie with a full zip, kangaroo pockets, and a soft brushed interior.',
    image: uploadedImage('pr-jaket4.jpeg'),
    rating: 4.6,
    isFeatured: false,
  },
  {
    name: 'Puffer Varsity Jacket',
    slug: 'puffer-varsity-jacket',
    categorySlug: 'outerwear',
    price: 96,
    compareAtPrice: 120,
    stock: 12,
    sizes: CLOTHING_SIZES,
    description:
      'Varsity-inspired puffer jacket with contrast trims and lightweight insulation for layering.',
    image: uploadedImage('pr-jaket5.jpeg'),
    rating: 4.8,
    isFeatured: false,
  },
  {
    name: 'Sherpa-Lined Work Jacket',
    slug: 'sherpa-lined-work-jacket',
    categorySlug: 'outerwear',
    price: 98,
    compareAtPrice: 125,
    stock: 10,
    sizes: CLOTHING_SIZES,
    description:
      'Rugged work jacket with a sherpa-lined body and oversized pockets for cold-weather wear.',
    image: uploadedImage('pr-jaket6.jpeg'),
    rating: 4.9,
    isFeatured: false,
  },
  // --- Outerwear: completes the eight `pr-outweer` photos ---
  {
    name: 'Utility Overshirt',
    slug: 'utility-overshirt',
    categorySlug: 'outerwear',
    price: 68,
    compareAtPrice: 85,
    stock: 21,
    sizes: CLOTHING_SIZES,
    description:
      'Boxy overshirt with utility pockets and a washed twill finish that layers over tees.',
    image: uploadedImage('pr-outweer1.jpeg'),
    rating: 4.5,
    isFeatured: false,
  },
  {
    name: 'Relaxed Coach Jacket',
    slug: 'relaxed-coach-jacket',
    categorySlug: 'outerwear',
    price: 74,
    compareAtPrice: 90,
    stock: 19,
    sizes: CLOTHING_SIZES,
    description:
      'Coach jacket with a snap front, drawcord hem, and a relaxed streetwear silhouette.',
    image: uploadedImage('pr-outweer2.jpeg'),
    rating: 4.4,
    isFeatured: false,
  },
  {
    name: 'Canvas Chore Coat',
    slug: 'canvas-chore-coat',
    categorySlug: 'outerwear',
    price: 86,
    compareAtPrice: 105,
    stock: 14,
    sizes: CLOTHING_SIZES,
    description:
      'Durable canvas chore coat with patch pockets and a soft washed finish.',
    image: uploadedImage('pr-outweer5.jpeg'),
    rating: 4.6,
    isFeatured: false,
  },
  {
    name: 'Quilted Liner Jacket',
    slug: 'quilted-liner-jacket',
    categorySlug: 'outerwear',
    price: 80,
    compareAtPrice: 98,
    stock: 17,
    sizes: CLOTHING_SIZES,
    description:
      'Lightweight quilted liner jacket with a diamond stitch pattern and an easy layering fit.',
    image: uploadedImage('pr-outweer6.jpeg'),
    rating: 4.5,
    isFeatured: false,
  },
  {
    name: 'Oversized Flannel Shirt',
    slug: 'oversized-flannel-shirt',
    categorySlug: 'outerwear',
    price: 58,
    compareAtPrice: 72,
    stock: 28,
    sizes: CLOTHING_SIZES,
    description:
      'Brushed flannel shirt with an oversized fit and a faded check pattern.',
    image: uploadedImage('pr-outweer7.jpeg'),
    rating: 4.3,
    isFeatured: false,
  },
  {
    name: 'Hooded Anorak',
    slug: 'hooded-anorak',
    categorySlug: 'outerwear',
    price: 94,
    compareAtPrice: 115,
    stock: 11,
    sizes: CLOTHING_SIZES,
    description:
      'Hooded anorak with a half-zip front, kangaroo pocket, and a weather-ready relaxed fit.',
    image: uploadedImage('pr-outweer8.jpeg'),
    rating: 4.7,
    isFeatured: false,
  },
  // --- Footwear: completes the remaining `pr-sepatu` photos ---
  {
    name: 'Suede Skate Sneakers',
    slug: 'suede-skate-sneakers',
    categorySlug: 'footwear',
    price: 82,
    compareAtPrice: 100,
    stock: 17,
    sizes: FOOTWEAR_SIZES,
    description:
      'Low-profile skate sneakers with a suede upper and a grippy vulcanized sole.',
    image: uploadedImage('pr-sepatu3.jpeg'),
    rating: 4.6,
    isFeatured: false,
  },
  {
    name: 'Trail Runner Sneakers',
    slug: 'trail-runner-sneakers',
    categorySlug: 'footwear',
    price: 86,
    compareAtPrice: 105,
    stock: 16,
    sizes: FOOTWEAR_SIZES,
    description:
      'Trail-inspired runners with a breathable upper and a cushioned, lugged outsole.',
    image: uploadedImage('pr-sepatu7.jpeg'),
    rating: 4.7,
    isFeatured: false,
  },
  {
    name: 'Chunky Dad Sneakers',
    slug: 'chunky-dad-sneakers',
    categorySlug: 'footwear',
    price: 90,
    compareAtPrice: 110,
    stock: 14,
    sizes: FOOTWEAR_SIZES,
    description:
      'Statement dad sneakers with layered panels and a chunky cushioned midsole.',
    image: uploadedImage('pr-sepatu8.jpeg'),
    rating: 4.5,
    isFeatured: false,
  },
  {
    name: 'Leather Boat Shoes',
    slug: 'leather-boat-shoes',
    categorySlug: 'footwear',
    price: 78,
    compareAtPrice: 95,
    stock: 12,
    sizes: FOOTWEAR_SIZES,
    description:
      'Classic boat shoes in soft leather with moc stitching and a comfortable rubber sole.',
    image: uploadedImage('pr-sepatu9.jpeg'),
    rating: 4.6,
    isFeatured: false,
  },
  {
    name: 'Slip-On Skate Shoes',
    slug: 'slip-on-skate-shoes',
    categorySlug: 'footwear',
    price: 64,
    compareAtPrice: 78,
    stock: 34,
    sizes: FOOTWEAR_SIZES,
    description:
      'Easy slip-on skate shoes with a durable canvas upper and a padded collar.',
    image: uploadedImage('pr-sepatu10.jpeg'),
    rating: 4.3,
    isFeatured: false,
  },
  {
    name: 'Retro Runner Sneakers',
    slug: 'retro-runner-sneakers',
    categorySlug: 'footwear',
    price: 84,
    compareAtPrice: 102,
    stock: 19,
    sizes: FOOTWEAR_SIZES,
    description:
      'Retro runner sneakers with a mesh-and-suede upper and a lightweight foam sole.',
    image: uploadedImage('pr-sepatu11.jpeg'),
    rating: 4.8,
    isFeatured: false,
  },
  {
    name: 'Platform Court Shoes',
    slug: 'platform-court-shoes',
    categorySlug: 'footwear',
    price: 88,
    compareAtPrice: 108,
    stock: 13,
    sizes: FOOTWEAR_SIZES,
    description:
      'Court-inspired shoes with a platform sole and a clean, minimal upper.',
    image: uploadedImage('pr-sepatu12.jpeg'),
    rating: 4.6,
    isFeatured: false,
  },
];

const roundMoney = (value: number): number => Math.round(value * 100) / 100;

const ensureAdmin = async (): Promise<IUser> => {
  let admin = await User.findOne({ email: env.ADMIN_EMAIL });

  if (!admin) {
    admin = await User.create({
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
      role: 'admin',
    });
    console.log(`[seed] created admin ${admin.email}`);
    return admin;
  }

  let changed = false;
  if (admin.role !== 'admin') {
    admin.role = 'admin';
    changed = true;
  }
  if (!admin.isActive) {
    admin.isActive = true;
    changed = true;
  }
  if (changed) {
    await admin.save();
    console.log(`[seed] updated admin ${admin.email}`);
  } else {
    console.log(`[seed] admin ${admin.email} already exists`);
  }

  return admin;
};

const ensureDemoCustomer = async (): Promise<IUser | null> => {
  if (isProduction && !process.env.DEMO_CUSTOMER_PASSWORD) {
    console.log('[seed] skipping demo customer in production (DEMO_CUSTOMER_PASSWORD is not set)');
    return null;
  }

  let customer = await User.findOne({ email: env.DEMO_CUSTOMER_EMAIL });

  if (!customer) {
    customer = await User.create({
      name: env.DEMO_CUSTOMER_NAME,
      email: env.DEMO_CUSTOMER_EMAIL,
      password: env.DEMO_CUSTOMER_PASSWORD,
      role: 'user',
      phone: '+1 555 010 1042',
      address: '18 Mercer Street, New York, NY 10012',
    });
    console.log(`[seed] created demo customer ${customer.email}`);
    return customer;
  }

  console.log(`[seed] demo customer ${customer.email} already exists`);
  return customer;
};

const ensureCategories = async (): Promise<Map<string, ICategory>> => {
  const categories = new Map<string, ICategory>();

  for (const spec of CATEGORY_SEEDS) {
    let category =
      (await Category.findOne({ slug: spec.slug })) ??
      (await Category.findOne({ name: spec.name }));

    if (!category) {
      category = await Category.create({
        name: spec.name,
        slug: spec.slug,
        description: spec.description,
        image: spec.image,
        isActive: true,
      });
      console.log(`[seed] created category ${category.name}`);
    } else {
      if (isMissingOrPlaceholderImage(category.image)) {
        category.image = spec.image;
        await category.save();
        console.log(`[seed] restored image for category ${category.name}`);
      } else {
        console.log(`[seed] category ${category.name} already exists`);
      }
    }

    categories.set(spec.slug, category);
  }

  return categories;
};

const ensureProducts = async (categories: Map<string, ICategory>): Promise<void> => {
  let created = 0;
  let repaired = 0;

  // Upsert-by-slug keeps the seed idempotent: first runs create the full
  // catalog, later runs only add products that are still missing and repair
  // seed photos that were left blank/placeholder. Admin-edited fields on
  // existing products are intentionally preserved.
  for (const spec of PRODUCT_SEEDS) {
    const category = categories.get(spec.categorySlug);
    if (!category) {
      throw new Error(`Seed category missing: ${spec.categorySlug}`);
    }

    const discountPercent =
      spec.compareAtPrice && spec.compareAtPrice > spec.price
        ? Math.round((1 - spec.price / spec.compareAtPrice) * 100)
        : 0;

    const existingProduct = await Product.findOne({ slug: spec.slug });

    if (!existingProduct) {
      await Product.create({
        name: spec.name,
        slug: spec.slug,
        category: category._id,
        price: spec.price,
        compareAtPrice: spec.compareAtPrice,
        discountPercent,
        stock: spec.stock,
        sizes: spec.sizes,
        description: spec.description,
        image: spec.image,
        rating: spec.rating,
        isFeatured: spec.isFeatured,
        isActive: true,
      });
      created += 1;
      continue;
    }

    if (isMissingOrPlaceholderImage(existingProduct.image)) {
      await Product.updateOne(
        { _id: existingProduct._id },
        { $set: { image: spec.image, rating: spec.rating, isFeatured: spec.isFeatured } }
      );
      repaired += 1;
      console.log(`[seed] restored image for product ${existingProduct.name}`);
    }
  }

  console.log(
    `[seed] products ready: ${PRODUCT_SEEDS.length} seeded entries, ${created} created, ${repaired} images repaired`
  );
};

interface SeedOrderLine {
  slug: string;
  size: string;
  quantity: number;
}

interface SeedOrderInput {
  orderNumber: string;
  status: 'Paid' | 'Pending';
  paymentStatus: 'Paid' | 'Unpaid';
  paymentMethod: string;
  shippingFee: number;
  lines: SeedOrderLine[];
}

const createSeedOrder = async (
  customer: IUser,
  input: SeedOrderInput
): Promise<void> => {
  const existing = await Order.findOne({ orderNumber: input.orderNumber });
  if (existing) {
    console.log(`[seed] order ${input.orderNumber} already exists`);
    return;
  }

  const decremented: Array<{
    productId: Types.ObjectId;
    quantity: number;
    previousStock: number;
  }> = [];
  let orderId: Types.ObjectId | null = null;

  try {
    const items: IOrderItem[] = [];

    for (const line of input.lines) {
      const product = await Product.findOne({ slug: line.slug, isActive: true });
      if (!product) {
        throw new Error(`Seed product ${line.slug} not found`);
      }
      if (product.stock < line.quantity) {
        throw new Error(`Insufficient stock for seed product ${line.slug}`);
      }

      const updated = await Product.findOneAndUpdate(
        { _id: product._id, stock: { $gte: line.quantity } },
        { $inc: { stock: -line.quantity } },
        { returnDocument: 'after' }
      );

      if (!updated) {
        throw new Error(`Could not deduct stock for seed product ${line.slug}`);
      }

      decremented.push({
        productId: product._id,
        quantity: line.quantity,
        previousStock: updated.stock + line.quantity,
      });

      items.push({
        product: product._id,
        name: product.name,
        image: product.image,
        size: line.size,
        quantity: line.quantity,
        price: product.price,
      });
    }

    const subtotal = roundMoney(
      items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    );
    const totalAmount = roundMoney(subtotal + input.shippingFee);

    const order = await Order.create({
      orderNumber: input.orderNumber,
      user: customer._id,
      items,
      shippingAddress: {
        fullName: customer.name,
        phone: customer.phone || '+1 555 010 1042',
        street: '18 Mercer Street',
        city: 'New York',
        postalCode: '10012',
        notes: '',
      },
      paymentMethod: input.paymentMethod,
      subtotal,
      shippingFee: input.shippingFee,
      totalAmount,
      status: input.status,
    });
    orderId = order._id;

    await Payment.create({
      order: order._id,
      user: customer._id,
      method: input.paymentMethod,
      amount: totalAmount,
      status: input.paymentStatus,
      paidAt: input.paymentStatus === 'Paid' ? new Date() : null,
    });

    await InventoryMovement.insertMany(
      items.map((item, index) => ({
        product: item.product,
        type: 'out',
        quantityChange: -item.quantity,
        previousStock: decremented[index]?.previousStock ?? item.quantity,
        newStock: (decremented[index]?.previousStock ?? item.quantity) - item.quantity,
        reason: `Sample order ${input.orderNumber}`,
        referenceOrder: order._id,
      }))
    );

    console.log(`[seed] created sample order ${input.orderNumber}`);
  } catch (error) {
    if (orderId) {
      await InventoryMovement.deleteMany({ referenceOrder: orderId }).catch(() => undefined);
      await Payment.deleteMany({ order: orderId }).catch(() => undefined);
      await Order.deleteOne({ _id: orderId }).catch(() => undefined);
    }

    if (decremented.length > 0) {
      await Product.bulkWrite(
        decremented.map((entry) => ({
          updateOne: {
            filter: { _id: entry.productId },
            update: { $inc: { stock: entry.quantity } },
          },
        }))
      ).catch(() => undefined);
    }

    console.warn(
      `[seed] skipped sample order ${input.orderNumber}:`,
      error instanceof Error ? error.message : error
    );
  }
};

const ensureOrders = async (customer: IUser | null): Promise<void> => {
  if (!customer) {
    console.log('[seed] no demo customer available, skipping sample orders');
    return;
  }

  const existing = await Order.countDocuments();
  if (existing > 0) {
    console.log(`[seed] orders collection is not empty (${existing}), skipping`);
    return;
  }

  await createSeedOrder(customer, {
    orderNumber: 'SEED-1001',
    status: 'Paid',
    paymentStatus: 'Paid',
    paymentMethod: 'Credit / Debit Card',
    shippingFee: 0,
    lines: [
      { slug: 'washed-vintage-graphic-tee', size: 'M', quantity: 1 },
      { slug: 'vintage-straight-jeans', size: '32', quantity: 1 },
    ],
  });

  await createSeedOrder(customer, {
    orderNumber: 'SEED-1002',
    status: 'Pending',
    paymentStatus: 'Unpaid',
    paymentMethod: 'Bank Transfer',
    shippingFee: 0,
    lines: [{ slug: 'canvas-low-top-sneakers', size: '41', quantity: 1 }],
  });
};

const run = async (): Promise<void> => {
  if (isProduction) {
    if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 12) {
      throw new Error(
        '[seed] ADMIN_PASSWORD must be set to a strong value (12+ characters) in production.'
      );
    }
  }

  await connectDB();

  await ensureAdmin();
  const customer = await ensureDemoCustomer();
  const categories = await ensureCategories();

  await ensureProducts(categories);
  await ensureOrders(customer);

  const [users, categoryCount, productCount, orderCount] = await Promise.all([
    User.countDocuments(),
    Category.countDocuments(),
    Product.countDocuments(),
    Order.countDocuments(),
  ]);

  console.log(
    `[seed] done. users=${users} categories=${categoryCount} products=${productCount} orders=${orderCount}`
  );
};

run()
  .catch((error) => {
    console.error('[seed] failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB().catch(() => undefined);
  });
