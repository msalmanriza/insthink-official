import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ActionIconButton,
  AdminModal,
  AdminPageHeader,
  ConfirmDialog,
  EmptyState,
  Field,
  ImagePicker,
  StatusBadge,
  fieldClass,
} from '../../components/admin/AdminUI'
import { useAdminData } from '../../context/useAdminData'
import { productPhotos } from '../../data/productImages'
import type { Product } from '../../types'

const IMAGE_OPTIONS = productPhotos.map((photo) => photo.src)

interface ProductForm {
  name: string
  category: string
  price: string
  originalPrice: string
  stock: string
  sizes: string
  description: string
  image: string
  isFeatured: boolean
}

const stockStatus = (stock: number): string => (stock <= 0 ? 'Out of Stock' : stock <= 10 ? 'Low Stock' : 'Active')

const parsePrice = (value: string): number => Number.parseFloat(value.replace(/[^0-9.]/g, ''))

const emptyForm = (category: string): ProductForm => ({
  name: '',
  category,
  price: '',
  originalPrice: '',
  stock: '0',
  sizes: 'S, M, L, XL',
  description: '',
  image: '',
  isFeatured: false,
})

const toForm = (product: Product): ProductForm => ({
  name: product.name,
  category: product.category,
  price: product.price.replace(/[^0-9.]/g, ''),
  originalPrice: product.originalPrice?.replace(/[^0-9.]/g, '') ?? '',
  stock: String(product.stock),
  sizes: product.sizes.join(', '),
  description: product.description,
  image: product.image,
  isFeatured: Boolean(product.isFeatured),
})

