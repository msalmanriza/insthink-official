import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  AdminModal,
  AdminPageHeader,
  EmptyState,
  Field,
  StatusBadge,
  fieldClass,
} from '../../components/admin/AdminUI'
import { useAdminData } from '../../context/useAdminData'
import type { InventoryMovementType, Product } from '../../types'

const LOW_STOCK_THRESHOLD = 10

const TYPE_LABELS: Record<InventoryMovementType, string> = {
  in: 'Restock',
  out: 'Sale',
  adjustment: 'Opname',
}

const TYPE_STYLES: Record<InventoryMovementType, string> = {
  in: 'bg-light-secondary-container text-light-on-secondary-container',
  out: 'bg-light-surface-container-high text-light-on-surface',
  adjustment: 'bg-rating-star/15 text-rating-star',
}

const stockStatus = (stock: number): string => (stock <= 0 ? 'Out of Stock' : stock <= LOW_STOCK_THRESHOLD ? 'Low Stock' : 'In Stock')

const formatDate = (value: string): string =>
  new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

interface AdjustForm {
  type: InventoryMovementType
  quantity: string
  reason: string
}

export default function AdminInventory() {
  const { products, inventoryMovements, adjustStock, showToast } = useAdminData()
  const [query, setQuery] = useState('')
  const [levelFilter, setLevelFilter] = useState('all')
  const [historyQuery, setHistoryQuery] = useState('')
  const [historyType, setHistoryType] = useState('all')
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null)
  const [form, setForm] = useState<AdjustForm>({ type: 'in', quantity: '', reason: '' })
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return products.filter((product) => {
      const status = stockStatus(product.stock)
      if (levelFilter === 'low' && status === 'In Stock') return false
      if (levelFilter === 'out' && status !== 'Out of Stock') return false
      if (levelFilter === 'in' && status !== 'In Stock') return false
      if (!term) return true
      return product.name.toLowerCase().includes(term) || String(product.id).includes(term)
    })
  }, [products, query, levelFilter])

  const movements = useMemo(() => {
    const term = historyQuery.trim().toLowerCase()
    return [...inventoryMovements]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((movement) => {
        if (historyType !== 'all' && movement.type !== historyType) return false
        if (!term) return true
        return movement.productName.toLowerCase().includes(term) || movement.reason.toLowerCase().includes(term)
      })
      .slice(0, 30)
  }, [inventoryMovements, historyQuery, historyType])

  const summary = useMemo(() => {
    const totalUnits = products.reduce((sum, product) => sum + product.stock, 0)
    const low = products.filter((product) => product.stock > 0 && product.stock <= LOW_STOCK_THRESHOLD).length
    const out = products.filter((product) => product.stock <= 0).length
    return { totalUnits, low, out, movements: inventoryMovements.length }
  }, [products, inventoryMovements])

  const openAdjust = (product: Product, type: InventoryMovementType) => {
    setAdjustTarget(product)
    setForm({ type, quantity: type === 'adjustment' ? String(product.stock) : '', reason: '' })
    setError('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!adjustTarget) return
    const quantity = Number.parseInt(form.quantity, 10)
    if (!Number.isFinite(quantity) || quantity < 0) {
      setError('Enter a valid quantity of 0 or more.')
      return
    }
    if (form.type !== 'adjustment' && quantity === 0) {
      setError('Quantity must be greater than 0.')
      return
    }
    try {
      await adjustStock(adjustTarget.id, form.type, quantity, form.reason)
      showToast(`${adjustTarget.name} stock updated`)
      setAdjustTarget(null)
    } catch (adjustError) {
      setError(adjustError instanceof Error ? adjustError.message : 'Unable to update stock.')
    }
  }

  return (
    <>
      <AdminPageHeader title="Inventory Management" description="Keep stock levels healthy across every product." />

      <main className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        <section className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-lg">
          {[
            { label: 'Total Units', value: summary.totalUnits, icon: 'inventory' },
            { label: 'Low Stock', value: summary.low, icon: 'warning' },
            { label: 'Out of Stock', value: summary.out, icon: 'remove_shopping_cart' },
            { label: 'Stock Movements', value: summary.movements, icon: 'swap_vert' },
          ].map((card) => (
            <div key={card.label} className="rounded-lg border border-light-outline-variant/40 bg-light-surface p-4 flex items-center justify-between gap-2">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface-variant">{card.label}</span>
                <span className="font-display text-headline-lg text-light-on-surface tabular-nums">{card.value}</span>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-light-surface-container text-light-primary" aria-hidden="true">
                <span className="material-symbols-outlined text-[18px]">{card.icon}</span>
              </span>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface">Stock Levels</h2>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-light-outline-variant/60 bg-light-surface px-4 py-2 focus-within:border-light-primary">
                <span className="material-symbols-outlined mr-2 text-[18px] text-light-on-surface-variant" aria-hidden="true">search</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search product or SKU..."
                  aria-label="Search inventory"
                  className="w-full sm:w-56 border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
                />
              </div>
              <select aria-label="Filter stock level" value={levelFilter} onChange={(event) => setLevelFilter(event.target.value)} className={fieldClass + ' w-auto'}>
                <option value="all">All levels</option>
                <option value="in">In stock</option>
                <option value="low">Low or out</option>
                <option value="out">Out of stock</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-light-outline-variant/40 bg-light-surface p-5 overflow-x-auto">
            {filtered.length === 0 ? (
              <EmptyState icon="warehouse" title="No inventory items" message="Adjust your search or filters." />
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="text-left font-label text-label-sm text-light-on-surface-variant">
                    <th className="py-2 pr-4 font-semibold">SKU</th>
                    <th className="py-2 pr-4 font-semibold">Product</th>
                    <th className="py-2 pr-4 font-semibold text-right">On Hand</th>
                    <th className="py-2 pr-4 font-semibold">Status</th>
                    <th className="py-2 font-semibold text-right">Quick actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((product) => (
                    <tr key={product.id} className="border-t border-light-outline-variant/30 font-body text-body-md text-light-on-surface">
                      <td className="py-2.5 pr-4 font-mono text-mono-sm">SKU-{product.id.slice(-6).toUpperCase()}</td>
                      <td className="py-2.5 pr-4">{product.name}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{product.stock}</td>
                      <td className="py-2.5 pr-4"><StatusBadge value={stockStatus(product.stock)} /></td>
                      <td className="py-2.5">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openAdjust(product, 'in')}
                            className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant px-3 py-1.5 font-label text-label-sm text-light-on-surface hover:border-light-primary hover:text-light-primary"
                          >
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">add</span>
                            Restock
                          </button>
                          <button
                            type="button"
                            onClick={() => openAdjust(product, 'adjustment')}
                            className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant px-3 py-1.5 font-label text-label-sm text-light-on-surface hover:border-light-primary hover:text-light-primary"
                          >
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">tune</span>
                            Opname
                          </button>
                          <button
                            type="button"
                            onClick={() => openAdjust(product, 'out')}
                            className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant px-3 py-1.5 font-label text-label-sm text-light-on-surface hover:border-light-primary hover:text-light-primary"
                          >
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">remove</span>
                            Stock out
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface">Movement History</h2>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-light-outline-variant/60 bg-light-surface px-4 py-2 focus-within:border-light-primary">
                <span className="material-symbols-outlined mr-2 text-[18px] text-light-on-surface-variant" aria-hidden="true">search</span>
                <input
                  type="search"
                  value={historyQuery}
                  onChange={(event) => setHistoryQuery(event.target.value)}
                  placeholder="Search movements..."
                  aria-label="Search stock movements"
                  className="w-full sm:w-56 border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
                />
              </div>
              <select aria-label="Filter movement type" value={historyType} onChange={(event) => setHistoryType(event.target.value)} className={fieldClass + ' w-auto'}>
                <option value="all">All movements</option>
                <option value="in">Restock</option>
                <option value="out">Sale / out</option>
                <option value="adjustment">Adjustment</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-light-outline-variant/40 bg-light-surface p-5 overflow-x-auto">
            {movements.length === 0 ? (
              <EmptyState icon="history" title="No stock movements" message="Restock or adjust a product to start the history." />
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="text-left font-label text-label-sm text-light-on-surface-variant">
                    <th className="py-2 pr-4 font-semibold">Date</th>
                    <th className="py-2 pr-4 font-semibold">Product</th>
                    <th className="py-2 pr-4 font-semibold">Type</th>
                    <th className="py-2 pr-4 font-semibold text-right">Change</th>
                    <th className="py-2 pr-4 font-semibold">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((movement) => (
                    <tr key={movement.id} className="border-t border-light-outline-variant/30 font-body text-body-md text-light-on-surface">
                      <td className="py-2.5 pr-4 whitespace-nowrap text-light-on-surface-variant">{formatDate(movement.createdAt)}</td>
                      <td className="py-2.5 pr-4">{movement.productName}</td>
                      <td className="py-2.5 pr-4">
                        <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 font-label text-label-sm ${TYPE_STYLES[movement.type]}`}>
                          {TYPE_LABELS[movement.type]}
                        </span>
                      </td>
                      <td className={`py-2.5 pr-4 text-right tabular-nums font-label ${movement.quantity < 0 ? 'text-light-error' : 'text-light-primary'}`}>
                        {movement.quantity > 0 ? '+' : ''}{movement.quantity}
                      </td>
                      <td className="py-2.5 pr-4 text-light-on-surface-variant">{movement.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>

      <AdminModal
        open={Boolean(adjustTarget)}
        title={adjustTarget ? `Adjust stock · ${adjustTarget.name}` : 'Adjust stock'}
        description={adjustTarget ? `Current stock: ${adjustTarget.stock} units` : undefined}
        onClose={() => setAdjustTarget(null)}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setAdjustTarget(null)}
              className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="adjust-form"
              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-light-primary-container"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">save</span>
              Save movement
            </button>
          </>
        }
      >
        <form id="adjust-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field label="Movement type">
            <select value={form.type} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value as InventoryMovementType }))} className={fieldClass}>
              <option value="in">Restock (in)</option>
              <option value="out">Stock out (sale / damage)</option>
              <option value="adjustment">Adjustment (set exact count)</option>
            </select>
          </Field>
          <Field
            label={form.type === 'adjustment' ? 'New stock count' : 'Quantity'}
            error={error}
            hint={form.type === 'adjustment' ? 'This sets the on-hand count to the value entered.' : undefined}
          >
            <input
              type="number"
              min="0"
              step="1"
              value={form.quantity}
              onChange={(event) => setForm((prev) => ({ ...prev, quantity: event.target.value }))}
              className={fieldClass}
              placeholder="0"
            />
          </Field>
          <Field label="Reason" hint="Optional note for the audit trail.">
            <input
              value={form.reason}
              onChange={(event) => setForm((prev) => ({ ...prev, reason: event.target.value }))}
              className={fieldClass}
              placeholder="New supplier delivery, damaged item, stocktake..."
            />
          </Field>
        </form>
      </AdminModal>
    </>
  )
}
