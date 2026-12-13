import * as React from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from '../components/Header/Header'
import { Footer } from '../components/Footer/Footer'
import { ScrollToTop } from '../components/common/ScrollToTop'
import { contactItems, footerColumns } from '../data/mock'

export const StorefrontLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased flex flex-col">
      <ScrollToTop />
      <Header />
      <Outlet />
      <Footer columns={footerColumns} contact={contactItems} year={2026} />
    </div>
  )
}
