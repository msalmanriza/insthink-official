import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ActionIconButton,
  AdminModal,
  AdminPageHeader,
  ConfirmDialog,
  EmptyState,
  Field,
  StatusBadge,
  fieldClass,
} from '../../components/admin/AdminUI'
import { useAdminData } from '../../context/useAdminData'
import type { Customer, CustomerStatus } from '../../types'

const money = (value: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)

const dateOf = (value: string): string =>
  new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface CustomerForm {
  name: string
  email: string
  password: string
  phone: string
  address: string
  city: string
  postalCode: string
  status: CustomerStatus
}

const emptyForm = (): CustomerForm => ({
  name: '',
  email: '',
  password: '',
  phone: '',
  address: '',
  city: '',
  postalCode: '',
  status: 'Active',
})

const toForm = (customer: Customer): CustomerForm => ({
  name: customer.name,
  email: customer.email,
  password: '',
  phone: customer.phone,
  address: customer.address,
  city: customer.city,
  postalCode: customer.postalCode,
  status: customer.status,
})

export default function AdminCustomers() {
  const { customers, orders, createCustomer, updateCustomer, deleteCustomer, showToast } = useAdminData()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [form, setForm] = useState<CustomerForm>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [viewTarget, setViewTarget] = useState<Customer | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)

  const withStats = useMemo(
    () =>
      customers.map((customer) => {
        const email = customer.email.toLowerCase()
        const customerOrders = orders.filter((order) => order.customer.email.toLowerCase() === email)
        const spent = customerOrders
          .filter((order) => order.status !== 'Refunded' && order.status !== 'Cancelled')
          .reduce((sum, order) => sum + order.total, 0)
        return { ...customer, orderCount: customerOrders.length, spent, customerOrders }
      }),
    [customers, orders],
  )

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return withStats.filter((customer) => {
      if (statusFilter !== 'all' && customer.status !== statusFilter) return false
      if (!term) return true
      return (
        customer.name.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term) ||
        customer.phone.toLowerCase().includes(term) ||
        customer.id.toLowerCase().includes(term)
      )
    })
  }, [withStats, query, statusFilter])

  const selected = viewTarget ? withStats.find((customer) => customer.id === viewTarget.id) ?? null : null

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm())
    setErrors({})
    setModalOpen(true)
  }

  const openEdit = (customer: Customer) => {
    setEditing(customer)
    setForm(toForm(customer))
    setErrors({})
    setModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    const email = form.email.trim()
    if (!form.name.trim()) nextErrors.name = 'Customer name is required.'
    if (!email) nextErrors.email = 'Email is required.'
    else if (!EMAIL_PATTERN.test(email)) nextErrors.email = 'Enter a valid email address.'
    else if (customers.some((customer) => customer.email.toLowerCase() === email.toLowerCase() && customer.id !== editing?.id)) {
      nextErrors.email = 'Another customer already uses this email.'
    }
    if (!editing && form.password.length < 6) {
      nextErrors.password = 'Set a password of at least 6 characters.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const input = {
      name: form.name,
      email,
      password: form.password,
      phone: form.phone,
      address: form.address,
      city: form.city,
      postalCode: form.postalCode,
      status: form.status,
    }

    try {
      if (editing) {
        await updateCustomer(editing.id, input)
        showToast(`Updated ${form.name.trim()}`)
      } else {
        await createCustomer(input)
        showToast(`Created ${form.name.trim()}`)
      }
      setModalOpen(false)
    } catch (submitError) {
      showToast(submitError instanceof Error ? submitError.message : 'Unable to save the customer.')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteCustomer(deleteTarget.id)
      showToast(`Deleted ${deleteTarget.name}`)
      setDeleteTarget(null)
      setViewTarget(null)
    } catch (deleteError) {
      showToast(deleteError instanceof Error ? deleteError.message : 'Unable to delete the customer.')
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Customers Management"
        description="Understand and support the people buying from your store."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-full bg-light-primary px-4 py-2 text-light-on-primary transition-colors hover:bg-light-primary-container"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person_add</span>
            <span className="font-label text-label-md">Add Customer</span>
          </button>
        }
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center rounded-full border border-light-outline-variant/60 bg-light-surface px-4 py-2 focus-within:border-light-primary">
            <span className="material-symbols-outlined mr-2 text-[18px] text-light-on-surface-variant" aria-hidden="true">search</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, email or phone..."
              aria-label="Search customers"
              className="w-full sm:w-64 border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
            />
          </div>
          <select aria-label="Filter customer status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={fieldClass + ' w-auto'}>
            <option value="all">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="rounded-lg bg-light-surface border border-light-outline-variant/40 p-5 overflow-x-auto">
          {filtered.length === 0 ? (
            <EmptyState icon="group" title="No customers found" message="Add a customer or adjust your search." />
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="text-left font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-2 pr-4 font-semibold">Customer ID</th>
                  <th className="py-2 pr-4 font-semibold">Name</th>
                  <th className="py-2 pr-4 font-semibold">Contact</th>
                  <th className="py-2 pr-4 font-semibold text-right">Orders</th>
                  <th className="py-2 pr-4 font-semibold text-right">Lifetime Value</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => (
                  <tr key={customer.id} className="border-t border-light-outline-variant/30 font-body text-body-md text-light-on-surface">
                    <td className="py-2.5 pr-4 font-mono text-mono-sm">{customer.id}</td>
                    <td className="py-2.5 pr-4">{customer.name}</td>
                    <td className="py-2.5 pr-4">
                      <span className="block">{customer.email}</span>
                      <span className="block font-body text-body-sm text-light-on-surface-variant">{customer.phone || '—'}</span>
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{customer.orderCount}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{money(customer.spent)}</td>
                    <td className="py-2.5 pr-4"><StatusBadge value={customer.status} /></td>
                    <td className="py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <ActionIconButton label={`View ${customer.name}`} icon="visibility" onClick={() => setViewTarget(customer)} />
                        <ActionIconButton label={`Edit ${customer.name}`} icon="edit" onClick={() => openEdit(customer)} />
                        <ActionIconButton label={`Delete ${customer.name}`} icon="delete" tone="danger" onClick={() => setDeleteTarget(customer)} />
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
        title={selected ? selected.name : 'Customer'}
        description={selected ? `${selected.id} · ${money(selected.spent)} lifetime value` : undefined}
        onClose={() => setViewTarget(null)}
        size="lg"
        footer={
          selected ? (
            <>
              <button
                type="button"
                onClick={() => openEdit(selected)}
                className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">edit</span>
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(selected)}
                className="inline-flex items-center gap-1.5 rounded-full border border-light-error px-4 py-2 font-label text-label-md text-light-error hover:bg-light-error/10"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                Delete
              </button>
            </>
          ) : undefined
        }
      >
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-light-outline-variant/40 p-4">
                <h3 className="mb-2 font-label text-label-md text-light-on-surface-variant">Contact</h3>
                <p className="font-body text-body-md text-light-on-surface">{selected.email}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">{selected.phone || 'No phone on file'}</p>
                <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">Joined {dateOf(selected.createdAt)}</p>
              </div>
              <div className="rounded-lg border border-light-outline-variant/40 p-4">
                <h3 className="mb-2 font-label text-label-md text-light-on-surface-variant">Address</h3>
                <p className="font-body text-body-md text-light-on-surface">{selected.address || '—'}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {[selected.city, selected.postalCode].filter(Boolean).join(', ') || '—'}
                </p>
                <div className="mt-2"><StatusBadge value={selected.status} /></div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-label text-label-md text-light-on-surface-variant">Order history ({selected.orderCount})</h3>
              {selected.customerOrders.length === 0 ? (
                <p className="rounded-lg bg-light-surface-container px-4 py-6 text-center font-body text-body-md text-light-on-surface-variant">
                  This customer has not placed an order yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="text-left font-label text-label-sm text-light-on-surface-variant">
                        <th className="py-2 pr-4 font-semibold">Order</th>
                        <th className="py-2 pr-4 font-semibold">Date</th>
                        <th className="py-2 pr-4 font-semibold text-right">Total</th>
                        <th className="py-2 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.customerOrders
                        .slice()
                        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                        .map((order) => (
                          <tr key={order.id} className="border-t border-light-outline-variant/30 font-body text-body-md text-light-on-surface">
                            <td className="py-2.5 pr-4 font-mono text-mono-sm">{order.id}</td>
                            <td className="py-2.5 pr-4">{dateOf(order.createdAt)}</td>
                            <td className="py-2.5 pr-4 text-right tabular-nums">{money(order.total)}</td>
                            <td className="py-2.5"><StatusBadge value={order.status} /></td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </AdminModal>

      <AdminModal
        open={modalOpen}
        title={editing ? 'Edit customer' : 'Create customer'}
        description="Keep contact and delivery details up to date."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="customer-form"
              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-light-primary-container"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">save</span>
              {editing ? 'Save changes' : 'Create customer'}
            </button>
          </>
        }
      >
        <form id="customer-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full name" error={errors.name}>
              <input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} className={fieldClass} placeholder="Jordan Lee" />
            </Field>
            <Field label="Email" error={errors.email}>
              <input type="email" value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} className={fieldClass} placeholder="you@example.com" />
            </Field>
            {!editing && (
              <Field label="Temporary password" error={errors.password} hint="The customer can use this to sign in.">
                <input type="password" minLength={6} value={form.password} onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))} className={fieldClass} placeholder="At least 6 characters" />
              </Field>
            )}
            <Field label="Phone">
              <input value={form.phone} onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))} className={fieldClass} placeholder="+1 555 000 0000" />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as CustomerStatus }))} className={fieldClass}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
          </div>
          <Field label="Address">
            <input value={form.address} onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))} className={fieldClass} placeholder="123 Mercer Street" />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="City">
              <input value={form.city} onChange={(event) => setForm((prev) => ({ ...prev, city: event.target.value }))} className={fieldClass} placeholder="New York" />
            </Field>
            <Field label="Postal code">
              <input value={form.postalCode} onChange={(event) => setForm((prev) => ({ ...prev, postalCode: event.target.value }))} className={fieldClass} placeholder="10012" />
            </Field>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete customer"
        message={deleteTarget ? `Delete ${deleteTarget.name} (${deleteTarget.email})? Their past orders will remain in the order history.` : ''}
        confirmLabel="Delete customer"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  )
}
