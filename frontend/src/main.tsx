import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import { CatalogProvider } from './context/CatalogProvider'
import { AdminDataProvider } from './context/AdminDataProvider'
import { StoreProvider } from './context/StoreProvider'
import { router } from './router'
import 'leaflet/dist/leaflet.css'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <CatalogProvider>
        <AdminDataProvider>
          <StoreProvider>
            <RouterProvider router={router} />
          </StoreProvider>
        </AdminDataProvider>
      </CatalogProvider>
    </AuthProvider>
  </StrictMode>,
)
