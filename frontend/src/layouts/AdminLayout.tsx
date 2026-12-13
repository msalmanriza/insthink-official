import * as React from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ScrollToTop } from '../components/common/ScrollToTop'
import { useAuth } from '../context/useAuth'
import brandLogo from '../assets/icon-inshtink.jpg'

const adminNav = [
  { label: 'Overview', to: '/admin', icon: 'dashboard', end: true },
  { label: 'Orders', to: '/admin/orders', icon: 'receipt_long' },
  { label: 'Products', to: '/admin/products', icon: 'inventory_2' },
  { label: 'Categories', to: '/admin/categories', icon: 'category' },
  { label: 'Inventory', to: '/admin/inventory', icon: 'warehouse' },
  { label: 'Customers', to: '/admin/customers', icon: 'group' },
]

const initialsOf = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-light-surface-container-low text-light-on-surface font-body antialiased flex flex-col lg:flex-row">
      <ScrollToTop />
      {/* Sidebar */}
      <aside className="w-full lg:w-64 lg:sticky lg:top-0 lg:h-screen lg:self-start lg:overflow-y-auto bg-dark-bar text-light-inverse-on-surface p-6 flex flex-col justify-between gap-8 shrink-0">
        <div className="flex flex-col gap-8">
          <NavLink to="/" className="flex items-center gap-2.5 no-underline">
            <img
              src={brandLogo}
              alt="Insthink logo"
              className="h-9 w-9 shrink-0 rounded-lg bg-light-inverse-on-surface object-contain"
            />
            <div className="flex flex-col">
              <span className="font-title text-title-md text-light-inverse-on-surface leading-none">Insthink</span>
              <span className="font-label text-label-sm text-light-outline-variant">Admin Console</span>
            </div>
          </NavLink>

          <nav aria-label="Admin navigation" className="flex flex-row lg:flex-col gap-1.5 overflow-x-auto">
            {adminNav.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-3 px-3.5 py-2.5 rounded-default no-underline font-label text-label-lg shrink-0 transition-colors duration-150',
                    isActive
                      ? 'bg-light-primary-container text-light-on-primary-container'
                      : 'text-light-outline-variant hover:text-light-inverse-on-surface hover:bg-dark-surface-container',
                  ].join(' ')
                }
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-3 pt-4 border-t border-dark-outline-variant">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-label text-label-md">
              {initialsOf(user?.name ?? 'Admin')}
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-md text-light-inverse-on-surface truncate">{user?.name ?? 'Admin'}</span>
              <span className="font-body text-body-sm text-light-outline-variant truncate">Store Manager</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NavLink
              to="/"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-default no-underline border border-dark-outline-variant font-label text-label-sm text-light-inverse-on-surface hover:bg-dark-surface-container transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">storefront</span>
              <span>Store</span>
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-default border border-dark-outline-variant font-label text-label-sm text-light-inverse-on-surface hover:bg-light-error hover:border-light-error transition-colors duration-150"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">logout</span>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <Outlet />
      </div>
    </div>
  )
}
