import type { ContactItem, FooterColumn, TrustBadge } from '../types'

export { categories, products } from './catalog'

export const trustBadges: TrustBadge[] = [
  { id: 1, icon: 'local_shipping', title: 'Free Shipping', description: 'On orders over $50' },
  { id: 2, icon: 'verified_user', title: 'Secure Checkout', description: 'Your data is safe' },
  { id: 3, icon: 'autorenew', title: 'Easy Returns', description: '30-day return policy' },
  { id: 4, icon: 'support_agent', title: '24/7 Support', description: "We're here to help" },
]

export const footerColumns: FooterColumn[] = [
  {
    title: 'Quick Links',
    links: [
      { label: 'Home', to: '/' },
      { label: 'Shop', to: '/shop' },
      { label: 'Categories', to: '/categories' },
      { label: 'About', to: '/about' },
      { label: 'Contact', to: '/contact' },
    ],
  },
  {
    title: 'Categories',
    links: [
      { label: 'Tops', to: '/shop?q=Tops' },
      { label: 'Bottoms', to: '/shop?q=Bottoms' },
      { label: 'Outerwear', to: '/shop?q=Outerwear' },
      { label: 'Footwear', to: '/shop?q=Footwear' },
    ],
  },
  {
    title: 'Customer Care',
    links: [
      { label: 'My Account', to: '/account' },
      { label: 'Wishlist', to: '/wishlist' },
      { label: 'Sign In', to: '/login' },
      { label: 'Shipping Info', to: '/contact' },
      { label: 'Returns & Exchanges', to: '/contact' },
    ],
  },
]

export const contactItems: ContactItem[] = [
  { type: 'email', value: 'hello@insthink.com', icon: 'mail' },
  { type: 'phone', value: '+1 555 123 4567', icon: 'call' },
  { type: 'location_on', value: '123 Mercer Street, New York, NY', icon: 'location_on' },
]
