import { useMemo, useState } from 'react'
import {
  ActionIconButton,
  AdminModal,
  AdminPageHeader,
  ConfirmDialog,
  EmptyState,
  StatusBadge,
  fieldClass,
} from '../../components/admin/AdminUI'
import { useAdminData } from '../../context/useAdminData'
import type { Order, OrderStatus } from '../../types'

const STATUSES: OrderStatus[] = ['Pending', 'Paid', 'Processing', 'Shipped', 'Delivered', 'Refunded', 'Cancelled']

const money = (value: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)

const dateOf = (value: string): string => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export default function AdminOrders() {
  const { orders, updateOrderStatus, deleteOrder, showToast } = useAdminData()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draftStatus, setDraftStatus] = useState<OrderStatus>('Pending')
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null)

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return [...orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((order) => {
        const matchesStatus = status === 'all' || order.status === status
        if (!matchesStatus) return false
        if (!term) return true
        return (
          order.id.toLowerCase().includes(term) ||
          order.customer.fullName.toLowerCase().includes(term) ||
          order.customer.email.toLowerCase().includes(term)
        )
      })
  }, [orders, query, status])

  const selected = selectedId ? orders.find((order) => order.id === selectedId) ?? null : null

  const openOrder = (order: Order) => {
    setSelectedId(order.id)
    setDraftStatus(order.status)
  }

  const saveStatus = async () => {
    if (!selected) return
    try {
      await updateOrderStatus(selected.id, draftStatus)
      showToast(`Order ${selected.id} marked ${draftStatus}`)
      setSelectedId(null)
    } catch (updateError) {
      showToast(updateError instanceof Error ? updateError.message : 'Unable to update the order.')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteOrder(deleteTarget.id)
      showToast(`Order ${deleteTarget.id} deleted`)
      setDeleteTarget(null)
      setSelectedId(null)
    } catch (deleteError) {
      showToast(deleteError instanceof Error ? deleteError.message : 'Unable to delete the order.')
    }
  }

  return (
    <>
      <AdminPageHeader title="Orders Management" description="Track, fulfil and manage every customer order." />

      <main className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center rounded-full border border-light-outline-variant/60 bg-light-surface px-4 py-2 focus-within:border-light-primary">
            <span className="material-symbols-outlined mr-2 text-[18px] text-light-on-surface-variant" aria-hidden="true">search</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search order, customer or email..."
              aria-label="Search orders"
              className="w-full sm:w-64 border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStatus('all')}
              className={`rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors ${status === 'all' ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high'}`}
            >
              All
            </button>
            {STATUSES.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setStatus(option)}
                className={`rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors ${status === option ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high'}`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg bg-light-surface border border-light-outline-variant/40 p-5 overflow-x-auto">
          {filtered.length === 0 ? (
            <EmptyState icon="receipt_long" title="No orders found" message="Try adjusting the search or status filter." />
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="text-left font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-2 pr-4 font-semibold">Order</th>
                  <th className="py-2 pr-4 font-semibold">Customer</th>
                  <th className="py-2 pr-4 font-semibold">Date</th>
                  <th className="py-2 pr-4 font-semibold text-right">Items</th>
                  <th className="py-2 pr-4 font-semibold text-right">Total</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.id} className="border-t border-light-outline-variant/30 font-body text-body-md text-light-on-surface">
                    <td className="py-2.5 pr-4 font-mono text-mono-sm">{order.id}</td>
                    <td className="py-2.5 pr-4">
                      <span className="block">{order.customer.fullName}</span>
                      <span className="block font-body text-body-sm text-light-on-surface-variant">{order.customer.email}</span>
                    </td>
                    <td className="py-2.5 pr-4 whitespace-nowrap">{dateOf(order.createdAt)}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{order.items.reduce((sum, item) => sum + item.qty, 0)}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{money(order.total)}</td>
                    <td className="py-2.5 pr-4"><StatusBadge value={order.status} /></td>
                    <td className="py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <ActionIconButton label={`View ${order.id}`} icon="visibility" onClick={() => openOrder(order)} />
                        <ActionIconButton label={`Delete ${order.id}`} icon="delete" tone="danger" onClick={() => setDeleteTarget(order)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <AdminModal
        open={Boolean(selected)}
        title={selected ? `Order ${selected.id}` : 'Order'}
        description={selected ? dateOf(selected.createdAt) : undefined}
        onClose={() => setSelectedId(null)}
        size="lg"
        footer={
          selected ? (
            <>
              <button
                type="button"
                onClick={() => setDeleteTarget(selected)}
                className="inline-flex items-center gap-1.5 rounded-full border border-light-error px-4 py-2 font-label text-label-md text-light-error hover:bg-light-error/10"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                Delete order
              </button>
              <div className="flex-1" />
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveStatus}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-light-primary-container"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">save</span>
                Update status
              </button>
            </>
          ) : undefined
        }
      >
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusBadge value={selected.status} />
              <label className="flex items-center gap-2 font-label text-label-md text-light-on-surface">
                Status
                <select value={draftStatus} onChange={(event) => setDraftStatus(event.target.value as OrderStatus)} className={fieldClass}>
                  {STATUSES.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-light-outline-variant/40 p-4">
                <h3 className="mb-2 font-label text-label-md text-light-on-surface-variant">Customer</h3>
                <p className="font-title text-title-md text-light-on-surface">{selected.customer.fullName}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">{selected.customer.email}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">{selected.customer.phone}</p>
              </div>
              <div className="rounded-lg border border-light-outline-variant/40 p-4">
                <h3 className="mb-2 font-label text-label-md text-light-on-surface-variant">Shipping address</h3>
                <p className="font-body text-body-md text-light-on-surface">{selected.customer.address}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">{selected.customer.city} {selected.customer.postalCode}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">{selected.shippingMethod}</p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-label text-label-md text-light-on-surface-variant">Items</h3>
              <ul className="flex flex-col divide-y divide-light-outline-variant/30">
                {selected.items.map((item) => (
                  <li key={`${item.productId}-${item.size}`} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-light-on-surface truncate">{item.name}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">Size {item.size} · Qty {item.qty} · {money(item.unitPrice)} each</p>
                    </div>
                    <span className="font-label text-label-md text-light-on-surface tabular-nums">{money(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-1.5 border-t border-light-outline-variant/40 pt-3 font-body text-body-md text-light-on-surface-variant">
              <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{money(selected.subtotal)}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span className="tabular-nums">{selected.shipping === 0 ? 'Free' : money(selected.shipping)}</span></div>
              <div className="flex justify-between font-title text-title-lg text-light-on-surface"><span>Total</span><span className="tabular-nums">{money(selected.total)}</span></div>
              <div className="flex justify-between pt-1"><span>Payment</span><span className="text-light-on-surface">{selected.paymentMethod}</span></div>
            </div>
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete order"
        message={deleteTarget ? `Are you sure you want to delete order ${deleteTarget.id} from ${deleteTarget.customer.fullName}? This action cannot be undone.` : ''}
        confirmLabel="Delete order"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  )
}
