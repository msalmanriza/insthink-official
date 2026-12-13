import * as React from 'react'
import { categories as localCategories, products as localProducts } from '../data/catalog'
import { catalogApi } from '../services/api'
import type { Category, Product } from '../types'
import { CatalogContext } from './CatalogContext'

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = React.useState<Product[]>(localProducts)
  const [categories, setCategories] = React.useState<Category[]>(localCategories)
  const [loading, setLoading] = React.useState(true)
  const [offline, setOffline] = React.useState(false)

  const refresh = React.useCallback(async () => {
    setLoading(true)
    try {
      const [nextCategories, nextProducts] = await Promise.all([
        catalogApi.categories(),
        catalogApi.allProducts(),
      ])
      setCategories(nextCategories)
      setProducts(nextProducts)
      setOffline(false)
    } catch {
      setCategories(localCategories)
      setProducts(localProducts)
      setOffline(true)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void refresh()
  }, [refresh])

  const value = { products, categories, loading, offline, refresh }

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}
