import { useContext } from 'react'
import { CatalogContext } from './CatalogContext'

export const useCatalog = () => {
  const context = useContext(CatalogContext)
  if (!context) {
    throw new Error('useCatalog must be used inside a CatalogProvider')
  }
  return context
}
