import * as React from 'react'
import { Link } from 'react-router-dom'
import type { ContactItem, FooterColumn } from '../../types'
import brandIcon from '../../assets/icon-insthink.jpg'

export interface FooterProps {
  columns?: FooterColumn[]
  contact?: ContactItem[]
  year?: number
}

const DEFAULT_YEAR = new Date().getFullYear()

export const Footer: React.FC<FooterProps> = ({ columns, contact, year }) => {
  // Defensive fallbacks: the footer must never crash if a caller omits data.
  const safeColumns = Array.isArray(columns) ? columns : []
  const safeContact = Array.isArray(contact) ? contact : []
  const safeYear = typeof year === 'number' ? year : DEFAULT_YEAR

  return (
    <footer id="footer" className="bg-dark-bar text-light-inverse-on-surface mt-auto pt-12 pb-8 px-page-margin">
      <div className="max-w-7xl mx-auto flex flex-col gap-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="flex flex-col gap-3">
            <Link to="/" className="flex items-center gap-2.5 no-underline">
              <img
                src={brandIcon}
                alt="Insthink"
                className="h-9 w-9 rounded-lg object-cover ring-1 ring-white/15"
                width={36}
                height={36}
              />
              <span className="font-title text-title-lg text-light-inverse-on-surface">Insthink</span>
            </Link>
            <p className="font-body text-body-sm text-light-outline-variant">Streetwear. Casual. Vintage.</p>
            <div className="flex items-center gap-2.5 pt-2">
              <a href="#footer" aria-label="Insthink Website" className="w-8 h-8 rounded-full bg-dark-surface-container flex items-center justify-center text-light-inverse-on-surface transition-[background-color,transform] duration-200 hover:scale-105 hover:bg-light-primary-container motion-reduce:hover:scale-100">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">public</span>
              </a>
              <a href="#footer" aria-label="Insthink Share" className="w-8 h-8 rounded-full bg-dark-surface-container flex items-center justify-center text-light-inverse-on-surface transition-[background-color,transform] duration-200 hover:scale-105 hover:bg-light-primary-container motion-reduce:hover:scale-100">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">share</span>
              </a>
              <a href="#footer" aria-label="Insthink Video" className="w-8 h-8 rounded-full bg-dark-surface-container flex items-center justify-center text-light-inverse-on-surface transition-[background-color,transform] duration-200 hover:scale-105 hover:bg-light-primary-container motion-reduce:hover:scale-100">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">play_circle</span>
              </a>
            </div>
          </div>

          {/* Link columns */}
          {safeColumns.map((column, index) => {
            const links = Array.isArray(column?.links) ? column.links : []
            return (
              <div key={`${column?.title ?? 'column'}-${index}`} className="flex flex-col gap-2.5">
                <h3 className="font-label text-label-lg text-light-inverse-on-surface">{column?.title ?? 'Links'}</h3>
                {links.map((link, linkIndex) => (
                  <Link
                    key={`${link?.label ?? 'link'}-${linkIndex}`}
                    to={link?.to ?? '#'}
                    className="inline-flex no-underline font-body text-body-sm text-light-outline-variant transition-[color,transform] duration-200 hover:translate-x-0.5 hover:text-light-inverse-on-surface motion-reduce:hover:translate-x-0"
                  >
                    {link?.label ?? ''}
                  </Link>
                ))}
              </div>
            )
          })}

          {/* Contact */}
          <div className="flex flex-col gap-2.5">
            <h3 className="font-label text-label-lg text-light-inverse-on-surface">Contact Us</h3>
            {safeContact.map((item, index) => (
              <div key={`${item?.type ?? 'contact'}-${index}`} className="flex items-center gap-2 text-light-outline-variant">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{item?.icon ?? 'info'}</span>
                <span className="font-body text-body-sm">{item?.value ?? ''}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-dark-outline-variant pt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="font-body text-body-sm text-light-outline-variant">
            © {safeYear} Insthink. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a href="#footer" className="font-body text-body-sm text-light-outline-variant hover:text-light-inverse-on-surface">Privacy Policy</a>
            <a href="#footer" className="font-body text-body-sm text-light-outline-variant hover:text-light-inverse-on-surface">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
