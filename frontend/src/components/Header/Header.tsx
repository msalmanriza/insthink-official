import * as React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import brandIcon from '../../assets/icon-insthink.jpg'
import { useAuth } from '../../context/useAuth'
import { useStore } from '../../context/useStore'
import { useSafeScrollToTop } from '../../components/common/ScrollToTop'

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Categories', to: '/categories', icon: true },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
]

export const Header: React.FC = () => {
  const [term, setTerm] = React.useState('')
  const navigate = useNavigate()
  const { user } = useAuth()
  const { cartCount, wishlist } = useStore()
  const { scrollToTop } = useSafeScrollToTop(600, 'window')
  const headerRef = React.useRef<HTMLElement | null>(null)

  // Toggle the scrolled surface imperatively so the sticky header can react to
  // scroll without re-rendering the whole navigation tree.
  React.useEffect(() => {
    const element = headerRef.current
    if (!element) return
    const sync = () => element.classList.toggle('is-scrolled', window.scrollY > 8)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [])

  const accountTo = user ? '/account' : '/login'
  const accountLabel = user ? `Account (${user.name})` : 'Sign in'

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const query = term.trim()
    navigate(query ? `/shop?q=${encodeURIComponent(query)}` : '/shop')
  }

  return (
    <header
      ref={headerRef}
      className="site-header sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant/40 px-page-margin"
    >
      <div className="max-w-7xl mx-auto h-16 flex items-center justify-between gap-6">
        {/* Brand */}
        <NavLink
          to="/"
          end
          className="flex items-center gap-2.5 shrink-0 no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-default"
          onClick={(e) => {
            e.stopPropagation()
            scrollToTop()
          }}
        >
          <img
            src={brandIcon}
            alt="Insthink"
            className="h-9 w-9 rounded-lg object-cover ring-1 ring-light-outline-variant/50"
            width={36}
            height={36}
          />
          <span className="font-title text-title-lg text-light-on-surface tracking-tight">Insthink</span>
        </NavLink>

        {/* Primary nav */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7">
          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                [
                  'nav-underline group/nav inline-flex items-center gap-1 no-underline font-label text-label-lg transition-colors duration-150 ease-state-change pb-1',
                  isActive
                    ? 'text-light-primary'
                    : 'text-light-on-surface hover:text-light-primary',
                ].join(' ')
              }
              onClick={(e) => {
                e.stopPropagation()
                scrollToTop()
              }}
            >
              <span>{item.label}</span>
              {item.icon && (
                <span className="material-symbols-outlined text-[16px] transition-transform duration-200 group-hover/nav:rotate-180 motion-reduce:transition-none" aria-hidden="true">expand_more</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Utility actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <form
            role="search"
            onSubmit={handleSearch}
            className="hidden md:flex items-center w-52 lg:w-64 rounded-full bg-light-surface-container border border-light-outline-variant/60 px-4 py-1.5 transition-[border-color,background-color,box-shadow] duration-200 focus-within:border-light-primary focus-within:bg-light-surface focus-within:shadow-[0_0_0_3px_rgba(18,105,55,0.14)]"
          >
            <button type="submit" aria-label="Submit search" className="text-light-on-surface-variant mr-2 flex items-center">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">search</span>
            </button>
            <input
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              aria-label="Search for products"
              placeholder="Search for products..."
              className="w-full bg-transparent border-0 p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
            />
          </form>

          <NavLink
            to="/shop"
            aria-label="Search products"
            className="md:hidden w-9 h-9 rounded-full inline-flex items-center justify-center no-underline text-light-on-surface transition-[color,background-color,transform] duration-150 hover:scale-105 hover:bg-light-surface-container active:scale-95"
            onClick={(e) => {
              e.stopPropagation()
              scrollToTop()
            }}
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">search</span>
          </NavLink>

          <NavLink
            to="/wishlist"
            aria-label={`Wishlist (${wishlist.length} items)`}
            className="relative w-9 h-9 rounded-full inline-flex items-center justify-center no-underline text-light-on-surface transition-[color,background-color,transform] duration-150 hover:scale-105 hover:bg-light-surface-container active:scale-95"
            onClick={(e) => {
              e.stopPropagation()
              scrollToTop()
            }}
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">favorite</span>
            {wishlist.length > 0 && (
              <span
                key={wishlist.length}
                className="animate-badge-pop absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm tabular-nums"
              >
                {wishlist.length}
              </span>
            )}
          </NavLink>

          <NavLink
            to={accountTo}
            aria-label={accountLabel}
            className="w-9 h-9 rounded-full inline-flex items-center justify-center no-underline text-light-on-surface transition-[color,background-color,transform] duration-150 hover:scale-105 hover:bg-light-surface-container active:scale-95"
            onClick={(e) => {
              e.stopPropagation()
              scrollToTop()
            }}
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              {user?.role === 'admin' ? 'admin_panel_settings' : 'person'}
            </span>
          </NavLink>

          <NavLink
            to="/cart"
            aria-label={`Shopping cart (${cartCount} items)`}
            className="relative w-9 h-9 rounded-full inline-flex items-center justify-center no-underline text-light-on-surface transition-[color,background-color,transform] duration-150 hover:scale-105 hover:bg-light-surface-container active:scale-95"
            onClick={(e) => {
              e.stopPropagation()
              scrollToTop()
            }}
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">shopping_cart</span>
            <span
              key={cartCount}
              className="animate-badge-pop absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm tabular-nums"
            >
              {cartCount}
            </span>
          </NavLink>
        </div>
      </div>
    </header>
  )
}