import { createContext } from 'react'
import type { Category, Product } from '../types'

export interface CatalogContextValue {
  products: Product[]
  categories: Category[]
  loading: boolean
  offline: boolean
  refresh: () => Promise<void>
}

export const CatalogContext = createContext<CatalogContextValue | null>(null)