export default function AdminProducts() {
  const { products, categories, createProduct, updateProduct, setProductFeatured, deleteProduct, showToast } = useAdminData()
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductForm>(() => emptyForm(categories[0]?.slug ?? 'tops'))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)
  const [featuredSavingId, setFeaturedSavingId] = useState<string | null>(null)

  const categoryTitle = (slug: string): string => categories.find((category) => category.slug === slug)?.title ?? slug

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return products.filter((product) => {
      if (categoryFilter !== 'all' && product.category !== categoryFilter) return false
      if (statusFilter !== 'all' && stockStatus(product.stock) !== statusFilter) return false
      if (!term) return true
      return (
        product.name.toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term) ||
        product.description.toLowerCase().includes(term)
      )
    })
  }, [products, query, categoryFilter, statusFilter])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm(categories[0]?.slug ?? 'tops'))
    setErrors({})
    setModalOpen(true)
  }

  const openEdit = (product: Product) => {
    setEditing(product)
    setForm(toForm(product))
    setErrors({})
    setModalOpen(true)
  }

  const update = (field: keyof ProductForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    const price = parsePrice(form.price)
    const originalPrice = form.originalPrice.trim() ? parsePrice(form.originalPrice) : null
    const stock = Number.parseInt(form.stock, 10)
    const sizes = form.sizes.split(',').map((size) => size.trim()).filter(Boolean)

    if (!form.name.trim()) nextErrors.name = 'Product name is required.'
    if (!form.category) nextErrors.category = 'Choose a category.'
    if (!Number.isFinite(price) || price <= 0) nextErrors.price = 'Enter a valid price greater than 0.'
    if (originalPrice !== null && (!Number.isFinite(originalPrice) || originalPrice <= price)) {
      nextErrors.originalPrice = 'Compare-at price must be higher than the sale price.'
    }
    if (!Number.isFinite(stock) || stock < 0) nextErrors.stock = 'Stock must be 0 or more.'
    if (sizes.length === 0) nextErrors.sizes = 'Add at least one size.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const input = {
      name: form.name,
      category: form.category,
      price,
      originalPrice,
      stock,
      sizes,
      description: form.description,
      image: form.image.trim() || IMAGE_OPTIONS[0] || '',
      isFeatured: form.isFeatured,
    }

    try {
      if (editing) {
        await updateProduct(editing.id, input)
        showToast(`Updated ${form.name.trim()}`)
      } else {
        await createProduct(input)
        showToast(`Created ${form.name.trim()}`)
      }
      setModalOpen(false)
    } catch (submitError) {
      showToast(submitError instanceof Error ? submitError.message : 'Unable to save the product.')
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteProduct(deleteTarget.id)
      showToast(`Deleted ${deleteTarget.name}`)
      setDeleteTarget(null)
    } catch (deleteError) {
      showToast(deleteError instanceof Error ? deleteError.message : 'Unable to delete the product.')
    }
  }

  const toggleFeatured = async (product: Product) => {
    const nextValue = !product.isFeatured
    setFeaturedSavingId(product.id)
    try {
      await setProductFeatured(product.id, nextValue)
      showToast(
        nextValue
          ? `${product.name} ditampilkan di Best Sellers`
          : `${product.name} disembunyikan dari Best Sellers`,
      )
    } catch (featuredError) {
      showToast(featuredError instanceof Error ? featuredError.message : 'Unable to update Best Seller.')
    } finally {
      setFeaturedSavingId(null)
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Products Management"
        description="Create, edit and publish the products in your catalog."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-full bg-light-primary px-4 py-2 text-light-on-primary transition-colors hover:bg-light-primary-container"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            <span className="font-label text-label-md">Add Product</span>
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
              placeholder="Search products..."
              aria-label="Search products"
              className="w-full sm:w-64 border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select aria-label="Filter category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className={fieldClass + ' w-auto'}>
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>{category.title}</option>
              ))}
            </select>
            <select aria-label="Filter status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={fieldClass + ' w-auto'}>
              <option value="all">All statuses</option>
              <option value="Active">Active</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="rounded-lg bg-light-surface border border-light-outline-variant/40 p-5 overflow-x-auto">
          {filtered.length === 0 ? (
            <EmptyState icon="inventory_2" title="No products found" message="Adjust your filters or create a new product." />
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="text-left font-label text-label-sm text-light-on-surface-variant">
                  <th className="py-2 pr-4 font-semibold">SKU</th>
                  <th className="py-2 pr-4 font-semibold">Product</th>
                  <th className="py-2 pr-4 font-semibold">Category</th>
                  <th className="py-2 pr-4 font-semibold text-right">Price</th>
                  <th className="py-2 pr-4 font-semibold text-right">Stock</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id} className="border-t border-light-outline-variant/30 font-body text-body-md text-light-on-surface">
                    <td className="py-2.5 pr-4 font-mono text-mono-sm">SKU-{product.id.slice(-6).toUpperCase()}</td>
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-light-surface-container">
                          {product.image ? (
                            <img src={product.image} alt="" className="h-full w-full object-contain p-0.5" />
                          ) : (
                            <span className="material-symbols-outlined flex h-full w-full items-center justify-center text-[16px] text-light-on-surface-variant">image</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="block truncate font-label text-label-lg">{product.name}</span>
                            <button
                              type="button"
                              onClick={() => void toggleFeatured(product)}
                              disabled={featuredSavingId === product.id}
                              aria-pressed={Boolean(product.isFeatured)}
                              aria-label={
                                product.isFeatured
                                  ? `Remove ${product.name} from Best Sellers`
                                  : `Show ${product.name} in Best Sellers`
                              }
                              title={product.isFeatured ? 'Best Seller aktif — klik untuk menonaktifkan' : 'Jadikan Best Seller'}
                              className={[
                                'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-label text-label-sm transition-colors disabled:cursor-wait disabled:opacity-60',
                                product.isFeatured
                                  ? 'bg-rating-star/15 text-rating-star hover:bg-rating-star/25'
                                  : 'bg-light-surface-container text-light-on-surface-variant hover:text-light-primary',
                              ].join(' ')}
                            >
                              <span
                                className="material-symbols-outlined text-[14px]"
                                style={product.isFeatured ? { fontVariationSettings: "'FILL' 1" } : undefined}
                                aria-hidden="true"
                              >
                                star
                              </span>
                              <span>{product.isFeatured ? 'Best Seller' : 'Set Best Seller'}</span>
                            </button>
                          </div>
                          <span className="block font-body text-body-sm text-light-on-surface-variant">{product.sizes.join(' · ')}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4 capitalize">{categoryTitle(product.category)}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">
                      <span className="block">{product.price}</span>
                      {product.originalPrice && <span className="block font-body text-body-sm text-light-on-surface-variant line-through">{product.originalPrice}</span>}
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{product.stock}</td>
                    <td className="py-2.5 pr-4"><StatusBadge value={stockStatus(product.stock)} /></td>
                    <td className="py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <ActionIconButton label={`Edit ${product.name}`} icon="edit" onClick={() => openEdit(product)} />
                        <ActionIconButton label={`Delete ${product.name}`} icon="delete" tone="danger" onClick={() => setDeleteTarget(product)} />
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
        open={modalOpen}
        title={editing ? 'Edit product' : 'Create product'}
        description="Update catalog details, pricing and stock."
        onClose={() => setModalOpen(false)}
        size="lg"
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
              form="product-form"
              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-light-primary-container"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">save</span>
              {editing ? 'Save changes' : 'Create product'}
            </button>
          </>
        }
      >
        <form id="product-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Product name" error={errors.name}>
              <input value={form.name} onChange={(event) => update('name', event.target.value)} className={fieldClass} placeholder="Boxy Heavyweight Tee" />
            </Field>
            <Field label="Category" error={errors.category}>
              <select value={form.category} onChange={(event) => update('category', event.target.value)} className={fieldClass}>
                {categories.map((category) => (
                  <option key={category.id} value={category.slug}>{category.title}</option>
                ))}
              </select>
            </Field>
            <Field label="Price (USD)" error={errors.price}>
              <input type="number" min="0" step="0.01" value={form.price} onChange={(event) => update('price', event.target.value)} className={fieldClass} placeholder="38.00" />
            </Field>
            <Field label="Compare-at price (optional)" error={errors.originalPrice} hint="Shown as the crossed-out price.">
              <input type="number" min="0" step="0.01" value={form.originalPrice} onChange={(event) => update('originalPrice', event.target.value)} className={fieldClass} placeholder="48.00" />
            </Field>
            <Field label="Stock" error={errors.stock}>
              <input type="number" min="0" step="1" value={form.stock} onChange={(event) => update('stock', event.target.value)} className={fieldClass} />
            </Field>
            <Field label="Sizes" error={errors.sizes} hint="Comma separated, e.g. S, M, L, XL">
              <input value={form.sizes} onChange={(event) => update('sizes', event.target.value)} className={fieldClass} />
            </Field>
          </div>
          <Field label="Description">
            <textarea value={form.description} onChange={(event) => update('description', event.target.value)} rows={3} className={fieldClass} placeholder="Describe the fit, fabric and finish." />
          </Field>
          <Field label="Product photo">
            <ImagePicker value={form.image} onChange={(value) => update('image', value)} images={IMAGE_OPTIONS} />
          </Field>
          <label className="flex items-start gap-3 rounded-lg border border-light-outline-variant bg-light-surface-container-low p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(event) => setForm((prev) => ({ ...prev, isFeatured: event.target.checked }))}
              className="mt-0.5 h-4 w-4 rounded border-light-outline text-light-primary focus:ring-light-primary"
            />
            <span className="flex flex-col gap-0.5">
              <span className="font-label text-label-lg text-light-on-surface">Tampilkan di Best Sellers (Home)</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Produk aktif dengan tanda ini otomatis muncul di section Best Sellers halaman Home.
              </span>
            </span>
          </label>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product"
        message={deleteTarget ? `Delete "${deleteTarget.name}"? It will be removed from the catalog and storefront.` : ''}
        confirmLabel="Delete product"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  )
}
